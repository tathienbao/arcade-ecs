package engine

import "math"

// UpdatePhysics advances physics simulation by dt seconds
func UpdatePhysics(orbs []Orb, dt float64) {
	for i := range orbs {
		orb := &orbs[i]

		// Apply velocity (dt in seconds)
		orb.X += orb.VX * dt
		orb.Y += orb.VY * dt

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
		// Left/Right walls
		if orb.X-orb.Radius < 0 {
			orb.X = orb.Radius
			orb.VX = -orb.VX * 0.8
		}
		if orb.X+orb.Radius > ArenaWidth {
			orb.X = ArenaWidth - orb.Radius
			orb.VX = -orb.VX * 0.8
		}

		// Top/Bottom walls with goal opening
		goalLeft := (ArenaWidth - GoalWidth) / 2
		goalRight := (ArenaWidth + GoalWidth) / 2

		// Top wall (y=0) - with goal opening in center
		if orb.Y-orb.Radius < 0 {
			// Check if outside goal opening
			if orb.X < goalLeft || orb.X > goalRight {
				orb.Y = orb.Radius
				orb.VY = -orb.VY * 0.8
			}
		}

		// Bottom wall (y=1) - with goal opening in center
		if orb.Y+orb.Radius > ArenaHeight {
			// Check if outside goal opening
			if orb.X < goalLeft || orb.X > goalRight {
				orb.Y = ArenaHeight - orb.Radius
				orb.VY = -orb.VY * 0.8
			}
		}
	}
}

// CheckCollisions handles orb-to-orb collisions
func CheckCollisions(orbs []Orb) {
	for i := 0; i < len(orbs); i++ {
		for j := i + 1; j < len(orbs); j++ {
			a := &orbs[i]
			b := &orbs[j]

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
					// Elastic collision (equal mass)
					a.VX -= dvn * nx
					a.VY -= dvn * ny
					b.VX += dvn * nx
					b.VY += dvn * ny
				}

				// Separate orbs to prevent overlap
				overlap := minDist - dist
				a.X -= overlap * 0.5 * nx
				a.Y -= overlap * 0.5 * ny
				b.X += overlap * 0.5 * nx
				b.Y += overlap * 0.5 * ny
			}
		}
	}
}

// AllOrbsStopped checks if all orbs have stopped moving
func AllOrbsStopped(orbs []Orb) bool {
	for _, orb := range orbs {
		speed := math.Sqrt(orb.VX*orb.VX + orb.VY*orb.VY)
		if speed > StopThreshold {
			return false
		}
	}
	return true
}

// ClampVelocity limits velocity to max speed
func ClampVelocity(vx, vy float64) (float64, float64) {
	speed := math.Sqrt(vx*vx + vy*vy)
	if speed > MaxVelocity {
		vx = vx / speed * MaxVelocity
		vy = vy / speed * MaxVelocity
	}
	return vx, vy
}
