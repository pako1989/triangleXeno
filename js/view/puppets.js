// Personaggi disegnati come sagome di carta ritagliata, a strati.
// Spazio di disegno: 100 x 130, piedi a y = 124, sguardo verso destra.

const INK = '#2b1a33';
const PAPER = '#fbf1dc';

function kit(ctx) {
  const cut = (d, fill, { shade = 0.38, edge = 0.28 } = {}) => {
    const p = new Path2D(d);
    ctx.save();
    ctx.shadowColor = `rgba(43,26,51,${shade})`;
    ctx.shadowBlur = 2.2 * ctx.k;
    ctx.shadowOffsetX = 0.7 * ctx.k;
    ctx.shadowOffsetY = 1.3 * ctx.k;
    ctx.fillStyle = fill;
    ctx.fill(p);
    ctx.restore();
    ctx.strokeStyle = `rgba(255,246,226,${edge})`;
    ctx.lineWidth = 0.6;
    ctx.stroke(p);
  };
  const line = (d, color, w = 1, dash = []) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.setLineDash(dash);
    ctx.stroke(new Path2D(d));
    ctx.restore();
  };
  const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
  const face = (x, y, skin, { brow = 0, mouth = 'M0 0q3 2 6 0', eyes = INK, cheek = 'rgba(214,72,60,.35)', r = 16 } = {}) => {
    cut(`M${x - r} ${y - 3}Q${x - r} ${y - r - 1} ${x} ${y - r - 1}Q${x + r} ${y - r - 1} ${x + r} ${y - 2}Q${x + r + 1} ${y + 8} ${x + 9} ${y + 14}Q${x + 2} ${y + 18} ${x - 5} ${y + 14}Q${x - r} ${y + 9} ${x - r} ${y - 3}Z`, skin);
    for (const ex of [x + 0.5, x + 10]) {
      ctx.fillStyle = eyes;
      ctx.fill(new Path2D(oval(ex, y + 1.5, 1.7, 2.9)));
      ctx.fillStyle = '#fff';
      ctx.fill(new Path2D(oval(ex + 0.6, y + 0.3, 0.6, 0.8)));
    }
    line(`M${x - 2.5} ${y - 4.5 - brow}l5.5 ${brow * 1.4}M${x + 8} ${y - 4.5 + brow * 0.4}l5 ${-brow * 1.4}`, INK, 1.3);
    ctx.fillStyle = cheek;
    ctx.fill(new Path2D(oval(x - 5, y + 7, 3, 2)));
    ctx.fill(new Path2D(oval(x + 13, y + 7, 2, 2)));
    line(`M${x + 6} ${y + 3.5}l1.6 2.4h-1.8`, 'rgba(43,26,51,.55)', 0.9);
    ctx.save();
    ctx.translate(x + 2.5, y + 9.5);
    line(mouth, INK, 1.2);
    ctx.restore();
  };
  const legs = (color, boot, gap = 9, w = 8, top = 92) => {
    for (const x of [50 - gap, 50 + gap - w + 2]) {
      cut(`M${x} ${top}h${w}l-0.5 24h${-w + 1}Z`, color);
      cut(`M${x - 1} 113h${w + 1}q6 3 6 10h${-w - 7}Z`, boot);
    }
  };
  const glow = (x, y, r, color = '255,196,84') => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color},.85)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  return { ctx, cut, line, oval, face, legs, glow };
}

const uniform = (k, coat = '#e9e0d2') => {
  k.legs('#5a4a63', '#33233c');
  k.cut('M35 60Q50 54 65 60L70 100Q50 106 30 100Z', coat);
  k.cut('M47 57h8l1 46h-10Z', '#7d3b52');
  k.line('M43 68h-5M43 78h-6M61 68h5M61 78h6', '#7d3b52', 1.6);
};

const hollow = (k, x, y) => {
  // Il volto di chi ha dimenticato: solo due fori e un bordo consumato.
  k.cut(`M${x - 14} ${y - 4}Q${x - 12} ${y - 18} ${x + 2} ${y - 17}Q${x + 16} ${y - 15} ${x + 15} ${y}Q${x + 14} ${y + 13} ${x + 3} ${y + 15}Q${x - 12} ${y + 14} ${x - 14} ${y - 4}Z`, '#e6dcee');
  k.ctx.fillStyle = '#4b3560';
  k.ctx.fill(new Path2D(k.oval(x - 1, y, 3, 4.6)));
  k.ctx.fill(new Path2D(k.oval(x + 9, y, 2.6, 4.2)));
};

