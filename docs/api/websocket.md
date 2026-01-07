# WebSocket API

Real-time game communication via WebSocket.

## Connection

**URL**: `ws://localhost:8080/ws`

The WebSocket connection is established when a player joins a match.

## Message Types

All messages are JSON-encoded.

### Client → Server

#### Shot Command

Sent when player performs a shot action.

```json
{
  "type": "shot",
  "dx": 0.5,
  "dy": -0.8,
  "ability": "PUSH"
}
```

**Fields**:
- `dx` (number): Direction X component (-1 to 1)
- `dy` (number): Direction Y component (-1 to 1)
- `ability` (string | null): Ability to use ("PUSH", "SWAP", "SHIELD", or null)

### Server → Client

#### Match State Update

Sent periodically to keep clients synchronized.

```json
{
  "type": "matchState",
  "matchId": "match-123",
  "turnRemainingMs": 30000,
  "isMyTurn": true,
  "score": {
    "left": 2,
    "right": 1
  },
  "me": {
    "name": "Player1",
    "shieldPct": 75
  },
  "opp": {
    "name": "Player2",
    "shieldPct": 50
  },
  "myAbilities": ["PUSH", "SWAP", "SHIELD"],
  "myOrbs": [
    {
      "id": "orb-1",
      "x": 100,
      "y": 200
    }
  ],
  "oppOrbs": [
    {
      "id": "orb-2",
      "x": 300,
      "y": 400
    }
  ],
  "core": {
    "x": 400,
    "y": 300
  },
  "events": ["Combo x2!", "Ricochet!"]
}
```

**Fields**:
- `matchId` (string): Unique match identifier
- `turnRemainingMs` (number): Milliseconds remaining in current turn
- `isMyTurn` (boolean): Whether it's the client's turn
- `score` (object): Current score
  - `left` (number): Left player score
  - `right` (number): Right player score
- `me` (object): Current player info
  - `name` (string): Player name
  - `shieldPct` (number): Shield percentage (0-100)
- `opp` (object): Opponent info
  - `name` (string): Opponent name
  - `shieldPct` (number): Shield percentage (0-100)
- `myAbilities` (string[]): Available abilities
- `myOrbs` (array): Player's orbs
  - `id` (string): Orb identifier
  - `x` (number): X position
  - `y` (number): Y position
- `oppOrbs` (array): Opponent's orbs (same structure as myOrbs)
- `core` (object): Game ball position
  - `x` (number): X position
  - `y` (number): Y position
- `events` (string[]): Recent game events

## Connection Lifecycle

1. **Connect**: Client establishes WebSocket connection
2. **Authenticate**: (If required) Client sends authentication
3. **Join Match**: Client joins a match room
4. **Game Loop**: Server sends state updates, client sends commands
5. **Disconnect**: Connection closes when match ends or player leaves

## Error Handling

### Connection Errors

- Network errors should trigger reconnection logic
- Server may close connection with close code and reason

### Message Errors

- Invalid message format: Server should log and ignore
- Invalid game state: Server should handle gracefully

## Rate Limiting

To prevent abuse:
- Limit shot commands per second
- Validate input ranges (dx, dy should be normalized)

## Next Steps

- [Game Protocol](game-protocol.md) - Detailed game protocol
- [HTTP API](http.md) - REST API endpoints

