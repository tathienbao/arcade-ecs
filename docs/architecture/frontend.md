# Frontend Architecture

The frontend is built with React 19, TypeScript, and Vite, following a layered architecture pattern.

## Project Structure

```
apps/web/
├── src/
│   ├── app/              # Application configuration
│   │   ├── App.tsx       # Root component
│   │   ├── CompositionRoot.ts  # Dependency injection
│   │   └── router.tsx    # React Router configuration
│   ├── domain/           # Business logic layer
│   │   ├── models/       # Domain models
│   │   │   ├── MatchRoom.ts
│   │   │   ├── PlayerProfile.ts
│   │   │   └── RankEntry.ts
│   │   └── services/     # Domain services
│   │       ├── LobbyService.ts
│   │       ├── MatchmakingService.ts
│   │       ├── ProfileService.ts
│   │       └── LeaderboardService.ts
│   ├── infra/            # Infrastructure layer
│   │   ├── http/         # HTTP client
│   │   │   └── ApiClient.ts
│   │   ├── ws/           # WebSocket client
│   │   │   ├── GameSocket.ts
│   │   │   └── protocol.ts
│   │   └── state/        # State management
│   │       └── SimpleStore.ts
│   ├── ui/               # Presentation layer
│   │   ├── screens/      # Screen components
│   │   ├── game/         # Game UI components
│   │   ├── theme/        # Theming system
│   │   └── dev/          # Development tools
│   └── main.tsx          # Entry point
└── public/               # Static assets
```

## Architecture Layers

### 1. Domain Layer (`domain/`)

Contains business logic and domain models:

- **Models**: Pure data structures representing domain concepts
- **Services**: Business logic that operates on models

Example: `MatchRoom` model with business rules like `canJoin()` and `isFull()`.

### 2. Infrastructure Layer (`infra/`)

Handles external communication and state:

- **HTTP**: REST API client
- **WebSocket**: Real-time game communication
- **State**: Global state management (SimpleStore)

### 3. Presentation Layer (`ui/`)

React components organized by feature:

- **screens/**: Top-level screen components
- **game/**: In-game UI components (HUD, controls, canvas)
- **theme/**: Theming system with CSS variables
- **dev/**: Development tools (reference overlay)

## State Management

### SimpleStore

A lightweight state management solution:

```typescript
// Create a store
const matchStore = new SimpleStore<MatchState>(initialState);

// Subscribe to changes
matchStore.subscribe((state) => {
  // Update UI
});

// Update state
matchStore.update((prev) => ({ ...prev, score: newScore }));
```

## Routing

React Router is configured in `src/app/router.tsx`:

- `/` - Landing screen
- `/play` - Mode selection
- `/profile` - Player profile
- `/leaderboard` - Leaderboard
- `/matchmaking` - Matchmaking queue
- `/match/:matchId` - In-game match screen

## Theming

Theming system uses CSS variables with theme tokens:

- **Tokens**: Defined in `src/ui/theme/tokens.css`
- **Theme Provider**: React context for theme switching
- **Theme**: Currently "neon" theme (dark purple/black, cyan/magenta accents)

## Component Organization

### Screen Components

Top-level components for each route, handling:
- Data fetching
- State management
- Layout structure

### Game Components

In-game UI components:
- `TopMatchBar`: Score, timer, player info
- `EventFeed`: Game event notifications
- `ArenaCanvas`: Game rendering
- `BottomControls`: Player controls and abilities

### Development Tools

- `ReferenceOverlay`: UI reference image overlay for pixel-perfect matching (dev mode with `?ref=1`)

## Communication with Backend

### WebSocket

Real-time game state via `GameSocket`:
- Connects to server WebSocket endpoint
- Handles game protocol messages
- Updates game state in store

### HTTP

REST API calls via `ApiClient`:
- Profile data
- Leaderboard
- Matchmaking

## Next Steps

- [Backend Architecture](backend.md) - Server-side ECS implementation
- [Communication](communication.md) - Protocol details

