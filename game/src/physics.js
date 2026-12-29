// Frostline Curling — stone physics: slide, curl (friction + sideways drift), collisions.
import { STONE_R, SHEET_W } from './config.js';

const FRICTION = 0.976;      // per-frame speed multiplier
const CURL_ACCEL = 0.00055;  // sideways drift grows as the stone slows
const WALL_X = 18;
const STOP_SPEED = 0.045;

export function makeStone(team, x, y, vx, vy) {
  return { team, x, y, vx, vy, settled: false, spin: team === 0 ? -1 : 1 };
}

// One physics tick for every moving stone; returns true when all settled.
export function stepStones(stones, dt) {
  let anyMoving = false;
  for (const st of stones) {
    if (st.settled) continue;
    const speed = Math.hypot(st.vx, st.vy);
    if (speed < STOP_SPEED) { st.vx = 0; st.vy = 0; st.settled = true; continue; }
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    // curl: sideways drift away from the direction of travel, stronger when slow
    const drag = (1 - FRICTION) * dt;
    st.vx -= st.vx * drag;
    st.vy -= st.vy * drag;
    st.x += st.spin * CURL_ACCEL * speed * st.vy * dt * -1;
    st.y += st.spin * CURL_ACCEL * speed * st.vx * dt;
    // side walls
    if (st.x < WALL_X + STONE_R) { st.x = WALL_X + STONE_R; st.vx = Math.abs(st.vx) * 0.4; }
    if (st.x > SHEET_W - WALL_X - STONE_R) { st.x = SHEET_W - WALL_X - STONE_R; st.vx = -Math.abs(st.vx) * 0.4; }
    anyMoving = true;
  }
  resolveCollisions(stones);
  return !anyMoving;
}

function resolveCollisions(stones) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const overlap = min - d;
      a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
      b.x += nx * overlap / 2; b.y += ny * overlap / 2;
      // elastic swap along the normal (equal masses)
      const avn = a.vx * nx + a.vy * ny;
      const bvn = b.vx * nx + b.vy * ny;
      if (avn - bvn <= 0) continue;
      a.vx += (bvn - avn) * nx; a.vy += (bvn - avn) * ny;
      b.vx += (avn - bvn) * nx; b.vy += (avn - bvn) * ny;
      a.settled = false; b.settled = false;
      // report each real impact (callers can attach a sound hook)
      if (hooks.onCollide) {
        const impact = Math.min(1, Math.abs(avn - bvn) / 14);
        hooks.onCollide(impact);
      }
    }
  }
}

export const hooks = { onCollide: null };
