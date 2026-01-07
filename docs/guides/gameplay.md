# Ricochet Rivals — Gameplay Spec (Implementation-Ready)

This document defines the full match gameplay loop for a 1v1 turn-based physics duel where players **drag to shoot** their orbs to push a glowing **Core** into the opponent’s **Goal**. The simulation is **server-authoritative** and runs at a **fixed tick** for stability (recommended 60 Hz). [web:197]

---

## Core Concept

- 1v1, portrait arena.
- Each player controls **3 Orbs** (pucks).
- A single **Core** is the scoring object.
- Players take turns: **aim → drag → release → physics resolves → next turn**.
- Score by pushing the Core into the opponent’s Goal.

---

## Match Rules

### Win Condition

- Default: First to **3 goals** wins (configurable: 1 / 3 / 5).

### Sides

- **Top** player defends the **Top Goal** and attacks the Bottom Goal.
- **Bottom** player defends the **Bottom Goal** and attacks the Top Goal.

### Serve / Turn After Goal

- After a goal, **the conceded side takes the next turn** (comeback-friendly).

### Turn Timer (Shot Clock)

- Each turn has a strict timer: `turnTimeSec = 8` (configurable).
- On timeout, recommended behavior:
  - Option A (simple): **forfeit the shot** (no impulse applied), end turn.
  - Option B (more punishing): apply a minimal auto-shot toward last aim direction.
- A shot clock is a common way to prevent stalling and keep matches short. [web:185]

---

## Arena Geometry (Normalized Coordinates)

Use normalized coordinates in the arena:

- `x ∈ [0, 1]`, `y ∈ [0, 1]`
- Center is `(0.5, 0.5)`.

This allows the renderer to scale to any device while keeping simulation consistent.

### Walls

- Arena bounds are the rectangle `[0,0]..[1,1]`.
- Bodies bounce off walls with restitution (see Physics).

### Goal Zones (Rectangles)

Goal zones are invisible scoring regions near the top/bottom edges.

- **Top Goal Zone**:
  - center `(0.5, 0.06)`
  - size `goalWidth = 0.55`, `goalHeight = 0.08`
- **Bottom Goal Zone**:
  - center `(0.5, 0.94)`
  - size `goalWidth = 0.55`, `goalHeight = 0.08`

Rule: **Only the Core** triggers scoring when it enters a goal zone.

---

## Entities & Components (Backend ECS)

### Entities

- `E_Core` (1)
- `E_Orb` (6: 3 top + 3 bottom)
- `E_HexObstacle` (7 recommended: two clusters of 3 + one single)
- (Optional) `E_GoalZoneTop`, `E_GoalZoneBottom` (2, for clarity)

### Components

- `Transform {x, y}`
- `Velocity {vx, vy}`
- `CircleCollider {radius}`
- `PolygonCollider {points[]}` for hex obstacles
- `Body {mass, restitution, damping, dynamic}` (dynamic=false for obstacles)
- `Owner {playerId}` for orbs
- `CoreTag` for the core
- `GoalZone {side}` for goal detection
- `TurnState {currentPlayerId, phase, remainingMs}`
- `MatchScore {top, bottom}`
- `EventLog {events[]}` (turn-scoped; sent to client each snapshot)

### Systems (Recommended Order Per Tick)

1. `InputSystem` (apply shot at the start of a turn)
2. `PhysicsIntegrateSystem`
3. `CollisionSystem` (circle-wall, circle-circle, circle-polygon)
4. `GoalDetectSystem`
5. `SettleDetectSystem` (are all bodies stopped?)
6. `TurnAdvanceSystem`
7. `SnapshotSystem` (broadcast to clients)

This order keeps deterministic behavior and avoids “double-counting” events.

---

## Initial Spawn (Start of Match)

### Body Radii

- `coreRadius = 0.035`
- `orbRadius = 0.028`

### Core

- Position: `(0.5, 0.5)`
- Velocity: `(0, 0)`

### Bottom Orbs (Arc)

- Orb1: `(0.44, 0.78)`
- Orb2: `(0.50, 0.80)` (slightly lower to form an arc; adjust if needed)
- Orb3: `(0.56, 0.78)`
- Velocity: `(0, 0)`

### Top Orbs (Mirrored Arc)

- Orb1: `(0.44, 0.22)`
- Orb2: `(0.50, 0.20)`
- Orb3: `(0.56, 0.22)`
- Velocity: `(0, 0)`

---

## Hex Obstacles (Static)

Obstacles are cyan-outlined hex shapes in the UI; in gameplay they are static colliders.

### Placement (Approximate, normalized)

- Upper-left cluster (3 hex):
  - `(0.30, 0.32)`, `(0.36, 0.30)`, `(0.33, 0.38)`
- Lower-left cluster (3 hex):
  - `(0.34, 0.66)`, `(0.40, 0.64)`, `(0.37, 0.72)`
- Single mid-right:
  - `(0.70, 0.48)`

### Size

- `hexCircumRadius = 0.055` (center-to-vertex distance)

### Collision Behavior

- Treated as immovable polygon colliders.
- Restitution same as walls or slightly lower to reduce chaos:
  - `hexRestitution = 0.88`

---

## Turn Flow (Client + Server)

### Phases

- `AIM`: current player can select an orb and aim.
- `RESOLVE`: physics running; no inputs accepted.
- `RESET`: short internal phase used only when a goal occurs.

### Input Rules

- Only accept input if:
  - `phase == AIM`
  - `playerId == currentTurnPlayerId`
  - All dynamic bodies are settled (speed below threshold)
- Server validates and applies the shot once per turn.

