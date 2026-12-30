// Frostline Curling — main loop: state machine across aim, slide, scoring and the AI opponent.
import { SHEET_W, SHEET_H, HOUSE_CX, HOUSE_CY, STONES_PER_END, STONE_R, TEAM_NAMES, RING_R } from './config.js';
import { newMatch, deliver, nextThrower } from './world.js';
import { stepStones } from './physics.js';
import { draw } from './render.js';
import { makeInput } from './input.js';
import { stoneGrowl, brushHiss, chime, audio, stoneClack } from './audio.js';
import { musicStart, musicToggle } from './music.js';
import { hooks } from './physics.js';

const canvas = document.getElementById('ice');
canvas.width = SHEET_W; canvas.height = SHEET_H;
const ctx = canvas.getContext('2d');

const state = {
  m: newMatch(),
  aim: { aimX: HOUSE_CX, aimY: HOUSE_CY, power: 0, x0: HOUSE_CX, charging: false },
  releaseThrow: false,
  sweepBoost: false,
  newMatch: false,
  settleTimer: 0,
};
const input = makeInput(canvas, state);

// stone collision clacks, scaled by impact strength
hooks.onCollide = (impact) => stoneClack(impact);

// H toggles the help overlay (hidden by default, so nothing changes visually unless asked)
let helpEl = null;
function helpToggle() {
  if (!helpEl) {
    helpEl = document.createElement('div');
    helpEl.style.cssText = 'position:absolute;left:50%;top:24px;transform:translateX(-50%);z-index:9;' +
      'background:rgba(12,24,38,.92);color:#dfeaf5;padding:14px 20px;border-radius:10px;font:13px/1.7 sans-serif;max-width:520px';
    helpEl.innerHTML = '<b>Frostline Curling — how to play</b><br>' +
      'Aim with the mouse — hold to charge power, release to throw.<br>' +
      'Hold the mouse button while the stone slides to sweep (faster, straighter).<br>' +
      'H — this help · M — rink music on/off.<br>' +
      'Closest stone to the button scores the end; the hammer team throws last.';
    document.body.appendChild(helpEl);
  } else {
    helpEl.style.display = helpEl.style.display === 'none' ? '' : 'none';
  }
}

function throwStone(team, aimX, power, curl) {
  const y0 = 690;
  const dx = HOUSE_CX - aimX;
  const dist = 690 - HOUSE_CY;
  // v0 ≈ distance/41 with FRICTION 0.976: 500 px (hack to the button) needs v0 ≈ 12
  const speed = 5 + power * 10;
  // initial velocity aimed at the target point, curl bends the path en route
  const vy = -speed * dist / Math.hypot(dx * 1.6, dist);
  const vx = speed * dx * 1.6 / Math.hypot(dx * 1.6, dist);
  deliver(state.m, team, aimX, vx * 0.45 + curl * 1.2, vy, power);
  state.m.stones[state.m.stones.length - 1].spin = curl >= 0 ? 1 : -1;
  stoneGrowl(1 + power * 0.3);
}

function aiThink() {
  // strategic shot selection: takeout the opponent's shot stone, else draw/guard
  const m = state.m;
  const inHouse = m.stones
    .filter(s => !s.out && Math.hypot(s.x - HOUSE_CX, s.y - HOUSE_CY) <= RING_R[0] + STONE_R * 0.5)
    .map(s => ({ s, d: Math.hypot(s.x - HOUSE_CX, s.y - HOUSE_CY) }))
    .sort((a, b) => a.d - b.d);
  const shot = inHouse[0];
  const r = state.m.rng();
  if (shot && shot.s.team === 0 && r < 0.55) {
    // takeout: throw at the opponent's closest stone with enough weight to move it
    const curl = (HOUSE_CX - shot.s.x) * 0.010;
    throwStone(1, shot.s.x, 0.78, curl);
    return;
  }
  // pick a target: draw to the button most times, guard or peel sometimes
  let tx = HOUSE_CX, ty = HOUSE_CY;
  if (r < 0.18) { tx = HOUSE_CX + (state.m.rng() - 0.5) * 180; ty = HOUSE_CY - 120; }   // guard
  else if (r < 0.30) { tx = HOUSE_CX + (state.m.rng() - 0.5) * 260; ty = HOUSE_CY + 40; } // wide corner
  else { tx = HOUSE_CX + (state.m.rng() - 0.5) * 60; ty = HOUSE_CY + (state.m.rng() - 0.5) * 40; }
  const power = 0.45 + state.m.rng() * 0.4;
  const curl = (state.m.rng() - 0.5) * 1.6;
  throwStone(1, tx, power, curl);
}

function tick(t) {
  const m = state.m;
  if (state.newMatch) { state.m = newMatch(); state.newMatch = false; }

  if (m.phase === 'aim') {
    state.aim.power = input.power(t);
    if (m.thrower === 1) {
      m.message = `${TEAM_NAMES[1]} are thinking...`;
      if (!state.aiTimer) state.aiTimer = t;
      if (t - state.aiTimer > 900) { state.aiTimer = 0; aiThink(); }
    } else {
      m.message = 'Aim with the mouse — hold to charge, release to throw';
      if (state.releaseThrow) {
        state.releaseThrow = false;
        if (state.aim.power > 0.08) throwStone(0, state.aim.x0, state.aim.power, (state.aim.aimX - HOUSE_CX) / SHEET_W * 2.2);
      }
    }
  }

  if (m.phase === 'slide') {
    const boosting = state.sweepBoost || m.thrower === 1;
    // deterministic fixed-timestep physics: one step per 16.667ms regardless of the
    // display refresh rate, so 60Hz and 120Hz play exactly the same match
    const now = t;
    state.acc = (state.acc || 0) + Math.min(100, now - (state.lastT ?? now));
    state.lastT = now;
    const boost = boosting ? 1.02 : 1.0;
    let settled = false;
    while (state.acc >= 16.667) {
      state.acc -= 16.667;
      const lead = m.stones.find(s => !s.settled);
      if (lead) {
        // brush trail follows the running stone; sweeping (boost) keeps the line bright
        m.brush.push({ x: lead.x, y: lead.y + STONE_R + 2, at: Date.now() });
        if (m.brush.length > 900) m.brush.shift();
      }
      settled = stepStones(m.stones, boost) || settled;
    }
    if (!boosting) brushHiss(false);
    if (settled) {
      // mark stones out of play (past the back line or off the sheet end)
      for (const s of m.stones) if (s.y > 660 || s.y < 40) s.out = true;
      brushHiss(false);
      m.phase = 'between';
      state.settleTimer = t;
    }
  }

  if (m.phase === 'between' && t - state.settleTimer > 700) {
    const act = nextThrower(m);
    if (act === 'next' || act === 'aim') { state.aiTimer = 0; m.lastScored = null; }
    if (act === 'match') chime(880); else chime(560);
  }

  draw(ctx, m, state.aim);
  requestAnimationFrame(tick);
}
// small test hook: lets a play-test script drive throws, read state and step frames by hand
window.__frost = { state, throwStone, step: safeTick, t: 0 };
function safeTick(t) {
  try { tick(t); } catch (err) { window.__frost.err = String(err && err.stack || err); }
}
requestAnimationFrame(safeTick);

// the rink song: starts on the first click or keypress, M toggles it
const startMusic = () => musicStart();
window.addEventListener('pointerdown', startMusic, { once: true });
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') musicToggle();
  if (e.code === 'KeyH') helpToggle();
});
