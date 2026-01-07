// Multiplayer protocol types

export interface Vec2 {
  x: number;
  y: number;
}

export interface OrbState {
  id: number;
  position: Vec2;
  velocity: Vec2;
  owner: "top" | "bottom" | "neutral";
  isCore: boolean;
  radius: number;
}

export interface GameStatePayload {
  orbs: OrbState[];
  score: { top: number; bottom: number };
  currentTurn: "top" | "bottom";
  phase: "AIM" | "RESOLVE" | "MATCH_END";
  turnTimeRemaining: number;
}

export interface QueueStatusPayload {
  position: number;
  playersInQueue: number;
}

export interface MatchFoundPayload {
  matchId: string;
  opponentName: string;
  playerSide: "top" | "bottom";
}

export interface MatchEndPayload {
  winner: "top" | "bottom";
  finalScore: { top: number; bottom: number };
  reason: "score" | "disconnect" | "timeout";
}

export interface ShootResultPayload {
  success: boolean;
  message?: string;
}

export interface ErrorPayload {
  code: string;
  message: string;
}

export interface ServerMessage {
  type: string;
  payload?: unknown;
}
