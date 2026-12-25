// Regole della battaglia. Nessun riferimento al DOM o alla grafica:
// ogni azione aggiorna lo stato e restituisce la lista di eventi da animare.

import { distance, direction, neighbors, step } from './hex.js';
import { ABILITIES, BOONS, UNITS } from '../data/units.js';
import { MAPS } from '../data/maps.js';

const SOLID = 'CARF';
export const MAX_FLAME = 10;

export function createBattle(mapId, party, { boons = [], easy = false, extraFlame = 0 } = {}) {
  const map = MAPS[mapId];
  const w = map.rows[0].length;
  const S = {
    mapId, w, h: map.rows.length,
    tiles: map.rows.flat().map((c) => (c === '--' ? null : { h: +c[0], t: c[1] })),
    units: [], braziers: map.braziers.map(([x, y, lit]) => ({ i: y * w + x, lit })),
    learned: [], seeds: [], turn: 1, phase: 'player', over: null, easy, nextId: 1,
    falls: 0, flame: 4 + extraFlame + boons.reduce((n, b) => n + (BOONS[b].flame || 0), 0),
  };
  party.forEach((kind, n) => {
    const [x, y] = map.heroes[n];
    const u = addUnit(S, kind, 'hero', y * w + x);
    for (const b of boons.map((id) => BOONS[id])) {
      u.max += b.hp || 0;
      u.atk += b.atk || 0;
      u.mov += b.mov || 0;
      if (kind === 'nerea') u.light += b.light || 0;
    }
    u.hp = u.max;
    if (map.heroSkills) u.skills = [...u.skills, ...map.heroSkills];
  });
  if (map.escort) {
    const [x, y] = map.escort.path[0];
    addUnit(S, map.escort.kind, 'hero', y * w + x);
  }
  for (const [kind, x, y] of map.enemies) addUnit(S, kind, 'enemy', y * w + x);
  return S;
}

function addUnit(S, kind, side, i) {
  const d = UNITS[kind];
  const u = {
    id: S.nextId++, kind, side, i, hp: d.hp, max: d.hp, atk: d.atk, def: d.def, mov: d.mov, jump: d.jump,
    light: d.light || 0, skills: d.skills, moved: false, acted: false, guard: false, stun: false,
  };
  S.units.push(u);
  return u;
}

export const info = (u) => UNITS[u.kind];
export const alive = (S, side) => S.units.filter((u) => u.hp > 0 && (!side || u.side === side));
export const unitAt = (S, i) => S.units.find((u) => u.hp > 0 && u.i === i);
export const byId = (S, id) => S.units.find((u) => u.id === id);
export const brazierAt = (S, i) => S.braziers.find((b) => b.i === i);
const solid = (S, i) => !S.tiles[i] || SOLID.includes(S.tiles[i].t) || !!brazierAt(S, i);
export const isFree = (S, i) => i >= 0 && !solid(S, i) && !unitAt(S, i);

export function lightSources(S) {
  return [
    ...S.braziers.filter((b) => b.lit).map((b) => ({ i: b.i, r: 2 })),
    ...S.seeds.map((s) => ({ i: s.i, r: s.r })),
    ...alive(S).filter((u) => u.light).map((u) => ({ i: u.i, r: u.light })),
  ];
}
export const isLit = (S, i) => lightSources(S).some((s) => distance(S.w, s.i, i) <= s.r);
export function lightMap(S) {
  const src = lightSources(S);
  return S.tiles.map((t, i) => !!t && src.some((s) => distance(S.w, s.i, i) <= s.r));
}

// --- movimento -------------------------------------------------------------

