# Contributing

Guidelines for contributing to Arcade ECS.

## Getting Started

1. Fork the repository
2. Clone your fork
3. Install dependencies: `pnpm install`
4. Create a branch for your changes
5. Make your changes
6. Test your changes
7. Submit a pull request

## Code Style

### TypeScript/JavaScript

- Use TypeScript for type safety
- Follow existing code style
- Use meaningful variable and function names
- Add comments for complex logic

### Go

- Follow Go conventions
- Use `gofmt` for formatting
- Add comments for exported functions
- Keep functions focused and small

## Commit Messages

Use clear, descriptive commit messages:

```
feat: Add collision detection system
fix: Resolve WebSocket reconnection issue
docs: Update installation guide
refactor: Simplify state management
```

## Pull Request Process

1. **Update Documentation**: Update docs if you change functionality
2. **Add Tests**: Add tests for new features (when test framework is set up)
3. **Check Linting**: Ensure code passes linting
4. **Describe Changes**: Clearly describe what your PR does

## Development Workflow

1. Create a feature branch from `main`
2. Make incremental commits
3. Keep PRs focused on a single feature/fix
4. Request review when ready

## Code Organization

### Frontend

- Keep components small and focused
- Use domain services for business logic
- Keep UI components in `ui/` directory
- Place domain models in `domain/models/`

### Backend

- Add new components in `internal/components/`
- Add new systems in `internal/systems/`
- Keep ECS core in `internal/ecs/`

## Testing

When tests are set up:
- Write tests for new features
- Ensure existing tests pass
- Aim for good test coverage

## Questions?

If you have questions, open an issue for discussion.

## Next Steps

- [Testing Guide](testing.md) - Testing guidelines
- [Development Guide](../getting-started/development.md) - Development workflow

