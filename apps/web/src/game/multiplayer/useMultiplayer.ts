import { useState, useEffect, useCallback, useRef } from "react";
import { getWebSocketClient, WebSocketClient } from "./WebSocketClient";
import type {
  QueueStatusPayload,
  MatchFoundPayload,
  GameStatePayload,
  MatchEndPayload,
} from "./types";

export type ConnectionStatus = "disconnected" | "connecting" | "connected";
export type GameMode = "idle" | "queuing" | "in_match" | "match_ended";

export interface MultiplayerState {
  connectionStatus: ConnectionStatus;
  gameMode: GameMode;
  queuePosition: number;
  matchId: string | null;
  opponentName: string | null;
  playerSide: "top" | "bottom" | null;
  gameState: GameStatePayload | null;
  matchResult: MatchEndPayload | null;
  error: string | null;
}

export function useMultiplayer() {
  const clientRef = useRef<WebSocketClient | null>(null);
  const [state, setState] = useState<MultiplayerState>({
    connectionStatus: "disconnected",
    gameMode: "idle",
    queuePosition: 0,
    matchId: null,
    opponentName: null,
    playerSide: null,
    gameState: null,
    matchResult: null,
    error: null,
  });

  useEffect(() => {
    const client = getWebSocketClient();
    clientRef.current = client;

    // Set up event handlers
    const onConnected = () => {
      setState((s) => ({ ...s, connectionStatus: "connected", error: null }));
    };

    const onDisconnected = () => {
      setState((s) => ({
        ...s,
        connectionStatus: "disconnected",
        gameMode: "idle",
        matchId: null,
        opponentName: null,
        playerSide: null,
        gameState: null,
      }));
    };

    const onError = () => {
      setState((s) => ({ ...s, error: "Connection error" }));
    };

    const onQueueStatus = (payload: unknown) => {
      const data = payload as QueueStatusPayload;
      setState((s) => ({
        ...s,
        gameMode: "queuing",
        queuePosition: data.position,
      }));
    };

    const onMatchFound = (payload: unknown) => {
      const data = payload as MatchFoundPayload;
      setState((s) => ({
        ...s,
        gameMode: "in_match",
        matchId: data.matchId,
        opponentName: data.opponentName,
        playerSide: data.playerSide,
        matchResult: null,
      }));
    };

    const onGameState = (payload: unknown) => {
      const data = payload as GameStatePayload;
      setState((s) => ({ ...s, gameState: data }));
    };

    const onMatchEnd = (payload: unknown) => {
      const data = payload as MatchEndPayload;
      setState((s) => ({
        ...s,
        gameMode: "match_ended",
        matchResult: data,
      }));
    };

    const onOpponentLeft = () => {
      setState((s) => ({
        ...s,
        error: "Opponent disconnected",
      }));
    };

    const onServerError = (payload: unknown) => {
      const data = payload as { message: string };
      setState((s) => ({ ...s, error: data.message }));
    };

    client.on("connected", onConnected);
    client.on("disconnected", onDisconnected);
    client.on("error", onError);
    client.on("queue_status", onQueueStatus);
    client.on("match_found", onMatchFound);
    client.on("game_state", onGameState);
    client.on("match_end", onMatchEnd);
    client.on("opponent_left", onOpponentLeft);
    client.on("error", onServerError);

    return () => {
      client.off("connected", onConnected);
      client.off("disconnected", onDisconnected);
      client.off("error", onError);
      client.off("queue_status", onQueueStatus);
      client.off("match_found", onMatchFound);
      client.off("game_state", onGameState);
      client.off("match_end", onMatchEnd);
      client.off("opponent_left", onOpponentLeft);
      client.off("error", onServerError);
    };
  }, []);

  const connect = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;

    setState((s) => ({ ...s, connectionStatus: "connecting", error: null }));
    try {
      await client.connect();
    } catch {
      setState((s) => ({
        ...s,
        connectionStatus: "disconnected",
        error: "Failed to connect to server",
      }));
    }
  }, []);

  const disconnect = useCallback(() => {
    const client = clientRef.current;
    if (!client) return;

    client.disconnect();
    setState((s) => ({
      ...s,
      connectionStatus: "disconnected",
      gameMode: "idle",
      matchId: null,
      opponentName: null,
      playerSide: null,
      gameState: null,
    }));
  }, []);

  const joinQueue = useCallback((playerName: string) => {
    const client = clientRef.current;
    if (!client || !client.isConnected()) {
      setState((s) => ({ ...s, error: "Not connected to server" }));
      return;
    }

    client.joinQueue(playerName);
    setState((s) => ({ ...s, gameMode: "queuing", error: null }));
  }, []);

  const leaveQueue = useCallback(() => {
    const client = clientRef.current;
    if (!client) return;

    client.leaveQueue();
    setState((s) => ({ ...s, gameMode: "idle", queuePosition: 0 }));
  }, []);

  const shoot = useCallback((vx: number, vy: number) => {
    const client = clientRef.current;
    if (!client) return;

    client.shoot(vx, vy);
  }, []);

  const leaveMatch = useCallback(() => {
    const client = clientRef.current;
    if (!client) return;

    client.leaveMatch();
    setState((s) => ({
      ...s,
      gameMode: "idle",
      matchId: null,
      opponentName: null,
      playerSide: null,
      gameState: null,
      matchResult: null,
    }));
  }, []);

  const clearError = useCallback(() => {
    setState((s) => ({ ...s, error: null }));
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    joinQueue,
    leaveQueue,
    shoot,
    leaveMatch,
    clearError,
  };
}