function explore(S, u) {
  const seen = new Map([[u.i, { cost: 0, prev: -1 }]]);
  const queue = [u.i];
  while (queue.length) {
    queue.sort((a, b) => seen.get(a).cost - seen.get(b).cost);
    const at = queue.shift();
    for (const n of neighbors(S.w, S.h, at)) {
      if (solid(S, n)) continue;
      const other = unitAt(S, n);
      if (other && other !== u && other.side !== u.side) continue;
      const climb = S.tiles[n].h - S.tiles[at].h;
      if (climb > u.jump || -climb > u.jump + 1) continue;
      const cost = seen.get(at).cost + (S.tiles[n].t === 'n' ? 2 : 1);
      if (cost > u.mov || (seen.has(n) && seen.get(n).cost <= cost)) continue;
      seen.set(n, { cost, prev: at });
      queue.push(n);
    }
  }
  return seen;
}

/** Caselle in cui l'unità può fermarsi, partenza compresa. Gli alleati si attraversano soltanto. */
export function reachable(S, u) {
  return new Map([...explore(S, u)].filter(([i]) => i === u.i || !unitAt(S, i)));
}

export function pathTo(S, u, dest) {
  const seen = explore(S, u);
  const path = [];
  for (let i = dest; i !== -1; i = seen.get(i).prev) path.unshift(i);
  return path;
}

export function move(S, u, dest) {
  if (u.moved || dest === u.i || !reachable(S, u).has(dest)) return null;
  const path = pathTo(S, u, dest);
  u.i = dest;
  u.moved = true;
  return u.light ? [{ t: 'move', id: u.id, path }, lightEvent(S)] : [{ t: 'move', id: u.id, path }];
}

// --- azioni ----------------------------------------------------------------

export const abilitiesOf = (u) => (info(u).object ? [] : ['attacco', ...u.skills, ...(u.side === 'hero' ? ['accendi'] : [])]);
export const rangeOf = (u, ab) => ABILITIES[ab].range || info(u).range;

/** Perché un'abilità non è usabile ora, oppure null se lo è. */
export function blocked(S, u, ab) {
  const a = ABILITIES[ab];
  if (a.usesMove ? u.moved : u.acted) return a.usesMove ? 'Si è già mosso' : 'Ha già agito';
  if (u.side === 'hero' && a.cost > S.flame) return `Servono ${a.cost} fiamme`;
  if (!targets(S, u, ab).length) return 'Nessun bersaglio';
  return null;
}

export function targets(S, u, ab, from = u.i) {
  const a = ABILITIES[ab];
  const [lo, hi] = rangeOf(u, ab);
  const at = (i) => (i === from ? u : i === u.i ? null : unitAt(S, i));
  const out = [];
  for (let i = 0; i < S.tiles.length; i++) {
    if (!S.tiles[i]) continue;
    const d = distance(S.w, from, i);
    if (d < lo || d > hi) continue;
    const v = at(i);
    const b = brazierAt(S, i);
    const near = Math.abs(S.tiles[i].h - S.tiles[from].h);
    let ok = false;
    switch (a.target) {
      case 'enemy': ok = v && v.side !== u.side && (hi > 1 || near <= 2); break;
      case 'other': ok = v && v !== u && !info(v).object; break;
      case 'ally': ok = v && v.side === u.side && !info(v).object && v.hp < v.max; break;
      case 'swap': ok = v && v !== u && v.side === u.side && !info(v).object; break;
      case 'spent': ok = v && v !== u && v.side === u.side && v.acted; break;
      case 'self': ok = v === u; break;
      case 'tile': ok = !solid(S, i); break;
      case 'fogtile': ok = isFree(S, i) && !isLit(S, i); break;
      case 'brazier': ok = b && !b.lit; break;
      case 'lit': ok = b && b.lit; break;
    }
    if (ok) out.push(i);
  }
  return out;
}

/** Caselle che un'unità può colpire nel prossimo turno, muovendosi prima. */
export function reach(S, u) {
  const out = new Set();
  let hi = 0;
  const bands = ['attacco', ...u.skills].filter((ab) => ABILITIES[ab].power && !info(u).object).map((ab) => rangeOf(u, ab));
  for (const b of bands) hi = Math.max(hi, b[1]);
  if (!hi || u.stun) return [];
  for (const from of reachable(S, u).keys()) {
    S.tiles.forEach((t, i) => {
      if (!t || out.has(i)) return;
      const d = distance(S.w, from, i);
      if (d <= hi && bands.some(([lo, top]) => d >= lo && d <= top && (top > 1 || Math.abs(t.h - S.tiles[from].h) <= 2))) out.add(i);
    });
  }
  return [...out];
}

