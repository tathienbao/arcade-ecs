package engine

// Game represents a game instance
type Game struct {
	Orbs        []Orb
	Score       Score
	CurrentTurn string
	Phase       string
	TurnStartMs int64 // Unix timestamp in milliseconds
	Winner      string
	AIEnabled   bool
	AISide      string
	AIConfig    AIConfig
}

// NewGame creates a new game instance
func NewGame() *Game {
	g := &Game{
		Score:       Score{Top: 0, Bottom: 0},
		CurrentTurn: "bottom",
		Phase:       PhaseAim,
		TurnStartMs: 0,
	}
	g.initOrbs()
	return g
}

// NewGameVsAI creates a game with AI opponent
func NewGameVsAI(difficulty string) *Game {
	g := NewGame()
	g.AIEnabled = true
	g.AISide = "top"
	g.AIConfig = GetAIConfig(difficulty)
	return g
}

// SetAIDifficulty changes AI difficulty mid-game
func (g *Game) SetAIDifficulty(difficulty string) {
	g.AIConfig = GetAIConfig(difficulty)
}

func (g *Game) initOrbs() {
	g.Orbs = []Orb{
		// Top player orbs (magenta)
		{ID: 0, X: 0.5, Y: 0.15, Owner: "top", IsCore: true, Radius: 0.04},
		{ID: 1, X: 0.35, Y: 0.12, Owner: "top", IsCore: false, Radius: 0.025},
		{ID: 2, X: 0.65, Y: 0.12, Owner: "top", IsCore: false, Radius: 0.025},
		{ID: 3, X: 0.42, Y: 0.22, Owner: "top", IsCore: false, Radius: 0.025},
		{ID: 4, X: 0.58, Y: 0.22, Owner: "top", IsCore: false, Radius: 0.025},

		// Bottom player orbs (cyan)
		{ID: 5, X: 0.5, Y: 0.85, Owner: "bottom", IsCore: true, Radius: 0.04},
		{ID: 6, X: 0.35, Y: 0.88, Owner: "bottom", IsCore: false, Radius: 0.025},
		{ID: 7, X: 0.65, Y: 0.88, Owner: "bottom", IsCore: false, Radius: 0.025},
		{ID: 8, X: 0.42, Y: 0.78, Owner: "bottom", IsCore: false, Radius: 0.025},
		{ID: 9, X: 0.58, Y: 0.78, Owner: "bottom", IsCore: false, Radius: 0.025},

		// Neutral orbs
		{ID: 10, X: 0.5, Y: 0.5, Owner: "neutral", IsCore: false, Radius: 0.03},
		{ID: 11, X: 0.25, Y: 0.4, Owner: "neutral", IsCore: false, Radius: 0.02},
		{ID: 12, X: 0.75, Y: 0.4, Owner: "neutral", IsCore: false, Radius: 0.02},
		{ID: 13, X: 0.25, Y: 0.6, Owner: "neutral", IsCore: false, Radius: 0.02},
		{ID: 14, X: 0.75, Y: 0.6, Owner: "neutral", IsCore: false, Radius: 0.02},
	}
}

// Tick advances game by one frame (dt in seconds)
func (g *Game) Tick(dt float64, nowMs int64) *GameEvent {
	if g.Phase == PhaseEnd {
		return nil
	}

	if g.Phase == PhaseResolve {
		UpdatePhysics(g.Orbs, dt)
		CheckCollisions(g.Orbs)

		// Check goals
		if event := g.checkGoals(); event != nil {
			g.TurnStartMs = nowMs // Reset turn timer after goal
			return event
		}

		// Check if all orbs stopped
		if AllOrbsStopped(g.Orbs) {
			g.Phase = PhaseAim
			g.switchTurn()
			g.TurnStartMs = nowMs
		}
	} else if g.Phase == PhaseAim {
		// Check turn timeout
		if g.TurnStartMs > 0 {
			elapsed := nowMs - g.TurnStartMs
			if elapsed > TurnTimeMs {
				g.switchTurn()
				g.TurnStartMs = nowMs
			}
		}
	}

	return nil
}

// Shoot executes a shot for a player
func (g *Game) Shoot(playerSide string, vx, vy float64) bool {
	if g.Phase != PhaseAim || g.CurrentTurn != playerSide {
		return false
	}

	// Find core orb
	for i := range g.Orbs {
		orb := &g.Orbs[i]
		if orb.Owner == playerSide && orb.IsCore {
			orb.VX, orb.VY = ClampVelocity(vx, vy)
			g.Phase = PhaseResolve
			return true
		}
	}

	return false
}