### Orb Selection

- On pointer down, select the **nearest** owned orb within:
  - `selectRadius = 0.06`
- If none, do nothing.

### Drag-to-Shoot Mapping

Let:

- `start` = pointer position in arena coords
- `current` = pointer position in arena coords
- `d = start - current` (drag backwards to shoot forward)

Clamp:

- `maxDrag = 0.20`
- `dragLen = clamp(|d|, 0, maxDrag)`
- `dir = normalize(d)` (if `dragLen == 0`, no shot)

Power:

- `power = dragLen / maxDrag` in `[0, 1]`

Speed mapping:

- `minSpeed = 0.6`
- `maxSpeed = 2.4`
- `shotSpeed = minSpeed + power * (maxSpeed - minSpeed)`

Apply:

- `orb.velocity = dir * shotSpeed`

Client visuals:

- Dotted aim line in direction `dir`, length proportional to `power`.
- Arrow at the end to represent force.

---

## Physics Simulation (Server-Authoritative)

Use a fixed timestep physics update to prevent instability and non-determinism. [web:197]

### Tick Rate

- Recommended: `tickHz = 60`
- `dt = 1.0 / tickHz`

### Integrator

Semi-implicit Euler:

- `v = v + a*dt` (a=0 here)
- `p = p + v*dt`

### Damping (Friction)

- `linearDamping = 2.2`
- Apply each tick:
  - `v *= (1 - linearDamping * dt)`
- Stop threshold:
  - if `|v| < stopThreshold = 0.03` then `v = 0`

### Restitution

- Wall restitution: `wallRestitution = 0.92`
- Circle-circle restitution: `ccRestitution = 0.95`
- Hex restitution: `hexRestitution = 0.88`

### Mass

- `massOrb = 1.0`
- `massCore = 0.8` (Core slightly lighter for more highlight moments)

### Collision Types

1. **Circle–Wall**

   - Reflect velocity about wall normal.
   - Clamp position so the circle is inside bounds.

2. **Circle–Circle**

   - Resolve overlap with positional correction.
   - Apply impulse exchange (elastic collision with mass + restitution).

3. **Circle–Polygon (Hex)**
   - Find closest point on polygon edges to circle center.
   - If penetration, push out along normal and reflect velocity.

---

## Turn Resolution & Settle Detection

The RESOLVE phase ends when all dynamic bodies are at rest.

### Dynamic bodies considered

- 6 orbs + 1 core.

### Settled rule

- A body is “stopped” when `speed == 0` after thresholding.
- End resolve after `settleFrames = 10` consecutive ticks where ALL bodies are stopped.
- Then:
  - `phase = AIM`
  - swap `currentTurnPlayerId`

This prevents premature turn ending from tiny jitter.

---

## Scoring & Reset

### Goal Detection

Every tick after collisions:

- If Core center is inside Top Goal Zone → **Bottom scores +1**
- If Core center is inside Bottom Goal Zone → **Top scores +1**

### On Goal

- Emit events:
  - `"GOAL"`
  - `"+1 điểm"`
  - (optionally) `"Ricochet!"` / `"Combo x2!"` if conditions met
- Reset all bodies to spawn positions.
- Set next turn to conceded side.
- `phase = AIM`

---

## Turn Events (Event Feed)

Event feed is a small list of strings sent with snapshots.

### Recommended Event Triggers

During a single turn, track Core interactions:

- `coreWallBounces` increments when Core hits walls.
- `coreHexHits` increments when Core hits any hex.

On goal:

- If `coreWallBounces >= 2` → add `"Ricochet!"`
- If `(coreWallBounces + coreHexHits) >= 4` → add `"Combo x2!"`

Also always add:

- `"+1 điểm"` on goal.

The UI will display the most recent ~3–5 events.

---

## Networking Contract (High Level)

### Client → Server

- `JoinMatch {mode}`
- `Shot {matchId, orbId, dx, dy, clientTime}` (or normalized `dir,power`)
- `Emote {text}` (optional)
- `Surrender` (optional)

### Server → Client

- `MatchStateSnapshot` at fixed snapshot rate (e.g., 20 Hz):
  - turn player id
  - remaining turn ms
  - score
  - positions/velocities for orbs + core
  - events list
  - phase

Note: snapshot rate can be lower than physics tick; physics remains 60 Hz internally. [web:193]

---

## Minimal Client UX Requirements (From Reference UI)

- Arena centered with subtle neon border.
- Top and bottom goal labels: `"Cổng điểm"` + cyan line.
- Bottom bar shows `"Kéo để bắn"`.
- Aim line appears only while dragging.

---

## Tuning Defaults (Suggested)

- `turnTimeSec = 8`
- `goalsToWin = 3`
- `maxDrag = 0.20`
- `minSpeed = 0.6`, `maxSpeed = 2.4`
- `linearDamping = 2.2`
- `stopThreshold = 0.03`
- `settleFrames = 10`
- `wallRestitution = 0.92`
- `ccRestitution = 0.95`
- `hexRestitution = 0.88`

---

## Non-Goals (For v1)

- No powerups/skills.
- No orbital spin/english.
- No items, cosmetics, monetization.
- No complex matchmaking; just basic 1v1.

---

## Acceptance Tests (Implementation Checklist)

1. A match starts with correct spawn positions.
2. Player can only shoot on their turn and only once.
3. After releasing, physics runs until everything stops, then turn swaps.
4. Core entering goal zone increments score and resets the arena.
5. First to goalsToWin ends match with winner.
6. Event feed shows goal and ricochet/combo messages when triggered.
7. Turn timer forces action or forfeits if time expires.
