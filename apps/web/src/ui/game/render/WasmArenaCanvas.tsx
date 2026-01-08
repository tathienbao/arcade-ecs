import { useEffect, useRef, useCallback, useState } from "react";
import type { GameState, Orb } from "../../../game/wasm/types";
import "./ArenaCanvas.css";

const CANVAS_WIDTH = 340;
const CANVAS_HEIGHT = 520;
const BORDER_THICKNESS = 20;
const CORNER_RADIUS = 30;

const ARENA_X = BORDER_THICKNESS;
const ARENA_Y = BORDER_THICKNESS;
const ARENA_WIDTH = CANVAS_WIDTH - BORDER_THICKNESS * 2;
const ARENA_HEIGHT = CANVAS_HEIGHT - BORDER_THICKNESS * 2;

interface WasmArenaCanvasProps {
  gameState: GameState | null;
  onShoot: (vx: number, vy: number) => void;
  canShoot: boolean;
}

export function WasmArenaCanvas({ gameState, onShoot, canShoot }: WasmArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragEnd, setDragEnd] = useState<{ x: number; y: number } | null>(null);
  const [debugMode, setDebugMode] = useState(false);

  // Toggle debug mode with 'C' key
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'c' || e.key === 'C') {
        setDebugMode((prev) => !prev);
      }
    };
    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, []);

  // Convert canvas coords to normalized (0-1)
  const canvasToNormalized = useCallback((canvasX: number, canvasY: number) => {
    return {
      x: (canvasX - ARENA_X) / ARENA_WIDTH,
      y: (canvasY - ARENA_Y) / ARENA_HEIGHT,
    };
  }, []);

  // Convert normalized to canvas coords
  const normalizedToCanvas = useCallback((normX: number, normY: number) => {
    return {
      x: ARENA_X + normX * ARENA_WIDTH,
      y: ARENA_Y + normY * ARENA_HEIGHT,
    };
  }, []);

  // Handle pointer events
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!canShoot) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const norm = canvasToNormalized(x, y);

      // Check if clicking on player's core orb
      const playerCore = gameState?.orbs.find(
        (o) => o.owner === "bottom" && o.isCore
      );
      if (playerCore) {
        const dist = Math.sqrt(
          Math.pow(norm.x - playerCore.x, 2) + Math.pow(norm.y - playerCore.y, 2)
        );
        if (dist < playerCore.radius * 2) {
          setIsDragging(true);
          setDragStart(norm);
          setDragEnd(norm);
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }
      }
    },
    [canShoot, gameState, canvasToNormalized]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setDragEnd(canvasToNormalized(x, y));
    },
    [isDragging, canvasToNormalized]
  );

  const handlePointerUp = useCallback(() => {
    if (!isDragging || !dragStart || !dragEnd) return;

    const dx = dragEnd.x - dragStart.x;
    const dy = dragEnd.y - dragStart.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0.02) {
      // Minimum drag distance
      const power = 2.0; // Match backend MaxVelocity
      onShoot(-dx * power, -dy * power);
    }

    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
  }, [isDragging, dragStart, dragEnd, onShoot]);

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

    // Draw orbs
    for (const orb of gameState.orbs) {
      const pos = normalizedToCanvas(orb.x, orb.y);
      const radius = orb.radius * ARENA_WIDTH;
      const isPlayerCore = orb.owner === "bottom" && orb.isCore;
      drawOrb(ctx, pos.x, pos.y, radius, orb, isPlayerCore && canShoot);
    }

    // Debug mode: Draw hitboxes
    if (debugMode) {
      // Draw orb hitboxes
      for (const orb of gameState.orbs) {
        const pos = normalizedToCanvas(orb.x, orb.y);
        const radius = orb.radius * ARENA_WIDTH;

        ctx.strokeStyle = orb.isCore ? "#FFD700" : "#00FF00";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Draw center point
        ctx.fillStyle = "#FF0000";
        ctx.fillRect(pos.x - 2, pos.y - 2, 4, 4);

        // Draw coordinates
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "10px monospace";
        ctx.fillText(
          `(${orb.x.toFixed(2)}, ${orb.y.toFixed(2)})`,
          pos.x + radius + 5,
          pos.y
        );
      }

      // Draw goal zones
      const goalWidth = 0.3; // Same as Go constant
      const goalLeft = ((1.0 - goalWidth) / 2) * ARENA_WIDTH + ARENA_X;
      const goalRight = ((1.0 + goalWidth) / 2) * ARENA_WIDTH + ARENA_X;

      // Top goal zone (y < 0.08)
      ctx.strokeStyle = "#FF4DFF";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      const topGoalY = ARENA_Y + 0.08 * ARENA_HEIGHT;
      ctx.strokeRect(goalLeft, ARENA_Y, goalRight - goalLeft, topGoalY - ARENA_Y);
      ctx.fillStyle = "rgba(255, 77, 255, 0.1)";
      ctx.fillRect(goalLeft, ARENA_Y, goalRight - goalLeft, topGoalY - ARENA_Y);

      // Bottom goal zone (y > 0.92)
      ctx.strokeStyle = "#00E5FF";
      const bottomGoalY = ARENA_Y + 0.92 * ARENA_HEIGHT;
      ctx.strokeRect(
        goalLeft,
        bottomGoalY,
        goalRight - goalLeft,
        ARENA_Y + ARENA_HEIGHT - bottomGoalY
      );
      ctx.fillStyle = "rgba(0, 229, 255, 0.1)";
      ctx.fillRect(
        goalLeft,
        bottomGoalY,
        goalRight - goalLeft,
        ARENA_Y + ARENA_HEIGHT - bottomGoalY
      );

      // Draw goal walls
      ctx.strokeStyle = "#FFFF00";
      ctx.lineWidth = 3;
      ctx.setLineDash([]);

      // Top goal walls
      ctx.beginPath();
      ctx.moveTo(ARENA_X, ARENA_Y);
      ctx.lineTo(goalLeft, ARENA_Y);
      ctx.moveTo(goalRight, ARENA_Y);
      ctx.lineTo(ARENA_X + ARENA_WIDTH, ARENA_Y);
      ctx.stroke();

      // Bottom goal walls
      ctx.beginPath();
      ctx.moveTo(ARENA_X, ARENA_Y + ARENA_HEIGHT);
      ctx.lineTo(goalLeft, ARENA_Y + ARENA_HEIGHT);
      ctx.moveTo(goalRight, ARENA_Y + ARENA_HEIGHT);
      ctx.lineTo(ARENA_X + ARENA_WIDTH, ARENA_Y + ARENA_HEIGHT);
      ctx.stroke();

      // Labels
      ctx.fillStyle = "#FFFF00";
      ctx.font = "12px monospace";
      ctx.fillText("DEBUG MODE (C to toggle)", ARENA_X + 5, ARENA_Y + 15);
      ctx.fillText(`Goal width: ${goalWidth}`, ARENA_X + 5, ARENA_Y + 30);
    }

    ctx.setLineDash([]); // Reset dash

    // Draw aim line
    if (isDragging && dragStart && dragEnd) {
      const playerCore = gameState.orbs.find(
        (o) => o.owner === "bottom" && o.isCore
      );
      if (playerCore) {
        const corePos = normalizedToCanvas(playerCore.x, playerCore.y);

        // Calculate direction (opposite of drag)
        const dx = dragStart.x - dragEnd.x;
        const dy = dragStart.y - dragEnd.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0.02) {
          const maxLen = 100;
          const lineLen = Math.min(dist * ARENA_WIDTH * 2, maxLen);
          const dirX = dx / dist;
          const dirY = dy / dist;

          drawAimLine(
            ctx,
            corePos.x,
            corePos.y,
            corePos.x + dirX * lineLen,
            corePos.y + dirY * lineLen
          );
        }
      }
    }
  }, [gameState, normalizedToCanvas, isDragging, dragStart, dragEnd, canShoot, debugMode]);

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
        onPointerLeave={handlePointerUp}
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

  ctx.restore();
}

