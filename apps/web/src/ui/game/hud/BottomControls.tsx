import { AbilityButton } from "./AbilityButton";
import { DragShotControl } from "./DragShotControl";
import "./BottomControls.css";

export function BottomControls() {
  return (
    <div className="bottom-controls">
      <DragShotControl />

      <div className="controls-row">
        <div className="ability-row">
          <AbilityButton label="Đẩy" variant="cyan" />
          <AbilityButton label="Đổi vị trí" variant="cyan" />
          <AbilityButton label="Lá chắn" variant="magenta" />
        </div>

        <button className="emoji-button">
          Gửi
          <br />
          emoji
        </button>
      </div>

      <button className="surrender-button">Đầu hàng</button>
    </div>
  );
}