const DRAW = {
  nerea(k) {
    k.cut('M30 62Q12 88 20 112L34 106L42 114L52 107L62 114L70 104Q74 84 66 62Z', '#a8322a');
    k.legs('#4a3a56', '#6b3a2c', 8);
    k.cut('M37 60Q50 54 63 60L67 98Q50 104 33 98Z', '#f0dfc0');
    k.cut('M33 82l34 -1l1 7l-36 1Z', '#6b3a2c');
    k.cut('M45 80h10v10h-10Z', '#e9a93a');
    k.cut('M30 60Q50 50 70 60L74 76Q60 70 50 76Q38 70 26 76Z', '#d9412f');
    k.cut('M31 44Q27 20 50 18Q73 19 70 42L66 58Q50 62 34 58Z', '#33203c');
    k.face(51, 42, '#eab58d', { brow: 1 });
    k.cut('M34 42Q32 21 51 20Q71 21 69 38Q62 34 58 27Q50 38 34 42Z', '#33203c');
    k.cut('M56 21Q64 25 66 36Q60 32 56 26Z', '#f6ead0');
    // Bastone ricurvo con la lanterna.
    k.line('M84 124L80 34Q80 20 90 20Q98 22 95 31', '#4a2c22', 3.6);
    k.line('M84 124L80 34Q80 20 90 20Q98 22 95 31', '#8a5534', 1.8);
    k.cut('M66 66Q78 70 84 78L79 84Q70 78 62 76Z', '#d9412f');
    k.cut(k.oval(82, 80, 4.4), '#eab58d');
    k.glow(94, 42, 19);
    k.cut('M88 34h12l1 4l-2 13h-10l-2 -13Z', '#5a3326');
    k.cut('M90.5 38h7l-1 10h-5Z', '#ffd873', { shade: 0 });
  },

  tobia(k) {
    k.legs('#54422f', '#33233c', 12, 11, 90);
    k.cut('M24 62Q50 50 76 62L78 98Q50 106 22 98Z', '#6f7f3a');
    k.cut('M38 58h24l3 44h-30Z', '#efe0bd');
    k.cut('M23 84h54v8h-54Z', '#54301f');
    k.cut('M66 62Q80 66 84 82L76 88Q70 76 62 74Z', '#6f7f3a');
    k.line('M88 122L79 58', '#8a5534', 3.2);
    k.cut('M71 34Q80 30 87 36L86 56Q80 62 74 58Z', '#a9a3ad');
    k.cut(k.oval(81, 84, 5.5), '#d79a72');
    k.face(50, 40, '#d79a72', { brow: -0.8, mouth: 'M0 0h0' });
    k.cut('M33 38Q32 66 50 74Q70 68 68 40Q64 48 58 47Q52 45 46 48Q38 47 33 38Z', '#c25a24');
    k.line('M50 54q5 3 9 0', '#6b2a12', 1.6);
    k.cut('M31 34Q32 16 50 15Q69 16 70 33Q50 26 31 34Z', '#54422f');
    k.cut('M45 14h12v11h-12Z', '#e9a93a');
    // La porta di casa.
    k.cut('M4 56Q18 48 32 56L33 114H3Z', '#2f7f86');
    k.line('M12 58v54M23 58v54', '#1f5a62', 1.2);
    k.line('M5 70h26M4 100h28', '#e9c98a', 2.2);
    k.cut(k.oval(27, 86, 2.4), '#f0c04c');
    k.cut('M12 76h9v8h-9Z', PAPER);
    k.line('M14 80h5', INK, 1.3);
  },

  isotta(k) {
    k.cut('M22 22L48 50L30 92L2 58Z', '#f2b632');
    k.cut('M22 22L48 50L25 57Z', '#e0573b');
    k.cut('M2 58L25 57L30 92Z', '#2f9a94');
    k.line('M22 22L30 92M2 58L48 50', PAPER, 1.1);
    k.line('M30 92q-10 6 -4 14q8 6 -2 14', '#e0573b', 1.6);
    k.legs('#e6d3ae', '#7a3e2c', 7, 7);
    k.cut('M38 60Q50 55 62 60L66 94L56 90L50 96L43 90L34 94Z', '#1f8a86');
    k.cut('M36 80h29v5h-29Z', '#f2b632');
    k.cut('M34 40Q20 56 27 78Q33 82 35 74Q32 60 40 52Z', '#8c3b1e');
    k.cut('M26 74h9v5h-9Z', '#f2b632');
    k.face(51, 42, '#f2c59f', { mouth: 'M0 0q4 4 7 -1' });
    k.cut('M34 44Q30 20 52 20Q72 22 68 40Q62 26 46 32Q38 34 34 44Z', '#8c3b1e');
    k.cut('M34 30Q52 20 69 30L69 35Q52 26 34 36Z', '#f2b632');
    k.line('M86 54Q102 78 84 104', '#6b3a1e', 3.4);
    k.line('M86 54L80 79L84 104', PAPER, 0.9);
    k.line('M66 79H97', '#8a5534', 1.6);
    k.cut('M96 75l5 4l-5 4Z', '#e0573b');
    k.cut('M60 64Q76 68 88 76L86 83Q72 78 58 76Z', '#1f8a86');
    k.cut(k.oval(88, 79.5, 4), '#f2c59f');
  },

  zenobio(k) {
    k.cut('M34 58Q50 52 66 58Q74 90 78 120H22Q26 90 34 58Z', '#e8d6a9');
    k.line('M30 100q12 -8 20 0t24 -4M33 84q9 -6 16 0t20 -4M44 66q6 10 -2 22t4 30', '#b0793f', 1.1);
    k.line('M60 70l8 10M60 80l8 -10', '#c8402f', 1.8);
    k.line('M38 112q10 -10 14 -22t10 -12', '#c8402f', 1.4, [3, 3]);
    k.cut('M34 58Q50 66 66 58L64 70Q50 76 36 70Z', '#47628f');
    k.cut('M16 38L28 33L48 108L36 112Z', PAPER);
    k.line('M20 45l9 -3M25 62l9 -3M30 80l9 -3M34 95l9 -3', '#b0793f', 1.1);
    k.face(52, 38, '#e8b894', { brow: -1.2, mouth: 'M0 0h0' });
    k.cut('M38 44Q44 52 52 49Q60 52 67 44Q68 62 54 76Q40 64 38 44Z', '#f7f2ea');
    k.cut('M34 40Q30 26 40 22L40 36Z', '#f7f2ea');
    k.line(`${k.oval(52.5, 39.5, 5.4)}${k.oval(63.5, 39.5, 4.8)}`, '#b9832e', 1.5);
    k.cut('M26 24Q30 10 54 12Q76 14 74 26Q52 20 32 31Q26 30 26 24Z', '#47628f');
    k.cut(k.oval(64, 19, 4.6), '#f0c04c');
    k.line('M64 22L65.4 16', '#c8402f', 1.4);
    k.cut('M64 64Q78 70 86 66L88 74Q76 82 62 76Z', '#e8d6a9');
    k.cut(k.oval(88, 69, 4.2), '#e8b894');
    k.line('M90 88L93 40', '#d8dbe4', 2.4);
    k.line('M93 44q-14 12 -6 30q8 20 -8 30', '#c8402f', 1.1);
  },

  livia(k) {
    k.cut('M34 60Q18 86 24 108L44 100Z', '#3b4f7d');
    k.legs('#efe6d6', '#2c3350', 8);
    k.cut('M36 60Q50 54 64 60L68 96Q58 92 52 100Q42 92 32 98Z', '#4d66a0');
    k.cut('M49 58h6v40h-6Z', '#e9e0d2');
    k.line('M44 68h4M44 76h4M44 84h4', '#f0c04c', 1.8);
    k.cut('M33 58Q50 50 67 58Q66 68 50 68Q36 68 33 58Z', '#f07a5c');
    k.cut('M37 64Q24 72 10 66Q20 76 14 86Q30 84 42 68Z', '#f07a5c');
    k.face(51, 41, '#a86b4a', { brow: 1.8, mouth: 'M0 0q3 -1 6 0' });
    k.cut('M34 42Q28 18 50 17Q74 16 69 40Q66 28 56 28Q40 28 39 42L36 52Z', '#f3e7c4');
    k.cut('M48 18Q66 14 70 30Q60 22 48 24Z', '#fff7de');
    k.cut('M62 63Q74 64 82 72L78 79Q68 74 60 74Z', '#4d66a0');
    k.cut(k.oval(81, 76, 4.2), '#a86b4a');
    k.line('M76 82L99 26', '#e8edf6', 2.4);
    k.line('M74 70q12 0 12 12', '#f0c04c', 2.4);
  },

  eco(k) {
    k.cut('M34 56Q12 82 22 122L32 112L40 124L50 113L60 124L68 112L80 120Q86 82 66 56Z', '#8f7bb8');
    k.cut('M38 58Q24 86 34 112L44 104L52 114L62 104L70 110Q72 80 62 58Z', '#b7a5d6');
    k.cut('M38 72h24v13h-24Z', PAPER);
    k.line('M38 72h24v13h-24Z', '#c8402f', 1, [2, 2]);
    k.line('M43 79h14', 'rgba(43,26,51,.35)', 1.2, [1, 3]);
    k.cut('M30 42Q24 14 52 14Q78 16 72 44Q70 60 52 62Q34 60 30 42Z', '#6c5796');
    hollow(k, 52, 40);
    k.ctx.fillStyle = '#ffd873';
    k.ctx.fill(new Path2D(k.oval(61, 40, 1.7, 2.6)));
    k.line('M38 28l8 7M44 25l6 5', '#c8402f', 1.2);
    k.cut('M66 66Q82 64 92 54L95 62Q86 78 66 78Z', '#b7a5d6');
    k.cut('M34 66Q18 72 12 88L20 90Q26 80 38 78Z', '#b7a5d6');
  },

  smemorato(k) {
    k.cut('M28 58Q14 90 22 122L34 110L42 122L54 112L64 123L78 112Q80 78 62 56Z', '#7f6c9c');
    k.cut('M34 60Q26 88 34 108L46 100L56 108L68 98Q70 76 60 58Z', '#a392bd');
    k.line('M40 78l10 6M54 74l8 8M42 92l12 -2', '#6a5788', 1.5);
    k.cut('M32 46Q26 24 48 22Q72 22 70 46Q66 58 50 60Q36 58 32 46Z', '#5f4c7e');
    hollow(k, 53, 44);
    k.cut('M58 66Q80 62 94 72Q90 74 92 78Q86 76 86 82Q80 76 60 80Z', '#a392bd');
    k.cut('M34 68Q20 78 18 96Q23 93 25 98Q30 82 40 80Z', '#a392bd');
  },

  ululo(k) {
    k.cut('M44 74Q30 92 40 104Q30 112 44 124Q50 114 48 104Q60 96 58 76Z', '#8572a8');
    k.cut('M20 48Q18 18 50 16Q74 16 78 34L98 24Q90 48 98 74L77 64Q70 84 48 82Q22 80 20 48Z', '#9a88bb');
    k.cut('M58 32Q80 34 92 32Q86 48 92 66Q78 62 58 64Q48 48 58 32Z', '#46315c');
    k.cut('M64 40Q78 42 84 41Q80 49 84 57Q74 56 64 57Q58 48 64 40Z', '#d986a4');
    k.line(k.oval(38, 42, 4.5), PAPER, 1.8);
    k.line('M28 62q8 6 16 2M24 28q6 -6 12 -6', '#6a5788', 1.5);
  },

  colosso(k) {
    k.cut('M14 60Q22 26 50 24Q82 26 90 62L94 122H8Z', '#57446f');
    k.cut('M10 74L36 58L44 122H8Z', '#7b6795');
    k.cut('M92 72L64 56L56 122H95Z', '#8c6a85');
    k.cut('M30 58Q50 48 70 58L64 108Q50 114 36 108Z', '#6b7a95');
    k.line('M50 60v46', PAPER, 1.4, [1, 7]);
    k.line('M20 84l12 8M76 78l10 -5M74 96l12 2', PAPER, 1.2, [3, 3]);
    k.cut('M34 46L22 62L46 66Z', '#a392bd');
    k.cut('M66 46L80 62L56 66Z', '#a392bd');
    hollow(k, 50, 42);
    k.cut('M4 78Q-2 100 8 112L24 108Q20 88 20 76Z', '#a392bd');
    k.cut('M96 78Q102 100 92 112L77 108Q80 88 80 76Z', '#a392bd');
  },

  guardia(k) {
    uniform(k);
    k.face(51, 46, '#dba57f', { brow: 1.4, mouth: 'M0 0h5' });
    k.cut('M32 36L36 6H68L71 36Q51 28 32 36Z', '#7d3b52');
    k.cut('M43 12h18v14h-18Z', PAPER);
    k.line('M46 17h12M46 21h8', '#7d3b52', 1.4);
    k.line('M82 124V18', '#8a5534', 2.8);
    k.cut('M82 -1Q92 12 84 30L82 34L79 30Q74 12 82 -1Z', '#cfd3de');
    k.line('M82 6v24', '#5a4a63', 1);
    k.cut('M62 64Q74 66 84 74L80 82Q70 78 60 78Z', '#e9e0d2');
    k.cut(k.oval(82, 78, 4.4), '#dba57f');
    k.glow(24, 90, 15);
    k.cut('M18 82h12v16h-12Z', '#5a3326');
    k.cut('M21 86h6v8h-6Z', '#ffd873', { shade: 0 });
  },

  balestriere(k) {
    uniform(k, '#d5c5ad');
    k.cut('M30 60Q50 52 70 60L66 74Q50 68 34 74Z', '#7d3b52');
    k.face(51, 45, '#c48a66', { brow: 1, mouth: 'M0 1h5' });
    k.cut('M20 38Q36 32 40 20Q52 12 64 20Q68 32 84 36Q52 46 20 38Z', '#7d3b52');
    k.line('M38 30Q52 35 67 29', PAPER, 2.2);
    k.line('M58 82H96', '#6b3a1e', 4.4);
    k.line('M86 64Q98 82 86 100', '#5a4a63', 3);
    k.line('M86 64L74 82L86 100', PAPER, 0.9);
    k.cut('M58 66Q70 68 78 76L74 86Q66 80 56 80Z', '#d5c5ad');
    k.cut(k.oval(75, 82, 4.2), '#c48a66');
  },

  scrivano(k) {
    k.cut('M36 58Q50 52 64 58Q72 90 74 120H26Q30 90 36 58Z', '#7d3b52');
    k.cut('M45 57h11l3 62h-17Z', '#e9e0d2');
    k.line('M46 72h10M45 80h12M45 88h12M44 96h14', '#a995a0', 1.1);
    k.face(51, 43, '#f0cba8', { brow: -1, mouth: 'M0 1q3 -2 5 0' });
    k.cut('M34 42Q30 24 50 23Q71 23 69 38Q52 28 34 42Z', '#5a4a63');
    k.line(k.oval(61, 44.5, 5), '#b9832e', 1.6);
    k.cut('M60 66L92 60L96 84L64 90Z', '#54301f');
    k.cut('M63 68L78 65L81 85L67 87Z', PAPER);
    k.cut('M79 65L91 62.5L94 82L82 84.5Z', PAPER);
    k.line('M67 73l9 -2M68 78l9 -2M83 70l7 -1.5M84 75l7 -1.5', '#a995a0', 1);
    k.cut('M34 66Q22 74 20 88L28 91Q32 82 42 80Z', '#7d3b52');
    k.cut('M14 84h15v5h-15Z', '#54301f');
    k.cut('M18 72h7v13h-7Z', '#8a5534');
  },

  brasca(k) {
    k.cut('M26 60Q6 90 14 116L48 104Z', '#5b2438');
    k.legs('#5a4a63', '#33233c', 12, 11, 92);
    k.cut('M26 62Q50 50 76 62L78 100Q50 108 23 100Z', '#7d3b52');
    k.cut('M40 57h22l2 46h-26Z', '#e9e0d2');
    k.line('M44 66h14M44 76h14M44 86h14', '#e9a93a', 2.4);
    k.cut('M20 60Q30 50 40 58L36 70Q26 68 20 60Z', '#e9a93a');
    k.cut('M82 60Q72 50 62 58L66 70Q76 68 82 60Z', '#e9a93a');
    k.face(51, 40, '#d08e6a', { brow: 2.4, mouth: 'M0 0h0' });
    k.cut('M54 46Q40 44 30 54Q44 58 54 50Q64 58 77 52Q68 44 54 46Z', '#33233c');
    k.cut('M30 34Q30 10 51 10Q73 10 73 33Q52 25 30 34Z', '#cfd3de');
    k.cut('M48 10Q50 -4 62 0Q56 4 56 12Z', '#d9412f');
    k.line('M86 120L82 52', '#54301f', 4);
    k.cut('M68 50Q70 26 82 22Q95 26 97 50Z', '#e9a93a');
    k.cut(k.oval(82.5, 52, 3.6), '#54301f');
    k.cut(k.oval(84, 84, 5.4), '#d08e6a');
  },

  dravanti(k) {
    k.cut('M34 54Q14 84 10 124H90Q86 84 66 54Z', '#2c2440');
    k.cut('M41 56H60L72 124H30Z', '#46395f');
    for (const [y, a] of [[66, 16], [80, 20], [94, 25], [108, 30]]) {
      k.cut(`M${50 - a} ${y + 8}L${50 - a + 4} ${y}L50 ${y + 4}L${50 + a - 4} ${y}L${50 + a} ${y + 8}L50 ${y + 13}Z`, PAPER);
    }
    k.cut('M22 52L34 34L50 60L68 34L82 52L62 68L50 62L40 68Z', '#e8d6a9');
    k.line('M28 52l8 6M33 45l8 8M75 52l-9 6M70 45l-8 8', '#b0793f', 1);
    k.face(51, 38, '#e3cdb9', { brow: 2, mouth: 'M0 1q3 -2 6 -1', cheek: 'rgba(43,26,51,.12)', r: 14 });
    k.cut('M37 34Q34 18 51 17Q69 18 66 34Q52 24 37 34Z', '#8d8798');
    k.glow(51, 6, 22);
    k.cut('M34 22Q51 14 69 22L67 27Q51 20 36 27Z', '#e9a93a');
    for (const [x, y] of [[40, 13], [51, 9], [62, 13]]) {
      k.cut(`M${x - 2} ${y}h4v8h-4Z`, PAPER);
      k.cut(`M${x} ${y - 8}q4 5 0 8q-4 -3 0 -8Z`, '#ff9a3c', { shade: 0 });
    }
    k.cut('M66 66Q80 70 88 62L92 70Q82 84 64 80Z', '#2c2440');
    k.cut(k.oval(90, 65, 4), '#e3cdb9');
    k.glow(92, 50, 14);
    k.cut('M92 40q8 9 0 17q-8 -8 0 -17Z', '#ff7a2f', { shade: 0 });
  },

  carro(k) {
    k.cut('M10 78H90L84 104H16Z', '#8a5534');
    k.line('M14 87H86M16 95H84', '#54301f', 1.3);
    for (const x of [30, 53, 74]) {
      k.cut(`M${x - 13} 46Q${x} 41 ${x + 13} 46Q${x + 16} 63 ${x + 13} 80Q${x} 84 ${x - 13} 80Q${x - 16} 63 ${x - 13} 46Z`, '#c8773a');
      k.line(`M${x - 14} 54h28M${x - 14} 72h28`, '#54301f', 2.2);
      k.cut(`M${x} 56q6 8 0 12q-6 -4 0 -12Z`, '#ffd873');
    }
    for (const x of [28, 72]) {
      k.cut(k.oval(x, 108, 15.5), '#54301f');
      k.cut(k.oval(x, 108, 10.5), '#e8d6a9');
      k.line(`M${x - 10} 108h20M${x} 98v20M${x - 7} 101l14 14M${x + 7} 101l-14 14`, '#54301f', 2);
    }
  },

  lume(k) {
    k.glow(52, 62, 46);
    k.line('M50 104V8', '#8a5534', 3.4);
    k.cut('M53 10Q92 24 88 58L53 52Z', '#e0573b');
    k.cut('M53 24Q74 32 89 44L88 58L53 52Z', '#f2b632');
    k.line('M62 36l14 6M60 44l10 3', PAPER, 1.3, [3, 3]);
    k.cut('M47 14Q22 26 20 50L47 50Z', '#2f9a94');
    k.cut('M28 60H72L78 66L70 98H30L22 66Z', '#5a3326');
    k.cut('M31 67H47V93H34Z', '#ffd873', { shade: 0 });
    k.cut('M53 67H69L66 93H53Z', '#ffc94f', { shade: 0 });
    k.cut('M50 72q8 9 0 18q-8 -8 0 -18Z', '#ff7a2f', { shade: 0 });
    k.cut('M16 98H84L78 108H22Z', '#8a5534');
    for (const x of [32, 68]) {
      k.cut(k.oval(x, 112, 11), '#54301f');
      k.cut(k.oval(x, 112, 7), '#e8d6a9');
      k.line(`M${x - 6} 112h12M${x} 106v12`, '#54301f', 1.8);
    }
  },

  orsola(k) {
    k.cut('M32 58Q50 50 68 58Q80 92 82 122H18Q22 92 32 58Z', '#a8322a');
    k.cut('M42 57h17l6 65h-29Z', '#f0dfc0');
    k.cut('M30 58Q50 48 72 58Q70 72 50 72Q32 72 30 58Z', '#2f7f86');
    k.line('M36 62q14 7 30 0', PAPER, 1.4, [3, 3]);
    k.face(51, 41, '#dda27c', { brow: -1, mouth: 'M0 0q4 3 7 -1' });
    k.line('M44 45l-3 2M43 48l-3 1', 'rgba(43,26,51,.5)', 0.9);
    k.cut('M34 42Q28 18 51 18Q74 18 69 40Q58 24 34 42Z', '#d9d2dc');
    k.cut(k.oval(42, 15, 9), '#d9d2dc');
    k.line('M33 11L54 20', '#e9a93a', 2);
  },
};

