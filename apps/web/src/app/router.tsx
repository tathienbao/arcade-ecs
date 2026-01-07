import { createBrowserRouter } from "react-router-dom";
import { LandingScreen } from "../ui/screens/LandingScreen";
import { ModeSelectScreen } from "../ui/screens/ModeSelectScreen";
import { ProfileScreen } from "../ui/screens/ProfileScreen";
import { LeaderboardScreen } from "../ui/screens/LeaderboardScreen";
import { MatchmakingScreen } from "../ui/screens/MatchmakingScreen";
import { WasmInMatchScreen } from "../ui/game/WasmInMatchScreen";
import { MultiplayerScreen } from "../ui/game/MultiplayerScreen";

export const router = createBrowserRouter([
  { path: "/", element: <LandingScreen /> },
  { path: "/play", element: <ModeSelectScreen /> },
  { path: "/profile", element: <ProfileScreen /> },
  { path: "/leaderboard", element: <LeaderboardScreen /> },
  { path: "/matchmaking", element: <MatchmakingScreen /> },
  { path: "/match", element: <WasmInMatchScreen /> },
  { path: "/multiplayer", element: <MultiplayerScreen /> },
]);
