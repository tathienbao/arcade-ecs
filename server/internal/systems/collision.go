package systems

import (
	"github.com/tathienbao/arcade-ecs-server/internal/components"
	"github.com/tathienbao/arcade-ecs-server/internal/ecs"
	"math"
)

type CollisionSystem struct {
	ArenaWidth  float32
	ArenaHeight float32
}

func NewCollisionSystem(w, h float32) *CollisionSystem {
	return &CollisionSystem{ArenaWidth: w, ArenaHeight: h}
}

func (s *CollisionSystem) Update(w *ecs.World, dt float32) {
	transforms := w.GetStore(components.TransformName)
	velocities := w.GetStore(components.VelocityName)
	colliders := w.GetStore(components.ColliderName)

	// Wall collision (bounce)
	for e, ci := range colliders {
		c := ci.(*components.Collider)
		if c.Type != components.ColliderCircle {
			continue
		}
		ti, ok := transforms[e]
		if !ok {
			continue
		}
		t := ti.(*components.Transform)
		vi, ok := velocities[e]
		if !ok {
			continue
		}
		v := vi.(*components.Velocity)

		// Left/Right walls
		if t.X-c.Radius < 0 {
			t.X = c.Radius
			v.VX = -v.VX * 0.9
		} else if t.X+c.Radius > s.ArenaWidth {
			t.X = s.ArenaWidth - c.Radius
			v.VX = -v.VX * 0.9
		}

		// Top/Bottom walls
		if t.Y-c.Radius < 0 {
			t.Y = c.Radius
			v.VY = -v.VY * 0.9
		} else if t.Y+c.Radius > s.ArenaHeight {
			t.Y = s.ArenaHeight - c.Radius
			v.VY = -v.VY * 0.9
		}
	}

	// Circle-circle collision
	entities := make([]ecs.Entity, 0)
	for e := range colliders {
		entities = append(entities, e)
	}

	for i := 0; i < len(entities); i++ {
		for j := i + 1; j < len(entities); j++ {
			s.resolveCircleCollision(w, entities[i], entities[j])
		}
	}
}

func (s *CollisionSystem) resolveCircleCollision(w *ecs.World, e1, e2 ecs.Entity) {
	c1i, _ := w.GetComponent(e1, components.ColliderName)
	c2i, _ := w.GetComponent(e2, components.ColliderName)
	c1, c2 := c1i.(*components.Collider), c2i.(*components.Collider)

	if c1.Type != components.ColliderCircle || c2.Type != components.ColliderCircle {
		return
	}

	t1i, _ := w.GetComponent(e1, components.TransformName)
	t2i, _ := w.GetComponent(e2, components.TransformName)
	t1, t2 := t1i.(*components.Transform), t2i.(*components.Transform)

	dx := t2.X - t1.X
	dy := t2.Y - t1.Y
	dist := float32(math.Sqrt(float64(dx*dx + dy*dy)))
	minDist := c1.Radius + c2.Radius

	if dist < minDist && dist > 0 {
		// Normalize
		nx := dx / dist
		ny := dy / dist

		// Separate
		overlap := (minDist - dist) / 2
		t1.X -= nx * overlap
		t1.Y -= ny * overlap
		t2.X += nx * overlap
		t2.Y += ny * overlap

		// Bounce velocities
		v1i, ok1 := w.GetComponent(e1, components.VelocityName)
		v2i, ok2 := w.GetComponent(e2, components.VelocityName)
		if ok1 && ok2 {
			v1, v2 := v1i.(*components.Velocity), v2i.(*components.Velocity)
			// Simple elastic collision
			dvx := v1.VX - v2.VX
			dvy := v1.VY - v2.VY
			dot := dvx*nx + dvy*ny

			v1.VX -= dot * nx
			v1.VY -= dot * ny
			v2.VX += dot * nx
			v2.VY += dot * ny
		}
	}
}
