import test from 'node:test';
import assert from 'node:assert/strict';
import { START, STORY } from '../js/data/story.js';
import { MAPS } from '../js/data/maps.js';
import { UNITS } from '../js/data/units.js';

test('ogni strada della storia arriva a un finale, e tutto è raggiungibile', () => {
  const seen = new Set();
  const visit = (id, flags) => {
    const n = STORY[id];
    assert.ok(n, `nodo mancante: ${id}`);
    seen.add(id);
    if (n.type === 'end') return;
    if (n.type === 'battle') {
      const party = typeof n.party === 'function' ? n.party(flags) : n.party;
      assert.ok(party.length <= MAPS[n.map].heroes.length);
      party.forEach((k) => assert.ok(UNITS[k], k));
    }
    if (n.type === 'choice') {
      for (const o of n.options) if (!o.needs || flags.includes(o.needs)) visit(o.next, o.flag ? [...flags, o.flag] : flags);
    } else visit(n.next, flags);
  };
  visit(START, []);
  assert.deepEqual([...seen].sort(), Object.keys(STORY).sort());
});

test('chi parla è in scena', () => {
  for (const [id, n] of Object.entries(STORY)) {
    for (const [who] of n.lines || []) assert.ok(!who || [...n.left, ...n.right].includes(who), `${who} in ${id}`);
  }
});

test('la guida della prima battaglia si può davvero seguire', async () => {
  const B = await import('../js/engine/battle.js');
  const S = B.createBattle('terrazze', STORY.b1.party);
  const at = ([x, y]) => y * S.w + x;
  const [, walk, light] = MAPS.terrazze.lessons;
  const tobia = S.units.find((u) => u.kind === 'tobia');
  assert.ok(B.move(S, tobia, at(walk.at)), 'Tobia non arriva alla casella indicata');
  assert.ok(B.act(S, tobia, 'accendi', at(light.at)), 'il braciere indicato non si accende');
});