// AIShoot executes the AI's turn (returns true if AI should shoot)
func (g *Game) AIShoot() (vx, vy float64, shouldShoot bool) {
	if !g.AIEnabled || g.Phase != PhaseAim || g.CurrentTurn != g.AISide {
		return 0, 0, false
	}

	vx, vy = CalculateAIShot(g.Orbs, g.AISide, g.AIConfig)
	return vx, vy, true
}

// GetState returns current game state
func (g *Game) GetState(nowMs int64) GameState {
	remaining := 0
	if g.Phase == PhaseAim && g.TurnStartMs > 0 {
		remaining = TurnTimeMs - int(nowMs-g.TurnStartMs)
		if remaining < 0 {
			remaining = 0
		}
	}

	return GameState{
		Orbs:              g.Orbs,
		Score:             g.Score,
		CurrentTurn:       g.CurrentTurn,
		Phase:             g.Phase,
		TurnTimeRemaining: remaining,
		Winner:            g.Winner,
	}
}

// Reset resets the game to initial state
func (g *Game) Reset() {
	g.Score = Score{Top: 0, Bottom: 0}
	g.CurrentTurn = "bottom"
	g.Phase = PhaseAim
	g.Winner = ""
	g.TurnStartMs = 0
	g.initOrbs()
}

// IsAITurn returns true if it's AI's turn
func (g *Game) IsAITurn() bool {
	return g.AIEnabled && g.Phase == PhaseAim && g.CurrentTurn == g.AISide
}

func (g *Game) checkGoals() *GameEvent {
	// Goal opening bounds (centered, width 0.55)
	goalLeft := (ArenaWidth - 0.55) / 2  // 0.225
	goalRight := (ArenaWidth + 0.55) / 2 // 0.775

	for i := range g.Orbs {
		orb := &g.Orbs[i]
		if !orb.IsCore {
			continue
		}

		// Check if ball is within goal opening horizontally
		inGoalOpening := orb.X >= goalLeft && orb.X <= goalRight

		// Top goal (Y=0) - ENTIRE ball must cross the goal line
		// Soccer rule: ball is fully over the line when Y + radius < 0
		if inGoalOpening && orb.Y+orb.Radius < 0 {
			g.initOrbs()
			g.Phase = PhaseAim

			if orb.Owner == "bottom" {
				// Bottom scored in top goal
				g.Score.Bottom++
				g.CurrentTurn = "top" // Người thua phát bi
				if g.Score.Bottom >= WinScore {
					g.endGame("bottom")
					return &GameEvent{Type: "win", Message: "Bottom wins!"}
				}
				return &GameEvent{Type: "goal", Message: "Bottom scored!"}
			} else {
				// Own goal! Top scored in their own goal
				g.Score.Bottom++
				g.CurrentTurn = "top" // Người thua phát bi
				if g.Score.Bottom >= WinScore {
					g.endGame("bottom")
					return &GameEvent{Type: "win", Message: "Bottom wins!"}
				}
				return &GameEvent{Type: "goal", Message: "Own goal! Bottom scored!"}
			}
		}

		// Bottom goal (Y=1) - ENTIRE ball must cross the goal line
		// Soccer rule: ball is fully over the line when Y - radius > 1
		if inGoalOpening && orb.Y-orb.Radius > 1 {
			g.initOrbs()
			g.Phase = PhaseAim

			if orb.Owner == "top" {
				// Top scored in bottom goal
				g.Score.Top++
				g.CurrentTurn = "bottom" // Người thua phát bi
				if g.Score.Top >= WinScore {
					g.endGame("top")
					return &GameEvent{Type: "win", Message: "Top wins!"}
				}
				return &GameEvent{Type: "goal", Message: "Top scored!"}
			} else {
				// Own goal! Bottom scored in their own goal
				g.Score.Top++
				g.CurrentTurn = "bottom" // Người thua phát bi
				if g.Score.Top >= WinScore {
					g.endGame("top")
					return &GameEvent{Type: "win", Message: "Top wins!"}
				}
				return &GameEvent{Type: "goal", Message: "Own goal! Top scored!"}
			}
		}
	}
	return nil
}

func (g *Game) switchTurn() {
	if g.CurrentTurn == "top" {
		g.CurrentTurn = "bottom"
	} else {
		g.CurrentTurn = "top"
	}
}

func (g *Game) endGame(winner string) {
	g.Phase = PhaseEnd
	g.Winner = winner
}
