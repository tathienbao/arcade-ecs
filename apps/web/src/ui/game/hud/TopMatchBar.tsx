import "./TopMatchBar.css";

interface PlayerData {
  name: string;
  shield: number; // 0-100
  avatar?: string;
}

interface TopMatchBarProps {
  leftPlayer: PlayerData;
  rightPlayer: PlayerData;
  leftScore: number;
  rightScore: number;
  timeRemaining: number; // seconds
}

export function TopMatchBar({
  leftPlayer,
  rightPlayer,
  leftScore,
  rightScore,
  timeRemaining,
}: TopMatchBarProps) {
  const timerPercentage = Math.max(0, Math.min(100, (timeRemaining / 180) * 100));
  const strokeDasharray = 2 * Math.PI * 28;
  const strokeDashoffset = strokeDasharray * (1 - timerPercentage / 100);

  return (
    <div className="top-match-bar">
      {/* Left Player */}
      <div className="player-section player-left">
        <div className="avatar">{leftPlayer.avatar || "P1"}</div>
        <div className="player-info">
          <div className="player-name">{leftPlayer.name}</div>
          <div className="shield-bar">
            <div className="shield-fill" style={{ width: `${leftPlayer.shield}%` }} />
            <span className="shield-label">HP/Shield</span>
          </div>
        </div>
      </div>

      {/* Center Score & Timer */}
      <div className="center-section">
        <div className="score-display">
          {leftScore} - {rightScore}
        </div>
        <div className="timer-ring">
          <svg width="60" height="60" viewBox="0 0 60 60">
            <circle
              cx="30"
              cy="30"
              r="28"
              fill="none"
              stroke="rgba(0, 229, 255, 0.2)"
              strokeWidth="2"
            />
            <circle
              cx="30"
              cy="30"
              r="28"
              fill="none"
              stroke="var(--accent-cyan)"
              strokeWidth="3"
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 30 30)"
              style={{ filter: "drop-shadow(var(--glow-cyan))" }}
            />
          </svg>
          <div className="timer-text">
            <div className="timer-label">Shot</div>
            <div className="timer-value">{timeRemaining}s</div>
          </div>
        </div>
      </div>

      {/* Right Player */}
      <div className="player-section player-right">
        <div className="player-info">
          <div className="player-name">{rightPlayer.name}</div>
          <div className="shield-bar">
            <div className="shield-fill" style={{ width: `${rightPlayer.shield}%` }} />
            <span className="shield-label">HP/Shield</span>
          </div>
        </div>
        <div className="avatar">{rightPlayer.avatar || "P2"}</div>
      </div>
    </div>
  );
}
