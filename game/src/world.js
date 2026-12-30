// Frostline Curling — world state: match flow, ends, hammer, scoring, brush trail.
import { HOUSE_CX, HOUSE_CY, RING_R, STONE_R, ENDS, STONES_PER_END, TEAM_NAMES } from './config.js';
import { makeStone } from './physics.js';
import { makeRng } from './random.js';

export function newMatch(seed) {
  const rng = makeRng(seed ?? (Math.random() * 0xffffffff) >>> 0);
  return {
    rng,
    end: 1,
    ends: ENDS,
    hammer: 0,             // team index with last-stone advantage (the other team throws first)
    thrower: 1,
    thrown: 0,             // stones delivered this end (both teams)
    stones: [],
    scores: [0, 0],
    brush: [],             // recent brush trail points {x,y,t}
    sweeping: false,
    phase: 'aim',          // aim | slide | between | end | match
    message: 'End 1 — Ember Foxes throw first, Glacier Yetis hold the hammer',
    lastScored: null,
    endLog: [],            // {end, team, points} per completed end, for the line score
  };
}

export function scoreEnd(stones) {
  // count in-house stones, closest wins the end; only one team scores
  const inHouse = [];
  for (const st of stones) {
    const d = Math.hypot(st.x - HOUSE_CX, st.y - HOUSE_CY);
    if (d <= RING_R[0] + STONE_R * 0.5 && !st.out) inHouse.push({ team: st.team, d });
  }
  if (inHouse.length === 0) return { team: null, points: 0 };
  inHouse.sort((a, b) => a.d - b.d);
  const winner = inHouse[0].team;
  let points = 0;
  for (const s of inHouse) { if (s.team !== winner) break; points++; }
  return { team: winner, points };
}

export function deliver(m, team, x, vx, vy, power) {
  const y = 690;
  const st = makeStone(team, x, y, vx, vy);
  st.power = power;
  m.stones.push(st);
  m.thrown++;
  m.phase = 'slide';
  m.sweeping = true;
}

export function endOfEnd(m) {
  const res = scoreEnd(m.stones);
  if (res.team !== null) m.scores[res.team] += res.points;
  m.lastScored = res;
  m.endLog.push({ end: m.end, team: res.team, points: res.points });
  m.end++;
  m.stones = [];
  m.thrown = 0;
  m.brush = [];
  // the team that scored takes the hammer next end (or keeps it on a blank)
  if (res.team !== null) m.hammer = res.team;
  m.thrower = m.hammer;
  if (m.end > m.ends) {
    m.phase = 'match';
    const w = m.scores[0] === m.scores[1] ? null : (m.scores[0] > m.scores[1] ? 0 : 1);
    m.message = w === null
      ? `Tie game ${m.scores[0]}—${m.scores[1]}!`
      : `${TEAM_NAMES[w]} win the match ${m.scores[w]}—${m.scores[1 - w]}!`;
    return 'match';
  }
  m.phase = 'aim';
  m.message = `End ${m.end} — ${TEAM_NAMES[m.thrower]} have the hammer`;
  return 'next';
}

export function nextThrower(m) {
  if (m.thrown >= STONES_PER_END * 2) return endOfEnd(m);
  // alternate teams; hammer team throws last
  const done = m.thrown;
  m.thrower = m.hammer;
  if (done < STONES_PER_END * 2 - 1 - (m.hammer === 1 ? 0 : 0)) {
    // simple alternation starting from the non-hammer team
  }
  m.thrower = (m.thrown % 2 === 0) ? (1 - m.hammer) : m.hammer;
  m.phase = 'aim';
  return 'aim';
}
