import { type Vec2, type Body, vec2, CONFIG } from "./types";

// Integrate velocity and position
export function integrate(body: Body, dt: number): void {
  if (!body.isDynamic) return;

  // Semi-implicit Euler
  // v = v + a*dt (no acceleration in this game)
  // p = p + v*dt
  body.pos.x += body.vel.x * dt;
  body.pos.y += body.vel.y * dt;

  // Apply damping
  const dampFactor = 1 - CONFIG.LINEAR_DAMPING * dt;
  body.vel.x *= dampFactor;
  body.vel.y *= dampFactor;

  // Stop if below threshold
  const speed = vec2.length(body.vel);
  if (speed < CONFIG.STOP_THRESHOLD) {
    body.vel.x = 0;
    body.vel.y = 0;
  }
}

// Circle-Wall collision
export function collideWalls(body: Body): boolean {
  if (!body.isDynamic) return false;
  let collided = false;

  // Left wall
  if (body.pos.x - body.radius < 0) {
    body.pos.x = body.radius;
    body.vel.x = -body.vel.x * CONFIG.WALL_RESTITUTION;
    collided = true;
  }
  // Right wall
  if (body.pos.x + body.radius > 1) {
    body.pos.x = 1 - body.radius;
    body.vel.x = -body.vel.x * CONFIG.WALL_RESTITUTION;
    collided = true;
  }
  // Top wall
  if (body.pos.y - body.radius < 0) {
    body.pos.y = body.radius;
    body.vel.y = -body.vel.y * CONFIG.WALL_RESTITUTION;
    collided = true;
  }
  // Bottom wall
  if (body.pos.y + body.radius > 1) {
    body.pos.y = 1 - body.radius;
    body.vel.y = -body.vel.y * CONFIG.WALL_RESTITUTION;
    collided = true;
  }

  return collided;
}

// Circle-Circle collision
export function collideCircles(a: Body, b: Body): boolean {
  if (!a.isDynamic && !b.isDynamic) return false;

  const diff = vec2.sub(b.pos, a.pos);
  const dist = vec2.length(diff);
  const minDist = a.radius + b.radius;

  if (dist >= minDist || dist === 0) return false;

  // Collision normal
  const normal = vec2.normalize(diff);

  // Separate bodies (positional correction)
  const overlap = minDist - dist;
  const totalMass = a.mass + b.mass;

  if (a.isDynamic) {
    const pushA = overlap * (b.mass / totalMass);
    a.pos.x -= normal.x * pushA;
    a.pos.y -= normal.y * pushA;
  }
  if (b.isDynamic) {
    const pushB = overlap * (a.mass / totalMass);
    b.pos.x += normal.x * pushB;
    b.pos.y += normal.y * pushB;
  }

  // Relative velocity
  const relVel = vec2.sub(a.vel, b.vel);
  const velAlongNormal = vec2.dot(relVel, normal);

  // Don't resolve if velocities are separating
  if (velAlongNormal < 0) return true;

  // Restitution
  const restitution = Math.min(a.restitution, b.restitution);

  // Impulse magnitude
  const j = -(1 + restitution) * velAlongNormal / (1 / a.mass + 1 / b.mass);

  // Apply impulse
  const impulse = vec2.scale(normal, j);
  if (a.isDynamic) {
    a.vel.x -= impulse.x / a.mass;
    a.vel.y -= impulse.y / a.mass;
  }
  if (b.isDynamic) {
    b.vel.x += impulse.x / b.mass;
    b.vel.y += impulse.y / b.mass;
  }

  return true;
}

// Circle-Polygon (Hex) collision
export function collideCirclePolygon(circle: Body, polygon: Body): boolean {
  if (!circle.isDynamic || !polygon.vertices) return false;

  const vertices = polygon.vertices.map((v) => ({
    x: v.x + polygon.pos.x,
    y: v.y + polygon.pos.y,
  }));

  // Find closest point on polygon to circle center
  let closestDist = Infinity;
  let closestPoint: Vec2 = { x: 0, y: 0 };
  let closestNormal: Vec2 = { x: 0, y: 0 };

  for (let i = 0; i < vertices.length; i++) {
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % vertices.length];

    const closest = closestPointOnSegment(circle.pos, p1, p2);
    const dist = vec2.distance(circle.pos, closest);

    if (dist < closestDist) {
      closestDist = dist;
      closestPoint = closest;
      // Normal from closest point to circle center
      closestNormal = vec2.normalize(vec2.sub(circle.pos, closest));
    }
  }

  // Check penetration
  if (closestDist >= circle.radius) return false;

  // Push circle out
  const penetration = circle.radius - closestDist;
  circle.pos.x += closestNormal.x * penetration;
  circle.pos.y += closestNormal.y * penetration;
  void closestPoint; // suppress unused warning

  // Reflect velocity
  const velDotNormal = vec2.dot(circle.vel, closestNormal);
  if (velDotNormal < 0) {
    circle.vel.x -= (1 + CONFIG.HEX_RESTITUTION) * velDotNormal * closestNormal.x;
    circle.vel.y -= (1 + CONFIG.HEX_RESTITUTION) * velDotNormal * closestNormal.y;
  }

  return true;
}

// Helper: closest point on line segment
function closestPointOnSegment(point: Vec2, a: Vec2, b: Vec2): Vec2 {
  const ab = vec2.sub(b, a);
  const ap = vec2.sub(point, a);
  const abLenSq = ab.x * ab.x + ab.y * ab.y;

  if (abLenSq === 0) return a;

  let t = vec2.dot(ap, ab) / abLenSq;
  t = Math.max(0, Math.min(1, t));

  return {
    x: a.x + ab.x * t,
    y: a.y + ab.y * t,
  };
}

// Check if body is stopped
export function isStopped(body: Body): boolean {
  if (!body.isDynamic) return true;
  return body.vel.x === 0 && body.vel.y === 0;
}

// Create hex vertices
export function createHexVertices(circumRadius: number): Vec2[] {
  const vertices: Vec2[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    vertices.push({
      x: circumRadius * Math.cos(angle),
      y: circumRadius * Math.sin(angle),
    });
  }
  return vertices;
}
