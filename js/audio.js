// Musica e suoni sintetizzati nel browser: nessun file audio.
// Ogni brano è una breve partitura originale, ripetuta con piccole variazioni.

let ctx, master, musicBus, sfxBus, echo;
let current = null;
let timer = 0;
const settings = { music: true, sfx: true };

const hz = (n) => 440 * 2 ** ((n - 69) / 12);

// Note MIDI in ottavi; 0 = pausa. bass: una nota per battuta.
const SONGS = {
  titolo: {
    bpm: 84, meter: 6, lead: 'pluck',
    mel: [62, 0, 65, 69, 0, 67, 65, 0, 64, 60, 0, 0, 62, 0, 65, 72, 0, 70, 69, 0, 0, 0, 0, 0, 74, 0, 72, 69, 0, 65, 67, 0, 69, 64, 0, 0, 65, 0, 62, 61, 0, 64, 62, 0, 0, 0, 0, 0],
    bass: [38, 36, 34, 33, 43, 36, 33, 38], pad: [[62, 65, 69], [60, 64, 67], [58, 62, 65], [57, 61, 64], [58, 62, 67], [60, 64, 67], [57, 61, 64], [57, 62, 65]],
  },
  casa: {
    bpm: 76, meter: 6, lead: 'pluck',
    mel: [69, 0, 0, 72, 0, 70, 69, 0, 65, 0, 0, 0, 67, 0, 0, 70, 0, 69, 67, 0, 64, 0, 0, 0, 65, 0, 69, 74, 0, 72, 70, 0, 67, 0, 0, 69, 65, 0, 64, 67, 0, 64, 65, 0, 0, 0, 0, 0],
    bass: [41, 38, 43, 36, 34, 43, 36, 41], pad: [[60, 65, 69], [57, 62, 65], [58, 62, 67], [58, 60, 64], [58, 62, 65], [58, 62, 67], [58, 60, 64], [57, 60, 65]],
  },
  cammino: {
    bpm: 104, meter: 8, lead: 'reed',
    mel: [64, 0, 67, 71, 0, 69, 67, 0, 66, 0, 62, 0, 64, 0, 0, 0, 64, 0, 67, 71, 0, 74, 73, 0, 71, 0, 69, 0, 71, 0, 0, 0],
    bass: [40, 38, 36, 35], pad: [[59, 64, 67], [57, 62, 66], [60, 64, 67], [59, 63, 66]], beat: 'x...o.x.x...o...',
  },
  battaglia: {
    bpm: 132, meter: 8, lead: 'reed',
    mel: [69, 0, 69, 72, 0, 76, 74, 72, 71, 0, 67, 0, 71, 0, 0, 0, 69, 0, 69, 72, 0, 77, 76, 74, 76, 0, 72, 0, 71, 0, 68, 0, 81, 0, 79, 77, 0, 76, 77, 0, 74, 0, 72, 0, 74, 0, 0, 0, 72, 0, 71, 69, 0, 72, 71, 0, 68, 0, 71, 0, 69, 0, 0, 0],
    bass: [33, 31, 29, 28, 38, 34, 29, 28], pad: [[57, 60, 64], [55, 59, 62], [57, 60, 65], [56, 59, 64], [57, 62, 65], [58, 62, 65], [57, 60, 65], [56, 59, 64]], beat: 'x.o.x.oxx.o.xxo.', drive: true,
  },
  bruma: {
    bpm: 92, meter: 8, lead: 'glass',
    mel: [74, 0, 0, 73, 0, 0, 69, 0, 0, 0, 68, 0, 0, 0, 0, 0, 74, 0, 0, 77, 0, 0, 76, 0, 0, 0, 73, 0, 0, 0, 0, 0],
    bass: [38, 37, 34, 33], pad: [[62, 65, 69], [61, 64, 68], [62, 65, 70], [61, 64, 69]], beat: 'x.......o..x....', drive: true,
  },
  faro: {
    bpm: 140, meter: 8, lead: 'reed',
    mel: [62, 0, 65, 0, 69, 0, 68, 69, 74, 0, 0, 72, 70, 0, 69, 0, 67, 0, 70, 0, 74, 0, 73, 74, 76, 0, 0, 73, 69, 0, 0, 0, 77, 0, 76, 74, 0, 72, 70, 0, 74, 0, 72, 70, 0, 69, 67, 0, 69, 0, 73, 0, 76, 0, 79, 0, 77, 0, 76, 0, 74, 0, 0, 0],
    bass: [38, 34, 31, 33, 34, 31, 33, 38], pad: [[62, 65, 69], [58, 62, 65], [58, 62, 67], [57, 61, 64], [58, 62, 65], [58, 62, 67], [57, 61, 64], [57, 62, 65]], beat: 'x.oxx.o.x.oxx.oo', drive: true,
  },
};

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    sfxBus = ctx.createGain();
    musicBus.gain.value = settings.music ? 0.42 : 0;
    sfxBus.gain.value = settings.sfx ? 0.6 : 0;
    echo = ctx.createDelay(1);
    echo.delayTime.value = 0.31;
    const back = ctx.createGain();
    back.gain.value = 0.28;
    const soft = ctx.createBiquadFilter();
    soft.frequency.value = 1900;
    echo.connect(soft).connect(back).connect(echo);
    back.connect(musicBus);
    musicBus.connect(master);
    sfxBus.connect(master);
    if (current) start(current);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {});
});

