// Fondali del teatrino: strati di carta dipinti su canvas.

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

const SCENES = {
  titolo: { sky: ['#e98a72', '#f6c79a'], sun: [0.68, 0.36, 0.17, '#fff0cf'], hills: ['#c98fae', '#a873a6', '#7d5693', '#553a73', '#38234f'], fog: '#e9ddf1', put: 'faro' },
  villaggio: { sky: ['#f0a878', '#fbdcae'], sun: [0.24, 0.3, 0.1, '#fff6dd'], hills: ['#d99a9a', '#b98a5e', '#8c9a52', '#66803f'], fog: '#e9ddf1', put: 'case' },
  bivio: { sky: ['#6f5a9c', '#e39a92'], sun: [0.5, 0.42, 0.1, '#ffe3b0'], hills: ['#a578a8', '#80609a', '#5d457f', '#3c2a5a'], fog: '#cbb9de', put: 'alberi' },
  ponte: { sky: ['#7fb8b4', '#f5e0b4'], sun: [0.78, 0.22, 0.08, '#fffaf0'], hills: ['#a7bfa0', '#c98a5a', '#a5563f', '#7a3d38'], fog: '#efe4ee', put: 'ponte' },
  borgo: { sky: ['#8d7cba', '#cdb8dc'], sun: [0.4, 0.3, 0.12, '#efe4f6'], hills: ['#b09aca', '#927bb3', '#735c99', '#54407a'], fog: '#ddcfea', put: 'case', drown: true },
  faro: { sky: ['#4c2f63', '#d8604c'], sun: [0.3, 0.55, 0.13, '#ffce7a'], hills: ['#a34a62', '#7a3860', '#552b55', '#371d42'], fog: '#c79bbb', put: 'faro' },
  bruma: { sky: ['#3d3566', '#8f83bd'], sun: [0.7, 0.25, 0.08, '#fbf4e0'], hills: ['#75689f', '#5b4e87', '#443a6c', '#2e2650'], fog: '#b9aad6', put: 'case' },
};

function drawHouse(g, x, y, s, wall, roof, light) {
  g.fillStyle = wall;
  g.fillRect(x - s * 0.5, y - s * 0.8, s, s * 1.4);
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(x - s * 0.66, y - s * 0.76);
  g.lineTo(x, y - s * 1.45);
  g.lineTo(x + s * 0.66, y - s * 0.76);
  g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = light;
  g.fillRect(x - s * 0.26, y - s * 0.5, s * 0.18, s * 0.26);
  g.fillRect(x + s * 0.1, y - s * 0.5, s * 0.18, s * 0.26);
}

function drawTower(g, x, y, s) {
  const bands = ['#f3e3c3', '#c94f37', '#f3e3c3', '#c94f37', '#f3e3c3'];
  g.save();
  g.shadowColor = 'transparent';
  const t = y - s * 1.35;
  const r = g.createRadialGradient(x, t - s * 0.13, 0, x, t - s * 0.13, s * 1.1);
  r.addColorStop(0, 'rgba(255,206,120,.8)');
  r.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = r;
  g.fillRect(x - s * 1.2, t - s * 1.3, s * 2.4, s * 2.4);
  g.restore();
  bands.forEach((c, n) => {
    const a = s * (0.2 - n * 0.018), b = s * (0.182 - n * 0.018);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - a, y - n * s * 0.27);
    g.lineTo(x + a, y - n * s * 0.27);
    g.lineTo(x + b, y - (n + 1) * s * 0.27);
    g.lineTo(x - b, y - (n + 1) * s * 0.27);
    g.fill();
  });
  g.fillStyle = '#54301f';
  g.fillRect(x - s * 0.18, t - s * 0.04, s * 0.36, s * 0.05);
  g.fillStyle = '#ffd873';
  g.fillRect(x - s * 0.085, t - s * 0.22, s * 0.17, s * 0.18);
  g.fillStyle = '#2f7f86';
  g.beginPath();
  g.moveTo(x - s * 0.16, t - s * 0.21);
  g.lineTo(x, t - s * 0.42);
  g.lineTo(x + s * 0.16, t - s * 0.21);
  g.fill();
}

