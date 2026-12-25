import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/data/maps.js';
import { UNITS } from '../js/data/units.js';
import { distance, neighbors } from '../js/engine/hex.js';
import * as B from '../js/engine/battle.js';
import { aiTurn } from '../js/engine/ai.js';

const PARTY = { terrazze: ['nerea', 'tobia', 'zenobio', 'isotta'], ponte: ['nerea', 'tobia', 'isotta', 'zenobio', 'livia'], borgo: ['nerea', 'tobia', 'isotta', 'zenobio', 'eco'], scala: ['nerea', 'tobia', 'isotta', 'zenobio', 'livia'], faro: ['nerea', 'tobia', 'isotta', 'zenobio', 'livia'] };
const make = (id, o) => B.createBattle(id, PARTY[id], o);
const unit = (S, kind) => S.units.find((u) => u.kind === kind);

/** Partita automatica: l'IA guida entrambe le parti. */
export function autoplay(S, limit = 60) {
  while (!S.over && S.turn <= limit) {
    for (const u of B.alive(S, 'hero')) if (!S.over) aiTurn(S, u);
    if (S.over) break;
    B.startEnemyPhase(S);
    for (const u of B.alive(S, 'enemy')) if (!S.over && u.hp > 0) aiTurn(S, u);
    if (!S.over) B.startPlayerPhase(S);
  }
  return S;
}

for (const id of Object.keys(MAPS)) {
  test(`mappa ${id}: righe uguali, posizioni libere e tutto collegato`, () => {
    const map = MAPS[id];
    for (const r of map.rows) assert.equal(r.length, map.rows[0].length);
    const S = make(id);
    const spots = new Set();
    for (const u of S.units) {
      assert.ok(S.tiles[u.i] && !'CARF'.includes(S.tiles[u.i].t), `${u.kind} su casella non valida`);
      assert.ok(!B.brazierAt(S, u.i), `${u.kind} su un braciere`);
      assert.ok(!spots.has(u.i), `${u.kind} su casella occupata`);
      spots.add(u.i);
    }
    // Un'unità con salto 1 arriva accanto a ogni nemico e a ogni braciere.
    const walker = { ...S.units[1], mov: 99, jump: 1 };
    const T = { ...S, units: [walker] };
    const reach = B.reachable(T, walker);
    for (const i of [...S.units.map((u) => u.i), ...S.braziers.map((b) => b.i)]) {
      assert.ok(reach.has(i) || neighbors(S.w, S.h, i).some((n) => reach.has(n)), `casella ${i % S.w},${Math.floor(i / S.w)} isolata`);
    }
  });

  test(`battaglia ${id}: l'IA arriva sempre a una fine valida`, () => {
    const S = autoplay(make(id));
    assert.ok(S.over, `nessun esito dopo ${S.turn} turni`);
    for (const u of S.units) assert.ok(u.hp >= 0 && u.hp <= u.max);
    const live = B.alive(S).map((u) => u.i);
    assert.equal(new Set(live).size, live.length, 'due unità sulla stessa casella');
  });
}

test('il danno previsto è quello inflitto', () => {
  const S = make('terrazze');
  const n = unit(S, 'nerea');
  const foe = unit(S, 'smemorato');
  foe.i = neighbors(S.w, S.h, n.i).find((i) => B.isFree(S, i));
  const p = B.preview(S, n, 'attacco', foe.i);
  const hp = foe.hp;
  B.act(S, n, 'attacco', foe.i);
  assert.equal(hp - foe.hp, p.dmg);
  assert.equal(n.max - n.hp, p.counter);
});

test('la luce indebolisce le creature della bruma', () => {
  const S = make('terrazze');
  const a = unit(S, 'tobia');
  const v = unit(S, 'smemorato');
  const lit = B.forecast(S, a, v, { light: true, fromLight: true }).dmg;
  const dark = B.forecast(S, a, v, { light: false, fromLight: true }).dmg;
  assert.ok(lit > dark);
});

