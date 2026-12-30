// Frostline Curling — canvas renderer: sheet from above, house, stones, brush trail, HUD.
import { SHEET_W, SHEET_H, HOUSE_CX, HOUSE_CY, RING_R, STONE_R, TEAM_NAMES, TEAM_COLORS, TEAM_DARK } from './config.js';
import { scoreEnd } from './world.js';

// ice with a faint pebble stipple, drawn once into an offscreen canvas
let pebble = null;
export function buildPebble(ctx) {
  if (pebble) return pebble;
  const c = document.createElement('canvas');
  c.width = SHEET_W; c.height = SHEET_H;
  const p = c.getContext('2d');
  p.fillStyle = '#e8f2f7'; p.fillRect(0, 0, SHEET_W, SHEET_H);
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * SHEET_W, y = rnd() * SHEET_H, r = 0.6 + rnd() * 1.6;
    p.fillStyle = `rgba(${190 + (rnd() * 30) | 0}, ${205 + (rnd() * 25) | 0}, ${225 + (rnd() * 25) | 0}, 0.5)`;
    p.beginPath(); p.arc(x, y, r, 0, Math.PI * 2); p.fill();
  }
  pebble = c;
  return c;
}

export function draw(ctx, m, aim) {
  ctx.drawImage(buildPebble(ctx), 0, 0);
  drawSheetLines(ctx);
  drawHouse(ctx);
  drawBrushTrail(ctx, m);
  drawStones(ctx, m);
  if (m.phase === 'aim') drawAim(ctx, m, aim);
  drawHud(ctx, m);
  drawBanner(ctx, m);
}

function drawSheetLines(ctx) {
  ctx.strokeStyle = '#9db6c4'; ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  for (const y of [560, 640]) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(SHEET_W - 60, y); ctx.stroke(); }
  ctx.setLineDash([]);
  // side lines of the playing sheet
  ctx.strokeStyle = '#b9cdd8'; ctx.lineWidth = 3;
  ctx.strokeRect(18, 10, SHEET_W - 36, SHEET_H - 20);
  // hack marker at the bottom
  ctx.fillStyle = '#7a8a94';
  ctx.fillRect(SHEET_W / 2 - 14, SHEET_H - 14, 28, 6);
}

