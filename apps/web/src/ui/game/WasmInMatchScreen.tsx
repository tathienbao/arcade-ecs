import { useWasmGame } from "../../game/wasm/useWasmGame";
import { WasmArenaCanvas } from "./render/WasmArenaCanvas";
import type { AIDifficulty } from "../../game/wasm/types";
import "./InMatchScreen.css";

export function WasmInMatchScreen() {
  const {
    state,
    loading,
    error,
    events,
    aiDifficulty,
    shoot,
    reset,
    setAIDifficulty,
  } = useWasmGame("medium");

  const formatTime = (ms: number) => {
    const seconds = Math.ceil(ms / 1000);
    return `${seconds}s`;
  };

  const isPlayerTurn = state?.currentTurn === "bottom" && state?.phase === "AIM";
  const isAITurn = state?.currentTurn === "top" && state?.phase === "AIM";

  if (loading) {
    return (
      <div className="in-match-screen">
        <div className="loading-container">
          <div className="spinner" />
          <p>Loading game engine...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="in-match-screen">
        <div className="error-container">
          <p>Error: {error}</p>
          <button className="action-btn primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="in-match-screen">
      {/* Top HUD: Score & AI Info */}
      <div className="match-hud top-hud">
        <div className="player-info player-top">
          <span className="player-label">AI ({aiDifficulty})</span>
          <span className="player-score">{state?.score.top ?? 0}</span>
        </div>
        <div className="turn-indicator">
          {state?.phase === "MATCH_END" ? (
            <span className="winner-text">
              {state.winner === "top" ? "AI Thắng!" : "Bạn Thắng!"}
            </span>
          ) : (
            <>
              <span className="turn-label">
                {isPlayerTurn ? "Lượt của bạn" : isAITurn ? "AI đang suy nghĩ..." : ""}
              </span>
              {state?.phase === "AIM" && (
                <span className="turn-timer">{formatTime(state.turnTimeRemaining)}</span>
              )}
              {state?.phase === "RESOLVE" && (
                <span className="phase-label">Đang di chuyển...</span>
              )}
            </>
          )}
        </div>
        <div className="player-info player-bottom">
          <span className="player-label">Bạn</span>
          <span className="player-score">{state?.score.bottom ?? 0}</span>
        </div>
      </div>

      {/* Event Feed */}
      {events.length > 0 && (
        <div className="event-feed">
          {events.slice(0, 3).map((event, idx) => (
            <div key={idx} className="event-item">
              {event.message}
            </div>
          ))}
        </div>
      )}

      {/* Arena */}
      <div className="arena-wrapper">
        <WasmArenaCanvas
          gameState={state}
          onShoot={shoot}
          canShoot={isPlayerTurn}
        />
      </div>

      {/* Bottom Bar */}
      <div className="bottom-bar">
        {state?.phase === "MATCH_END" ? (
          <>
            <span className="drag-hint">Game Over</span>
            <div className="end-actions">
              <button className="action-btn primary" onClick={reset}>
                Chơi lại
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="drag-hint">
              {isPlayerTurn
                ? "Chạm vào bi cyan rồi kéo để bắn"
                : isAITurn
                ? "Chờ AI..."
                : "Đang xử lý..."}
            </span>
            {isPlayerTurn && (
              <div className="hint-animation">
                <span className="hint-arrow">↓</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* AI Difficulty Selector (only show at match end) */}
      {state?.phase === "MATCH_END" && (
        <div className="difficulty-selector">
          <span className="diff-label">Độ khó AI:</span>
          <div className="diff-buttons">
            {(["easy", "medium", "hard"] as AIDifficulty[]).map((diff) => (
              <button
                key={diff}
                className={`diff-btn ${aiDifficulty === diff ? "active" : ""}`}
                onClick={() => setAIDifficulty(diff)}
              >
                {diff === "easy" ? "Dễ" : diff === "medium" ? "Trung bình" : "Khó"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
