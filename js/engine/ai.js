// Scelta delle mosse: valuta ogni casella raggiungibile e ogni bersaglio.
// Funziona per entrambe le parti, così i test possono giocare intere battaglie.

import { distance, neighbors } from './hex.js';
import { MAPS } from '../data/maps.js';
import { ABILITIES } from '../data/units.js';
import { abilitiesOf, act, alive, blocked, brazierAt, escortOf, info, isLit, move, preview, reachable, targets, unitAt, upkeep } from './battle.js';

const SKIP = new Set(['ripiega', 'varco', 'ordine', 'semina', 'fune']);

/** Passi necessari da ogni casella per arrivare accanto a uno dei bersagli. */
function field(S, goals, jump) {
  const dist = new Map(goals.map((i) => [i, 0]));
  const queue = [...goals];
  while (queue.length) {
    const at = queue.shift();
    for (const n of neighbors(S.w, S.h, at)) {
      if (dist.has(n) || !S.tiles[n] || 'CARF'.includes(S.tiles[n].t) || brazierAt(S, n)) continue;
      if (!goals.includes(at) && S.tiles[at].h - S.tiles[n].h > jump) continue;
      dist.set(n, dist.get(at) + 1);
      queue.push(n);
    }
  }
  return dist;
}

function goalsFor(S, u) {
  const goal = MAPS[S.mapId].goal;
  if (u.side === 'enemy') return alive(S, 'hero').map((x) => x.i);
  if (goal.type === 'fuochi') return S.braziers.filter((b) => !b.lit).map((b) => b.i);
  const foes = alive(S, 'enemy');
  const aims = goal.type === 'carri' ? foes.filter((x) => x.kind === 'carro') : goal.type === 'capo' ? foes.filter((x) => x.kind === goal.kind) : foes;
  return (aims.length ? aims : foes).map((x) => x.i);
}

function scoreAction(S, u, ab, target, from) {
  const a = ABILITIES[ab];
  const goal = MAPS[S.mapId].goal.type;
  if (a.power) {
    const p = preview(S, u, ab, target, from);
    if (!p) return -1;
    let s = Math.min(p.dmg, p.target.hp) + (p.kills ? 12 : 0) - p.counter * 0.6 - a.cost * 1.5;
    if (p.target.kind === 'nerea') s += 1;
    if (p.target.kind === 'carro') s += 8;
    if (p.target.kind === 'lume') s += 2;
    if (goal === 'capo' && p.target.kind === 'dravanti') s += 8;
    if (a.stun) s += 5;
    if (a.push || a.splash) s += 2;
    return s;
  }
  if (a.heal) return Math.min(a.heal, unitAt(S, target === from ? u.i : target).max - unitAt(S, target === from ? u.i : target).hp) * 0.9 - a.cost;
  if (ab === 'accendi') return goal === 'fuochi' ? 22 : goal === 'capo' ? 0 : 6;
  if (ab === 'soffoca') return u.side === 'hero' ? (alive(S, 'enemy').some((x) => x.kind === 'dravanti' && distance(S.w, x.i, target) <= 4) ? 14 : 2) : goal === 'fuochi' ? 13 : 8;
  if (ab === 'baluardo') return 3;
  return 0;
}

export function choose(S, u) {
  const spots = u.moved ? [u.i] : [...reachable(S, u).keys()];
  const dist = field(S, goalsFor(S, u), u.jump);
  const goal = MAPS[S.mapId].goal.type;
  // Fuori dalla fase di assalto le scorte restano ai loro posti.
  const near = Math.min(...alive(S, u.side === 'enemy' ? 'hero' : 'enemy').map((x) => distance(S.w, x.i, u.i)));
  const holds = u.side === 'enemy' && (goal === 'carri' || goal === 'capo') && near > u.mov + info(u).range[1] + 1 && S.turn < 4;
  const road = new Set(u.side === 'hero' ? escortOf(S)?.road : []);
  let best = { score: -Infinity, to: u.i, ab: null };
  for (const to of spots) {
    const d = dist.get(to) ?? 40;
    let base = -d * (holds ? 0 : 1.1) + S.tiles[to].h * 0.3 - (to === u.i ? 0 : 0.05);
    if (holds && to !== u.i) base -= 5;
    const lit = isLit(S, to);
    if (info(u).brume) base += lit ? -2 : 0;
    else base += lit ? 1 : 0;
    if (info(u).range[1] > 1) {
      const close = alive(S).filter((x) => x.side !== u.side && !info(x).object && distance(S.w, x.i, to) === 1).length;
      base -= close * 3;
    }
    if (road.has(to)) base -= 14;
    if (u.side === 'hero') {
      const threats = alive(S, 'enemy').filter((x) => !info(x).object && distance(S.w, x.i, to) <= x.mov + info(x).range[1]).length;
      base -= threats * (u.kind === 'tobia' ? 0.8 : u.kind === 'nerea' ? 4 : 2);
    }
    if (base > best.score) best = { score: base, to, ab: null };
    if (u.acted) continue;
    for (const ab of abilitiesOf(u)) {
      if (SKIP.has(ab) || (u.side === 'hero' && ABILITIES[ab].cost > S.flame)) continue;
      for (const target of targets(S, u, ab, to)) {
        const s = base * (u.side === 'hero' ? 0.7 : 0.3) + scoreAction(S, u, ab, target, to) + 4;
        if (s > best.score) best = { score: s, to, ab, target };
      }
    }
  }
  return best;
}

export function aiTurn(S, u) {
  const ev = u.side === 'enemy' ? upkeep(S, u) : [];
  if (info(u).object || u.hp <= 0 || (u.moved && u.acted)) return ev;
  const plan = choose(S, u);
  if (plan.to !== u.i) ev.push(...(move(S, u, plan.to) || []));
  if (plan.ab && !blocked(S, u, plan.ab)) ev.push(...(act(S, u, plan.ab, plan.target) || []));
  u.moved = u.acted = true;
  return ev;
}
