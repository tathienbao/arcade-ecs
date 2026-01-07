# Deployment

Build and deployment process for Arcade ECS.

## Building

### Frontend Build

Build the React application:

```bash
pnpm --filter web build
```

Output will be in `apps/web/dist/`.

### Backend Build

Build the Go server:

```bash
cd server
go build -o bin/server cmd/server/main.go
```

Binary will be in `server/bin/server`.

### Build All

Build all packages with Turbo:

```bash
pnpm build
```

## Production Builds

### Frontend

For production, ensure:
- Environment variables are set correctly
- Build optimizations are enabled (Vite handles this)
- Static assets are properly referenced

### Backend

For production Go build:

```bash
cd server
go build -ldflags="-s -w" -o bin/server cmd/server/main.go
```

Flags:
- `-s`: Omit symbol table and debug information
- `-w`: Omit DWARF symbol table

## Environment Configuration

### Frontend

Set production environment variables:

```env
VITE_API_URL=https://api.example.com
VITE_WS_URL=wss://api.example.com
```

### Backend

Configure server settings:
- Port (default: 8080)
- CORS settings
- WebSocket endpoint

## Deployment Options

### Frontend

#### Static Hosting

Deploy `apps/web/dist/` to:
- Vercel
- Netlify
- GitHub Pages
- AWS S3 + CloudFront

#### Server-Side Rendering

If SSR is added, deploy to:
- Vercel
- AWS Lambda
- Node.js server

### Backend

#### Container Deployment

Build Docker image:

```dockerfile
FROM golang:1.21-alpine AS builder
WORKDIR /app
COPY server/ .
RUN go build -o server cmd/server/main.go

FROM alpine:latest
RUN apk --no-cache add ca-certificates
WORKDIR /root/
COPY --from=builder /app/server .
CMD ["./server"]
```

Deploy to:
- Docker Hub
- AWS ECS
- Google Cloud Run
- Kubernetes

#### Binary Deployment

Deploy the binary directly to:
- Linux server
- Cloud VM (AWS EC2, GCP Compute Engine)

## Server Configuration

### Port Configuration

Set port via environment variable or config:

```bash
PORT=8080 ./server
```

### CORS

Configure CORS for frontend domain:

```go
// Allow requests from frontend domain
w.Header().Set("Access-Control-Allow-Origin", "https://frontend.example.com")
```

### WebSocket

Ensure WebSocket connections are supported:
- Reverse proxy (nginx) should support WebSocket upgrades
- Load balancer should support sticky sessions if needed

## Monitoring

### Health Checks

Use `/api/health` endpoint for:
- Load balancer health checks
- Monitoring systems
- Container orchestration

### Logging

Implement structured logging:
- Log levels (INFO, WARN, ERROR)
- Request/response logging
- Error tracking

## Security

### Frontend

- Use HTTPS in production
- Validate environment variables
- Sanitize user input

### Backend

- Validate all inputs
- Rate limiting
- Authentication/authorization
- Secure WebSocket (WSS)

## Next Steps

- [Development Guide](../getting-started/development.md) - Local development
- [Architecture Overview](../architecture/overview.md) - System architecture