/** La corona di Dravanti lo protegge finché un braciere arde entro 4 caselle. */
export const crowned = (S, u) => u.kind === 'dravanti' && S.braziers.some((b) => b.lit && distance(S.w, b.i, u.i) <= 4);

/** Vita sotto cui un colpo non può portarlo: a metà si ferma e cambia fase. */
const floorOf = (u) => (u.kind === 'dravanti' && !u.blaze ? Math.ceil(u.max / 2) : 0);

/** Danno previsto, con le voci che lo modificano. */
export function forecast(S, a, v, { power = 1, pierce = false, from = a.i, light = isLit(S, v.i), fromLight = isLit(S, from) } = {}) {
  const parts = [];
  let mult = 1;
  const add = (label, x) => { if (x) { parts.push([label, x]); mult += x; } };
  const dh = Math.max(-3, Math.min(3, S.tiles[from].h - S.tiles[v.i].h));
  add(dh > 0 ? 'Dall’alto' : 'Dal basso', dh * 0.12);
  const helpers = neighbors(S.w, S.h, v.i).filter((n) => {
    const o = unitAt(S, n);
    return o && o !== a && o.side === a.side && !info(o).object;
  }).length;
  add('Alleati attorno', Math.min(3, helpers) * 0.1);
  if (info(v).brume) add(light ? 'Bersaglio in luce' : 'Bersaglio nella bruma', light ? 0.25 : -0.25);
  if (info(a).brume) { if (!fromLight) add('Forza della bruma', 0.2); }
  else if (!fromLight) add('Colpisce al buio', -0.2);
  let dmg = Math.max(1, a.atk * power * mult - (pierce ? 0 : v.def));
  if (crowned(S, v)) { dmg *= 0.5; parts.push(['Corona accesa', -0.5]); }
  if (v.guard) { dmg *= 0.5; parts.push(['Baluardo', -0.5]); }
  else if (!info(v).object && neighbors(S.w, S.h, v.i).some((n) => { const o = unitAt(S, n); return o && o.side === v.side && o.guard; })) {
    dmg *= 0.67; parts.push(['Riparo di Tobia', -0.33]);
  }
  if (S.easy && a.side === 'enemy') dmg *= 0.7;
  dmg = Math.max(1, Math.round(dmg));
  const room = v.hp - floorOf(v);
  const turns = !!floorOf(v) && dmg >= room;
  return { dmg: turns ? room : dmg, parts, turns };
}

const canCounter = (S, v, i) =>
  !info(v).object && !v.stun && info(v).range[0] === 1 && distance(S.w, v.i, i) === 1 &&
  Math.abs(S.tiles[v.i].h - S.tiles[i].h) <= 2;

/** Anteprima completa di un attacco: danno, contrattacco, eventuale spinta. */
export function preview(S, u, ab, target, from = u.i) {
  const a = ABILITIES[ab];
  const v = unitAt(S, target);
  if (!v || v.side === u.side || !a.power) return null;
  const f = forecast(S, u, v, { power: a.power, pierce: a.pierce, from });
  const kills = f.dmg >= v.hp;
  let counter = 0;
  if (!kills && !a.stun && !a.push && !a.pull && canCounter(S, v, from)) counter = forecast(S, v, { ...u, i: from }, { power: 0.5 }).dmg;
  return { ...f, kills, counter, target: v };
}

