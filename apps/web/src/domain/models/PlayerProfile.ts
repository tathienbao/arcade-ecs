export class PlayerProfile {
  constructor(
    public readonly id: string,
    public displayName: string,
    public level: number,
    public xp: number,
    public coins: number
  ) {}

  xpToNextLevel(): number {
    return 100 + this.level * 50;
  }

  addXp(amount: number): { leveledUp: boolean } {
    this.xp += Math.max(0, amount);
    let leveledUp = false;
    while (this.xp >= this.xpToNextLevel()) {
      this.xp -= this.xpToNextLevel();
      this.level += 1;
      leveledUp = true;
    }
    return { leveledUp };
  }
}
