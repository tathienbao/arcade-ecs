# Arcade ECS

A 1v1 arena arcade game built with Entity Component System (ECS) architecture, featuring React/TypeScript frontend and Go backend.

## Overview

Arcade ECS is a casual 1v1 arena game (Ricochet-style) built with:

- **Frontend**: React + TypeScript + Vite
- **Backend**: Go with ECS architecture
- **Communication**: WebSocket for real-time gameplay
- **Monorepo**: Managed with pnpm workspace and Turbo

## Quick Start

### Requirements

- Node.js 18+ and pnpm 10.27.0+
- Go 1.21+

### Installation

```bash
# Install dependencies
pnpm install

# Run frontend dev server
pnpm --filter web dev

# Run backend server (in server directory)
cd server
go run cmd/server/main.go
```

Frontend runs at `http://localhost:5173` (or another port if 5173 is in use).
Backend runs at `http://localhost:8080`.

## Project Structure

```
arcade-ecs/
├── apps/
│   └── web/          # Frontend React application
├── server/           # Backend Go server with ECS
├── docs/             # Project documentation
└── turbo.json        # Turbo configuration
```

## Documentation

See [docs/README.md](docs/README.md) for the complete documentation index:

- [Getting Started](docs/getting-started/) - Installation and setup guides
- [Architecture](docs/architecture/) - System architecture
- [API Documentation](docs/api/) - WebSocket and HTTP API
- [Guides](docs/guides/) - Development, testing, and deployment guides

## Features

- 🎮 1v1 arena game with Ricochet-style gameplay
- ⚡ Real-time multiplayer via WebSocket
- 🎨 Mobile-first UI with neon/cyberpunk theme
- 🏗️ ECS architecture for game logic
- 📦 Monorepo with Turbo for build optimization

## Development

See [docs/getting-started/development.md](docs/getting-started/development.md) for detailed development workflow.

## License

ISC