function hurt(S, v, amount, ev, extra = {}) {
  if (v.hp <= 0) return;
  const floor = floorOf(v);
  const turns = floor > 0 && v.hp - amount <= floor;
  if (turns) amount = v.hp - floor;
  v.hp = Math.max(0, v.hp - amount);
  ev.push({ t: 'damage', id: v.id, amount, hp: v.hp, ...extra });
  if (turns) {
    v.blaze = true;
    for (const b of S.braziers) b.lit = true;
    ev.push({ t: 'blaze', id: v.id }, lightEvent(S));
  }
  if (v.hp > 0) return;
  ev.push({ t: 'die', id: v.id });
  if (v.kind === 'carro') {
    S.seeds.push({ i: v.i, r: 2, turns: 3 });
    ev.push({ t: 'blast', i: v.i }, lightEvent(S));
    for (const n of neighbors(S.w, S.h, v.i)) {
      const o = unitAt(S, n);
      if (o) hurt(S, o, 9, ev);
    }
  }
}

const lightEvent = (S) => ({
  t: 'light', map: lightMap(S), braziers: S.braziers.map((b) => b.lit), seeds: S.seeds.map((s) => s.i),
});

function shove(S, v, dir, steps, ev) {
  if (v.hp <= 0) return;
  const n = steps - (info(v).heavy || 0);
  for (let k = 0; k < n; k++) {
    const to = step(S.w, S.h, v.i, dir);
    if (to < 0 || !S.tiles[to]) {
      if (v.side === 'enemy' && !info(v).boss) {
        ev.push({ t: 'fall', id: v.id, dir });
        S.falls = (S.falls || 0) + 1;
        v.hp = 0;
        ev.push({ t: 'die', id: v.id, quiet: true });
      } else hurt(S, v, 8, ev, { note: 'Si aggrappa al bordo' });
      return;
    }
    const drop = S.tiles[v.i].h - S.tiles[to].h;
    if (solid(S, to) || unitAt(S, to) || drop < -1) {
      const o = unitAt(S, to);
      hurt(S, v, 4, ev, { note: 'Urto' });
      if (o) hurt(S, o, 4, ev, { note: 'Urto' });
      return;
    }
    const from = v.i;
    v.i = to;
    ev.push({ t: 'push', id: v.id, from, to });
    if (drop >= 2) { hurt(S, v, drop * 4, ev, { note: 'Caduta' }); if (v.hp <= 0) return; }
  }
}

export function act(S, u, ab, target) {
  const a = ABILITIES[ab];
  if (blocked(S, u, ab) || !targets(S, u, ab).includes(target)) return null;
  if (u.side === 'hero') S.flame -= a.cost;
  if (a.usesMove) u.moved = true; else u.acted = true;
  const v = unitAt(S, target);
  const ev = [{ t: 'use', id: u.id, ab, target, flame: S.flame }];

  if (a.power && v && v.side !== u.side) {
    const f = preview(S, u, ab, target);
    const around = a.splash ? neighbors(S.w, S.h, target).map((n) => unitAt(S, n)).filter((o) => o && o.side === v.side) : [];
    const burns = around.map((o) => [o, forecast(S, u, o, { power: a.splash }).dmg]);
    ev.push({ t: 'hit', id: u.id, ab, target });
    hurt(S, v, f.dmg, ev);
    for (const [o, d] of burns) hurt(S, o, d, ev);
    if (a.push) shove(S, v, direction(S.w, u.i, target), a.push, ev);
    if (a.stun && v.hp > 0 && !info(v).boss && !info(v).object) { v.stun = true; ev.push({ t: 'stun', id: v.id }); }
    if (f.counter && u.hp > 0 && v.hp > 0) {
      ev.push({ t: 'hit', id: v.id, ab: 'attacco', target: u.i, counter: true });
      hurt(S, u, f.counter, ev);
    }
  }
  if (a.pull && v) {
    for (let k = 0; k < a.pull && v.hp > 0 && distance(S.w, v.i, u.i) > 1; k++) {
      const to = neighbors(S.w, S.h, v.i)
        .filter((n) => distance(S.w, n, u.i) < distance(S.w, v.i, u.i) && isFree(S, n))
        .sort((x, y) => S.tiles[x].h - S.tiles[y].h)[0];
      if (to === undefined || (info(v).heavy || 0) > 1) break;
      const from = v.i;
      v.i = to;
      ev.push({ t: 'push', id: v.id, from, to });
    }
  }
  if (a.heal) {
    const n = Math.min(a.heal, v.max - v.hp);
    v.hp += n;
    ev.push({ t: 'heal', id: v.id, amount: n, hp: v.hp });
  }
  if (ab === 'semina') S.seeds.push({ i: target, r: 1, turns: 3 });
  if (ab === 'baluardo') { u.guard = true; ev.push({ t: 'guard', id: u.id }); }
  if (ab === 'accendi') brazierAt(S, target).lit = true;
  if (ab === 'soffoca') brazierAt(S, target).lit = false;
  if (ab === 'ripiega') {
    const mine = u.i;
    u.i = v.i;
    v.i = mine;
    ev.push({ t: 'swap', a: u.id, b: v.id });
  }
  if (ab === 'varco') { ev.push({ t: 'warp', id: u.id, to: target }); u.i = target; }
  if (ab === 'ordine') { v.acted = v.moved = false; ev.push({ t: 'ready', id: v.id }); }
  ev.push(lightEvent(S));
  checkEnd(S);
  return ev;
}

