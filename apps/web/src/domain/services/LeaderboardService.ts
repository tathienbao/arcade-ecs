import { ApiClient } from "../../infra/http/ApiClient";
import { RankEntry } from "../models/RankEntry";

export class LeaderboardService {
  constructor(private api: ApiClient) {}

  async getTopPlayers(limit = 50): Promise<RankEntry[]> {
    const data = await this.api.get<
      Array<{
        rank: number;
        playerId: string;
        displayName: string;
        elo: number;
        wins: number;
      }>
    >(`/leaderboard?limit=${limit}`);
    return data.map(
      (d) => new RankEntry(d.rank, d.playerId, d.displayName, d.elo, d.wins)
    );
  }
}