function drawHouse(ctx) {
  const rings = ['#ffffff', '#2e9bd6', '#ffffff', '#e23b3b'];
  for (let i = 0; i < RING_R.length; i++) {
    ctx.beginPath();
    ctx.arc(HOUSE_CX, HOUSE_CY, RING_R[i], 0, Math.PI * 2);
    ctx.fillStyle = rings[i]; ctx.fill();
    ctx.strokeStyle = '#8fa5b2'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  // the pin at the button's centre
  ctx.fillStyle = '#33424c';
  ctx.beginPath(); ctx.arc(HOUSE_CX, HOUSE_CY, 3, 0, Math.PI * 2); ctx.fill();
}

function drawStones(ctx, m) {
  for (const st of m.stones) {
    const moving = !st.settled;
    // shadow
    ctx.fillStyle = 'rgba(40,60,75,0.25)';
    ctx.beginPath(); ctx.arc(st.x + 3, st.y + 4, STONE_R, 0, Math.PI * 2); ctx.fill();
    // granite body
    const g = ctx.createRadialGradient(st.x - 5, st.y - 6, 3, st.x, st.y, STONE_R);
    g.addColorStop(0, '#cfd6da'); g.addColorStop(1, '#8a949b');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R, 0, Math.PI * 2); ctx.fill();
    // granite flecks (deterministic per stone)
    let fs = (st.seed ??= (Math.abs(Math.round(st.x * 97 + st.y * 31)) | 1));
    for (let f = 0; f < 7; f++) {
      fs = (fs * 1103515245 + 12345) & 0x7fffffff;
      const a = fs / 0x7fffffff;
      fs = (fs * 1103515245 + 12345) & 0x7fffffff;
      const b = fs / 0x7fffffff;
      const fx = st.x + (a * 2 - 1) * (STONE_R - 6), fy = st.y + (b * 2 - 1) * (STONE_R - 6);
      if ((fx - st.x) ** 2 + (fy - st.y) ** 2 > (STONE_R - 7) ** 2) continue;
      ctx.fillStyle = a > 0.5 ? 'rgba(60,70,78,0.45)' : 'rgba(240,244,247,0.55)';
      ctx.beginPath(); ctx.arc(fx, fy, 1.2 + b * 1.6, 0, Math.PI * 2); ctx.fill();
    }
    // team handle ring
    ctx.strokeStyle = TEAM_COLORS[st.team]; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R - 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = TEAM_DARK[st.team];
    ctx.beginPath(); ctx.arc(st.x, st.y, 5, 0, Math.PI * 2); ctx.fill();
    if (moving) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R + 3, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawBrushTrail(ctx, m) {
  // batch by alpha bucket: 5 paths instead of one stroke per segment (up to 899)
  const now = performance.now();
  const buckets = [];
  for (let i = 1; i < m.brush.length; i++) {
    const age = Math.max(0, 1 - (now - m.brush[i].at) / 20000);
    if (age <= 0) continue;
    const k = Math.min(4, (age * 5) | 0);
    (buckets[k] ??= []).push(m.brush[i - 1], m.brush[i]);
  }
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const pts = buckets[k];
    if (!pts) continue;
    ctx.strokeStyle = `rgba(175, 222, 246, ${0.55 * (k + 0.5) / 5})`;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.stroke();
  }
}

function drawAim(ctx, m, aim) {
  // aiming line from the hack through the aimed point
  const x0 = aim.x0, y0 = 690;
  ctx.strokeStyle = m.thrower === 0 ? 'rgba(60,140,220,0.85)' : 'rgba(220,110,50,0.85)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(aim.aimX, aim.aimY, HOUSE_CX + (aim.aimX - HOUSE_CX) * 1.1, HOUSE_CY);
  ctx.stroke();
  ctx.setLineDash([]);
  // power gauge
  const gw = 220, gx = SHEET_W - 260, gy = SHEET_H - 46;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(gx, gy, gw, 18);
  const grd = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grd.addColorStop(0, '#7fd66f'); grd.addColorStop(0.6, '#f2d24b'); grd.addColorStop(1, '#e2543b');
  ctx.fillStyle = grd;
  ctx.fillRect(gx, gy, gw * aim.power, 18);
  ctx.strokeStyle = '#4a5a66'; ctx.strokeRect(gx, gy, gw, 18);
  ctx.fillStyle = '#28343c'; ctx.font = 'bold 13px system-ui';
  ctx.fillText('POWER', gx, gy - 6);
}

function drawHud(ctx, m) {
  // scoreboard strip at the top
  ctx.fillStyle = 'rgba(23,34,44,0.88)';
  ctx.fillRect(0, 0, SHEET_W, 56);
  ctx.font = 'bold 20px system-ui';
  for (let t = 0; t < 2; t++) {
    const x = t === 0 ? 24 : SHEET_W - 320;
    ctx.fillStyle = TEAM_COLORS[t];
    ctx.beginPath(); ctx.arc(x + 10, 28, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef4f8';
    ctx.fillText(TEAM_NAMES[t], x + 30, 35);
    ctx.fillText(String(m.scores[t]), t === 0 ? 300 : SHEET_W - 40, 35);
  }
  // end + hammer centre
  ctx.fillStyle = '#a8c4d4';
  ctx.font = 'bold 17px system-ui';
  ctx.fillText(`END ${Math.min(m.end, m.ends)}/${m.ends}`, SHEET_W / 2 - 58, 24);
  ctx.fillText(m.hammer === 0 ? 'hammer: Yetis' : 'hammer: Foxes', SHEET_W / 2 - 58, 46);
  // classic curling line score: one cell per completed end
  if (m.endLog.length) {
    const cw = 26, lx = SHEET_W / 2 - 100, ly = 34;
    ctx.font = 'bold 12px system-ui';
    for (let i = 0; i < Math.min(m.endLog.length, 6); i++) {
      const e = m.endLog[m.endLog.length - 1 - i];
      const cx = lx + i * cw;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(cx, ly, cw - 3, 16);
      if (e.team !== null) {
        ctx.fillStyle = TEAM_COLORS[e.team];
        ctx.fillText(String(e.points), cx + 8, ly + 13);
      } else {
        ctx.fillStyle = '#7f97a6';
        ctx.fillText('-', cx + 8, ly + 13);
      }
      ctx.fillStyle = '#7f97a6';
      ctx.font = '10px system-ui';
      ctx.fillText(String(e.end), cx + 8, ly - 2);
      ctx.font = 'bold 12px system-ui';
    }
  }
  // status line under the board
  ctx.fillStyle = '#3a4c58'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(m.message, SHEET_W / 2, 74);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, m) {
  if (m.phase !== 'match' && !(m.phase === 'aim' && m.lastScored && m.end === 1 && false)) return;
  ctx.fillStyle = 'rgba(15,24,32,0.72)';
  ctx.fillRect(0, SHEET_H / 2 - 58, SHEET_W, 116);
  ctx.fillStyle = '#f2f7fa'; ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui';
  ctx.fillText(m.message, SHEET_W / 2, SHEET_H / 2);
  ctx.font = '16px system-ui';
  if (m.phase === 'match') ctx.fillText('press R to start a new match', SHEET_W / 2, SHEET_H / 2 + 32);
  ctx.textAlign = 'left';
}
