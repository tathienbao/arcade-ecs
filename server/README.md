# Server Backend

Go backend server with Entity Component System (ECS) architecture for Arcade ECS.

## Overview

This is the backend server built with:
- Go 1.21+
- ECS architecture for game logic
- HTTP and WebSocket support

## Quick Start

```bash
# Run server
go run cmd/server/main.go
```

The server will start on `http://localhost:8080`.

## Project Structure

```
server/
├── cmd/
│   └── server/       # Application entry point
└── internal/
    ├── components/   # ECS components
    ├── ecs/         # ECS core
    ├── systems/     # ECS systems
    └── protocol/    # Protocol definitions
```

## Documentation

For detailed documentation, see:
- [Main Documentation](../docs/README.md)
- [Backend Architecture](../docs/architecture/backend.md)
- [Getting Started](../docs/getting-started/development.md)

## Development

See [Development Guide](../docs/getting-started/development.md) for detailed development workflow.

## Build

```bash
go build -o bin/server cmd/server/main.go
```

Binary will be in `bin/server`.

