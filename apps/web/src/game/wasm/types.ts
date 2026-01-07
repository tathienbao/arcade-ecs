// WASM Game Engine Types

export type AIDifficulty = "easy" | "medium" | "hard";

export interface Orb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: "top" | "bottom" | "neutral";
  isCore: boolean;
  radius: number;
}

export interface GameState {
  orbs: Orb[];
  score: { top: number; bottom: number };
  currentTurn: "top" | "bottom";
  phase: "AIM" | "RESOLVE" | "MATCH_END";
  turnTimeRemaining: number;
  winner?: string;
}

export interface GameEvent {
  type: string;
  message: string;
}