export function setAudio(kind, on) {
  settings[kind] = on;
  if (!ctx) return;
  const [bus, v] = kind === 'music' ? [musicBus, 0.42] : [sfxBus, 0.6];
  bus.gain.setTargetAtTime(on ? v : 0, ctx.currentTime, 0.05);
}

function voice(type, f, t, len, vol, { attack = 0.006, cut = 6000, bus = musicBus, wet = 0, detune = 0, slide } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  o.detune.value = detune;
  l.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(l).connect(g).connect(bus);
  if (wet) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(echo); }
  o.start(t);
  o.stop(t + len + 0.05);
}

let noiseBuf;
function noise(t, len, vol, cut, { type = 'bandpass', bus = musicBus, to } = {}) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf;
  s.loop = true;
  f.type = type;
  f.frequency.setValueAtTime(cut, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(bus);
  s.start(t, Math.random() * 0.5);
  s.stop(t + len);
}

const LEAD = {
  pluck: (n, t, d) => { voice('triangle', hz(n), t, 0.9, 0.3, { wet: 0.5 }); voice('sine', hz(n + 12), t, 0.35, 0.09); },
  reed: (n, t, d) => { voice('sawtooth', hz(n), t, d * 1.8, 0.13, { attack: 0.03, cut: 1700, wet: 0.35 }); voice('triangle', hz(n), t, d * 1.8, 0.14, { attack: 0.02, detune: 6 }); },
  glass: (n, t) => { voice('sine', hz(n), t, 2.2, 0.22, { wet: 0.8 }); voice('sine', hz(n) * 2.76, t, 0.7, 0.05, { wet: 0.6 }); },
};

