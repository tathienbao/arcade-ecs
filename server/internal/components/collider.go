package components

const ColliderName = "collider"

type ColliderType int

const (
	ColliderCircle ColliderType = iota
	ColliderRect
)

type Collider struct {
	Type   ColliderType
	Radius float32 // for circle
	Width  float32 // for rect
	Height float32 // for rect
}
