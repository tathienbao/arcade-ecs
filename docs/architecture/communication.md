# Communication Architecture

This document describes how the client and server communicate.

## Overview

The system uses two communication channels:

1. **HTTP**: For REST API endpoints (health checks, etc.)
2. **WebSocket**: For real-time game state synchronization

## HTTP API

### Health Check

**Endpoint**: `GET /api/health`

**Response**:
```json
{
  "status": "ok"
}
```

Used for server health monitoring.

## WebSocket Protocol

The WebSocket connection is used for real-time game communication.

### Connection

**URL**: `ws://localhost:8080/ws` (or appropriate server URL)

### Message Format

Messages are JSON-encoded. The protocol defines message types for:

- Game state updates
- Player input (shot commands)
- Match events

### Client to Server

#### Shot Command

```typescript
type ShotCommand = {
  dx: number;        // Direction X
  dy: number;        // Direction Y
  ability: ShotAbility | null;  // "PUSH" | "SWAP" | "SHIELD" | null
};
```

### Server to Client

#### Match State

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

#### Orb State

```typescript
type OrbState = {
  id: string;
  x: number;
  y: number;
};
```

## Communication Flow

### Game State Sync

```
Client                          Server
  │                               │
  │─── WebSocket Connect ────────>│
  │                               │
  │<── Match State Update ────────│
  │                               │
  │─── Shot Command ─────────────>│
  │                               │
  │                               │─── Process in ECS ────┐
  │                               │                       │
  │                               │<── Update World ──────┘
  │                               │
  │<── Updated Match State ───────│
  │                               │
```

### Steps

1. **Client connects** via WebSocket
2. **Server sends initial state** when match starts
3. **Client sends input** (shot commands) when player acts
4. **Server processes** input in game loop (ECS systems)
5. **Server broadcasts** updated state to all clients
6. **Client renders** updated state

## Game Protocol Details

### Shot Abilities

- **PUSH**: Push ability
- **SWAP**: Swap positions
- **SHIELD**: Shield ability

### Game Events

Events are strings sent in the `events` array:
- "Combo x2!"
- "Ricochet!"
- "+1 điểm"

## Implementation

### Client Side

The `GameSocket` class in `apps/web/src/infra/ws/GameSocket.ts` handles:
- WebSocket connection management
- Message serialization/deserialization
- State updates to store

### Server Side

The server handles:
- WebSocket connection acceptance
- Message parsing
- Game state updates via ECS
- Broadcasting to clients

## Error Handling

- Connection errors should be handled gracefully
- Reconnection logic may be implemented
- Invalid messages should be logged and ignored

## Next Steps

- [WebSocket API](../api/websocket.md) - Detailed WebSocket protocol
- [Game Protocol](../api/game-protocol.md) - Game-specific protocol details