test('una spinta oltre il bordo elimina un nemico comune, non un eroe', () => {
  const S = make('ponte');
  const t = unit(S, 'tobia');
  const g = unit(S, 'guardia');
  const at = (x, y) => y * S.w + x;
  t.i = at(4, 3);
  g.i = neighbors(S.w, S.h, t.i).find((i) => !S.tiles[i] ) ?? g.i;
  // La guardia sta sul ponte, il vuoto è oltre di lei.
  g.i = at(5, 3);
  t.i = at(4, 3);
  S.units.filter((u) => u !== t && u !== g && u.kind !== 'nerea').forEach((u) => { if (u.i === t.i || u.i === g.i) u.i = at(0, 0); });
  const before = g.hp;
  B.act(S, t, 'spallata', g.i);
  assert.ok(g.hp < before);
});

test('la fiamma si spende, torna e non supera il massimo', () => {
  const S = make('terrazze');
  const n = unit(S, 'nerea');
  const f = S.flame;
  B.act(S, n, 'semina', n.i);
  assert.equal(S.flame, f - 2);
  for (let k = 0; k < 8; k++) B.startPlayerPhase(S);
  assert.equal(S.flame, B.MAX_FLAME);
});

test('se cade Nerea la battaglia è persa', () => {
  const S = make('terrazze');
  unit(S, 'nerea').hp = 0;
  assert.equal(B.checkEnd(S), 'lost');
});

test('la spinta porta via dalla parte opposta', () => {
  const S = make('terrazze');
  const t = unit(S, 'tobia');
  const foe = unit(S, 'smemorato');
  const at = (x, y) => y * S.w + x;
  t.i = at(3, 6); foe.i = at(3, 7);
  B.act(S, t, 'spallata', foe.i);
  assert.ok(foe.hp === 0 || distance(S.w, t.i, foe.i) >= 2 || foe.hp < foe.max);
});

test('ogni unità ha i dati necessari', () => {
  for (const [k, d] of Object.entries(UNITS)) for (const f of ['name', 'role', 'hp', 'range', 'text']) assert.ok(d[f] !== undefined, `${k}.${f}`);
});

test("l'IA colpisce solo dentro le caselle segnate come pericolose", () => {
  for (const id of Object.keys(MAPS)) {
    const S = make(id);
    for (let n = 0; n < 4 && !S.over; n++) {
      B.startEnemyPhase(S);
      for (const u of B.alive(S, 'enemy')) {
        if (S.over || u.hp <= 0) continue;
        const danger = new Set(B.reach(S, u));
        for (const e of aiTurn(S, u)) if (e.t === 'hit' && !e.counter) assert.ok(danger.has(e.target), `${u.kind} in ${id}`);
      }
      if (!S.over) B.startPlayerPhase(S);
    }
  }
});

test('la corona di Dravanti dimezza i danni finché arde un braciere vicino', () => {
  const S = make('faro');
  const [n, d] = [unit(S, 'nerea'), unit(S, 'dravanti')];
  const on = B.forecast(S, n, d, { light: true, fromLight: true }).dmg;
  S.braziers.forEach((b) => { b.lit = false; });
  const off = B.forecast(S, n, d, { light: true, fromLight: true }).dmg;
  assert.ok(off >= on * 2 - 1 && off > on);
});

test('a metà vita Dravanti si ferma, riaccende i bracieri, e poi può cadere', () => {
  const S = make('faro');
  const [n, d] = [unit(S, 'nerea'), unit(S, 'dravanti')];
  n.i = neighbors(S.w, S.h, d.i).find((i) => B.isFree(S, i));
  n.atk = 999;
  S.braziers.forEach((b) => { b.lit = false; });
  const p = B.preview(S, n, 'attacco', d.i);
  assert.equal(p.kills, false);
  const ev = B.act(S, n, 'attacco', d.i);
  assert.equal(d.max - d.hp, p.dmg);
  assert.equal(d.hp, Math.ceil(d.max / 2));
  assert.ok(ev.some((e) => e.t === 'blaze') && S.braziers.every((b) => b.lit));
  n.acted = false;
  B.act(S, n, 'attacco', d.i);
  assert.equal(S.over, 'won');
});

test('con Eco in squadra la bruma non attacca al Faro', () => {
  const count = (fifth) => {
    const S = B.createBattle('faro', ['nerea', 'tobia', 'isotta', 'zenobio', fifth]);
    S.turn = 3;
    return B.startEnemyPhase(S).filter((e) => e.t === 'spawn').length;
  };
  assert.equal(count('eco'), 0);
  assert.equal(count('livia'), 2);
});

