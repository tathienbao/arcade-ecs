import { type GameState, type Body, type Vec2, vec2, CONFIG } from "../engine/types";

export type AIDifficulty = "easy" | "medium" | "hard";

interface ShotCandidate {
  orbId: string;
  direction: Vec2;
  power: number;
  score: number; // Higher is better
}

export class AIPlayer {
  private difficulty: AIDifficulty;
  private thinkingTime: number; // ms delay before shooting

  constructor(difficulty: AIDifficulty = "medium") {
    this.difficulty = difficulty;
    this.thinkingTime = this.getThinkingTime();
  }

  private getThinkingTime(): number {
    switch (this.difficulty) {
      case "easy": return 1500;
      case "medium": return 1000;
      case "hard": return 500;
    }
  }

  // Calculate the best shot for the AI
  calculateShot(state: GameState): { orbId: string; direction: Vec2; power: number } | null {
    const aiOwner = "top"; // AI always plays as top
    const targetGoalY = 1.0; // AI wants to push core to bottom goal (y=1)

    const core = state.bodies.find(b => b.type === "core");
    if (!core) return null;

    const aiOrbs = state.bodies.filter(b => b.type === "orb" && b.owner === aiOwner);
    if (aiOrbs.length === 0) return null;

    const candidates: ShotCandidate[] = [];

    for (const orb of aiOrbs) {
      // Calculate direction from orb to core
      const toCore = vec2.sub(core.pos, orb.pos);
      const distToCore = vec2.length(toCore);

      if (distToCore < 0.01) continue;

      // Direct shot toward core
      const directDirection = vec2.normalize(toCore);

      // Calculate how well this shot would push core toward goal
      const coreToGoal = { x: 0.5 - core.pos.x, y: targetGoalY - core.pos.y };
      const coreToGoalNorm = vec2.normalize(coreToGoal);

      // Score based on alignment with goal direction
      const alignment = vec2.dot(directDirection, coreToGoalNorm);

      // Consider distance - closer orbs are better for precise shots
      const distanceScore = 1 - Math.min(distToCore / 0.5, 1);

      // Add randomness based on difficulty
      const randomFactor = this.getRandomFactor();

      const score = (alignment * 0.6 + distanceScore * 0.4) * (1 + randomFactor);

      // Power based on distance and difficulty
      let power = this.calculatePower(distToCore);

      candidates.push({
        orbId: orb.id,
        direction: directDirection,
        power,
        score,
      });

      // Also consider angled shots (bank shots) for harder difficulties
      if (this.difficulty !== "easy") {
        // Try left wall bank shot
        const leftBankDir = vec2.normalize({ x: -0.5, y: toCore.y });
        const leftBankScore = this.scoreBankShot(orb.pos, core.pos, leftBankDir, targetGoalY) * (1 + randomFactor);
        if (leftBankScore > 0) {
          candidates.push({
            orbId: orb.id,
            direction: leftBankDir,
            power: power * 1.2,
            score: leftBankScore * 0.8, // Bank shots slightly less preferred
          });
        }

        // Try right wall bank shot
        const rightBankDir = vec2.normalize({ x: 0.5, y: toCore.y });
        const rightBankScore = this.scoreBankShot(orb.pos, core.pos, rightBankDir, targetGoalY) * (1 + randomFactor);
        if (rightBankScore > 0) {
          candidates.push({
            orbId: orb.id,
            direction: rightBankDir,
            power: power * 1.2,
            score: rightBankScore * 0.8,
          });
        }
      }
    }

    if (candidates.length === 0) return null;

    // Sort by score and pick the best (with some randomness for easier difficulties)
    candidates.sort((a, b) => b.score - a.score);

    let selectedIndex = 0;
    if (this.difficulty === "easy" && candidates.length > 1) {
      // Easy AI sometimes picks suboptimal shots
      selectedIndex = Math.random() < 0.3 ? Math.min(1, candidates.length - 1) : 0;
    }

    const best = candidates[selectedIndex];

    // Add some inaccuracy based on difficulty
    const inaccuracy = this.getInaccuracy();
    const finalDirection = this.addInaccuracy(best.direction, inaccuracy);

    return {
      orbId: best.orbId,
      direction: finalDirection,
      power: Math.min(Math.max(best.power, 0.3), 1.0),
    };
  }

  private calculatePower(distToCore: number): number {
    // Base power on distance
    let power = 0.5 + distToCore * 1.5;

    switch (this.difficulty) {
      case "easy":
        power *= 0.7 + Math.random() * 0.3; // Inconsistent power
        break;
      case "medium":
        power *= 0.85 + Math.random() * 0.15;
        break;
      case "hard":
        power *= 0.95 + Math.random() * 0.1; // Very consistent
        break;
    }

    return Math.min(Math.max(power, 0.4), 1.0);
  }

  private getRandomFactor(): number {
    switch (this.difficulty) {
      case "easy": return (Math.random() - 0.5) * 0.4;
      case "medium": return (Math.random() - 0.5) * 0.2;
      case "hard": return (Math.random() - 0.5) * 0.1;
    }
  }

  private getInaccuracy(): number {
    switch (this.difficulty) {
      case "easy": return 0.3; // ~17 degrees
      case "medium": return 0.15; // ~8.5 degrees
      case "hard": return 0.05; // ~3 degrees
    }
  }

  private addInaccuracy(direction: Vec2, maxAngle: number): Vec2 {
    const angle = Math.atan2(direction.y, direction.x);
    const offset = (Math.random() - 0.5) * 2 * maxAngle;
    const newAngle = angle + offset;
    return {
      x: Math.cos(newAngle),
      y: Math.sin(newAngle),
    };
  }

  private scoreBankShot(orbPos: Vec2, corePos: Vec2, direction: Vec2, targetGoalY: number): number {
    // Simple heuristic: bank shots are good if core is between orb and wall
    const toCore = vec2.sub(corePos, orbPos);
    const alignment = vec2.dot(vec2.normalize(toCore), direction);

    if (alignment < 0.3) return 0; // Direction doesn't point toward core region

    // Check if this could redirect core toward goal
    const afterHitDirection = { x: -direction.x * 0.5, y: direction.y }; // Simplified reflection
    const toGoal = { x: 0.5 - corePos.x, y: targetGoalY - corePos.y };
    const goalAlignment = vec2.dot(vec2.normalize(afterHitDirection), vec2.normalize(toGoal));

    return Math.max(0, goalAlignment * alignment);
  }

  // Get the thinking delay before AI makes its move
  getThinkingDelay(): number {
    // Add some variance
    return this.thinkingTime * (0.8 + Math.random() * 0.4);
  }
}
