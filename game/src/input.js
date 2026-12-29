// Frostline Curling — pointer input: aim, charge power, release to throw.
export function makeInput(canvas, state) {
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  let charging = false, chargeT0 = 0;
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    state.aim.aimX = p.x; state.aim.aimY = Math.min(p.y, 640);
    state.aim.x0 = p.x;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (state.m.phase !== 'aim' || state.m.thrower !== 0) return;
    const p = pos(e);
    state.aim.aimX = p.x; state.aim.aimY = Math.min(p.y, 640);
    charging = true; chargeT0 = performance.now();
    state.aim.charging = true;
  });
  const release = () => {
    if (!charging) return;
    charging = false; state.aim.charging = false;
    state.releaseThrow = true; // main loop turns this into a delivery
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); state.sweepBoost = true; }
    if (e.key === 'r' || e.key === 'R') state.newMatch = true;
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ') state.sweepBoost = false; });
  return {
    power(t) { return charging ? Math.min(1, (t - chargeT0) / 1100) : state.aim.power; },
    isCharging: () => charging,
  };
}