/** Dipinge la scena intera in un canvas di w x h pixel. */
export function backdrop(name, w, h) {
  const sc = SCENES[name];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const tx = name !== 'titolo' ? 0.72 : w > h ? 0.14 : 0.3; // il faro resta fuori dal titolo
  const rand = rng(name.length * 977 + name.charCodeAt(0));
  const u = Math.min(w, h);
  const paperShadow = () => { g.shadowColor = 'rgba(43,26,51,.4)'; g.shadowBlur = u * 0.022; g.shadowOffsetY = -u * 0.004; };

  const sky = g.createLinearGradient(0, 0, 0, h * 0.75);
  sky.addColorStop(0, sc.sky[0]);
  sky.addColorStop(1, sc.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  // Sole: dischi di carta concentrici.
  const [sx, sy, sr, sun] = sc.sun;
  for (let n = 4; n >= 0; n--) {
    g.globalAlpha = n ? 0.16 : 1;
    g.fillStyle = sun;
    g.beginPath();
    g.arc(sx * w, sy * h, sr * u * (1 + n * 0.42), 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;

  // Nuvole a strisce.
  for (let n = 0; n < 6; n++) {
    const x = rand() * w, y = h * (0.06 + rand() * 0.34), l = u * (0.18 + rand() * 0.3), t = u * 0.026;
    g.fillStyle = 'rgba(255,246,226,.55)';
    g.beginPath(); g.roundRect(x - l / 2, y, l, t, t); g.roundRect(x - l * 0.2, y - t * 0.95, l * 0.55, t, t); g.fill();
  }

  sc.hills.forEach((color, n) => {
    const N = sc.hills.length;
    const base = h * (0.46 + (n / N) * 0.36);
    const amp = h * (0.13 - n * 0.018);
    const p1 = rand() * 6, p2 = rand() * 6;
    const y = (x) => base - amp * (0.55 * Math.sin((x / u) * (2.1 + n * 0.5) + p1) + 0.35 * Math.sin((x / u) * (4.7 + n) + p2));
    // Le terrazze: il profilo sale a gradini.
    const st = h * 0.021;
    const yt = (x) => Math.round(y(x) / st) * st;

    if (sc.put === 'faro' && n === N - 3) { g.save(); paperShadow(); drawTower(g, w * tx, yt(w * tx) + h * 0.03, u * 0.36); g.restore(); }
    if (sc.put === 'ponte' && n === 2) {
      g.save();
      paperShadow();
      g.fillStyle = '#d9b48a';
      const by = h * 0.55;
      g.beginPath();
      g.rect(0, by, w, u * 0.045);
      for (let x = -u * 0.1; x < w + u * 0.2; x += u * 0.24) {
        g.moveTo(x, by + u * 0.03);
        g.lineTo(x + u * 0.24, by + u * 0.03);
        g.lineTo(x + u * 0.24, by + u * 0.45);
        g.lineTo(x + u * 0.21, by + u * 0.45);
        g.arc(x + u * 0.12, by + u * 0.17, u * 0.09, 0, Math.PI, true);
        g.lineTo(x + u * 0.03, by + u * 0.45);
        g.lineTo(x, by + u * 0.45);
      }
      g.fill();
      g.restore();
    }

    g.save();
    paperShadow();
    if (sc.put === 'case' && n > 0 && n < N) {
      for (let k = 0; k < 5; k++) {
        const x = w * ((k + 0.2 + rand() * 0.6) / 5);
        drawHouse(g, x, yt(x) + u * 0.012, u * (0.055 + n * 0.02), ['#f3e3c3', '#eecfa8', '#e7c7bd'][k % 3], sc.drown ? '#6c5796' : ['#c94f37', '#2f7f86', '#a8443a'][(k + n) % 3], sc.drown ? '#5f4c7e' : '#ffd873');
        paperShadow();
      }
    }
    if (sc.put === 'alberi' || n === N - 1) {
      for (let k = 0; k < 9; k++) {
        const x = w * rand(), s = u * (0.05 + n * 0.02), b = yt(x) + s * 0.2;
        g.fillStyle = color;
        g.beginPath();
        for (let j = 0; j < 3; j++) { g.moveTo(x - s * (0.5 - j * 0.1), b - j * s * 0.5); g.lineTo(x, b - (j + 1.5) * s * 0.62); g.lineTo(x + s * (0.5 - j * 0.1), b - j * s * 0.5); }
        g.fill();
      }
    }
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-20, h + 20);
    for (let x = -20; x <= w + 20; x += 3) g.lineTo(x, yt(x));
    g.lineTo(w + 20, h + 20);
    g.fill();
    g.restore();
    g.strokeStyle = 'rgba(255,240,215,.28)';
    g.lineWidth = Math.max(1, u * 0.003);
    g.beginPath();
    for (let x = -20; x <= w + 20; x += 3) g.lineTo(x, yt(x) + 1);
    g.stroke();
  });

  // Bruma in basso, a smerli.
  for (let n = 0; n < 3; n++) {
    g.save();
    paperShadow();
    g.globalAlpha = 0.72 + n * 0.14;
    g.fillStyle = sc.fog;
    const y = h * ((sc.drown ? 0.66 : 0.77) + n * 0.075), r = u * (0.1 + n * 0.015);
    g.beginPath();
    for (let x = -r * (1 + n * 0.5); x < w + r * 2; x += r * 1.45) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
    g.rect(0, y, w, h);
    g.fill();
    g.restore();
  }

  // Grana della carta.
  g.globalAlpha = 0.07;
  for (let n = 0; n < (w * h) / 900; n++) {
    g.fillStyle = n % 2 ? '#fff' : '#2b1a33';
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1);
  }
  g.globalAlpha = 1;
  return c;
}
