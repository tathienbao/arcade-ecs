# Architecture Overview

This document provides a high-level overview of the Arcade ECS architecture.

## System Architecture

Arcade ECS follows a client-server architecture with a monorepo structure:

```
┌─────────────┐         WebSocket          ┌─────────────┐
│   Client    │ ◄─────────────────────────► │   Server    │
│  (React)    │                              │    (Go)     │
└─────────────┘                              └─────────────┘
```

### Client (Frontend)

- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite
- **State Management**: Custom SimpleStore
- **Communication**: WebSocket for real-time game state
- **Architecture**: Layered architecture (domain, infra, ui)

### Server (Backend)

- **Language**: Go 1.21+
- **Architecture**: Entity Component System (ECS)
- **Communication**: HTTP for health checks, WebSocket for game
- **Game Logic**: Component-based with Systems for updates

## Entity Component System (ECS)

The backend uses an ECS architecture for game logic:

### Core Concepts

- **Entity**: A unique identifier (just an ID)
- **Component**: Data containers (Transform, Velocity, Collider, etc.)
- **System**: Logic that operates on entities with specific components

### ECS Flow

```
World
├── Entities (IDs)
├── Components (Data)
│   ├── Transform (position)
│   ├── Velocity (movement)
│   ├── Collider (collision bounds)
│   ├── Core (game ball)
│   ├── Orb (player orbs)
│   └── Goal (scoring zones)
└── Systems (Logic)
    ├── Physics (movement)
    └── Collision (collision detection)
```

### How It Works

1. **Create Entity**: `world.NewEntity()` returns a new entity ID
2. **Add Components**: Attach data components to entities
3. **Systems Update**: Each system processes entities with required components
4. **Game Loop**: Systems run every frame/tick

Example:

```go
// Create a ball entity
ball := world.NewEntity()

// Add position component
world.AddComponent(ball, "transform", &Transform{X: 100, Y: 100})

// Add velocity component
world.AddComponent(ball, "velocity", &Velocity{VX: 5, VY: 0})

// Physics system will update position based on velocity
```

## Monorepo Structure

The project uses pnpm workspaces and Turbo for monorepo management:

- **Root**: Workspace configuration, shared tooling
- **apps/web**: Frontend React application
- **server**: Backend Go server
- **docs**: Project documentation

## Data Flow

### Game State Sync

1. Client sends input via WebSocket
2. Server processes input in game loop
3. Server updates ECS world
4. Server sends game state to clients
5. Client renders updated state

### Component Communication

- **Frontend**: Domain services handle business logic, UI is thin
- **Backend**: Systems communicate through shared components in the ECS world

## Next Steps

- [Frontend Architecture](frontend.md) - Detailed frontend structure
- [Backend Architecture](backend.md) - Detailed backend ECS implementation
- [Communication](communication.md) - Client-server protocol

