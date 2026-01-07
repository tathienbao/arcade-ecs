import { useEffect, useRef, useCallback } from "react";
import type { GameState, Vec2 } from "../../../game/engine/types";
import "./ArenaCanvas.css";

const CANVAS_WIDTH = 340;
const CANVAS_HEIGHT = 520;
const BORDER_THICKNESS = 20;
const CORNER_RADIUS = 30;

const ARENA_X = BORDER_THICKNESS;
const ARENA_Y = BORDER_THICKNESS;
const ARENA_WIDTH = CANVAS_WIDTH - BORDER_THICKNESS * 2;
const ARENA_HEIGHT = CANVAS_HEIGHT - BORDER_THICKNESS * 2;

interface ArenaCanvasProps {
  gameState: GameState | null;
  onPointerDown: (pos: Vec2) => void;
  onPointerMove: (pos: Vec2) => void;
  onPointerUp: (pos: Vec2) => void;
}

export function ArenaCanvas({
  gameState,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: ArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Convert canvas coords to normalized (0-1)
  const canvasToNormalized = useCallback((canvasX: number, canvasY: number): Vec2 => {
    return {
      x: (canvasX - ARENA_X) / ARENA_WIDTH,
      y: (canvasY - ARENA_Y) / ARENA_HEIGHT,
    };
  }, []);

  // Convert normalized to canvas coords
  const normalizedToCanvas = useCallback((normX: number, normY: number): Vec2 => {
    return {
      x: ARENA_X + normX * ARENA_WIDTH,
      y: ARENA_Y + normY * ARENA_HEIGHT,
    };
  }, []);

  // Handle pointer events
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    onPointerDown(canvasToNormalized(x, y));
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [onPointerDown, canvasToNormalized]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    onPointerMove(canvasToNormalized(x, y));
  }, [onPointerMove, canvasToNormalized]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    onPointerUp(canvasToNormalized(x, y));
  }, [onPointerUp, canvasToNormalized]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw arena border
    drawArenaBorder(ctx);

    // Draw arena floor
    drawArenaFloor(ctx);

    // Draw goals
    drawGoal(ctx, CANVAS_WIDTH / 2, ARENA_Y + 25, "top");
    drawGoal(ctx, CANVAS_WIDTH / 2, ARENA_Y + ARENA_HEIGHT - 25, "bottom");

    if (!gameState) return;

    // Draw hex obstacles
    for (const body of gameState.bodies) {
      if (body.type === "hex") {
        const pos = normalizedToCanvas(body.pos.x, body.pos.y);
        const radius = body.radius * ARENA_WIDTH;
        drawHexagon(ctx, pos.x, pos.y, radius);
      }
    }

    // Draw orbs
    for (const body of gameState.bodies) {
      if (body.type === "orb") {
        const pos = normalizedToCanvas(body.pos.x, body.pos.y);
        const radius = body.radius * ARENA_WIDTH;
        const isSelected = body.id === gameState.selectedOrbId;
        const isCurrentPlayer = body.owner === gameState.currentTurn;
        drawOrb(ctx, pos.x, pos.y, radius, body.owner, isSelected, isCurrentPlayer);
      }
    }

    // Draw core
    const core = gameState.bodies.find((b) => b.type === "core");
    if (core) {
      const pos = normalizedToCanvas(core.pos.x, core.pos.y);
      const radius = core.radius * ARENA_WIDTH;
      drawCoreBall(ctx, pos.x, pos.y, radius);
    }

    // Draw aim line
    if (gameState.aimLine && gameState.selectedOrbId) {
      const selectedOrb = gameState.bodies.find((b) => b.id === gameState.selectedOrbId);
      if (selectedOrb) {
        const orbPos = normalizedToCanvas(selectedOrb.pos.x, selectedOrb.pos.y);
        const aimEnd = normalizedToCanvas(gameState.aimLine.end.x, gameState.aimLine.end.y);
        const aimStart = normalizedToCanvas(gameState.aimLine.start.x, gameState.aimLine.start.y);

        // Calculate direction (shoot in opposite direction of drag)
        const dragX = aimStart.x - aimEnd.x;
        const dragY = aimStart.y - aimEnd.y;
        const dragLen = Math.sqrt(dragX * dragX + dragY * dragY);

        if (dragLen > 5) {
          const maxLen = 100;
          const lineLen = Math.min(dragLen, maxLen);
          const dirX = dragX / dragLen;
          const dirY = dragY / dragLen;

          drawAimLine(ctx, orbPos.x, orbPos.y, orbPos.x + dirX * lineLen, orbPos.y + dirY * lineLen);
        }
      }
    }

  }, [gameState, normalizedToCanvas]);

  return (
    <div className="arena-container">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="arena-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: "none" }}
      />
    </div>
  );
}

