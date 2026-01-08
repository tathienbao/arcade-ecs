import { useState, useEffect, useRef, useCallback } from "react";
import { useMultiplayer } from "../../game/multiplayer/useMultiplayer";
import type { OrbState } from "../../game/multiplayer/types";
import "./MultiplayerScreen.css";

export function MultiplayerScreen() {
  const {
    connectionStatus,
    gameMode,
    queuePosition,
    opponentName,
    playerSide,
    gameState,
    matchResult,
    error,
    connect,
    disconnect,
    joinQueue,
    leaveQueue,
    shoot,
    leaveMatch,
    clearError,
  } = useMultiplayer();

  const [playerName, setPlayerName] = useState("Player");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragEnd, setDragEnd] = useState<{ x: number; y: number } | null>(null);

  // Connect on mount
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !gameState) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.fillStyle = "#0a0a0f";
    ctx.fillRect(0, 0, width, height);

    // Draw goal zones
    ctx.fillStyle = "rgba(255, 77, 255, 0.2)";
    ctx.fillRect(0, 0, width, height * 0.08);
    ctx.fillStyle = "rgba(0, 229, 255, 0.2)";
    ctx.fillRect(0, height * 0.92, width, height * 0.08);

    // Draw orbs
    gameState.orbs.forEach((orb: OrbState) => {
      const x = orb.position.x * width;
      const y = orb.position.y * height;
      const radius = orb.radius * Math.min(width, height);

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);

      if (orb.owner === "top") {
        ctx.fillStyle = orb.isCore ? "#FF4DFF" : "#CC3DCC";
      } else if (orb.owner === "bottom") {
        ctx.fillStyle = orb.isCore ? "#00E5FF" : "#00B8CC";
      } else {
        ctx.fillStyle = "#666666";
      }

      ctx.fill();

      // Core indicator
      if (orb.isCore) {
        ctx.strokeStyle = "#FFD700";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    // Draw drag indicator
    if (isDragging && dragStart && dragEnd && isMyTurn) {
      const startX = dragStart.x * width;
      const startY = dragStart.y * height;
      const endX = dragEnd.x * width;
      const endY = dragEnd.y * height;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = playerSide === "bottom" ? "#00E5FF" : "#FF4DFF";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Arrow head
      const angle = Math.atan2(endY - startY, endX - startX);
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(
        endX - 15 * Math.cos(angle - Math.PI / 6),
        endY - 15 * Math.sin(angle - Math.PI / 6)
      );
      ctx.moveTo(endX, endY);
      ctx.lineTo(
        endX - 15 * Math.cos(angle + Math.PI / 6),
        endY - 15 * Math.sin(angle + Math.PI / 6)
      );
      ctx.stroke();
    }
  }, [gameState, isDragging, dragStart, dragEnd, playerSide]);

  const isMyTurn = gameState?.currentTurn === playerSide && gameState?.phase === "AIM";

  const getNormalizedPos = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };

      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
    },
    []
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isMyTurn) return;

      const pos = getNormalizedPos(e);
      setIsDragging(true);
      setDragStart(pos);
      setDragEnd(pos);
    },
    [isMyTurn, getNormalizedPos]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDragging) return;

      const pos = getNormalizedPos(e);
      setDragEnd(pos);
    },
    [isDragging, getNormalizedPos]
  );

  const handlePointerUp = useCallback(() => {
    if (!isDragging || !dragStart || !dragEnd) return;

    const dx = dragEnd.x - dragStart.x;
    const dy = dragEnd.y - dragStart.y;

    // Apply velocity (opposite direction of drag)
    // Power set to match backend MaxVelocity (2.0)
    const power = 2.0;
    shoot(-dx * power, -dy * power);

    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
  }, [isDragging, dragStart, dragEnd, shoot]);

  const formatTime = (ms: number) => {
    const seconds = Math.ceil(ms / 1000);
    return `${seconds}s`;
  };

  // Lobby UI
  if (gameMode === "idle" || gameMode === "queuing") {
    return (
      <div className="multiplayer-screen">
        <div className="lobby">
          <h1 className="lobby-title">Multiplayer</h1>

          {connectionStatus === "disconnected" && (
            <div className="connection-error">
              <p>Disconnected from server</p>
              <button className="action-btn primary" onClick={() => connect()}>
                Reconnect
              </button>
            </div>
          )}

          {connectionStatus === "connecting" && (
            <p className="status-text">Connecting to server...</p>
          )}

          {connectionStatus === "connected" && gameMode === "idle" && (
            <div className="join-form">
              <input
                type="text"
                className="name-input"
                placeholder="Enter your name"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={20}
              />
              <button
                className="action-btn primary"
                onClick={() => joinQueue(playerName || "Player")}
              >
                Find Match
              </button>
            </div>
          )}

          {gameMode === "queuing" && (
            <div className="queue-status">
              <div className="spinner" />
              <p className="status-text">Looking for opponent...</p>
              <p className="queue-position">Queue position: {queuePosition}</p>
              <button className="action-btn secondary" onClick={leaveQueue}>
                Cancel
              </button>
            </div>
          )}

          {error && (
            <div className="error-toast" onClick={clearError}>
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  // In-match UI
  return (
    <div className="multiplayer-screen">
      {/* Top HUD */}
      <div className="mp-hud">
        <div className={`player-info ${playerSide === "top" ? "you" : "opponent"}`}>
          <span className="player-label">
            {playerSide === "top" ? "You" : opponentName || "Opponent"}
          </span>
          <span className="player-score">{gameState?.score.top ?? 0}</span>
        </div>

        <div className="turn-indicator">
          {gameState?.phase === "MATCH_END" ? (
            <span className="winner-text">
              {matchResult?.winner === playerSide ? "You Win!" : "You Lose!"}
            </span>
          ) : (
            <>
              <span className="turn-label">
                {isMyTurn ? "Your Turn" : "Opponent's Turn"}
              </span>
              {gameState?.phase === "AIM" && (
                <span className="turn-timer">
                  {formatTime(gameState.turnTimeRemaining)}
                </span>
              )}
              {gameState?.phase === "RESOLVE" && (
                <span className="phase-label">Moving...</span>
              )}
            </>
          )}
        </div>

        <div className={`player-info ${playerSide === "bottom" ? "you" : "opponent"}`}>
          <span className="player-label">
            {playerSide === "bottom" ? "You" : opponentName || "Opponent"}
          </span>
          <span className="player-score">{gameState?.score.bottom ?? 0}</span>
        </div>
      </div>

      {/* Canvas */}
      <div className="arena-wrapper">
        <canvas
          ref={canvasRef}
          width={400}
          height={600}
          className="game-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>

      {/* Bottom Bar */}
      <div className="mp-bottom-bar">
        {gameMode === "match_ended" ? (
          <>
            <span className="result-text">
              {matchResult?.reason === "disconnect"
                ? "Opponent disconnected"
                : `Final Score: ${matchResult?.finalScore.top} - ${matchResult?.finalScore.bottom}`}
            </span>
            <button className="action-btn primary" onClick={leaveMatch}>
              Back to Lobby
            </button>
          </>
        ) : (
          <>
            <span className="hint-text">
              {isMyTurn ? "Drag to aim, release to shoot" : "Wait for your turn..."}
            </span>
            <button className="action-btn secondary small" onClick={leaveMatch}>
              Leave
            </button>
          </>
        )}
      </div>

      {error && (
        <div className="error-toast" onClick={clearError}>
          {error}
        </div>
      )}
    </div>
  );
}
