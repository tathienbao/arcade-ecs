import { ApiClient } from "../../infra/http/ApiClient";
import { PlayerProfile } from "../models/PlayerProfile";

export class ProfileService {
  constructor(private api: ApiClient) {}

  async getMyProfile(): Promise<PlayerProfile> {
    const data = await this.api.get<{
      id: string;
      displayName: string;
      level: number;
      xp: number;
      coins: number;
    }>("/profile/me");
    return new PlayerProfile(
      data.id,
      data.displayName,
      data.level,
      data.xp,
      data.coins
    );
  }

  async updateDisplayName(name: string): Promise<void> {
    await this.api.post("/profile/me/name", { displayName: name });
  }
}
