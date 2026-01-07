import { createBrowserRouter } from "react-router-dom";
import { LandingScreen } from "../ui/screens/LandingScreen";
import { ModeSelectScreen } from "../ui/screens/ModeSelectScreen";
import { ProfileScreen } from "../ui/screens/ProfileScreen";
import { LeaderboardScreen } from "../ui/screens/LeaderboardScreen";
import { MatchmakingScreen } from "../ui/screens/MatchmakingScreen";
import { InMatchScreen } from "../ui/game/InMatchScreen";

export const router = createBrowserRouter([
  { path: "/", element: <LandingScreen /> },
  { path: "/play", element: <ModeSelectScreen /> },
  { path: "/profile", element: <ProfileScreen /> },
  { path: "/leaderboard", element: <LeaderboardScreen /> },
  { path: "/matchmaking", element: <MatchmakingScreen /> },
  { path: "/match", element: <InMatchScreen /> },
  { path: "/match/:matchId", element: <InMatchScreen /> },
]);
