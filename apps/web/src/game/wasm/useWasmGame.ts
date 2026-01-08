import { useEffect, useRef, useState, useCallback } from "react";
import { WasmGameEngine, getWasmEngine } from "./WasmEngine";
import type { GameState, GameEvent, AIDifficulty } from "./types";

export function useWasmGame(initialDifficulty: AIDifficulty = "medium") {
  const engineRef = useRef<WasmGameEngine | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiDifficulty, setAIDifficultyState] = useState<AIDifficulty>(initialDifficulty);
  const [events, setEvents] = useState<GameEvent[]>([]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const engine = await getWasmEngine();
        if (cancelled) return;

        engineRef.current = engine;

        // Subscribe to state changes
        engine.subscribe((newState) => {
          setState(newState);
        });

        // Subscribe to events
        engine.onGameEvent((event) => {
          setEvents((prev) => [event, ...prev].slice(0, 5));
        });

        // Start a new game vs AI
        engine.newGameVsAI(initialDifficulty);
        engine.start();

        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error('[WASM] Failed to load:', err);
        setError(err instanceof Error ? err.message : "Failed to load game engine");
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (engineRef.current) {
        engineRef.current.stop();
      }
    };
  }, [initialDifficulty]);

  const handlePointerDown = useCallback((normalizedPos: { x: number; y: number }) => {
    // Store drag start position - handled by component
  }, []);

  const handlePointerMove = useCallback((normalizedPos: { x: number; y: number }) => {
    // Update drag indicator - handled by component
  }, []);

  const handlePointerUp = useCallback(
    (startPos: { x: number; y: number }, endPos: { x: number; y: number }) => {
      if (!engineRef.current || !state) return;

      // Only bottom player can shoot (user is always bottom in vs AI mode)
      if (state.currentTurn !== "bottom" || state.phase !== "AIM") return;

      // Calculate velocity from drag (opposite direction)
      const dx = endPos.x - startPos.x;
      const dy = endPos.y - startPos.y;

      // Apply power multiplier
      const power = 2.0; // Match backend MaxVelocity
      const vx = -dx * power;
      const vy = -dy * power;

      engineRef.current.shoot("bottom", vx, vy);
    },
    [state]
  );

  const shoot = useCallback((vx: number, vy: number) => {
    if (!engineRef.current) return false;
    return engineRef.current.shoot("bottom", vx, vy);
  }, []);

  const reset = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.reset();
    setEvents([]);
  }, []);

  const setAIDifficulty = useCallback((difficulty: AIDifficulty) => {
    setAIDifficultyState(difficulty);
    if (engineRef.current) {
      engineRef.current.setAIDifficulty(difficulty);
    }
  }, []);

  return {
    state,
    loading,
    error,
    events,
    aiDifficulty,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    shoot,
    reset,
    setAIDifficulty,
  };
}
