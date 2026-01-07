# Setup

Configure your development environment for Arcade ECS.

## Environment Variables

### Frontend

The frontend application may require environment variables. Create a `.env` file in `apps/web/` if needed:

```env
VITE_API_URL=http://localhost:8080
VITE_WS_URL=ws://localhost:8080
```

### Backend

The backend server configuration is currently in code. Environment variables can be added as needed in `server/cmd/server/main.go`.

## IDE Setup

### VS Code / Cursor

Recommended extensions:
- **Go**: Official Go extension for Go development
- **ESLint**: For TypeScript/JavaScript linting
- **Prettier**: For code formatting (optional)

### Go Tools

Install Go tools for better IDE support:

```bash
go install golang.org/x/tools/gopls@latest
```

## Project Structure

Familiarize yourself with the project structure:

```
arcade-ecs/
├── apps/
│   └── web/              # Frontend React app
│       ├── src/
│       │   ├── app/      # App configuration and routing
│       │   ├── domain/   # Domain models and services
│       │   ├── infra/    # Infrastructure (HTTP, WebSocket, state)
│       │   └── ui/       # UI components and screens
│       └── public/       # Static assets
├── server/                # Backend Go server
│   ├── cmd/
│   │   └── server/       # Main entry point
│   └── internal/
│       ├── components/   # ECS components
│       ├── ecs/         # ECS core (World, Entity)
│       ├── systems/     # ECS systems
│       └── protocol/    # Protocol definitions
└── docs/                 # Documentation
```

## Next Steps

- [Development](development.md) - Run the project and start developing

