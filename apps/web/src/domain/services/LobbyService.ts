import { ApiClient } from "../../infra/http/ApiClient";
import { MatchRoom, RoomStatus } from "../models/MatchRoom";

export class LobbyService {
  constructor(private api: ApiClient) {}

  async listRooms(): Promise<MatchRoom[]> {
    const data = await this.api.get<
      Array<{
        id: string;
        mapId: string;
        stake: number;
        status: RoomStatus;
        players: string[];
      }>
    >("/rooms");
    return data.map(
      (d) => new MatchRoom(d.id, d.mapId, d.stake, d.status, d.players)
    );
  }

  async createRoom(mapId: string, stake: number): Promise<MatchRoom> {
    const data = await this.api.post<{
      id: string;
      mapId: string;
      stake: number;
      status: RoomStatus;
      players: string[];
    }>("/rooms", { mapId, stake });
    return new MatchRoom(
      data.id,
      data.mapId,
      data.stake,
      data.status,
      data.players
    );
  }
}
