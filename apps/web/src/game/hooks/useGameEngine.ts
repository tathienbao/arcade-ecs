import { useEffect, useRef, useState, useCallback } from "react";
import { GameEngine } from "../engine/GameEngine";
import type { GameState } from "../engine/types";
import type { AIDifficulty } from "../ai/AIPlayer";

export function useGameEngine(initialDifficulty: AIDifficulty = "medium") {
  const engineRef = useRef<GameEngine | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [aiDifficulty, setAIDifficultyState] = useState<AIDifficulty>(initialDifficulty);

  useEffect(() => {
    const engine = new GameEngine(initialDifficulty);
    engineRef.current = engine;

    const unsubscribe = engine.subscribe(setState);
    engine.start();

    return () => {
      unsubscribe();
      engine.stop();
    };
  }, [initialDifficulty]);

  const handlePointerDown = useCallback((normalizedPos: { x: number; y: number }) => {
    engineRef.current?.onPointerDown(normalizedPos);
  }, []);

  const handlePointerMove = useCallback((normalizedPos: { x: number; y: number }) => {
    engineRef.current?.onPointerMove(normalizedPos);
  }, []);

  const handlePointerUp = useCallback((normalizedPos: { x: number; y: number }) => {
    engineRef.current?.onPointerUp(normalizedPos);
  }, []);

  const reset = useCallback(() => {
    engineRef.current?.reset();
  }, []);

  const setAIDifficulty = useCallback((difficulty: AIDifficulty) => {
    setAIDifficultyState(difficulty);
    engineRef.current?.setAIDifficulty(difficulty);
  }, []);

  return {
    state,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    reset,
    aiDifficulty,
    setAIDifficulty,
  };
}
