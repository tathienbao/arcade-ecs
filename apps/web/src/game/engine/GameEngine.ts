import {
  type Vec2,
  type Body,
  type GameState,
  type Owner,
  type ShotInput,
  vec2,
  CONFIG,
} from "./types";
import {
  integrate,
  collideWalls,
  collideCircles,
  collideCirclePolygon,
  isStopped,
  createHexVertices,
} from "./physics";
import { AIPlayer, type AIDifficulty } from "../ai/AIPlayer";

export class GameEngine {
  private state: GameState;
  private tickInterval: number | null = null;
  private lastTickTime: number = 0;
  private eventIdCounter = 0;
  private onStateChange: ((state: GameState) => void) | null = null;

  // AI opponent
  private aiPlayer: AIPlayer | null = null;
  private aiThinkingTimeout: number | null = null;
  private aiEnabled: boolean = true;

  constructor(aiDifficulty: AIDifficulty = "medium") {
    this.state = this.createInitialState();
    this.aiPlayer = new AIPlayer(aiDifficulty);
  }

  // Enable/disable AI
  setAIEnabled(enabled: boolean): void {
    this.aiEnabled = enabled;
  }

  // Change AI difficulty
  setAIDifficulty(difficulty: AIDifficulty): void {
    this.aiPlayer = new AIPlayer(difficulty);
  }

  // Subscribe to state changes
  subscribe(callback: (state: GameState) => void): () => void {
    this.onStateChange = callback;
    callback(this.state);
    return () => {
      this.onStateChange = null;
    };
  }

  // Get current state
  getState(): GameState {
    return this.state;
  }

  // Start the game loop
  start(): void {
    if (this.tickInterval) return;
    this.lastTickTime = performance.now();
    this.tickInterval = window.setInterval(() => this.tick(), 1000 / CONFIG.TICK_HZ);
    this.notifyStateChange();
  }

