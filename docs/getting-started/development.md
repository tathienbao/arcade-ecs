# Development

Learn how to run and develop the Arcade ECS project.

## Running the Project

### Start Frontend

From the project root:

```bash
pnpm --filter web dev
```

Or from `apps/web/`:

```bash
cd apps/web
pnpm dev
```

The frontend will be available at `http://localhost:5173` (or another port if 5173 is in use).

### Start Backend

From the `server/` directory:

```bash
cd server
go run cmd/server/main.go
```

The backend will start on `http://localhost:8080`.

### Run Both

You can run both in separate terminals, or use a process manager like `concurrently`:

```bash
# Install concurrently (if not already installed)
pnpm add -D -w concurrently

# Add to root package.json scripts:
# "dev": "concurrently \"pnpm --filter web dev\" \"cd server && go run cmd/server/main.go\""
```

## Development Workflow

### Frontend Development

1. Make changes to React components in `apps/web/src/`
2. Hot Module Replacement (HMR) will automatically reload changes
3. Check the browser console for errors

### Backend Development

1. Make changes to Go files in `server/`
2. Restart the server to see changes:
   ```bash
   # Stop the server (Ctrl+C) and restart
   go run cmd/server/main.go
   ```

### Code Quality

#### Linting

```bash
# Lint frontend code
pnpm --filter web lint
```

#### Type Checking

TypeScript type checking happens automatically during build. To check manually:

```bash
cd apps/web
pnpm tsc --noEmit
```

## Building

### Build Frontend

```bash
pnpm --filter web build
```

Output will be in `apps/web/dist/`.

### Build Backend

```bash
cd server
go build -o bin/server cmd/server/main.go
```

Binary will be in `server/bin/server`.

### Build All (with Turbo)

```bash
pnpm build
```

This uses Turbo to build all packages in the correct order.

## Testing

See [Testing Guide](../guides/testing.md) for detailed testing information.

## Debugging

### Frontend

- Use browser DevTools
- React DevTools extension for component inspection
- Reference overlay mode: Add `?ref=1` to URL for UI reference overlay

### Backend

- Use Go's built-in debugging or Delve debugger
- Check server logs in the terminal

## Next Steps

- [Architecture Overview](../architecture/overview.md) - Understand the system architecture
- [Contributing](../guides/contributing.md) - Learn how to contribute

