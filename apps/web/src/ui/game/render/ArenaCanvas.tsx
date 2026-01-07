import { useEffect, useRef } from "react";
import "./ArenaCanvas.css";

const CANVAS_WIDTH = 340;
const CANVAS_HEIGHT = 520;
const BORDER_THICKNESS = 20;
const CORNER_RADIUS = 30;

// Inner arena dimensions
const ARENA_X = BORDER_THICKNESS;
const ARENA_Y = BORDER_THICKNESS;
const ARENA_WIDTH = CANVAS_WIDTH - BORDER_THICKNESS * 2;
const ARENA_HEIGHT = CANVAS_HEIGHT - BORDER_THICKNESS * 2;

export function ArenaCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw the thick 3D border (like pool table cushions)
    drawArenaBorder(ctx);

    // Draw inner arena floor
    drawArenaFloor(ctx);

    // Draw goals with depth
    drawGoal(ctx, CANVAS_WIDTH / 2, ARENA_Y + 15, "top");
    drawGoal(ctx, CANVAS_WIDTH / 2, ARENA_Y + ARENA_HEIGHT - 15, "bottom");

    // Draw hexagon obstacles
    // Upper-left cluster
    drawHexagon(ctx, 80, 180, 20);
    drawHexagon(ctx, 105, 200, 20);
    drawHexagon(ctx, 130, 180, 20);

    // Lower-left cluster
    drawHexagon(ctx, 80, 340, 20);
    drawHexagon(ctx, 105, 360, 20);
    drawHexagon(ctx, 130, 340, 20);

    // Right cluster
    drawHexagon(ctx, 235, 250, 20);
    drawHexagon(ctx, 260, 270, 20);
    drawHexagon(ctx, 235, 290, 20);

    // Draw core ball
    drawCoreBall(ctx, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10, 26);

    // Draw three orbs below core
    drawOrb(ctx, CANVAS_WIDTH / 2 - 40, CANVAS_HEIGHT / 2 + 70, 12);
    drawOrb(ctx, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 85, 12);
    drawOrb(ctx, CANVAS_WIDTH / 2 + 40, CANVAS_HEIGHT / 2 + 70, 12);

  }, []);

  return (
    <div className="arena-container">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="arena-canvas"
      />
    </div>
  );
}

function drawArenaBorder(ctx: CanvasRenderingContext2D) {
  // Outer rounded rectangle path
  const outerPath = new Path2D();
  roundedRect(outerPath, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, CORNER_RADIUS + 10);

  // Inner rounded rectangle path (cutout)
  const innerPath = new Path2D();
  roundedRect(innerPath, ARENA_X, ARENA_Y, ARENA_WIDTH, ARENA_HEIGHT, CORNER_RADIUS);

  ctx.save();

  // Draw outer shape with gradient (3D effect)
  const borderGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  borderGradient.addColorStop(0, "#2A1B4A");
  borderGradient.addColorStop(0.3, "#1A0D30");
  borderGradient.addColorStop(0.5, "#3D2266");
  borderGradient.addColorStop(0.7, "#1A0D30");
  borderGradient.addColorStop(1, "#2A1B4A");

  ctx.fillStyle = borderGradient;
  ctx.fill(outerPath);

  // Cut out the inner area
  ctx.globalCompositeOperation = "destination-out";
  ctx.fill(innerPath);
  ctx.globalCompositeOperation = "source-over";

  // Draw inner edge highlight (top-left light)
  ctx.strokeStyle = "rgba(100, 60, 150, 0.6)";
  ctx.lineWidth = 3;
  ctx.stroke(innerPath);

  // Draw outer glow
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 20;
  ctx.strokeStyle = "rgba(0, 229, 255, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke(outerPath);

  // Draw inner bevel (depth effect)
  drawInnerBevel(ctx);

  ctx.restore();
}

