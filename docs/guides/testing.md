# Testing

Testing strategy and guidelines for Arcade ECS.

## Testing Strategy

### Frontend Testing

Frontend tests should cover:
- Component rendering
- User interactions
- State management
- API integration (mocked)

### Backend Testing

Backend tests should cover:
- ECS system logic
- Component operations
- Game state updates
- Network protocol handling

## Test Structure

### Frontend Tests

Place tests alongside components or in a `__tests__` directory:

```
apps/web/src/
├── domain/
│   └── services/
│       ├── LobbyService.ts
│       └── __tests__/
│           └── LobbyService.test.ts
```

### Backend Tests

Place tests in `*_test.go` files:

```
server/internal/
├── systems/
│   ├── physics.go
│   └── physics_test.go
```

## Running Tests

### Frontend

When test framework is set up:

```bash
pnpm --filter web test
```

### Backend

```bash
cd server
go test ./...
```

Run specific test:

```bash
go test ./internal/systems -v
```

## Test Examples

### Frontend Component Test

```typescript
import { render, screen } from '@testing-library/react';
import { TopMatchBar } from '../TopMatchBar';

test('displays player names', () => {
  render(<TopMatchBar me="Player1" opp="Player2" />);
  expect(screen.getByText('Player1')).toBeInTheDocument();
  expect(screen.getByText('Player2')).toBeInTheDocument();
});
```

### Backend System Test

```go
func TestPhysicsSystem(t *testing.T) {
    world := ecs.NewWorld()
    physics := NewPhysicsSystem()
    world.AddSystem(physics)
    
    entity := world.NewEntity()
    world.AddComponent(entity, "transform", &Transform{X: 0, Y: 0})
    world.AddComponent(entity, "velocity", &Velocity{VX: 1, VY: 0})
    
    world.Tick(1.0)
    
    tComp, _ := world.GetComponent(entity, "transform")
    transform := tComp.(*Transform)
    
    if transform.X != 1.0 {
        t.Errorf("Expected X=1.0, got %f", transform.X)
    }
}
```

## Test Coverage

Aim for:
- **Critical paths**: 100% coverage
- **Business logic**: High coverage
- **UI components**: Reasonable coverage

## Integration Tests

Integration tests verify:
- Client-server communication
- End-to-end game flow
- WebSocket message handling

## Next Steps

- [Deployment Guide](deployment.md) - Build and deployment
- [Contributing Guide](contributing.md) - Contribution guidelines

