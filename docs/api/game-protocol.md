# Game Protocol

Detailed game protocol and state management.

## Game State

The game state represents the current state of a match.

### Match State Structure

```typescript
type MatchState = {
  matchId: string;
  turnRemainingMs: number;
  isMyTurn: boolean;
  score: { left: number; right: number };
  me: { name: string; shieldPct: number };
  opp: { name: string; shieldPct: number };
  myAbilities: ShotAbility[];
  myOrbs: OrbState[];
  oppOrbs: OrbState[];
  core: { x: number; y: number };
  events: string[];
};
```

### Components

#### Match ID

Unique identifier for the match session.

#### Turn System

- `turnRemainingMs`: Time remaining in current turn (milliseconds)
- `isMyTurn`: Whether it's the current player's turn

#### Score

- `left`: Left player's score
- `right`: Right player's score

#### Player Info

Each player has:
- `name`: Display name
- `shieldPct`: Shield percentage (0-100)

#### Abilities

Available abilities for the current player:
- `"PUSH"`: Push ability
- `"SWAP"`: Swap positions
- `"SHIELD"`: Shield ability

#### Orbs

Player-controlled orbs:

```typescript
type OrbState = {
  id: string;
  x: number;
  y: number;
};
```

#### Core

The game ball:

```typescript
{
  x: number;
  y: number;
}
```

#### Events

Array of recent game events (strings):
- "Combo x2!"
- "Ricochet!"
- "+1 điểm"

## Shot Command

Player input for shooting:

```typescript
type ShotCommand = {
  dx: number;                    // Direction X (-1 to 1)
  dy: number;                    // Direction Y (-1 to 1)
  ability: ShotAbility | null;  // Optional ability
};
```

### Direction

- `dx`, `dy` should be normalized (vector length ≤ 1)
- Represents the direction of the shot

### Abilities

- `"PUSH"`: Apply push effect
- `"SWAP"`: Swap positions
- `"SHIELD"`: Activate shield
- `null`: No ability, just shoot

## Game Flow

1. **Match Start**: Server initializes game state
2. **Turn Start**: Player's turn begins, timer starts
3. **Player Action**: Player sends shot command
4. **Server Processing**: Server processes in ECS systems
5. **State Update**: Server broadcasts updated state
6. **Turn End**: Turn timer expires or action completes
7. **Next Turn**: Opponent's turn begins
8. **Match End**: Score limit reached or time expires

## State Synchronization

### Update Frequency

Server sends state updates:
- On state changes (after processing commands)
- Periodically (e.g., every frame at 60 FPS)

### Client Prediction

Clients may implement prediction for smoother gameplay:
- Predict movement locally
- Reconcile with server state when received

## Protocol Versioning

Protocol versioning may be added in the future:
- Include version in messages
- Handle version mismatches gracefully

## Next Steps

- [WebSocket API](websocket.md) - WebSocket message format
- [Backend Architecture](../architecture/backend.md) - ECS implementation