/** Tutto ciò che un colpo provocherà, spinte ed esplosioni comprese: lo gioca su una copia della battaglia. */
export function outcome(S, u, ab, target) {
  const T = JSON.parse(JSON.stringify(S));
  const v = unitAt(S, target);
  const ev = v && act(T, byId(T, u.id), ab, target);
  if (!ev) return null;
  const lost = S.units
    .map((x) => ({ unit: x, lose: x.hp - byId(T, x.id).hp, kills: x.hp > 0 && byId(T, x.id).hp <= 0 }))
    .filter((x) => x.lose > 0);
  const end = byId(T, v.id);
  return {
    lose: v.hp - end.hp,
    kills: end.hp <= 0,
    falls: ev.some((e) => e.t === 'fall' && e.id === v.id),
    to: end.i === v.i ? null : end.i,
    // Danni in più dopo il colpo: cadute e urti.
    notes: ev.filter((e) => e.t === 'damage' && e.id === v.id && e.note).map((e) => [e.note, e.amount]),
    counter: lost.find((x) => x.unit.id === u.id)?.lose || 0,
    others: lost.filter((x) => x.unit.id !== v.id && x.unit.id !== u.id),
    defeat: T.over === 'lost',
  };
}

// --- obiettivi facoltativi ---------------------------------------------------

const EXTRAS = {
  salvi: { text: () => 'Nessun eroe fuori gioco', done: (S) => S.units.every((u) => u.side !== 'hero' || u.hp > 0 || info(u).object) },
  bracieri: { text: () => 'Tutti i bracieri accesi alla vittoria', done: (S) => S.braziers.every((b) => b.lit) },
  dirupo: { text: () => 'Un nemico spinto oltre il bordo', done: (S) => S.falls > 0 },
  svelti: { text: (map) => `Vittoria entro il turno ${map.fast}`, done: (S, map) => S.turn <= map.fast },
};

/** Obiettivi facoltativi della mappa, con lo stato attuale. */
export function extras(S) {
  const map = MAPS[S.mapId];
  return map.extras.map((id) => ({ id, text: EXTRAS[id].text(map), done: !!EXTRAS[id].done(S, map) }));
}

// --- scorta ------------------------------------------------------------------

/** Chi va scortato e le caselle che gli restano da percorrere. */
export function escortOf(S) {
  const plan = MAPS[S.mapId].escort;
  if (!plan) return null;
  const unit = S.units.find((u) => u.kind === plan.kind);
  const path = plan.path.map(([x, y]) => y * S.w + x);
  return { unit, pace: plan.pace, road: path.slice(path.indexOf(unit.i) + 1) };
}

function advance(S) {
  const e = escortOf(S);
  if (!e || e.unit.hp <= 0) return [];
  const path = [e.unit.i];
  for (const i of e.road.slice(0, e.pace)) {
    if (unitAt(S, i)) break;
    path.push(i);
  }
  e.unit.i = path.at(-1);
  if (path.length > 1) return [{ t: 'move', id: e.unit.id, path }];
  return [{ t: 'stuck', id: e.unit.id }];
}

