package ecs

type System interface {
	Update(w *World, dt float32)
}

type World struct {
	nextEntity Entity
	Systems    []System

	// Component stores - sử dụng map[Entity]interface{}
	// Trong production nên dùng typed stores hoặc generics
	stores map[string]map[Entity]interface{}
}

func NewWorld() *World {
	return &World{
		nextEntity: 1,
		stores:     make(map[string]map[Entity]interface{}),
	}
}

func (w *World) NewEntity() Entity {
	e := w.nextEntity
	w.nextEntity++
	return e
}

func (w *World) DestroyEntity(e Entity) {
	for _, store := range w.stores {
		delete(store, e)
	}
}

func (w *World) AddComponent(e Entity, name string, c interface{}) {
	if w.stores[name] == nil {
		w.stores[name] = make(map[Entity]interface{})
	}
	w.stores[name][e] = c
}

func (w *World) GetComponent(e Entity, name string) (interface{}, bool) {
	if store, ok := w.stores[name]; ok {
		c, exists := store[e]
		return c, exists
	}
	return nil, false
}

func (w *World) GetStore(name string) map[Entity]interface{} {
	if w.stores[name] == nil {
		w.stores[name] = make(map[Entity]interface{})
	}
	return w.stores[name]
}

func (w *World) AddSystem(s System) {
	w.Systems = append(w.Systems, s)
}

func (w *World) Tick(dt float32) {
	for _, s := range w.Systems {
		s.Update(w, dt)
	}
}
