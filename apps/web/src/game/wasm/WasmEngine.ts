// WASM Game Engine wrapper

import type { GameState, GameEvent, AIDifficulty } from "./types";

export type { Orb, GameState, GameEvent, AIDifficulty } from "./types";

declare global {
  interface Window {
    Go: new () => GoInstance;
    wasmNewGame: () => void;
    wasmNewGameVsAI: (difficulty: string) => void;
    wasmTick: (dt: number) => string;
    wasmShoot: (playerSide: string, vx: number, vy: number) => boolean;
    wasmGetState: () => string;
    wasmReset: () => void;
    wasmSetAIDifficulty: (difficulty: string) => void;
    wasmIsAITurn: () => boolean;
    wasmAIShoot: () => string;
  }
}

interface GoInstance {
  argv: string[];
  env: Record<string, string>;
  run(instance: WebAssembly.Instance): Promise<void>;
  importObject: WebAssembly.Imports;
}

let wasmLoaded = false;
let wasmLoading: Promise<void> | null = null;

async function loadWasm(): Promise<void> {
  if (wasmLoaded) return;
  if (wasmLoading) return wasmLoading;

  wasmLoading = (async () => {
    // Load wasm_exec.js first
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/wasm_exec.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load wasm_exec.js"));
      document.head.appendChild(script);
    });

    // Initialize Go runtime
    const go = new window.Go();

    // Fetch and instantiate WASM
    const result = await WebAssembly.instantiateStreaming(
      fetch("/game.wasm"),
      go.importObject
    );

    // Run the Go program (non-blocking)
    go.run(result.instance);

    wasmLoaded = true;
    console.log("[WASM] Game engine loaded");
  })();

  return wasmLoading;
}

export class WasmGameEngine {
  private initialized = false;
  private gameLoopId: number | null = null;
  private lastTime = 0;
  private onStateChange: ((state: GameState) => void) | null = null;
  private onEvent: ((event: GameEvent) => void) | null = null;
  private aiThinkingTimeout: number | null = null;

  async init(): Promise<void> {
    await loadWasm();
    this.initialized = true;
  }

  newGame(): void {
    if (!this.initialized) return;
    window.wasmNewGame();
  }

  newGameVsAI(difficulty: AIDifficulty = "medium"): void {
    if (!this.initialized) return;
    window.wasmNewGameVsAI(difficulty);
  }

  start(): void {
    if (!this.initialized) return;
    this.lastTime = performance.now();
    this.gameLoop();
  }

  stop(): void {
    if (this.gameLoopId !== null) {
      cancelAnimationFrame(this.gameLoopId);
      this.gameLoopId = null;
    }
    if (this.aiThinkingTimeout !== null) {
      clearTimeout(this.aiThinkingTimeout);
      this.aiThinkingTimeout = null;
    }
  }

  private gameLoop = (): void => {
    const now = performance.now();
    const dt = (now - this.lastTime) / 1000; // Convert to seconds
    this.lastTime = now;

    // Tick the game
    const eventJson = window.wasmTick(dt);
    if (eventJson) {
      const event: GameEvent = JSON.parse(eventJson);
      this.onEvent?.(event);
    }

    // Get and broadcast state
    const stateJson = window.wasmGetState();
    const state: GameState = JSON.parse(stateJson);
    this.onStateChange?.(state);

    // Check for AI turn
    if (window.wasmIsAITurn() && this.aiThinkingTimeout === null) {
      // Add thinking delay for realism
      this.aiThinkingTimeout = window.setTimeout(() => {
        this.aiThinkingTimeout = null;
        if (window.wasmIsAITurn()) {
          window.wasmAIShoot();
        }
      }, 500 + Math.random() * 1000); // 0.5-1.5s delay
    }

    // Continue loop
    this.gameLoopId = requestAnimationFrame(this.gameLoop);
  };

  shoot(playerSide: "top" | "bottom", vx: number, vy: number): boolean {
    if (!this.initialized) return false;
    return window.wasmShoot(playerSide, vx, vy);
  }

  getState(): GameState | null {
    if (!this.initialized) return null;
    const stateJson = window.wasmGetState();
    return JSON.parse(stateJson);
  }

  reset(): void {
    if (!this.initialized) return;
    window.wasmReset();
  }

  setAIDifficulty(difficulty: AIDifficulty): void {
    if (!this.initialized) return;
    window.wasmSetAIDifficulty(difficulty);
  }

  subscribe(callback: (state: GameState) => void): () => void {
    this.onStateChange = callback;
    return () => {
      this.onStateChange = null;
    };
  }

  onGameEvent(callback: (event: GameEvent) => void): () => void {
    this.onEvent = callback;
    return () => {
      this.onEvent = null;
    };
  }
}

// Singleton
let engineInstance: WasmGameEngine | null = null;
let enginePromise: Promise<WasmGameEngine> | null = null;

export async function getWasmEngine(): Promise<WasmGameEngine> {
  if (engineInstance) {
    return engineInstance;
  }

  if (enginePromise) {
    return enginePromise;
  }

  enginePromise = (async () => {
    const engine = new WasmGameEngine();
    await engine.init();
    engineInstance = engine;
    console.log('[getWasmEngine] Engine ready');
    return engine;
  })();

  return enginePromise;
}