function drawArenaFloor(ctx: CanvasRenderingContext2D) {
  ctx.save();
  const floorGradient = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    0,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    ARENA_WIDTH / 2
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

function drawGoal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  position: "top" | "bottom"
) {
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

  ctx.restore();
}

function drawOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  orb: Orb,
  isHighlighted: boolean
) {
  ctx.save();

  let color: string;
  let dimColor: string;

  if (orb.owner === "top") {
    color = "#FF4DFF";
    dimColor = "#882288";
  } else if (orb.owner === "bottom") {
    color = "#00E5FF";
    dimColor = "#006688";
  } else {
    color = "#888888";
    dimColor = "#444444";
  }

  ctx.shadowColor = isHighlighted ? "#FFFFFF" : color;
  ctx.shadowBlur = isHighlighted ? 25 : orb.isCore ? 20 : 12;

  const gradient = ctx.createRadialGradient(
    x - radius * 0.3,
    y - radius * 0.3,
    0,
    x,
    y,
    radius
  );
  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.3, color);
  gradient.addColorStop(1, orb.isCore ? color : dimColor);

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Core indicator
  if (orb.isCore) {
    ctx.strokeStyle = "#FFD700";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#FFD700";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (isHighlighted) {
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(x, y, radius + 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAimLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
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
  ctx.lineTo(
    x2 - arrowSize * Math.cos(angle - Math.PI / 6),
    y2 - arrowSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - arrowSize * Math.cos(angle + Math.PI / 6),
    y2 - arrowSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();

  ctx.restore();
}

function roundedRect(
  path: Path2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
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
