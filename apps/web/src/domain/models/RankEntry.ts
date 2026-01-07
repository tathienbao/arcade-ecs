export class RankEntry {
  constructor(
    public readonly rank: number,
    public readonly playerId: string,
    public readonly displayName: string,
    public readonly elo: number,
    public readonly wins: number
  ) {}

  get winRate(): string {
    return this.wins > 0 ? `${this.wins}W` : "0W";
  }
}
