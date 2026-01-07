export type RoomStatus = "waiting" | "ready" | "playing" | "finished";

export class MatchRoom {
  constructor(
    public readonly id: string,
    public readonly mapId: string,
    public readonly stake: number,
    public status: RoomStatus,
    public players: string[]
  ) {}

  isFull(): boolean {
    return this.players.length >= 2;
  }

  canJoin(): boolean {
    return this.status === "waiting" && !this.isFull();
  }
}