  // Stop the game loop
  stop(): void {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.aiThinkingTimeout) {
      clearTimeout(this.aiThinkingTimeout);
      this.aiThinkingTimeout = null;
    }
  }

  // Reset to initial state
  reset(): void {
    this.state = this.createInitialState();
    this.notifyStateChange();
  }

  // Handle pointer down (select orb)
  onPointerDown(normalizedPos: Vec2): void {
    console.log("onPointerDown", normalizedPos, "phase:", this.state.phase, "turn:", this.state.currentTurn);
    if (this.state.phase !== "AIM") return;

    // Find nearest owned orb within select radius
    const currentOwner = this.state.currentTurn;
    let nearestOrb: Body | null = null;
    let nearestDist = CONFIG.SELECT_RADIUS;

    for (const body of this.state.bodies) {
      if (body.type !== "orb" || body.owner !== currentOwner) continue;

      const dist = vec2.distance(normalizedPos, body.pos);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestOrb = body;
      }
    }

    if (nearestOrb) {
      console.log("Selected orb:", nearestOrb.id);
      this.state.selectedOrbId = nearestOrb.id;
      this.state.aimLine = { start: vec2.clone(normalizedPos), end: vec2.clone(normalizedPos) };
      this.notifyStateChange();
    } else {
      console.log("No orb found near", normalizedPos);
    }
  }

  // Handle pointer move (update aim)
  onPointerMove(normalizedPos: Vec2): void {
    if (this.state.phase !== "AIM" || !this.state.selectedOrbId || !this.state.aimLine) return;

    this.state.aimLine.end = vec2.clone(normalizedPos);
    this.notifyStateChange();
  }

  // Handle pointer up (shoot)
  onPointerUp(normalizedPos: Vec2): void {
    console.log("onPointerUp", normalizedPos, "selectedOrb:", this.state.selectedOrbId);
    if (this.state.phase !== "AIM" || !this.state.selectedOrbId || !this.state.aimLine) return;

    // Calculate shot
    const drag = vec2.sub(this.state.aimLine.start, normalizedPos);
    const dragLen = Math.min(vec2.length(drag), CONFIG.MAX_DRAG);
    console.log("Drag length:", dragLen);

    if (dragLen > 0.01) {
      const direction = vec2.normalize(drag);
      const power = dragLen / CONFIG.MAX_DRAG;
      console.log("Shooting with power:", power, "direction:", direction);

      this.executeShot({
        orbId: this.state.selectedOrbId,
        direction,
        power,
      });
    }

    // Clear selection
    this.state.selectedOrbId = null;
    this.state.aimLine = null;
    this.notifyStateChange();
  }

  // Execute a shot
  private executeShot(shot: ShotInput): void {
    const orb = this.state.bodies.find((b) => b.id === shot.orbId);
    if (!orb) return;

    // Calculate speed
    const speed = CONFIG.MIN_SPEED + shot.power * (CONFIG.MAX_SPEED - CONFIG.MIN_SPEED);

    // Apply velocity
    orb.vel = vec2.scale(shot.direction, speed);

    // Reset tracking
    this.state.coreWallBounces = 0;
    this.state.coreHexHits = 0;
    this.state.settleFrameCount = 0;

    // Change phase to RESOLVE
    this.state.phase = "RESOLVE";
    this.notifyStateChange();
  }

  // Main game tick
  private tick(): void {
    const now = performance.now();
    const elapsed = now - this.lastTickTime;
    this.lastTickTime = now;

    // Update turn timer in AIM phase
    if (this.state.phase === "AIM") {
      this.state.turnTimeRemaining -= elapsed;
      if (this.state.turnTimeRemaining <= 0) {
        // Timeout - forfeit shot
        this.state.turnTimeRemaining = 0;
        this.swapTurn();
      }

      // Trigger AI if it's AI's turn
      this.triggerAIIfNeeded();

      this.notifyStateChange();
      return;
    }

    // Physics simulation in RESOLVE phase
    if (this.state.phase === "RESOLVE") {
      this.simulatePhysics();
      this.checkGoals();
      this.checkSettle();
      this.notifyStateChange();
    }

    // Reset phase - short delay then back to AIM
    if (this.state.phase === "RESET") {
      this.resetPositions();
      this.state.phase = "AIM";
      this.state.turnTimeRemaining = CONFIG.TURN_TIME_MS;
      this.notifyStateChange();
    }
  }

  // Simulate one physics tick
  private simulatePhysics(): void {
    const dt = CONFIG.DT;
    const dynamicBodies = this.state.bodies.filter((b) => b.isDynamic);
    const hexBodies = this.state.bodies.filter((b) => b.type === "hex");
    const core = this.state.bodies.find((b) => b.type === "core")!;

    // Integrate positions
    for (const body of dynamicBodies) {
      integrate(body, dt);
    }

    // Wall collisions
    for (const body of dynamicBodies) {
      const hit = collideWalls(body);
      if (hit && body.type === "core") {
        this.state.coreWallBounces++;
      }
    }

    // Circle-circle collisions
    for (let i = 0; i < dynamicBodies.length; i++) {
      for (let j = i + 1; j < dynamicBodies.length; j++) {
        collideCircles(dynamicBodies[i], dynamicBodies[j]);
      }
    }

    // Circle-hex collisions
    for (const body of dynamicBodies) {
      for (const hex of hexBodies) {
        const hit = collideCirclePolygon(body, hex);
        if (hit && body.type === "core") {
          this.state.coreHexHits++;
        }
      }
    }
  }

  // Check for goals
  private checkGoals(): void {
    const core = this.state.bodies.find((b) => b.type === "core");
    if (!core) return;

    // Top goal zone (bottom player scores)
    if (
      core.pos.y < CONFIG.GOAL_TOP_Y + CONFIG.GOAL_HEIGHT / 2 &&
      Math.abs(core.pos.x - 0.5) < CONFIG.GOAL_WIDTH / 2
    ) {
      this.scoreGoal("bottom");
      return;
    }

    // Bottom goal zone (top player scores)
    if (
      core.pos.y > CONFIG.GOAL_BOTTOM_Y - CONFIG.GOAL_HEIGHT / 2 &&
      Math.abs(core.pos.x - 0.5) < CONFIG.GOAL_WIDTH / 2
    ) {
      this.scoreGoal("top");
      return;
    }
  }

  // Handle scoring
  private scoreGoal(scorer: Owner): void {
    if (!scorer) return;

    // Update score
    this.state.score[scorer]++;

    // Add events
    this.addEvent("+1 điểm");

    if (this.state.coreWallBounces >= 2) {
      this.addEvent("Ricochet!");
    }

    if (this.state.coreWallBounces + this.state.coreHexHits >= 4) {
      this.addEvent("Combo x2!");
    }

    // Check win condition
    if (this.state.score[scorer] >= CONFIG.GOALS_TO_WIN) {
      this.state.phase = "MATCH_END";
      this.state.winner = scorer;
      this.addEvent(scorer === "top" ? "TOP WINS!" : "BOTTOM WINS!");
      return;
    }

    // Set next turn to conceded side (comeback-friendly)
    this.state.currentTurn = scorer === "top" ? "top" : "bottom";
    this.state.phase = "RESET";
  }

  // Check if all bodies are settled
  private checkSettle(): void {
    const dynamicBodies = this.state.bodies.filter((b) => b.isDynamic);
    const allStopped = dynamicBodies.every(isStopped);

    if (allStopped) {
      this.state.settleFrameCount++;
      if (this.state.settleFrameCount >= CONFIG.SETTLE_FRAMES) {
        this.swapTurn();
      }
    } else {
      this.state.settleFrameCount = 0;
    }
  }

  // Swap turn
  private swapTurn(): void {
    this.state.currentTurn = this.state.currentTurn === "top" ? "bottom" : "top";
    this.state.phase = "AIM";
    this.state.turnTimeRemaining = CONFIG.TURN_TIME_MS;
    this.state.settleFrameCount = 0;

    // Clear any pending AI timeout
    if (this.aiThinkingTimeout) {
      clearTimeout(this.aiThinkingTimeout);
      this.aiThinkingTimeout = null;
    }
  }

  // Trigger AI to make a move if it's AI's turn
  private triggerAIIfNeeded(): void {
    // Check if AI should play
    if (!this.aiEnabled || !this.aiPlayer) return;
    if (this.state.phase !== "AIM") return;
    if (this.state.currentTurn !== "top") return; // AI plays as "top"
    if (this.aiThinkingTimeout !== null) return; // Already thinking

    // Schedule AI move after thinking delay
    const delay = this.aiPlayer.getThinkingDelay();
    this.aiThinkingTimeout = window.setTimeout(() => {
      this.executeAIMove();
    }, delay);
  }

  // Execute the AI's calculated move
  private executeAIMove(): void {
    this.aiThinkingTimeout = null;

    if (!this.aiPlayer) return;
    if (this.state.phase !== "AIM") return;
    if (this.state.currentTurn !== "top") return;

    const shot = this.aiPlayer.calculateShot(this.state);
    if (shot) {
      console.log("AI shooting:", shot);
      this.executeShot(shot);
    } else {
      // AI couldn't find a shot, skip turn
      this.swapTurn();
    }
  }

  // Reset positions after goal
  private resetPositions(): void {
    const bodies = this.state.bodies;

    // Reset core
    const core = bodies.find((b) => b.type === "core");
    if (core) {
      core.pos = { x: 0.5, y: 0.5 };
      core.vel = { x: 0, y: 0 };
    }

    // Reset bottom orbs
    const bottomOrbs = bodies.filter((b) => b.type === "orb" && b.owner === "bottom");
    const bottomPositions = [
      { x: 0.44, y: 0.78 },
      { x: 0.50, y: 0.80 },
      { x: 0.56, y: 0.78 },
    ];
    bottomOrbs.forEach((orb, i) => {
      orb.pos = { ...bottomPositions[i] };
      orb.vel = { x: 0, y: 0 };
    });

    // Reset top orbs
    const topOrbs = bodies.filter((b) => b.type === "orb" && b.owner === "top");
    const topPositions = [
      { x: 0.44, y: 0.22 },
      { x: 0.50, y: 0.20 },
      { x: 0.56, y: 0.22 },
    ];
    topOrbs.forEach((orb, i) => {
      orb.pos = { ...topPositions[i] };
      orb.vel = { x: 0, y: 0 };
    });
  }

  // Add event to feed
  private addEvent(text: string): void {
    this.state.events.unshift({
      id: `evt-${++this.eventIdCounter}`,
      text,
      timestamp: Date.now(),
    });
    // Keep only last 5 events
    if (this.state.events.length > 5) {
      this.state.events.pop();
    }
  }

  // Notify subscribers - create a shallow copy to trigger React re-render
  private notifyStateChange(): void {
    if (this.onStateChange) {
      // Create new state object with new bodies array to trigger React update
      this.onStateChange({
        ...this.state,
        bodies: this.state.bodies.map(b => ({ ...b, pos: { ...b.pos }, vel: { ...b.vel } })),
        score: { ...this.state.score },
        events: [...this.state.events],
        aimLine: this.state.aimLine ? {
          start: { ...this.state.aimLine.start },
          end: { ...this.state.aimLine.end }
        } : null,
      });
    }
  }

  // Create initial game state
  private createInitialState(): GameState {
    const bodies: Body[] = [];

    // Core
    bodies.push({
      id: "core",
      type: "core",
      pos: { x: 0.5, y: 0.5 },
      vel: { x: 0, y: 0 },
      radius: CONFIG.CORE_RADIUS,
      mass: CONFIG.MASS_CORE,
      restitution: CONFIG.CC_RESTITUTION,
      owner: null,
      isDynamic: true,
    });

    // Bottom orbs
    const bottomPositions = [
      { x: 0.44, y: 0.78 },
      { x: 0.50, y: 0.80 },
      { x: 0.56, y: 0.78 },
    ];
    bottomPositions.forEach((pos, i) => {
      bodies.push({
        id: `orb-bottom-${i}`,
        type: "orb",
        pos: { ...pos },
        vel: { x: 0, y: 0 },
        radius: CONFIG.ORB_RADIUS,
        mass: CONFIG.MASS_ORB,
        restitution: CONFIG.CC_RESTITUTION,
        owner: "bottom",
        isDynamic: true,
      });
    });

    // Top orbs
    const topPositions = [
      { x: 0.44, y: 0.22 },
      { x: 0.50, y: 0.20 },
      { x: 0.56, y: 0.22 },
    ];
    topPositions.forEach((pos, i) => {
      bodies.push({
        id: `orb-top-${i}`,
        type: "orb",
        pos: { ...pos },
        vel: { x: 0, y: 0 },
        radius: CONFIG.ORB_RADIUS,
        mass: CONFIG.MASS_ORB,
        restitution: CONFIG.CC_RESTITUTION,
        owner: "top",
        isDynamic: true,
      });
    });

    // Hex obstacles
    const hexPositions = [
      // Upper-left cluster
      { x: 0.30, y: 0.32 },
      { x: 0.36, y: 0.30 },
      { x: 0.33, y: 0.38 },
      // Lower-left cluster
      { x: 0.34, y: 0.66 },
      { x: 0.40, y: 0.64 },
      { x: 0.37, y: 0.72 },
      // Single mid-right
      { x: 0.70, y: 0.48 },
    ];
    const hexVertices = createHexVertices(CONFIG.HEX_CIRCUM_RADIUS);
    hexPositions.forEach((pos, i) => {
      bodies.push({
        id: `hex-${i}`,
        type: "hex",
        pos: { ...pos },
        vel: { x: 0, y: 0 },
        radius: CONFIG.HEX_CIRCUM_RADIUS,
        mass: Infinity,
        restitution: CONFIG.HEX_RESTITUTION,
        owner: null,
        isDynamic: false,
        vertices: hexVertices.map((v) => ({ ...v })),
      });
    });

    return {
      phase: "AIM",
      currentTurn: "bottom", // Bottom starts
      turnTimeRemaining: CONFIG.TURN_TIME_MS,
      score: { top: 0, bottom: 0 },
      bodies,
      events: [],
      selectedOrbId: null,
      aimLine: null,
      winner: null,
      coreWallBounces: 0,
      coreHexHits: 0,
      settleFrameCount: 0,
    };
  }
}