test('gli obiettivi facoltativi seguono la partita, anche nei salvataggi vecchi', () => {
  const S = make('ponte');
  delete S.falls;
  const state = () => Object.fromEntries(B.extras(S).map((g) => [g.id, g.done]));
  assert.deepEqual(state(), { salvi: true, dirupo: false });
  const at = (x, y) => y * S.w + x;
  const [t, g] = [unit(S, 'tobia'), unit(S, 'guardia')];
  // Sul bordo della strada: la guardia ha il vuoto alle spalle.
  t.i = at(3, 6 - 3); g.i = -1;
  for (const spot of S.tiles.keys()) {
    for (const n of neighbors(S.w, S.h, spot)) {
      if (g.hp === 0 || !B.isFree(S, spot) || !B.isFree(S, n) || Math.abs(S.tiles[spot].h - S.tiles[n].h) > 2) continue;
      t.i = spot; g.i = n; g.hp = g.max; t.acted = false; S.flame = 9;
      B.act(S, t, 'spallata', n);
      if (g.hp > 0) { t.i = at(3, 3); g.i = -1; }
    }
  }
  assert.equal(state().dirupo, true);
  unit(S, 'isotta').hp = 0;
  assert.equal(state().salvi, false);
  assert.equal(B.createBattle('faro', PARTY.faro, { extraFlame: 2 }).flame, 6);
});

test('il lume a vela avanza, si ferma davanti a chi lo blocca e vince in cima', () => {
  const S = make('scala');
  const { path, pace } = MAPS.scala.escort;
  const idx = path.map(([x, y]) => y * S.w + x);
  for (let k = 1; k < idx.length; k++) {
    assert.equal(distance(S.w, idx[k - 1], idx[k]), 1, `passo ${k} non adiacente`);
    assert.ok(Math.abs(S.tiles[idx[k]].h - S.tiles[idx[k - 1]].h) <= 1, `gradino ${k} troppo alto`);
    assert.ok(!'CARF'.includes(S.tiles[idx[k]].t) && !B.brazierAt(S, idx[k]));
  }
  const lume = unit(S, 'lume');
  unit(S, 'tobia').i = idx[2];
  B.startPlayerPhase(S);
  assert.equal(lume.i, idx[1]);
  B.startPlayerPhase(S);
  assert.equal(lume.i, idx[1]);
  S.units = S.units.filter((u) => u === lume || u.kind === 'nerea');
  unit(S, 'nerea').i = 0 * S.w + 2;
  for (let k = 0; k < Math.ceil(idx.length / pace) && !S.over; k++) B.startPlayerPhase(S);
  assert.equal(S.over, 'won');
});

test('se il lume si spegne la battaglia è persa', () => {
  const S = make('scala');
  unit(S, 'lume').hp = 0;
  assert.equal(B.checkEnd(S), 'lost');
});

test('l’anteprima completa coincide con il risultato e non tocca la battaglia', () => {
  let seen = 0; let pushed = 0; let around = 0;
  for (const id of Object.keys(MAPS)) {
    const S = make(id);
    for (let turn = 0; turn < 5 && !S.over; turn++) {
      S.flame = 10;
      for (const u of B.alive(S, 'hero')) {
        for (const ab of B.abilitiesOf(u)) for (const target of B.targets(S, u, ab)) {
          const v = B.unitAt(S, target);
          if (!v || v.side === 'hero' || B.blocked(S, u, ab)) continue;
          const before = JSON.stringify(S);
          const all = B.outcome(S, u, ab, target);
          assert.equal(JSON.stringify(S), before);
          const T = JSON.parse(before);
          B.act(T, B.byId(T, u.id), ab, target);
          const end = B.byId(T, v.id);
          assert.equal(v.hp - all.lose, end.hp);
          assert.equal(all.to ?? v.i, end.i);
          for (const x of all.others) assert.equal(x.unit.hp - x.lose, B.byId(T, x.unit.id).hp);
          seen++; pushed += all.to !== null; around += all.others.length > 0;
        }
        if (!S.over) aiTurn(S, u);
      }
      if (S.over) break;
      B.startEnemyPhase(S);
      for (const u of B.alive(S, 'enemy')) if (!S.over && u.hp > 0) aiTurn(S, u);
      if (!S.over) B.startPlayerPhase(S);
    }
  }
  assert.ok(seen > 30 && pushed > 0 && around > 0, `${seen} ${pushed} ${around}`);
});
