export type ShotAbility = "PUSH" | "SWAP" | "SHIELD";

export type ShotCommand = {
  dx: number;
  dy: number;
  ability: ShotAbility | null;
};

export type OrbState = {
  id: string;
  x: number;
  y: number;
};

export type MatchState = {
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
