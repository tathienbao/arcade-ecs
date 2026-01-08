// Vector 2D
export interface Vec2 {
  x: number;
  y: number;
}

export const vec2 = {
  create: (x = 0, y = 0): Vec2 => ({ x, y }),
  add: (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y }),
  sub: (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y }),
  scale: (v: Vec2, s: number): Vec2 => ({ x: v.x * s, y: v.y * s }),
  dot: (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y,
  length: (v: Vec2): number => Math.sqrt(v.x * v.x + v.y * v.y),
  normalize: (v: Vec2): Vec2 => {
    const len = vec2.length(v);
    return len > 0 ? { x: v.x / len, y: v.y / len } : { x: 0, y: 0 };
  },
  distance: (a: Vec2, b: Vec2): number => vec2.length(vec2.sub(a, b)),
  clone: (v: Vec2): Vec2 => ({ x: v.x, y: v.y }),
};

// Body types
export type BodyType = "orb" | "core" | "hex";
export type Owner = "top" | "bottom" | null;

export interface Body {
  id: string;
  type: BodyType;
  pos: Vec2;
  vel: Vec2;
  radius: number;
  mass: number;
  restitution: number;
  owner: Owner;
  isDynamic: boolean;
  // For hex obstacles - vertices in local coords
  vertices?: Vec2[];
}

// Game phase
export type GamePhase = "AIM" | "RESOLVE" | "RESET" | "MATCH_END";

// Game event
export interface GameEvent {
  id: string;
  text: string;
  timestamp: number;
}

// Full game state
export interface GameState {
  phase: GamePhase;
  currentTurn: Owner;
  turnTimeRemaining: number; // ms
  score: { top: number; bottom: number };
  bodies: Body[];
  events: GameEvent[];
  selectedOrbId: string | null;
  aimLine: { start: Vec2; end: Vec2 } | null;
  winner: Owner;
  // Tracking for events
  coreWallBounces: number;
  coreHexHits: number;
  settleFrameCount: number;
}

// Shot input
export interface ShotInput {
  orbId: string;
  direction: Vec2;
  power: number; // 0-1
}

// Config constants
export const CONFIG = {
  // Tick rate
  TICK_HZ: 60,
  get DT() { return 1 / this.TICK_HZ; },

  // Match rules
  GOALS_TO_WIN: 3,
  TURN_TIME_MS: 8000,

  // Body sizes (normalized 0-1)
  CORE_RADIUS: 0.035,
  ORB_RADIUS: 0.028,
  HEX_CIRCUM_RADIUS: 0.055,

  // Physics
  LINEAR_DAMPING: 2.2,
  STOP_THRESHOLD: 0.03,
  SETTLE_FRAMES: 10,
  WALL_RESTITUTION: 0.92,
  CC_RESTITUTION: 0.95,
  HEX_RESTITUTION: 0.88,
  MASS_ORB: 1.0,
  MASS_CORE: 0.8,

  // Shooting
  MAX_DRAG: 0.20,
  MIN_SPEED: 0.4,
  MAX_SPEED: 2.0, // Match backend MaxVelocity
  SELECT_RADIUS: 0.06,

  // Goal zones
  GOAL_WIDTH: 0.55,
  GOAL_HEIGHT: 0.08,
  GOAL_TOP_Y: 0.06,
  GOAL_BOTTOM_Y: 0.94,
};
