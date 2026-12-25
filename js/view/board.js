// Il campo di battaglia: un teatrino di carta in 3D.
// Riceve gli eventi del motore e li anima; non decide mai nulla.

import * as THREE from '../../vendor/three/three.module.min.js';
import { neighbors, toWorld } from '../engine/hex.js';
import { UNITS } from '../data/units.js';
import { puppet } from './puppets.js';
import { LEVELS, Pace } from './quality.js';

const STEP = 0.46; // altezza di un livello
const R = 0.985;
const PITCH = 0.82; // inclinazione della camera
const LEAN = -0.5; // le sagome si piegano un poco verso chi guarda
const SQ = Math.sqrt(3);
const C = (h) => new THREE.Color(h);
const TERRAIN = {
  e: ['#8fae5d', '#7fa054'], t: ['#d98f63', '#cf8259'], s: ['#efd9a4', '#e7cd93'], p: ['#cdc3cf', '#c0b4c4'],
  l: ['#b57b4a', '#aa7142'], n: ['#6f8d4f', '#668548'], C: ['#d9b48a', '#d9b48a'], A: ['#86a657', '#86a657'],
  R: ['#a99bb0', '#a99bb0'], F: ['#cdc3cf', '#cdc3cf'],
};
const STRATA = ['#b8674a', '#d69a6c', '#a5563f', '#e3b482', '#8f4a3c'];
const FOG = C('#a893c4');
const SIDE_COLORS = { hero: '#e2472f', enemy: '#4b3560' };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const grain = () => {
  const t = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = 205 + Math.random() * 50;
      g.strokeStyle = `rgba(${v - 25},${v - 32},${v - 30},.35)`;
      const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6.3, l = 3 + Math.random() * 7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const glowTexture = () => canvasTexture(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,214,130,1)');
  r.addColorStop(0.35, 'rgba(255,170,80,.42)');
  r.addColorStop(1, 'rgba(255,140,60,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});

const flameTexture = () => canvasTexture(96, 128, (g) => {
  const cut = (d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); };
  cut('M48 4Q92 56 80 92Q70 124 48 124Q24 124 16 92Q8 64 34 44Q36 60 44 58Q54 38 48 4Z', '#fbf1dc');
  cut('M50 18Q84 60 74 92Q66 116 48 116Q30 116 24 92Q18 72 34 56Q40 72 48 66Q58 48 50 18Z', '#e2472f');
  cut('M50 54Q70 78 64 96Q60 110 48 110Q36 110 34 96Q32 84 42 76Q50 74 50 54Z', '#ffc94f');
});

const cloudTexture = () => canvasTexture(256, 128, (g) => {
  const puffs = [[40, 88, 28], [82, 62, 38], [134, 52, 44], [184, 68, 36], [220, 92, 26]];
  const shape = (grow, dy, color) => {
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y, r] of puffs) { g.moveTo(x + r + grow, y + dy); g.arc(x, y + dy, r + grow, 0, 7); }
    g.rect(38, 80 + dy, 184, 38 - dy);
    g.fill();
  };
  shape(5, 0, '#f3eaf6');
  shape(0, 0, '#cbb9de');
  shape(-9, 12, '#b7a2d0');
});