const cache = new Map();

/** Canvas con la sagoma intera; h è l'altezza in pixel. */
export function puppet(kind, h = 420) {
  const key = `${kind}:${h}`;
  if (cache.has(key)) return cache.get(key);
  const k = h / 140;
  const W = Math.round(116 * k);
  const fig = document.createElement('canvas');
  fig.width = W;
  fig.height = h;
  const c = fig.getContext('2d');
  c.k = k;
  c.scale(k, k);
  c.translate(8, 8);
  DRAW[kind](kit(c));

  // Bordo di carta: la sagoma ripetuta tutt'intorno, in color crema.
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = h;
  const m = mask.getContext('2d');
  // Solo le parti piene: aloni e ombre morbide non fanno bordo.
  const px = c.getImageData(0, 0, W, h);
  for (let i = 3; i < px.data.length; i += 4) px.data[i] = px.data[i] > 235 ? 255 : 0;
  m.putImageData(px, 0, 0);
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = PAPER;
  m.fillRect(0, 0, W, h);

  const out = document.createElement('canvas');
  out.width = W;
  out.height = h;
  const o = out.getContext('2d');
  const r = 2.1 * k;
  for (let a = 0; a < 20; a++) o.drawImage(mask, Math.cos((a * Math.PI) / 10) * r, Math.sin((a * Math.PI) / 10) * r);
  o.drawImage(fig, 0, 0);
  cache.set(key, out);
  return out;
}

/** Ritratto tondo per l'interfaccia. */
export function bust(kind, size = 128) {
  const key = `b${kind}:${size}`;
  if (cache.has(key)) return cache.get(key);
  const src = puppet(kind, 420);
  const out = document.createElement('canvas');
  out.width = out.height = size;
  const object = kind === 'carro' || kind === 'lume';
  const wide = object ? 1 : 0.62;
  const s = src.width * wide;
  out.getContext('2d').drawImage(src, (src.width - s) * 0.52, object ? 90 : 34, s, s, 0, 0, size, size);
  cache.set(key, out);
  return out;
}

export const KINDS = Object.keys(DRAW);
