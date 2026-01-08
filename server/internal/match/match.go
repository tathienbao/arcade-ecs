package match

import (
	"math"
	"math/rand"
	"sync"
	"time"

	"github.com/tathienbao/arcade-ecs-server/internal/protocol"
)

const (
	PhaseAim     = "AIM"
	PhaseResolve = "RESOLVE"
	PhaseEnd     = "MATCH_END"

	TurnTime       = 15000 // 15 seconds in ms
	WinScore       = 5
	TickRate       = 60 // FPS
	TickInterval   = time.Second / TickRate
	MaxVelocity    = 2.0
	Friction       = 0.985
	StopThreshold  = 0.01

	// Arena dimensions (normalized 0-1)
	ArenaWidth  = 1.0
	ArenaHeight = 1.0
)

type Match struct {
	ID          string
	TopPlayer   PlayerInfo
	BotPlayer   PlayerInfo
	Orbs        []Orb
	Score       Score
	CurrentTurn string
	Phase       string
	TurnStart   time.Time

	ticker      *time.Ticker
	done        chan struct{}
	mu          sync.RWMutex

	OnStateUpdate func(state *protocol.GameStatePayload)
	OnMatchEnd    func(winner string, finalScore Score, reason string)
}

type PlayerInfo struct {
	ID   string
	Name string
}

type Score struct {
	Top    int
	Bottom int
}

type Orb struct {
	ID       int
	X, Y     float64
	VX, VY   float64
	Owner    string
	IsCore   bool
	Radius   float64
}

func NewMatch(id string, topPlayer, botPlayer PlayerInfo) *Match {
	m := &Match{
		ID:          id,
		TopPlayer:   topPlayer,
		BotPlayer:   botPlayer,
		Score:       Score{Top: 0, Bottom: 0},
		CurrentTurn: "bottom",
		Phase:       PhaseAim,
		TurnStart:   time.Now(),
		done:        make(chan struct{}),
	}

	m.initOrbs()
	return m
}

func (m *Match) initOrbs() {
	m.Orbs = make([]Orb, 0)

	// Top player orbs (magenta)
	m.Orbs = append(m.Orbs, Orb{ID: 0, X: 0.5, Y: 0.15, Owner: "top", IsCore: true, Radius: 0.04})
	m.Orbs = append(m.Orbs, Orb{ID: 1, X: 0.35, Y: 0.12, Owner: "top", IsCore: false, Radius: 0.025})
	m.Orbs = append(m.Orbs, Orb{ID: 2, X: 0.65, Y: 0.12, Owner: "top", IsCore: false, Radius: 0.025})
	m.Orbs = append(m.Orbs, Orb{ID: 3, X: 0.42, Y: 0.22, Owner: "top", IsCore: false, Radius: 0.025})
	m.Orbs = append(m.Orbs, Orb{ID: 4, X: 0.58, Y: 0.22, Owner: "top", IsCore: false, Radius: 0.025})

	// Bottom player orbs (cyan)
	m.Orbs = append(m.Orbs, Orb{ID: 5, X: 0.5, Y: 0.85, Owner: "bottom", IsCore: true, Radius: 0.04})
	m.Orbs = append(m.Orbs, Orb{ID: 6, X: 0.35, Y: 0.88, Owner: "bottom", IsCore: false, Radius: 0.025})
	m.Orbs = append(m.Orbs, Orb{ID: 7, X: 0.65, Y: 0.88, Owner: "bottom", IsCore: false, Radius: 0.025})
	m.Orbs = append(m.Orbs, Orb{ID: 8, X: 0.42, Y: 0.78, Owner: "bottom", IsCore: false, Radius: 0.025})
	m.Orbs = append(m.Orbs, Orb{ID: 9, X: 0.58, Y: 0.78, Owner: "bottom", IsCore: false, Radius: 0.025})

	// Neutral orbs
	m.Orbs = append(m.Orbs, Orb{ID: 10, X: 0.5, Y: 0.5, Owner: "neutral", IsCore: false, Radius: 0.03})
	m.Orbs = append(m.Orbs, Orb{ID: 11, X: 0.25, Y: 0.4, Owner: "neutral", IsCore: false, Radius: 0.02})
	m.Orbs = append(m.Orbs, Orb{ID: 12, X: 0.75, Y: 0.4, Owner: "neutral", IsCore: false, Radius: 0.02})
	m.Orbs = append(m.Orbs, Orb{ID: 13, X: 0.25, Y: 0.6, Owner: "neutral", IsCore: false, Radius: 0.02})
	m.Orbs = append(m.Orbs, Orb{ID: 14, X: 0.75, Y: 0.6, Owner: "neutral", IsCore: false, Radius: 0.02})
}

