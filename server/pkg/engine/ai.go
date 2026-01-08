package engine

import (
	"math"
	"math/rand"
)

// AIDifficulty levels
const (
	AIEasy   = "easy"
	AIMedium = "medium"
	AIHard   = "hard"
)

// AIConfig holds AI behavior parameters
type AIConfig struct {
	Accuracy    float64 // 0-1, how accurate the shots are
	Aggression  float64 // 0-1, prefer offensive vs defensive
	ThinkTimeMs int     // Simulated "thinking" time
}

// GetAIConfig returns config for difficulty level
func GetAIConfig(difficulty string) AIConfig {
	switch difficulty {
	case AIEasy:
		return AIConfig{Accuracy: 0.3, Aggression: 0.3, ThinkTimeMs: 500}
	case AIHard:
		return AIConfig{Accuracy: 0.95, Aggression: 0.8, ThinkTimeMs: 1500}
	default: // medium
		return AIConfig{Accuracy: 0.6, Aggression: 0.5, ThinkTimeMs: 1000}
	}
}

// CalculateAIShot computes the AI's shot velocity
func CalculateAIShot(orbs []Orb, aiSide string, config AIConfig) (vx, vy float64) {
	// Find AI's core orb
	var aiCore *Orb
	for i := range orbs {
		if orbs[i].Owner == aiSide && orbs[i].IsCore {
			aiCore = &orbs[i]
			break
		}
	}
	if aiCore == nil {
		return 0, 0
	}

	// Determine target: opponent's goal
	var targetY float64
	if aiSide == "top" {
		targetY = 1.0 // Bottom goal
	} else {
		targetY = 0.0 // Top goal
	}

	// Base direction toward goal
	dx := 0.5 - aiCore.X // Aim toward center-x
	dy := targetY - aiCore.Y

	// Normalize
	dist := math.Sqrt(dx*dx + dy*dy)
	if dist > 0 {
		dx /= dist
		dy /= dist
	}

	// Check for obstacles and adjust
	if config.Aggression > 0.5 {
		// More aggressive: try to hit opponent orbs on the way
		dx, dy = adjustForOffense(orbs, aiCore, aiSide, dx, dy, config)
	} else {
		// More defensive: avoid obstacles
		dx, dy = adjustForDefense(orbs, aiCore, aiSide, dx, dy, config)
	}

	// Apply power (scaled to match player's drag-based shooting)
	// Player typically drags 0.3-0.7 screen units with power multiplier of 2.0
	basePower := 0.6 + rand.Float64()*0.8 // 0.6-1.4 to match player range
	power := basePower * (0.5 + config.Accuracy*0.5)

	// Add inaccuracy based on difficulty
	inaccuracy := (1 - config.Accuracy) * 0.5
	dx += (rand.Float64() - 0.5) * inaccuracy
	dy += (rand.Float64() - 0.5) * inaccuracy

	// Normalize again and apply power (without MaxVelocity multiplier)
	dist = math.Sqrt(dx*dx + dy*dy)
	if dist > 0 {
		vx = (dx / dist) * power
		vy = (dy / dist) * power
	}

	return ClampVelocity(vx, vy)
}

func adjustForOffense(orbs []Orb, aiCore *Orb, aiSide string, dx, dy float64, config AIConfig) (float64, float64) {
	// Find nearest opponent orb in general direction
	var bestTarget *Orb
	bestScore := -1.0

	opponentSide := "bottom"
	if aiSide == "bottom" {
		opponentSide = "top"
	}

	for i := range orbs {
		orb := &orbs[i]
		if orb.Owner != opponentSide {
			continue
		}

		// Distance to this orb
		odx := orb.X - aiCore.X
		ody := orb.Y - aiCore.Y
		dist := math.Sqrt(odx*odx + ody*ody)

		// Check if roughly in our direction (dot product)
		if dist > 0 {
			dot := (odx*dx + ody*dy) / dist
			if dot > 0.3 { // Within ~70 degree cone
				score := dot / dist // Prefer close targets in our direction
				if score > bestScore {
					bestScore = score
					bestTarget = orb
				}
			}
		}
	}

	if bestTarget != nil && rand.Float64() < config.Aggression {
		// Aim at opponent orb
		odx := bestTarget.X - aiCore.X
		ody := bestTarget.Y - aiCore.Y
		dist := math.Sqrt(odx*odx + ody*ody)
		if dist > 0 {
			return odx / dist, ody / dist
		}
	}

	return dx, dy
}

func adjustForDefense(orbs []Orb, aiCore *Orb, aiSide string, dx, dy float64, config AIConfig) (float64, float64) {
	// Check for obstacles in path and slightly adjust
	for i := range orbs {
		orb := &orbs[i]
		if orb == aiCore {
			continue
		}

		// Check if orb is in our path
		odx := orb.X - aiCore.X
		ody := orb.Y - aiCore.Y
		dist := math.Sqrt(odx*odx + ody*ody)

		if dist > 0 && dist < 0.3 { // Close obstacle
			dot := (odx*dx + ody*dy) / dist
			if dot > 0.7 { // Directly in path
				// Adjust angle to avoid
				perpX := -dy
				perpY := dx
				if rand.Float64() < 0.5 {
					perpX = dy
					perpY = -dx
				}
				// Blend original direction with perpendicular
				blend := 0.3
				dx = dx*(1-blend) + perpX*blend
				dy = dy*(1-blend) + perpY*blend
			}
		}
	}

	return dx, dy
}
