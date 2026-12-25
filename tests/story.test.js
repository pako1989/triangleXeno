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

test('le battute hanno voci esistenti, coprono i rinforzi e non fanno parlare chi è caduto', async () => {
  const { BANTER, occasion, pickLine } = await import('../js/data/banter.js');
  for (const [key, lines] of Object.entries(BANTER)) for (const [who, text] of lines) assert.ok(UNITS[who] && text.length < 75, `${key}: ${who}`);
  for (const [id, m] of Object.entries(MAPS)) if (m.waves.length) assert.ok(BANTER[`wave:${id}`], id);
  const S = { mapId: 'ponte', units: [{ id: 1, kind: 'tobia', side: 'hero', hp: 0 }, { id: 2, kind: 'isotta', side: 'hero', hp: 5 }] };
  assert.equal(pickLine(occasion({ t: 'die', id: 1 }, S), S)[0], 'isotta');
  assert.equal(pickLine('fall', S)[0], 'isotta');
  assert.equal(pickLine('blaze', S), null);
});
