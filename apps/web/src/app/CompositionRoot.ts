import { ApiClient } from "../infra/http/ApiClient";
import { ProfileService } from "../domain/services/ProfileService";
import { LeaderboardService } from "../domain/services/LeaderboardService";
import { LobbyService } from "../domain/services/LobbyService";
import { MatchmakingService } from "../domain/services/MatchmakingService";
import { GameSocket } from "../infra/ws/GameSocket";

export class CompositionRoot {
  readonly api: ApiClient;
  readonly profileService: ProfileService;
  readonly leaderboardService: LeaderboardService;
  readonly lobbyService: LobbyService;
  readonly matchmakingService: MatchmakingService;
  readonly gameSocket: GameSocket;

  constructor() {
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
    this.api = new ApiClient(apiUrl);
    this.profileService = new ProfileService(this.api);
    this.leaderboardService = new LeaderboardService(this.api);
    this.lobbyService = new LobbyService(this.api);
    this.matchmakingService = new MatchmakingService(this.api);
    this.gameSocket = new GameSocket();
  }
}

export const DI = new CompositionRoot();
