package systems

import (
	"github.com/tathienbao/arcade-ecs-server/internal/components"
	"github.com/tathienbao/arcade-ecs-server/internal/ecs"
)

type PhysicsSystem struct {
	Friction float32
}

func NewPhysicsSystem() *PhysicsSystem {
	return &PhysicsSystem{Friction: 0.98}
}

func (s *PhysicsSystem) Update(w *ecs.World, dt float32) {
	transforms := w.GetStore(components.TransformName)
	velocities := w.GetStore(components.VelocityName)

	for e, vi := range velocities {
		v := vi.(*components.Velocity)
		if ti, ok := transforms[e]; ok {
			t := ti.(*components.Transform)
			t.X += v.VX * dt
			t.Y += v.VY * dt

			// Apply friction
			v.VX *= s.Friction
			v.VY *= s.Friction

			// Stop if very slow
			if v.VX*v.VX+v.VY*v.VY < 0.01 {
				v.VX = 0
				v.VY = 0
			}
		}
	}
}
