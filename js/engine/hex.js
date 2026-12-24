// Griglia esagonale "pointy-top", righe dispari sfalsate a destra.
// Una casella è identificata dal suo indice: riga * larghezza + colonna.

const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];

export const toAxial = (w, i) => {
  const r = Math.floor(i / w);
  return [(i % w) - (r - (r & 1)) / 2, r];
};

export const fromAxial = (w, h, q, r) => {
  const c = q + (r - (r & 1)) / 2;
  return r < 0 || r >= h || c < 0 || c >= w ? -1 : r * w + c;
};

export function distance(w, a, b) {
  const [q1, r1] = toAxial(w, a);
  const [q2, r2] = toAxial(w, b);
  return (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2;
}

/** Casella vicina nella direzione d (0-5), oppure -1 fuori dalla mappa. */
export function step(w, h, i, d) {
  const [q, r] = toAxial(w, i);
  return fromAxial(w, h, q + DIRS[d][0], r + DIRS[d][1]);
}

export const neighbors = (w, h, i) =>
  DIRS.map((_, d) => step(w, h, i, d)).filter((n) => n >= 0);

/** Direzione che porta da a verso b nel modo più diretto. */
export function direction(w, a, b) {
  const [q1, r1] = toAxial(w, a);
  const [q2, r2] = toAxial(w, b);
  const x = Math.sqrt(3) * (q2 - q1 + (r2 - r1) / 2);
  const z = 1.5 * (r2 - r1);
  let best = 0;
  let top = -Infinity;
  DIRS.forEach(([dq, dr], d) => {
    const dot = x * Math.sqrt(3) * (dq + dr / 2) + z * 1.5 * dr;
    if (dot > top + 1e-9) { top = dot; best = d; }
  });
  return best;
}

export function toWorld(w, i) {
  const [q, r] = toAxial(w, i);
  return { x: Math.sqrt(3) * (q + r / 2), z: 1.5 * r };
}