func (m *Match) Start() {
	m.ticker = time.NewTicker(TickInterval)
	go m.gameLoop()
}

func (m *Match) Stop() {
	close(m.done)
	if m.ticker != nil {
		m.ticker.Stop()
	}
}

func (m *Match) gameLoop() {
	for {
		select {
		case <-m.done:
			return
		case <-m.ticker.C:
			m.tick()
		}
	}
}

func (m *Match) tick() {
	m.mu.Lock()
	defer m.mu.Unlock()

	if m.Phase == PhaseEnd {
		return
	}

	dt := float64(TickInterval) / float64(time.Second)

	if m.Phase == PhaseResolve {
		m.updatePhysics(dt)
		m.checkCollisions()
		m.checkGoals()

		if m.allOrbsStopped() {
			m.Phase = PhaseAim
			m.switchTurn()
			m.TurnStart = time.Now()
		}
	} else if m.Phase == PhaseAim {
		// Check turn timeout
		elapsed := time.Since(m.TurnStart)
		if elapsed > time.Duration(TurnTime)*time.Millisecond {
			// Auto-switch turn on timeout
			m.switchTurn()
			m.TurnStart = time.Now()
		}
	}

	// Broadcast state
	if m.OnStateUpdate != nil {
		m.OnStateUpdate(m.getStatePayload())
	}
}

func (m *Match) updatePhysics(dt float64) {
	for i := range m.Orbs {
		orb := &m.Orbs[i]

		// Apply velocity
		orb.X += orb.VX * dt * 60
		orb.Y += orb.VY * dt * 60

		// Apply friction
		orb.VX *= Friction
		orb.VY *= Friction

		// Stop if too slow
		speed := math.Sqrt(orb.VX*orb.VX + orb.VY*orb.VY)
		if speed < StopThreshold {
			orb.VX = 0
			orb.VY = 0
		}

		// Wall collisions
		if orb.X-orb.Radius < 0 {
			orb.X = orb.Radius
			orb.VX = -orb.VX * 0.8
		}
		if orb.X+orb.Radius > ArenaWidth {
			orb.X = ArenaWidth - orb.Radius
			orb.VX = -orb.VX * 0.8
		}
		if orb.Y-orb.Radius < 0 {
			orb.Y = orb.Radius
			orb.VY = -orb.VY * 0.8
		}
		if orb.Y+orb.Radius > ArenaHeight {
			orb.Y = ArenaHeight - orb.Radius
			orb.VY = -orb.VY * 0.8
		}
	}
}

func (m *Match) checkCollisions() {
	for i := 0; i < len(m.Orbs); i++ {
		for j := i + 1; j < len(m.Orbs); j++ {
			a := &m.Orbs[i]
			b := &m.Orbs[j]

			dx := b.X - a.X
			dy := b.Y - a.Y
			dist := math.Sqrt(dx*dx + dy*dy)
			minDist := a.Radius + b.Radius

			if dist < minDist && dist > 0 {
				// Normalize collision vector
				nx := dx / dist
				ny := dy / dist

				// Relative velocity
				dvx := a.VX - b.VX
				dvy := a.VY - b.VY

				// Relative velocity along collision normal
				dvn := dvx*nx + dvy*ny

				// Only resolve if moving toward each other
				if dvn > 0 {
					// Simple elastic collision (equal mass)
					a.VX -= dvn * nx
					a.VY -= dvn * ny
					b.VX += dvn * nx
					b.VY += dvn * ny
				}

				// Separate orbs
				overlap := minDist - dist
				a.X -= overlap * 0.5 * nx
				a.Y -= overlap * 0.5 * ny
				b.X += overlap * 0.5 * nx
				b.Y += overlap * 0.5 * ny
			}
		}
	}
}