// --- turni -----------------------------------------------------------------

export function checkEnd(S) {
  if (S.over) return S.over;
  const goal = MAPS[S.mapId].goal;
  const foes = alive(S, 'enemy');
  const pending = MAPS[S.mapId].waves.some((w) => w.turn >= S.turn && !(w.turn === S.turn && S.phase === 'enemy'));
  const nerea = S.units.find((u) => u.kind === 'nerea');
  const escort = escortOf(S);
  if (nerea.hp <= 0 || (escort && escort.unit.hp <= 0)) return (S.over = 'lost');
  const won = {
    tutti: () => !foes.length && !pending,
    carri: () => !foes.some((u) => u.kind === 'carro'),
    // I bracieri devono resistere a un intero turno nemico.
    fuochi: () => S.phase === 'player' && S.fresh && S.braziers.every((b) => b.lit),
    scorta: () => !escort.road.length,
    capo: () => !foes.some((u) => u.kind === goal.kind),
  }[goal.type]();
  if (won) S.over = 'won';
  return S.over;
}

export function startEnemyPhase(S) {
  S.phase = 'enemy';
  const ev = [{ t: 'phase', phase: 'enemy' }];
  for (const u of alive(S, 'enemy')) { u.moved = u.acted = u.guard = false; }
  for (const wave of MAPS[S.mapId].waves.filter((x) => x.turn === S.turn)) {
    // Chi è in squadra può convincere i rinforzi a restare in disparte.
    if (wave.calm && alive(S, 'hero').some((u) => u.kind === wave.calm.kind)) {
      ev.push({ t: 'say', text: wave.calm.text, calm: true });
      continue;
    }
    ev.push({ t: 'say', text: wave.text });
    for (const [kind, x, y] of wave.units) {
      let spots = [y * S.w + x];
      const seen = new Set(spots);
      while (spots.length && !isFree(S, spots[0])) {
        for (const n of neighbors(S.w, S.h, spots.shift())) if (!seen.has(n)) { seen.add(n); spots.push(n); }
      }
      if (!spots.length) continue;
      const u = addUnit(S, kind, 'enemy', spots[0]);
      ev.push({ t: 'spawn', id: u.id, unit: { ...u } });
    }
  }
  ev.push(lightEvent(S));
  return ev;
}

export function startPlayerPhase(S) {
  S.phase = 'player';
  S.turn++;
  S.seeds = S.seeds.filter((s) => --s.turns > 0);
  S.flame = Math.min(MAX_FLAME, S.flame + 2 + S.braziers.filter((b) => b.lit).length);
  for (const u of alive(S, 'hero')) { u.moved = u.acted = u.guard = false; }
  const ev = advance(S);
  S.fresh = true;
  checkEnd(S);
  S.fresh = false;
  return [{ t: 'phase', phase: 'player', turn: S.turn, flame: S.flame }, ...ev, lightEvent(S)];
}

export const openingEvents = (S) => [lightEvent(S)];

/** Prima dell'azione di un nemico: storditi e Dravanti che beve dai bracieri. */
export function upkeep(S, u) {
  const ev = [];
  if (u.stun) { u.stun = false; u.moved = u.acted = true; ev.push({ t: 'skip', id: u.id }); return ev; }
  if (u.kind === 'dravanti' && u.max - u.hp >= 8) {
    const b = S.braziers.filter((x) => x.lit && distance(S.w, x.i, u.i) <= 4).sort((x, y) => distance(S.w, x.i, u.i) - distance(S.w, y.i, u.i))[0];
    if (b) {
      b.lit = false;
      const n = Math.min(8, u.max - u.hp);
      u.hp += n;
      ev.push({ t: 'drain', id: u.id, i: b.i }, { t: 'heal', id: u.id, amount: n, hp: u.hp }, lightEvent(S));
    }
  }
  return ev;
}
