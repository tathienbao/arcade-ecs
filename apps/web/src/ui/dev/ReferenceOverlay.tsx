import { useState, useEffect } from "react";
import "./ReferenceOverlay.css";

export function ReferenceOverlay() {
  const [enabled, setEnabled] = useState(false);
  const [opacity, setOpacity] = useState(0.5);
  const [scaleMode, setScaleMode] = useState<"cover" | "contain">("contain");
  const [showPanel, setShowPanel] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("ref") === "1") {
      setEnabled(true);
    }
  }, []);

  // Don't render anything if not in ref mode
  const params = new URLSearchParams(window.location.search);
  if (params.get("ref") !== "1") return null;

  return (
    <>
      {/* Reference Image Overlay */}
      {enabled && (
        <div className="ref-overlay" style={{ opacity }}>
          <img
            src="/reference/inmatch.png"
            alt="Reference"
            className={`ref-image ref-image--${scaleMode}`}
          />
        </div>
      )}

      {/* Control Panel */}
      {showPanel && (
        <div className="ref-panel">
          <div className="ref-panel-header">
            <span>Reference Overlay</span>
            <button onClick={() => setShowPanel(false)}>×</button>
          </div>

          <label className="ref-checkbox">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            Show overlay
          </label>

          <label className="ref-slider">
            Opacity: {(opacity * 100).toFixed(0)}%
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
            />
          </label>

          <div className="ref-radio-group">
            <label>
              <input
                type="radio"
                checked={scaleMode === "contain"}
                onChange={() => setScaleMode("contain")}
              />
              Contain
            </label>
            <label>
              <input
                type="radio"
                checked={scaleMode === "cover"}
                onChange={() => setScaleMode("cover")}
              />
              Cover
            </label>
          </div>

          <div className="ref-hint">
            Tune CSS tokens in tokens.css to match
          </div>
        </div>
      )}

      {/* Reopen button */}
      {!showPanel && (
        <button className="ref-reopen" onClick={() => setShowPanel(true)}>
          REF
        </button>
      )}
    </>
  );
}
