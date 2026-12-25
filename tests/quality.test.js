import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, Pace } from '../js/view/quality.js';

const run = (p, ms, n) => { for (let i = 0; i < n; i++) p.add(ms); return p.level; };

test('un dispositivo fluido resta al livello più alto', () => assert.equal(run(new Pace(), 16.7, 2000), 0));
test('un dispositivo lento scende un gradino alla volta e si ferma in fondo', () => {
  const p = new Pace();
  assert.equal(run(p, 45, 50), 1);
  assert.equal(run(p, 45, 2000), LEVELS.length - 1);
});
test('scatti isolati e pause lunghe non abbassano la qualità', () => {
  const p = new Pace();
  for (let i = 0; i < 1000; i++) p.add(i % 10 ? 17 : i % 100 ? 80 : 3000);
  assert.equal(p.level, 0);
});
