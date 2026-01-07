import { ApiClient } from "../../infra/http/ApiClient";

export class MatchmakingService {
  constructor(private api: ApiClient) {}

  async findMatch(
    mode: "ranked" | "casual"
  ): Promise<{ roomId: string; wsUrl: string }> {
    return this.api.post("/matchmaking/find", { mode });
  }

  async cancelSearch(): Promise<void> {
    await this.api.post("/matchmaking/cancel", {});
  }
}