func (m *Match) checkGoals() {
	for i := range m.Orbs {
		orb := &m.Orbs[i]
		if !orb.IsCore {
			continue
		}

		// Goal opening bounds (centered, width 0.55)
		goalLeft := (ArenaWidth - 0.55) / 2  // 0.225
		goalRight := (ArenaWidth + 0.55) / 2 // 0.775

		// Check if ball is within goal opening horizontally
		inGoalOpening := orb.X >= goalLeft && orb.X <= goalRight

		// Top goal (Y=0) - ENTIRE ball must cross the goal line
		// Soccer rule: ball is fully over the line when Y + radius < 0
		if orb.Owner == "bottom" && inGoalOpening && orb.Y+orb.Radius < 0 {
			m.Score.Bottom++
			m.resetOrbs()
			if m.Score.Bottom >= WinScore {
				m.endMatch("bottom", "score")
			}
			return
		}

		// Bottom goal (Y=1) - ENTIRE ball must cross the goal line
		// Soccer rule: ball is fully over the line when Y - radius > 1
		if orb.Owner == "top" && inGoalOpening && orb.Y-orb.Radius > 1 {
			m.Score.Top++
			m.resetOrbs()
			if m.Score.Top >= WinScore {
				m.endMatch("top", "score")
			}
			return
		}
	}
}

func (m *Match) resetOrbs() {
	m.initOrbs()
	m.Phase = PhaseAim
	// Scorer gets the next turn
}

func (m *Match) allOrbsStopped() bool {
	for _, orb := range m.Orbs {
		speed := math.Sqrt(orb.VX*orb.VX + orb.VY*orb.VY)
		if speed > StopThreshold {
			return false
		}
	}
	return true
}

func (m *Match) switchTurn() {
	if m.CurrentTurn == "top" {
		m.CurrentTurn = "bottom"
	} else {
		m.CurrentTurn = "top"
	}
}

func (m *Match) endMatch(winner, reason string) {
	m.Phase = PhaseEnd
	if m.OnMatchEnd != nil {
		m.OnMatchEnd(winner, m.Score, reason)
	}
}

func (m *Match) Shoot(playerSide string, vx, vy float64) bool {
	m.mu.Lock()
	defer m.mu.Unlock()

	if m.Phase != PhaseAim || m.CurrentTurn != playerSide {
		return false
	}

	// Find core orb
	for i := range m.Orbs {
		orb := &m.Orbs[i]
		if orb.Owner == playerSide && orb.IsCore {
			// Clamp velocity
			speed := math.Sqrt(vx*vx + vy*vy)
			if speed > MaxVelocity {
				vx = vx / speed * MaxVelocity
				vy = vy / speed * MaxVelocity
			}

			orb.VX = vx
			orb.VY = vy
			m.Phase = PhaseResolve
			return true
		}
	}

	return false
}

func (m *Match) PlayerLeft(playerID string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if m.Phase == PhaseEnd {
		return
	}

	winner := "top"
	if playerID == m.TopPlayer.ID {
		winner = "bottom"
	}

	m.endMatch(winner, "disconnect")
}

func (m *Match) getStatePayload() *protocol.GameStatePayload {
	orbs := make([]protocol.OrbState, len(m.Orbs))
	for i, orb := range m.Orbs {
		orbs[i] = protocol.OrbState{
			ID:       orb.ID,
			Position: protocol.Vec2{X: orb.X, Y: orb.Y},
			Velocity: protocol.Vec2{X: orb.VX, Y: orb.VY},
			Owner:    orb.Owner,
			IsCore:   orb.IsCore,
			Radius:   orb.Radius,
		}
	}

	remaining := TurnTime - int(time.Since(m.TurnStart).Milliseconds())
	if remaining < 0 {
		remaining = 0
	}

	return &protocol.GameStatePayload{
		Orbs: orbs,
		Score: protocol.ScoreState{
			Top:    m.Score.Top,
			Bottom: m.Score.Bottom,
		},
		CurrentTurn:       m.CurrentTurn,
		Phase:             m.Phase,
		TurnTimeRemaining: remaining,
	}
}

func (m *Match) GetState() *protocol.GameStatePayload {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.getStatePayload()
}

func generateMatchID() string {
	const chars = "abcdefghijklmnopqrstuvwxyz0123456789"
	b := make([]byte, 8)
	for i := range b {
		b[i] = chars[rand.Intn(len(chars))]
	}
	return string(b)
}