// Drawing functions
function drawArenaBorder(ctx: CanvasRenderingContext2D) {
  const outerPath = new Path2D();
  roundedRect(outerPath, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, CORNER_RADIUS + 10);

  const innerPath = new Path2D();
  roundedRect(innerPath, ARENA_X, ARENA_Y, ARENA_WIDTH, ARENA_HEIGHT, CORNER_RADIUS);

  ctx.save();

  const borderGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  borderGradient.addColorStop(0, "#2A1B4A");
  borderGradient.addColorStop(0.3, "#1A0D30");
  borderGradient.addColorStop(0.5, "#3D2266");
  borderGradient.addColorStop(0.7, "#1A0D30");
  borderGradient.addColorStop(1, "#2A1B4A");

  ctx.fillStyle = borderGradient;
  ctx.fill(outerPath);

  ctx.globalCompositeOperation = "destination-out";
  ctx.fill(innerPath);
  ctx.globalCompositeOperation = "source-over";

  ctx.strokeStyle = "rgba(100, 60, 150, 0.6)";
  ctx.lineWidth = 3;
  ctx.stroke(innerPath);

  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 20;
  ctx.strokeStyle = "rgba(0, 229, 255, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke(outerPath);

  drawInnerBevel(ctx);
  ctx.restore();
}

function drawInnerBevel(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.strokeStyle = "rgba(150, 100, 200, 0.5)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ARENA_X + CORNER_RADIUS, ARENA_Y);
  ctx.lineTo(ARENA_X + ARENA_WIDTH - CORNER_RADIUS, ARENA_Y);
  ctx.stroke();

  ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
  ctx.beginPath();
  ctx.moveTo(ARENA_X + CORNER_RADIUS, ARENA_Y + ARENA_HEIGHT);
  ctx.lineTo(ARENA_X + ARENA_WIDTH - CORNER_RADIUS, ARENA_Y + ARENA_HEIGHT);
  ctx.stroke();
  ctx.restore();
}

