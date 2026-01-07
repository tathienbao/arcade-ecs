# Backend Architecture

The backend is built with Go and uses an Entity Component System (ECS) architecture for game logic.

## Project Structure

```
server/
├── cmd/
│   └── server/
│       └── main.go       # Application entry point
├── internal/
│   ├── components/       # ECS components (data)
│   │   ├── transform.go  # Position component
│   │   ├── velocity.go   # Movement component
│   │   ├── collider.go   # Collision bounds
│   │   ├── core.go       # Game ball
│   │   ├── orb.go        # Player orbs
│   │   └── goal.go       # Scoring zones
│   ├── ecs/              # ECS core
│   │   ├── entity.go     # Entity type
│   │   └── world.go      # World and component storage
│   ├── systems/          # ECS systems (logic)
│   │   ├── physics.go    # Movement system
│   │   └── collision.go  # Collision detection
│   ├── match/            # Match management
│   ├── net/              # Network handling
│   └── protocol/         # Protocol definitions
└── go.mod                # Go dependencies
```

## Entity Component System

### Core ECS Types

#### Entity

An entity is just a unique identifier:

```go
type Entity uint32
```

#### Component

Components are data structures. Examples:

- **Transform**: Position (X, Y)
- **Velocity**: Movement (VX, VY)
- **Collider**: Collision bounds
- **Core**: Game ball properties
- **Orb**: Player orb properties
- **Goal**: Scoring zone properties

#### System

Systems contain logic that operates on entities with specific components:

```go
type System interface {
    Update(w *World, dt float32)
}
```

### World

The `World` manages entities, components, and systems:

```go
type World struct {
    nextEntity Entity
    Systems    []System
    stores     map[string]map[Entity]interface{}
}
```

#### Component Storage

Components are stored in maps keyed by component name:

```go
stores["transform"][entityID] = &Transform{X: 100, Y: 100}
stores["velocity"][entityID] = &Velocity{VX: 5, VY: 0}
```

#### Operations

- `NewEntity()`: Create a new entity
- `DestroyEntity(e)`: Remove an entity and all its components
- `AddComponent(e, name, component)`: Attach a component
- `GetComponent(e, name)`: Retrieve a component
- `GetStore(name)`: Get all components of a type
- `AddSystem(s)`: Register a system
- `Tick(dt)`: Update all systems

## Systems

### Physics System

Updates entity positions based on velocity:

```go
func (s *PhysicsSystem) Update(w *World, dt float32) {
    transforms := w.GetStore("transform")
    velocities := w.GetStore("velocity")
    
    // Update positions
    for entity, t := range transforms {
        if v, ok := velocities[entity]; ok {
            // Apply velocity to transform
        }
    }
}
```

### Collision System

Detects and handles collisions:

```go
func (s *CollisionSystem) Update(w *World, dt float32) {
    // Check collisions between entities
    // Handle collision responses
}
```

## Game Loop

The game loop runs systems every frame:

```go
const tickRate = 60 // 60 ticks per second
dt := 1.0 / tickRate

for {
    world.Tick(dt)
    // Send updated state to clients
    time.Sleep(time.Duration(dt * float32(time.Second)))
}
```

## Component Examples

### Transform

```go
type Transform struct {
    X float32
    Y float32
}
```

### Velocity

```go
type Velocity struct {
    VX float32
    VY float32
}
```

### Collider

```go
type Collider struct {
    Width  float32
    Height float32
}
```

## Adding New Components

1. Create component struct in `internal/components/`
2. Define component name constant
3. Add component to entities in game setup
4. Create or update systems to use the component

## Adding New Systems

1. Implement `System` interface
2. Register system with `world.AddSystem()`
3. System will be called every tick

## Network Integration

The server handles:
- HTTP endpoints (health check, etc.)
- WebSocket connections for game state
- Protocol serialization/deserialization

## Next Steps

- [Communication](communication.md) - Client-server protocol
- [API Documentation](../api/websocket.md) - WebSocket API

