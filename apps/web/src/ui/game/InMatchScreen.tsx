import { ArenaCanvas } from "./render/ArenaCanvas";
import { BottomDragBar } from "./hud/BottomDragBar";
import { ReferenceOverlay } from "../dev/ReferenceOverlay";
import "./InMatchScreen.css";

export function InMatchScreen() {
  return (
    <div className="in-match-screen">
      <div className="arena-wrapper">
        <ArenaCanvas />
      </div>
      <BottomDragBar />
      <ReferenceOverlay />
    </div>
  );
}
