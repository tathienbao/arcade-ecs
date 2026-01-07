# Web Frontend

React + TypeScript frontend application for Arcade ECS.

## Overview

This is the frontend application built with:
- React 19
- TypeScript
- Vite
- React Router

## Quick Start

```bash
# Install dependencies (from root)
pnpm install

# Run dev server
pnpm --filter web dev
```

The application will be available at `http://localhost:5173`.

## Project Structure

```
apps/web/
├── src/
│   ├── app/          # App configuration and routing
│   ├── domain/       # Business logic and models
│   ├── infra/        # Infrastructure (HTTP, WebSocket, state)
│   └── ui/           # UI components and screens
└── public/           # Static assets
```

## Documentation

For detailed documentation, see:
- [Main Documentation](../../docs/README.md)
- [Frontend Architecture](../../docs/architecture/frontend.md)
- [Getting Started](../../docs/getting-started/development.md)

## Development

See [Development Guide](../../docs/getting-started/development.md) for detailed development workflow.

## Build

```bash
pnpm --filter web build
```

Output will be in `dist/` directory.