export class Board {
  constructor(canvas, { level = 0, onLevel = () => {} } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = C('#b7a3cd');
    this.scene.fog = new THREE.Fog('#b7a3cd', 55, 110);
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.5, 120);
    this.yaw = this.yawTo = 0;
    this.dist = this.distTo = 20;
    this.look = new THREE.Vector3();
    this.lookTo = new THREE.Vector3();
    this.tex = { grain: grain(), glow: glowTexture(), flame: flameTexture(), cloud: cloudTexture() };
    this.puppets = new Map();
    this.tweens = new Set();
    this.speed = 1;
    this.shakeOn = true;
    this.trauma = 0;
    this.freezeUntil = 0;
    this.active = false;
    this.onTap = () => {};
    this.onFloat = () => {};
    this.scene.add(new THREE.HemisphereLight('#fff3e2', '#9b7fb8', 1.75));
    this.sun = new THREE.DirectionalLight('#fff0d2', 1.75);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);
    this.pace = new Pace(level);
    this.auto = true;
    this.onLevel = onLevel;
    this.applyQuality();
    this.bindInput();
    this.clock = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const gap = now - (this.lastTick ?? now);
      this.lastTick = now;
      if (!this.active || document.hidden) { this.clock = now; this.pace.reset(); return; }
      if (this.moving) {
        if (this.auto && this.pace.add(gap)) { this.applyQuality(); this.onLevel(this.pace.level); }
      } else if (now - this.clock < 30) return; // a riposo bastano 30 fotogrammi al secondo
      this.frame(now);
    };
    requestAnimationFrame(loop);
  }

  applyQuality() {
    const { ratio, shadow } = LEVELS[this.pace.level];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio));
    this.sun.castShadow = shadow > 0;
    if (shadow) {
      this.sun.shadow.mapSize.set(shadow, shadow);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.resize();
  }

  /** null = automatica, altrimenti un livello fisso. */
  setQuality(level) {
    this.auto = level === null;
    if (level !== null) this.pace.level = level;
    this.pace.reset();
    this.applyQuality();
  }

  // --- costruzione ---------------------------------------------------------

  load(S) {
    if (this.root) {
      this.scene.remove(this.root);
      this.root.traverse((o) => { o.geometry?.dispose(); });
    }
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.puppets.clear();
    this.tweens.clear();
    this.trauma = this.freezeUntil = 0;
    this.w = S.w;
    this.h = S.h;
    this.tiles = S.tiles;
    const pts = S.tiles.map((t, i) => (t ? toWorld(S.w, i) : null)).filter(Boolean);
    const mid = (k) => (Math.min(...pts.map((p) => p[k])) + Math.max(...pts.map((p) => p[k]))) / 2;
    this.origin = { x: mid('x'), z: mid('z') };
    this.radius = Math.max(...pts.map((p) => Math.hypot(p.x - this.origin.x, p.z - this.origin.z))) + 1;
    this.lit = S.tiles.map(() => 0);
    this.litTo = S.tiles.map(() => 0);
    this.buildTerrain();
    this.buildFogSea();
    this.buildDecor(S);
    this.buildClouds();
    this.buildMarks();
    this.seedGroup = new THREE.Group();
    this.root.add(this.seedGroup);
    for (const u of S.units) if (u.hp > 0) this.addPuppet(u);
    this.sun.position.set(-7, 15, 6);
    this.sun.target.position.set(0, 0, 0);
    Object.assign(this.sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.yaw = this.yawTo = 0;
    this.resize();
    this.home();
  }

  top(i) {
    const p = toWorld(this.w, i);
    return new THREE.Vector3(p.x - this.origin.x, this.tiles[i].h * STEP, p.z - this.origin.z);
  }

  buildTerrain() {
    const pos = [], col = [], uv = [], nor = [];
    this.faceTile = [];
    this.vertTile = [];
    this.baseCol = [];
    const corner = (c, k, r) => {
      const a = (Math.PI / 3) * k + Math.PI / 6;
      return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r];
    };
    const tri = (i, a, b, c, n, color) => {
      for (const v of [a, b, c]) {
        pos.push(...v);
        nor.push(...n);
        uv.push(v[0] * 0.28 + v[1] * 0.13, v[2] * 0.28 + v[1] * 0.4);
        this.baseCol.push(color.r, color.g, color.b);
        col.push(color.r, color.g, color.b);
        this.vertTile.push(i);
      }
      this.faceTile.push(i);
    };
    this.tiles.forEach((t, i) => {
      if (!t) return;
      const c = this.top(i);
      const y = c.y;
      const base = C(TERRAIN[t.t][i % 2]);
      const rim = base.clone().lerp(C('#fff6e0'), 0.38);
      for (let k = 0; k < 6; k++) {
        const [ox, oz] = corner(c, k, R), [px, pz] = corner(c, k + 1, R);
        const [ix, iz] = corner(c, k, R * 0.93), [jx, jz] = corner(c, k + 1, R * 0.93);
        const up = [0, 1, 0];
        tri(i, [c.x, y, c.z], [jx, y, jz], [ix, y, iz], up, base);
        tri(i, [ix, y, iz], [jx, y, jz], [px, y - 0.02, pz], up, rim);
        tri(i, [ix, y, iz], [px, y - 0.02, pz], [ox, y - 0.02, oz], up, rim);
        const a = (Math.PI / 3) * (k + 0.5) + Math.PI / 6;
        const n = [Math.cos(a), 0, Math.sin(a)];
        // Pareti a strati, come cartoncini incollati uno sull'altro.
        const bottom = -1.5;
        for (let s = 0, yy = y - 0.02; yy > bottom; s++) {
          const lower = Math.max(bottom, yy - STEP / 2);
          const level = Math.round((yy + 5) / (STEP / 2));
          const shade = C(STRATA[level % STRATA.length]);
          if (s === 0) shade.lerp(base, 0.65);
          tri(i, [ox, yy, oz], [px, yy, pz], [px, lower, pz], n, shade);
          tri(i, [ox, yy, oz], [px, lower, pz], [ox, lower, oz], n, shade);
          yy = lower;
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.terrain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: this.tex.grain, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }));
    this.terrain.castShadow = this.terrain.receiveShadow = true;
    this.root.add(this.terrain);
  }

  buildFogSea() {
    // Onde di carta sovrapposte sotto l'isola.
    this.waves = [];
    const colors = ['#e9ddf1', '#d9c8e6', '#c8b4da', '#b9a3cf', '#ab93c5'];
    colors.forEach((color, n) => {
      const shape = new THREE.Shape();
      const rad = this.radius + 0.9 + n * 2.1;
      const lobes = 13 + n * 4;
      for (let k = 0; k <= lobes * 10; k++) {
        const a = (k / (lobes * 10)) * Math.PI * 2;
        const r = rad + Math.abs(Math.sin((a * lobes) / 2)) * 0.75 + Math.sin(a * 3 + n) * 0.5;
        const x = Math.cos(a) * r, y = Math.sin(a) * r * 1.02;
        if (k) shape.lineTo(x, y); else shape.moveTo(x, y);
      }
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshLambertMaterial({ color, map: this.tex.grain }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = -0.75 - n * 0.32;
      mesh.receiveShadow = mesh.castShadow = n < 3;
      this.waves.push(mesh);
      this.root.add(mesh);
    });
  }

  paper(color) {
    return new THREE.MeshLambertMaterial({ color, map: this.tex.grain, flatShading: true });
  }

  add(parent, geo, color, x, y, z) {
    const m = new THREE.Mesh(geo, this.paper(color));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  buildDecor(S) {
    this.flames = [];
    this.decor = [];
    S.tiles.forEach((t, i) => {
      if (!t || !'CARFn'.includes(t.t)) return;
      const g = new THREE.Group();
      g.position.copy(this.top(i));
      const v = (i * 37) % 11;
      if (t.t === 'C') {
        const wall = ['#f3e3c3', '#eecfa8', '#f1d9d0'][v % 3];
        const roof = ['#c94f37', '#a8443a', '#2f7f86'][(v >> 1) % 3];
        this.add(g, new THREE.BoxGeometry(1.15, 0.95, 0.95), wall, 0, 0.47, 0);
        const prism = new THREE.CylinderGeometry(0.02, 0.98, 0.72, 4, 1);
        const r = this.add(g, prism, roof, 0, 1.3, 0);
        r.rotation.y = Math.PI / 4;
        this.add(g, new THREE.BoxGeometry(0.17, 0.5, 0.17), '#8f4a3c', 0.32, 1.45, -0.12);
        this.add(g, new THREE.BoxGeometry(0.27, 0.5, 0.05), '#54301f', -0.22, 0.25, 0.48);
        this.add(g, new THREE.BoxGeometry(0.25, 0.27, 0.05), '#ffd873', 0.25, 0.55, 0.48);
        g.rotation.y = ((v % 3) - 1) * 0.35;
      } else if (t.t === 'A') {
        this.add(g, new THREE.CylinderGeometry(0.09, 0.12, 0.5, 6), '#8a5534', 0, 0.25, 0);
        ['#4f7a4c', '#5f8c50', '#76a158'].forEach((c, n) => {
          const cone = this.add(g, new THREE.ConeGeometry(0.72 - n * 0.17, 0.72, 7), c, 0, 0.75 + n * 0.4, 0);
          cone.rotation.y = n + v;
        });
      } else if (t.t === 'R') {
        const a = this.add(g, new THREE.DodecahedronGeometry(0.62, 0), '#a08fae', 0, 0.35, 0);
        a.scale.set(1, 1.3, 0.9);
        a.rotation.y = v;
        this.add(g, new THREE.DodecahedronGeometry(0.33, 0), '#bcaec6', 0.45, 0.2, 0.3);
      } else if (t.t === 'F') {
        ['#f3e3c3', '#c94f37', '#f3e3c3', '#c94f37'].forEach((c, n) => this.add(g, new THREE.CylinderGeometry(0.62 - n * 0.06, 0.68 - n * 0.06, 0.8, 8), c, 0, 0.4 + n * 0.8, 0));
        this.add(g, new THREE.CylinderGeometry(0.72, 0.6, 0.14, 8), '#54301f', 0, 3.25, 0);
        this.add(g, new THREE.CylinderGeometry(0.34, 0.34, 0.55, 8), '#ffd873', 0, 3.6, 0);
        this.add(g, new THREE.ConeGeometry(0.62, 0.55, 8), '#2f7f86', 0, 4.12, 0);
        const s = this.sprite('glow', 4.5);
        s.position.y = 3.6;
        g.add(s);
      } else {
        for (let n = 0; n < 5; n++) {
          const a = n * 1.26 + v;
          const c = this.add(g, new THREE.ConeGeometry(0.13, 0.42, 4), n % 2 ? '#55753f' : '#7a5a6b', Math.cos(a) * 0.5, 0.19, Math.sin(a) * 0.5);
          c.rotation.z = Math.cos(a) * -0.5;
        }
      }
      this.decor.push({ i, g });
      this.root.add(g);
    });
    this.braziers = S.braziers.map((b) => {
      const g = new THREE.Group();
      g.position.copy(this.top(b.i));
      this.add(g, new THREE.CylinderGeometry(0.34, 0.44, 0.2, 6), '#8d7f95', 0, 0.1, 0);
      this.add(g, new THREE.CylinderGeometry(0.1, 0.14, 0.6, 6), '#54301f', 0, 0.45, 0);
      this.add(g, new THREE.CylinderGeometry(0.44, 0.2, 0.3, 8), '#c8773a', 0, 0.85, 0);
      const flame = this.sprite('flame', 0.85, 1.13, false);
      flame.position.y = 1.4;
      const glow = this.sprite('glow', 4.4);
      glow.position.y = 1.2;
      g.add(flame, glow);
      this.flames.push(flame);
      flame.visible = glow.visible = b.lit;
      this.root.add(g);
      return { flame, glow, i: b.i };
    });
  }

  sprite(tex, w, h = w, additive = true) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.tex[tex], transparent: true, depthWrite: false, fog: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: additive ? 0.6 : 1,
    }));
    s.scale.set(w, h, 1);
    return s;
  }

  buildClouds() {
    this.cloudAt = [];
    this.tiles.forEach((t, i) => {
      if (!t || 'CARF'.includes(t.t)) return;
      for (let n = 0; n < 2; n++) this.cloudAt.push({ i, dx: n ? 0.36 : -0.4, dz: n ? 0.42 : -0.3, s: 0.62 + ((i * 7 + n * 5) % 5) * 0.07, p: i * 1.7 + n * 2 });
    });
    const mat = new THREE.MeshBasicMaterial({ map: this.tex.cloud, alphaTest: 0.5, side: THREE.DoubleSide });
    this.clouds = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 0.62).translate(0, 0.26, 0), mat, this.cloudAt.length);
    this.clouds.frustumCulled = false;
    this.root.add(this.clouds);
  }

  buildMarks() {
    // Tessere colorate posate sulle caselle: movimento, bersagli, minaccia.
    const ring = new THREE.RingGeometry(0.62, 0.86, 6, 1, Math.PI / 6);
    const full = new THREE.CircleGeometry(0.86, 6, Math.PI / 6);
    this.marks = {};
    const make = (name, geo, color, opacity, y) => {
      const m = new THREE.InstancedMesh(geo.clone().rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), this.tiles.length);
      m.count = 0;
      m.frustumCulled = false;
      m.userData.y = y;
      m.renderOrder = 1;
      this.marks[name] = m;
      this.root.add(m);
    };
    make('move', full, '#2fb5c4', 0.62, 0.02);
    make('target', full, '#e2472f', 0.72, 0.035);
    make('help', full, '#f2b632', 0.75, 0.035);
    make('road', ring, '#fff3c4', 0.8, 0.025);
    make('range', ring, '#fbf1dc', 0.55, 0.03);
    make('threat', ring, '#e2472f', 0.7, 0.03);
    make('lesson', ring, '#f2b632', 1, 0.05);
    make('pick', ring, '#ffffff', 1, 0.045);
  }

  mark(name, list = []) {
    const m = this.marks[name];
    const M = new THREE.Matrix4();
    list.forEach((i, n) => {
      const p = this.top(i);
      m.setMatrixAt(n, M.makeTranslation(p.x, p.y + m.userData.y, p.z));
    });
    m.count = list.length;
    m.instanceMatrix.needsUpdate = true;
  }

  clearMarks() {
    for (const k of Object.keys(this.marks)) this.mark(k);
  }

  addPuppet(u) {
    const src = puppet(u.kind, 420);
    this.puppetTex ||= new Map();
    if (!this.puppetTex.has(u.kind)) {
      const t = new THREE.CanvasTexture(src);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.puppetTex.set(u.kind, t);
    }
    const map = this.puppetTex.get(u.kind);
    const size = { colosso: 2.15, dravanti: 2.1, brasca: 2, carro: 1.6, lume: 1.9 }[u.kind] || 1.78;
    const g = new THREE.Group();
    const geo = new THREE.PlaneGeometry((size * src.width) / src.height, size).translate(0, size / 2 - size * 0.055, 0);
    const card = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide }));
    card.castShadow = true;
    const pivot = new THREE.Group();
    pivot.add(card);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.09, 20), this.paper(SIDE_COLORS[u.side]));
    base.position.y = 0.045;
    base.receiveShadow = true;
    pivot.position.y = 0.06;
    pivot.position.z = 0.12;
    pivot.rotation.x = LEAN;
    g.add(base, pivot);

    const bar = document.createElement('canvas');
    bar.width = 96;
    bar.height = 18;
    const barTex = new THREE.CanvasTexture(bar);
    barTex.colorSpace = THREE.SRGBColorSpace;
    const hp = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, depthTest: false, transparent: true, fog: false }));
    hp.scale.set(0.98, 0.184, 1);
    hp.position.y = size + 0.12;
    hp.renderOrder = 5;
    g.add(hp);

    g.position.copy(this.top(u.i));
    const p = { g, pivot, card, base, hp, bar, barTex, side: u.side, kind: u.kind, max: u.max, i: u.i, face: u.side === 'hero' ? 1 : -1, phase: Math.random() * 6, size, spent: false };
    this.puppets.set(u.id, p);
    this.root.add(g);
    this.drawBar(p, u.hp);
    return p;
  }

  drawBar(p, hp) {
    const g = p.bar.getContext('2d');
    g.clearRect(0, 0, 96, 18);
    g.fillStyle = '#fbf1dc';
    g.beginPath(); g.roundRect(0, 0, 96, 18, 9); g.fill();
    g.fillStyle = '#2b1a33';
    g.beginPath(); g.roundRect(3, 3, 90, 12, 6); g.fill();
    g.fillStyle = p.side === 'hero' ? '#f2b632' : '#d986a4';
    g.beginPath(); g.roundRect(3, 3, Math.max(hp > 0 ? 9 : 0, (90 * hp) / p.max), 12, 6); g.fill();
    p.barTex.needsUpdate = true;
    p.hpNow = hp;
  }

  /** Allinea i segnalini "ha finito" e la vita allo stato del motore. */
  sync(S) {
    for (const u of S.units) {
      const p = this.puppets.get(u.id);
      if (!p) continue;
      p.spent = u.side === 'hero' && S.phase === 'player' && u.acted && u.moved;
      p.max = u.max;
      if (p.hpNow !== u.hp) this.drawBar(p, u.hp);
    }
  }

  setLight(map, instant) {
    this.litTo = map.map((b) => (b ? 1 : 0));
    if (instant) this.lit = [...this.litTo];
    this.lightDirty = true;
  }

  // --- fotogramma ----------------------------------------------------------

  frame(now) {
    const dt = Math.min(50, now - this.clock);
    this.clock = now;
    const t = now / 1000;
    for (const tw of [...this.tweens]) {
      if (now < this.freezeUntil) break;
      tw.t += (dt / tw.ms) * this.speed;
      tw.fn(Math.min(1, tw.t));
      if (tw.t >= 1) { this.tweens.delete(tw); tw.done(); }
    }
    const k = 1 - Math.exp(-dt / 110);
    this.yaw += (this.yawTo - this.yaw) * k;
    this.dist += (this.distTo - this.dist) * k;
    this.look.lerp(this.lookTo, k);
    const pitch = PITCH;
    this.camera.position.set(
      this.look.x + Math.sin(this.yaw) * Math.cos(pitch) * this.dist,
      this.look.y + Math.sin(pitch) * this.dist,
      this.look.z + Math.cos(this.yaw) * Math.cos(pitch) * this.dist,
    );
    this.camera.lookAt(this.look);
    // La scossa cala in tempo reale, anche mentre il colpo è fermo.
    this.trauma = Math.max(0, this.trauma - dt / 620);
    if (this.trauma) {
      const s = this.trauma ** 2 * this.dist * 0.014;
      this.camera.translateX(Math.sin(now * 0.051) * s);
      this.camera.translateY(Math.sin(now * 0.069) * s);
    }

    let moving = false;
    this.lit.forEach((v, i) => {
      const d = this.litTo[i] - v;
      if (Math.abs(d) > 0.004) { this.lit[i] += d * (1 - Math.exp(-dt / 160)); moving = true; } else this.lit[i] = this.litTo[i];
    });
    if (moving || this.lightDirty) this.paintLight();
    this.moving = moving || this.tweens.size > 0 || this.trauma > 0 || this.touching
      || Math.abs(this.yawTo - this.yaw) > 0.002 || Math.abs(this.distTo - this.dist) > 0.02 || this.look.distanceToSquared(this.lookTo) > 0.0004;
    this.lightDirty = false;

    const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw), V = new THREE.Vector3(), Z = new THREE.Vector3();
    const taken = new Set([...this.puppets.values()].map((p) => p.i));
    this.cloudAt.forEach((c, n) => {
      const p = this.top(c.i);
      const s = c.s * (1 - this.lit[c.i]) * (taken.has(c.i) ? 0.75 : 1);
      V.set(p.x + c.dx + Math.sin(t * 0.5 + c.p) * 0.13, p.y + 0.02, p.z + c.dz);
      this.clouds.setMatrixAt(n, M.compose(V, Q, Z.setScalar(Math.max(0.0001, s))));
    });
    this.clouds.instanceMatrix.needsUpdate = true;
    this.waves.forEach((w, n) => { w.rotation.z = Math.sin(t * 0.07 + n) * 0.06 + n; });
    this.flames.forEach((f, n) => { f.scale.set(0.85 + Math.sin(t * 9 + n) * 0.05, 1.13 + Math.sin(t * 7 + n * 2) * 0.1, 1); });
    for (const p of this.puppets.values()) {
      p.g.rotation.y = this.yaw;
      if (!p.busy) {
        p.pivot.rotation.z = Math.sin(t * 1.7 + p.phase) * (UNITS[p.kind].object ? 0 : 0.025);
        p.pivot.scale.y = 1 + Math.sin(t * 2.3 + p.phase) * 0.012;
      }
      p.turn = (p.turn ?? p.face) + (p.face - (p.turn ?? p.face)) * k;
      p.pivot.scale.x = Math.abs(p.turn) < 0.05 ? 0.05 : p.turn;
      const l = this.lit[p.i] ?? 1;
      const dim = (p.spent ? 0.62 : 1) * (1 + (p.flash || 0) * 0.9);
      p.card.material.color.setRGB((0.74 + 0.26 * l) * dim, (0.69 + 0.29 * l) * dim, (0.86 + 0.08 * l) * dim);
    }
    if (this.marks) this.marks.lesson.material.opacity = 0.55 + Math.sin(t * 6) * 0.45;
    if (this.marks) this.marks.pick.material.opacity = 0.75 + Math.sin(t * 5) * 0.25;
    this.renderer.render(this.scene, this.camera);
  }

  paintLight() {
    const col = this.terrain.geometry.attributes.color;
    const a = col.array;
    const warm = [1.04, 0.98, 0.86];
    const f = [FOG.r, FOG.g, FOG.b];
    for (let v = 0; v < this.vertTile.length; v++) {
      const l = this.lit[this.vertTile[v]];
      for (let c = 0; c < 3; c++) {
        const b = this.baseCol[v * 3 + c];
        a[v * 3 + c] = b * warm[c] * l + (b * 0.4 + f[c] * 0.36) * (1 - l);
      }
    }
    col.needsUpdate = true;
  }

  // --- camera e tocchi -----------------------------------------------------

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  home() {
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const across = (this.radius * 0.88) / (tan * this.camera.aspect);
    const down = (this.radius * 0.86) / tan;
    this.fit = Math.max(across, down);
    // Su schermi stretti si vede circa metà mappa, con caselle comode da toccare.
    this.dist = this.distTo = Math.min(this.fit, 33);
    this.regroup();
    this.look.copy(this.lookTo);
  }

  /** Riporta la vista sulla compagnia, senza toccare lo zoom. */
  regroup() {
    const heroes = [...this.puppets.values()].filter((p) => p.side === 'hero').map((p) => this.top(p.i));
    const partial = this.fit > this.dist * 1.05 ? 0.8 : 0;
    const mean = (k) => (heroes.reduce((n, v) => n + v[k], 0) / (heroes.length || 1)) * partial;
    this.lookTo.set(mean('x'), 0.8, Math.max(-4, Math.min(1.2, mean('z') + 1.2)));
  }

  rotate(dir) {
    this.yawTo = (Math.round(this.yawTo / (Math.PI / 3)) + dir) * (Math.PI / 3);
  }

  zoom(f) {
    this.distTo = Math.max(9, Math.min((this.fit || 26) * 1.25, this.distTo * f));
  }

  focus(i) {
    if (i === undefined || !this.tiles[i]) return;
    const p = this.top(i);
    const v = p.clone().project(this.camera);
    // In verticale il pannello copre la metà bassa: la casella va tenuta sopra.
    const tall = this.camera.aspect < 0.9;
    if (Math.abs(v.x) < 0.7 && v.y < 0.55 && v.y > (tall ? 0 : -0.45)) return;
    const down = tall ? (0.3 * this.dist * Math.tan((this.camera.fov * Math.PI) / 360)) / Math.sin(PITCH) : 0.6;
    this.lookTo.set(p.x * 0.85 + Math.sin(this.yaw) * down, 0.8, p.z + Math.cos(this.yaw) * down);
  }

  bindInput() {
    const pts = new Map();
    let moved = 0;
    let last = null;
    const el = this.canvas;
    const pan = (dx, dy) => {
      const s = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.dist) / el.clientHeight;
      const c = Math.cos(this.yaw), n = Math.sin(this.yaw);
      const x = -dx * s, z = (-dy * s) / 0.76;
      this.lookTo.x += x * c + z * n;
      this.lookTo.z += -x * n + z * c;
      const lim = this.radius * 0.9;
      this.lookTo.x = Math.max(-lim, Math.min(lim, this.lookTo.x));
      this.lookTo.z = Math.max(-lim, Math.min(lim, this.lookTo.z));
      this.look.copy(this.lookTo);
    };
    el.addEventListener('pointerdown', (e) => {
      try { el.setPointerCapture(e.pointerId); } catch { /* puntatore già rilasciato */ }
      if (!pts.size) moved = 0;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.touching = this.moving = true;
      last = null;
    });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      moved += Math.hypot(dx, dy);
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 1) { if (moved > 9) pan(dx, dy); return; }
      const [a, b] = [...pts.values()];
      const now = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) };
      if (last) {
        this.zoom(last.d / Math.max(20, now.d));
        this.dist = this.distTo;
        let turn = now.a - last.a;
        if (turn > Math.PI) turn -= 2 * Math.PI;
        if (turn < -Math.PI) turn += 2 * Math.PI;
        this.yawTo += turn;
        this.yaw = this.yawTo;
      }
      moved += 20;
      last = now;
    });
    const up = (e) => {
      if (!pts.delete(e.pointerId)) return;
      this.touching = pts.size > 0;
      last = null;
      if (e.type === 'pointerup' && !pts.size && moved <= 9) this.tap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
  }

  tap(x, y) {
    const r = this.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
    // Le sagome contano solo nella parte centrale, per non rubare i tocchi alle caselle dietro.
    let unit = null;
    for (const [id, p] of this.puppets) {
      const h = ray.intersectObject(p.card)[0];
      if (h && h.uv.x > 0.22 && h.uv.x < 0.78 && h.uv.y < 0.86 && (!unit || h.distance < unit.d)) unit = { d: h.distance, i: p.i, id };
    }
    const g = ray.intersectObject(this.terrain)[0];
    const ground = g ? { d: g.distance, i: this.faceTile[g.faceIndex] } : null;
    const hidden = unit && ground && ground.d < unit.d - 0.8;
    this.onTap(unit && !hidden ? unit.i : ground ? ground.i : -1, ground ? ground.i : -1);
  }

  screen(i, lift = 1.9) {
    const p = this.top(i);
    p.y += lift;
    p.project(this.camera);
    return { x: ((p.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - p.y) / 2) * this.canvas.clientHeight };
  }

  // --- animazioni ----------------------------------------------------------

  tween(ms, fn) {
    this.moving = true;
    return new Promise((done) => this.tweens.add({ t: 0, ms, fn, done }));
  }

  turnTo(p, i) {
    const a = this.top(p.i), b = this.top(i);
    const side = (b.x - a.x) * Math.cos(this.yaw) - (b.z - a.z) * Math.sin(this.yaw);
    if (Math.abs(side) > 0.05) p.face = side > 0 ? 1 : -1;
  }

  async hop(p, to, ms = 170, height = 0.3) {
    this.turnTo(p, to);
    const a = p.g.position.clone(), b = this.top(to);
    p.i = to;
    const top = Math.max(a.y, b.y) + height;
    await this.tween(ms, (t) => {
      p.g.position.lerpVectors(a, b, t);
      const arc = 4 * t * (1 - t);
      p.g.position.y = a.y + (b.y - a.y) * t + arc * (top - Math.max(a.y, b.y) + Math.abs(b.y - a.y) * 0.35);
    });
    p.g.position.copy(b);
  }

  burst(i, color, n = 9, up = 0.9) {
    const at = this.top(i);
    const geo = new THREE.PlaneGeometry(0.17, 0.12);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      const a = Math.random() * 6.3, v = 0.5 + Math.random() * 1.1, r = Math.random() * 6;
      this.root.add(m);
      this.tween(480 + Math.random() * 260, (t) => {
        m.position.set(at.x + Math.cos(a) * v * t, at.y + up + t * 1.3 - t * t * 2.1, at.z + Math.sin(a) * v * t);
        m.rotation.set(r + t * 7, r, t * 9);
        m.scale.setScalar(1 - t * 0.6);
      }).then(() => { this.root.remove(m); m.material.dispose(); });
    }
  }

  /** Peso di un colpo: un attimo di fermo e una scossa, in proporzione. */
  impact(level) {
    const [trauma, stop] = { light: [0.3, 45], heavy: [0.62, 95], huge: [1, 130] }[level];
    if (this.shakeOn) this.trauma = Math.min(1, Math.max(this.trauma, trauma));
    this.freezeUntil = Math.max(this.freezeUntil, performance.now() + stop / this.speed);
  }

  async projectile(from, to, kind) {
    const a = this.top(from), b = this.top(to);
    a.y += 1;
    b.y += 0.9;
    const s = kind === 'fire' ? this.sprite('flame', 0.6, 0.8, false) : this.sprite('glow', 0.7);
    if (kind !== 'fire') { s.material.blending = THREE.NormalBlending; s.material.opacity = 1; s.material.color.set(kind === 'fog' ? '#d986a4' : '#fff6e0'); }
    this.root.add(s);
    const arc = a.distanceTo(b) * 0.14;
    await this.tween(130 + a.distanceTo(b) * 45, (t) => {
      s.position.lerpVectors(a, b, t);
      s.position.y += 4 * t * (1 - t) * arc;
    });
    this.root.remove(s);
  }

  async play(ev, sfx) {
    for (const e of ev) await this.playOne(e, sfx);
  }

  async playOne(e, sfx) {
    const p = this.puppets.get(e.id);
    switch (e.t) {
      case 'move':
        this.focus(e.path.at(-1));
        for (const i of e.path.slice(1)) { sfx('step'); await this.hop(p, i); }
        break;
      case 'use': {
        if (e.ab === 'attacco' || !p) break;
        this.onFloat(e.id, null, 'name', e.ab);
        if (['semina', 'accendi', 'rammenda', 'timbro', 'ordine', 'baluardo'].includes(e.ab)) sfx(e.ab === 'accendi' || e.ab === 'semina' ? 'ignite' : 'heal');
        if (e.ab === 'soffoca') sfx('snuff');
        if (e.target !== p.i) this.turnTo(p, e.target);
        p.busy = true;
        await this.tween(260, (t) => { p.pivot.scale.y = 1 + Math.sin(t * Math.PI) * 0.16; });
        p.busy = false;
        break;
      }
      case 'hit': {
        this.focus(e.target);
        this.turnTo(p, e.target);
        const u = UNITS[p.kind];
        const near = neighbors(this.w, this.h, p.i).includes(e.target);
        p.busy = true;
        if (near) {
          const a = this.top(p.i), b = this.top(e.target);
          await this.tween(150, (t) => { p.g.position.lerpVectors(a, b, ease(t) * 0.45); p.pivot.rotation.z = -p.face * 0.32 * ease(t); });
          sfx('hit');
          this.tween(170, (t) => { p.g.position.lerpVectors(b, a, 0.55 + 0.45 * ease(t)); p.pivot.rotation.z = -p.face * 0.32 * (1 - t); }).then(() => { p.busy = false; });
        } else {
          await this.tween(130, (t) => { p.pivot.rotation.z = p.face * 0.2 * Math.sin(t * Math.PI); });
          p.busy = false;
          const fire = e.ab === 'vampa' || e.ab === 'rogo';
          sfx(fire ? 'fire' : 'shoot');
          await this.projectile(p.i, e.target, fire ? 'fire' : u.brume ? 'fog' : 'arrow');
          if (fire) this.burst(e.target, '#ff9a3c', 12);
          sfx('hit');
        }
        break;
      }
      case 'damage':
        this.drawBar(p, e.hp);
        this.onFloat(e.id, `−${e.amount}`, p.side === 'hero' ? 'ouch' : 'dmg', e.note);
        this.burst(p.i, p.side === 'hero' ? '#e2472f' : '#fbf1dc', e.hp <= 0 ? 16 : 7);
        this.impact(e.hp <= 0 || e.amount >= p.max * 0.4 ? 'heavy' : 'light');
        p.flash = 1;
        p.busy = true;
        await this.tween(230, (t) => { p.pivot.position.x = Math.sin(t * 26) * 0.09 * (1 - t); p.flash = 1 - t; });
        p.pivot.position.x = 0;
        p.flash = 0;
        p.busy = false;
        break;
      case 'heal':
        if (!e.amount) break;
        this.drawBar(p, e.hp);
        this.onFloat(e.id, `+${e.amount}`, 'heal');
        this.burst(p.i, '#8fd6a0', 7);
        await wait(260 / this.speed);
        break;
      case 'push':
        sfx('push');
        await this.hop(p, e.to, 190, 0.12);
        break;
      case 'warp':
        sfx('snuff');
        p.busy = true;
        await this.tween(200, (t) => { p.pivot.scale.y = 1 - t; });
        p.i = e.to;
        p.g.position.copy(this.top(e.to));
        await this.tween(200, (t) => { p.pivot.scale.y = t; });
        p.busy = false;
        break;
      case 'swap': {
        const a = this.puppets.get(e.a), b = this.puppets.get(e.b);
        const [ia, ib] = [a.i, b.i];
        sfx('push');
        await Promise.all([this.hop(a, ib, 380, 1.4), this.hop(b, ia, 380, 0.7)]);
        break;
      }
      case 'fall': {
        sfx('fall');
        const a = p.g.position.clone();
        const ang = [[1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87]][e.dir];
        this.onFloat(e.id, 'Giù!', 'dmg');
        await this.tween(620, (t) => { p.g.position.set(a.x + ang[0] * t * 1.9, a.y - t * t * 5, a.z + ang[1] * t * 1.9); p.pivot.rotation.z = t * 3; });
        break;
      }
      case 'die':
        this.puppets.delete(e.id);
        if (!e.quiet) {
          sfx('die');
          // La sagoma si piega all'indietro e resta un foglio.
          await this.tween(360, (t) => { p.pivot.rotation.x = LEAN - ease(t); p.hp.material.opacity = 1 - t; });
          this.burst(p.i, '#cbb9de', 10, 0.3);
        }
        this.root.remove(p.g);
        break;
      case 'blast':
        sfx('blast');
        this.impact('huge');
        this.burst(e.i, '#ff9a3c', 26);
        this.burst(e.i, '#e2472f', 16);
        await wait(240 / this.speed);
        break;
      case 'blaze':
        this.focus(p.i);
        sfx('blast');
        this.impact('huge');
        this.burst(p.i, '#ff9a3c', 26, 1.6);
        this.onFloat(e.id, 'La corona divampa!', 'note', 'Tutti i bracieri si riaccendono');
        await wait(900 / this.speed);
        break;
      case 'drain':
        sfx('snuff');
        await this.projectile(e.i, p.i, 'fire');
        break;
      case 'stuck':
        this.focus(p.i);
        this.onFloat(e.id, 'Strada chiusa', 'note');
        await wait(500 / this.speed);
        break;
      case 'stun':
        this.onFloat(e.id, 'In ascolto…', 'note');
        break;
      case 'skip':
        this.focus(p.i);
        this.onFloat(e.id, 'Resta in ascolto', 'note');
        await wait(520 / this.speed);
        break;
      case 'ready':
        this.onFloat(e.id, 'Di nuovo pronto', 'note');
        break;
      case 'spawn': {
        const u = e.unit;
        const q = this.addPuppet(u);
        this.focus(u.i);
        sfx('snuff');
        q.busy = true;
        await this.tween(320, (t) => { q.pivot.scale.y = ease(t); });
        q.busy = false;
        break;
      }
      case 'light':
        this.setLight(e.map);
        e.braziers.forEach((lit, n) => { this.braziers[n].flame.visible = this.braziers[n].glow.visible = lit; });
        this.seedGroup.clear();
        for (const i of e.seeds) {
          const at = this.top(i);
          const f = this.sprite('flame', 0.34, 0.45, false), g = this.sprite('glow', 2.6);
          f.position.set(at.x + 0.5, at.y + 0.3, at.z + 0.25);
          g.position.copy(f.position);
          this.seedGroup.add(f, g);
        }
        break;
    }
  }
}