function drawInnerBevel(ctx: CanvasRenderingContext2D) {
  ctx.save();

  // Top inner edge (lighter - light coming from top)
  ctx.strokeStyle = "rgba(150, 100, 200, 0.5)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ARENA_X + CORNER_RADIUS, ARENA_Y);
  ctx.lineTo(ARENA_X + ARENA_WIDTH - CORNER_RADIUS, ARENA_Y);
  ctx.stroke();

  // Left inner edge
  ctx.strokeStyle = "rgba(150, 100, 200, 0.3)";
  ctx.beginPath();
  ctx.moveTo(ARENA_X, ARENA_Y + CORNER_RADIUS);
  ctx.lineTo(ARENA_X, ARENA_Y + ARENA_HEIGHT - CORNER_RADIUS);
  ctx.stroke();

  // Bottom inner edge (darker - shadow)
  ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
  ctx.beginPath();
  ctx.moveTo(ARENA_X + CORNER_RADIUS, ARENA_Y + ARENA_HEIGHT);
  ctx.lineTo(ARENA_X + ARENA_WIDTH - CORNER_RADIUS, ARENA_Y + ARENA_HEIGHT);
  ctx.stroke();

  // Right inner edge (darker)
  ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
  ctx.beginPath();
  ctx.moveTo(ARENA_X + ARENA_WIDTH, ARENA_Y + CORNER_RADIUS);
  ctx.lineTo(ARENA_X + ARENA_WIDTH, ARENA_Y + ARENA_HEIGHT - CORNER_RADIUS);
  ctx.stroke();

  ctx.restore();
}

function drawArenaFloor(ctx: CanvasRenderingContext2D) {
  ctx.save();

  // Floor gradient (subtle radial)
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

  // Add subtle grid/texture lines
  ctx.strokeStyle = "rgba(0, 229, 255, 0.05)";
  ctx.lineWidth = 1;

  // Horizontal center line
  ctx.beginPath();
  ctx.moveTo(ARENA_X + 20, CANVAS_HEIGHT / 2);
  ctx.lineTo(ARENA_X + ARENA_WIDTH - 20, CANVAS_HEIGHT / 2);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 50, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawGoal(ctx: CanvasRenderingContext2D, x: number, y: number, position: "top" | "bottom") {
  const goalWidth = 100;
  const goalDepth = 25;
  const goalHeight = 8;

  ctx.save();

  const isTop = position === "top";
  const depthDirection = isTop ? 1 : -1;

  // Goal "pocket" - 3D depth effect
  // Back wall of goal (darker)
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

  // Goal floor gradient (depth illusion)
  const floorGradient = ctx.createLinearGradient(
    x, y,
    x, y + goalDepth * depthDirection
  );
  floorGradient.addColorStop(0, "rgba(0, 229, 255, 0.3)");
  floorGradient.addColorStop(1, "rgba(0, 229, 255, 0.05)");
  ctx.fillStyle = floorGradient;
  ctx.fill();

  // Goal opening edge (glowing line)
  ctx.strokeStyle = "#00E5FF";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.moveTo(x - goalWidth / 2, y);
  ctx.lineTo(x + goalWidth / 2, y);
  ctx.stroke();

  // Side edges
  ctx.lineWidth = 2;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(x - goalWidth / 2, y);
  ctx.lineTo(x - goalWidth / 2 + 10, y + goalDepth * depthDirection);
  ctx.moveTo(x + goalWidth / 2, y);
  ctx.lineTo(x + goalWidth / 2 - 10, y + goalDepth * depthDirection);
  ctx.stroke();

  // "Cổng điểm" label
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

  // Hexagon fill (subtle)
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

function drawCoreBall(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save();

  // Outer glow
  ctx.shadowColor = "#FF4DFF";
  ctx.shadowBlur = 40;

  // Ball gradient
  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.2, "#00E5FF");
  gradient.addColorStop(0.6, "#8844FF");
  gradient.addColorStop(1, "#FF4DFF");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner ring
  ctx.strokeStyle = "rgba(0, 229, 255, 0.8)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawOrb(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save();

  // Glow
  ctx.shadowColor = "#00E5FF";
  ctx.shadowBlur = 15;

  // Gradient for 3D look
  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.3, "#00E5FF");
  gradient.addColorStop(1, "#0088AA");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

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