function start(name) {
  clearInterval(timer);
  const s = SONGS[name];
  const d = 60 / s.bpm / 2;
  let k = 0;
  let at = ctx.currentTime + 0.12;
  const beat = s.beat || '';
  const tick = () => {
    if (at < ctx.currentTime - 0.5) at = ctx.currentTime + 0.05;
    while (at < ctx.currentTime + 0.35) {
      const n = s.mel[k % s.mel.length];
      const bar = Math.floor(k / s.meter) % s.bass.length;
      const pos = k % s.meter;
      const pass = Math.floor(k / s.mel.length) % 4;
      // Al terzo giro la melodia tace e resta l'accompagnamento.
      if (n && pass !== 2) LEAD[s.lead](n + (pass === 3 && s.lead === 'pluck' ? 12 : 0), at, d);
      const chord = s.pad[bar % s.pad.length];
      if (pos === 0) {
        for (const c of chord) voice('triangle', hz(c), at, d * s.meter * 1.05, 0.055, { attack: d * 1.5, cut: 1100, detune: (c % 3) * 4 - 4 });
      }
      if (s.drive ? pos % 2 === 0 : pos === 0) voice('triangle', hz(s.bass[bar]), at, s.drive ? d * 1.7 : d * s.meter * 0.9, 0.3, { cut: 700 });
      if (!s.drive && pos % 2 === (s.meter === 6 ? 1 : 0) && pos) voice('triangle', hz(chord[pos % 3] - 12 + (pass === 2 ? 12 : 0)), at, 0.5, 0.1, { cut: 1500, wet: 0.2 });
      const b = beat[k % (beat.length || 1)];
      if (b === 'x') voice('sine', 130, at, 0.16, 0.5, { slide: 46 });
      if (b === 'o') noise(at, 0.09, 0.13, 2300);
      at += d;
      k++;
    }
  };
  tick();
  timer = setInterval(tick, 110);
}

export function music(name) {
  if (name === current) return;
  current = name;
  if (ctx) start(name);
}

export function sfx(name) {
  if (!ctx || !settings.sfx) return;
  const t = ctx.currentTime;
  const o = { bus: sfxBus };
  const v = (type, f, len, vol, x = {}) => voice(type, f, t + (x.at || 0), len, vol, { ...o, ...x });
  const n = (len, vol, cut, x = {}) => noise(t + (x.at || 0), len, vol, cut, { ...o, ...x });
  ({
    tap: () => v('triangle', 620, 0.07, 0.16),
    page: () => n(0.13, 0.16, 1800, { to: 4200 }),
    step: () => { n(0.05, 0.24, 900); v('sine', 190, 0.06, 0.16, { slide: 110 }); },
    hit: () => { n(0.13, 0.7, 1500, { to: 300 }); v('square', 170, 0.13, 0.2, { slide: 60, cut: 900 }); },
    shoot: () => n(0.2, 0.35, 900, { to: 3800 }),
    fire: () => { n(0.45, 0.5, 420, { to: 1500 }); v('sawtooth', 90, 0.35, 0.16, { slide: 190, cut: 700 }); },
    blast: () => { n(0.8, 1, 700, { type: 'lowpass', to: 90 }); v('sine', 110, 0.7, 0.8, { slide: 32 }); },
    push: () => n(0.17, 0.45, 500, { to: 1100 }),
    fall: () => v('triangle', 720, 0.65, 0.26, { slide: 90 }),
    die: () => { n(0.4, 0.32, 2600, { to: 500 }); v('triangle', 330, 0.4, 0.18, { slide: 110 }); },
    heal: () => [67, 71, 74].forEach((m, i) => v('sine', hz(m), 0.4, 0.2, { at: i * 0.07 })),
    ignite: () => { n(0.35, 0.32, 600, { to: 2800 }); [69, 76].forEach((m, i) => v('triangle', hz(m), 0.5, 0.17, { at: 0.06 + i * 0.09 })); },
    snuff: () => { n(0.35, 0.3, 1800, { to: 300 }); v('sine', 300, 0.35, 0.16, { slide: 140 }); },
    turn: () => [62, 69].forEach((m, i) => v('triangle', hz(m), 0.5, 0.22, { at: i * 0.1 })),
    foe: () => [57, 56].forEach((m, i) => v('triangle', hz(m), 0.5, 0.25, { at: i * 0.12 })),
    win: () => [62, 66, 69, 74, 78].forEach((m, i) => v('triangle', hz(m), 0.8, 0.26, { at: i * 0.11 })),
    lose: () => [62, 60, 57, 53].forEach((m, i) => v('triangle', hz(m), 0.9, 0.24, { at: i * 0.2 })),
  })[name]?.();
}