function drawArenaFloor(ctx: CanvasRenderingContext2D) {
  ctx.save();
  const floorGradient = ctx.createRadialGradient(
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 0,
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, ARENA_WIDTH / 2
  );
  floorGradient.addColorStop(0, "#1A1030");
  floorGradient.addColorStop(1, "#0D0820");

  ctx.fillStyle = floorGradient;
  const floorPath = new Path2D();
  roundedRect(floorPath, ARENA_X, ARENA_Y, ARENA_WIDTH, ARENA_HEIGHT, CORNER_RADIUS);
  ctx.fill(floorPath);

  // Center line
  ctx.strokeStyle = "rgba(0, 229, 255, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ARENA_X + 20, CANVAS_HEIGHT / 2);
  ctx.lineTo(ARENA_X + ARENA_WIDTH - 20, CANVAS_HEIGHT / 2);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 40, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawGoal(ctx: CanvasRenderingContext2D, x: number, y: number, position: "top" | "bottom") {
  const goalWidth = 100;
  const goalDepth = 25;
  const isTop = position === "top";
  const depthDir = isTop ? 1 : -1;

  ctx.save();

  // Goal pocket
  ctx.fillStyle = "#000510";
  ctx.beginPath();
  if (isTop) {
    ctx.moveTo(x - goalWidth / 2, y);
    ctx.lineTo(x + goalWidth / 2, y);
    ctx.lineTo(x + goalWidth / 2 - 10, y + goalDepth);
    ctx.lineTo(x - goalWidth / 2 + 10, y + goalDepth);
  } else {
    ctx.moveTo(x - goalWidth / 2, y);
    ctx.lineTo(x + goalWidth / 2, y);
    ctx.lineTo(x + goalWidth / 2 - 10, y - goalDepth);
    ctx.lineTo(x - goalWidth / 2 + 10, y - goalDepth);
  }
  ctx.closePath();
  ctx.fill();

  const floorGradient = ctx.createLinearGradient(x, y, x, y + goalDepth * depthDir);
  floorGradient.addColorStop(0, "rgba(0, 229, 255, 0.3)");
  floorGradient.addColorStop(1, "rgba(0, 229, 255, 0.05)");
  ctx.fillStyle = floorGradient;
  ctx.fill();

  ctx.strokeStyle = "#00E5FF";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.moveTo(x - goalWidth / 2, y);
  ctx.lineTo(x + goalWidth / 2, y);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(x - goalWidth / 2, y);
  ctx.lineTo(x - goalWidth / 2 + 10, y + goalDepth * depthDir);
  ctx.moveTo(x + goalWidth / 2, y);
  ctx.lineTo(x + goalWidth / 2 - 10, y + goalDepth * depthDir);
  ctx.stroke();

  ctx.fillStyle = "#00E5FF";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.shadowBlur = 10;
  const labelY = isTop ? y + goalDepth + 18 : y - goalDepth - 10;
  ctx.fillText("Cổng điểm", x, labelY);

  ctx.restore();
}

function drawHexagon(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.fillStyle = "rgba(0, 229, 255, 0.1)";
  ctx.strokeStyle = "#00E5FF";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 10;

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const px = x + size * Math.cos(angle);
    const py = y + size * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  owner: "top" | "bottom" | null,
  isSelected: boolean,
  isCurrentPlayer: boolean
) {
  ctx.save();

  const color = owner === "top" ? "#FF4DFF" : "#00E5FF";
  const dimColor = owner === "top" ? "#882288" : "#006688";

  ctx.shadowColor = isSelected ? "#FFFFFF" : color;
  ctx.shadowBlur = isSelected ? 25 : 12;

  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.3, isCurrentPlayer ? color : dimColor);
  gradient.addColorStop(1, isCurrentPlayer ? color : dimColor);

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (isSelected) {
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.restore();
}

function drawCoreBall(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save();

  ctx.shadowColor = "#FF4DFF";
  ctx.shadowBlur = 40;

  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.2, "#00E5FF");
  gradient.addColorStop(0.6, "#8844FF");
  gradient.addColorStop(1, "#FF4DFF");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(0, 229, 255, 0.8)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawAimLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.save();

  ctx.strokeStyle = "#00E5FF";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 15;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Arrow head
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const arrowSize = 12;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - arrowSize * Math.cos(angle - Math.PI / 6), y2 - arrowSize * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - arrowSize * Math.cos(angle + Math.PI / 6), y2 - arrowSize * Math.sin(angle + Math.PI / 6));
  ctx.stroke();

  ctx.restore();
}

function roundedRect(path: Path2D, x: number, y: number, width: number, height: number, radius: number) {
  path.moveTo(x + radius, y);
  path.lineTo(x + width - radius, y);
  path.arcTo(x + width, y, x + width, y + radius, radius);
  path.lineTo(x + width, y + height - radius);
  path.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  path.lineTo(x + radius, y + height);
  path.arcTo(x, y + height, x, y + height - radius, radius);
  path.lineTo(x, y + radius);
  path.arcTo(x, y, x + radius, y, radius);
  path.closePath();
}
