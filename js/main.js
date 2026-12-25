// Avvio, salvataggi e percorso della campagna.

import { START, STORY } from './data/story.js';
import { BOONS, UNITS } from './data/units.js';
import { createBattle, extras } from './engine/battle.js';
import { BattleUI } from './battleui.js';
import { backdrop } from './view/backdrop.js';
import { puppet } from './view/puppets.js';
import { music, setAudio, sfx, unlock } from './audio.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text === undefined ? {} : { textContent: text });
const KEY = 'lanterne-di-bruma';
const stage = $('#stage');
const sheet = $('#sheet');

const store = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* archivio non disponibile: si gioca senza salvataggio */ } },
};
const data = store.read();
const opts = { music: true, sfx: true, fast: false, easy: false, look: 'auto', level: 0, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, ...data.opts };
const LOOKS = { auto: { name: 'automatica', level: null }, light: { name: 'leggera', level: 3 }, rich: { name: 'ricca', level: 0 } };
if (!LOOKS[opts.look]) opts.look = 'auto';
let game = data.game || null;
const save = () => store.write({ opts, game });

let board = null;
let battle = null;

async function ensureBoard() {
  if (board) return;
  const { Board } = await import('./view/board.js');
  board = new Board($('#board'), { level: opts.level, onLevel: (n) => { opts.level = n; save(); } });
  if (opts.look !== 'auto') board.setQuality(LOOKS[opts.look].level);
  board.speed = opts.fast ? 2 : 1;
  board.shakeOn = opts.shake;
  addEventListener('resize', () => { if (board.active) board.resize(); });
  battle = new BattleUI(board, {
    onSave: (S) => { game.battle = S; save(); },
    onEnd: (result, S) => (result === 'won' ? victory(S) : defeat(S)),
  });
}

// --- percorso ---------------------------------------------------------------

function go(id) {
  game.node = id;
  game.battle = null;
  save();
  enter();
}

function enter() {
  const n = STORY[game.node];
  battle?.stop();
  if (n.music) music(n.music);
  ({ scene: playScene, battle: playBattle, choice: playChoice, boon: playBoon, end: playEnd })[n.type](n);
}

function setStage(bg) {
  stage.hidden = false;
  const c = backdrop(bg, ...stageSize());
  c.className = 'bg';
  stage.replaceChildren(c);
  stage.onclick = null;
  stageBg = bg;
}
let stageBg = null;
const stageSize = () => {
  const k = Math.min(devicePixelRatio || 1, 1.5);
  return [Math.round(innerWidth * k), Math.round(innerHeight * k)];
};
let redraw = 0;
addEventListener('resize', () => {
  clearTimeout(redraw);
  redraw = setTimeout(() => {
    if (stage.hidden || !stageBg) return;
    const c = backdrop(stageBg, ...stageSize());
    c.className = 'bg';
    stage.querySelector('.bg').replaceWith(c);
  }, 200);
});

function figure(kind) {
  const src = puppet(kind, 560);
  const c = el('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

function playScene(n) {
  setStage(n.bg);
  const cast = el('div', 'cast');
  const figs = {};
  const place = (list, side) => list.forEach((kind, k) => {
    const c = figure(kind);
    const inner = 50 + side * (list.length > 1 ? 13 : 24);
    c.style.left = `${inner + side * k * 22}%`;
    c.style.setProperty('--f', side < 0 ? 1 : -1);
    c.className = 'enter';
    c.style.animationDelay = `${k * 90}ms`;
    c.style.zIndex = 1 - k;
    figs[kind] = c;
    cast.append(c);
  });
  place(n.left, -1);
  place(n.right, 1);
  const head = el('div', 'chapter', n.chapter);
  head.append(el('h2', '', n.title));
  const skip = el('button', 'skip', 'Salta');
  const say = el('button', 'say');
  stage.append(cast, head, say, skip);
  let k = -1;
  const step = () => {
    if (++k >= n.lines.length) return go(n.next);
    const [who, text] = n.lines[k];
    const foe = who && ['dravanti', 'brasca'].includes(who);
    say.className = `say ${who ? '' : 'narr'} ${foe ? 'foe' : ''}`;
    say.replaceChildren(...(who ? [el('b', '', who === 'orsola' ? 'Orsola' : UNITS[who].name)] : []), text);
    for (const [kind, c] of Object.entries(figs)) c.classList.toggle('on', kind === who);
    if (k) sfx('page');
  };
  skip.onclick = (e) => { e.stopPropagation(); go(n.next); };
  stage.onclick = step;
  step();
}

function pickPage(n, body, choices) {
  setStage(n.bg);
  const box = el('div', 'pick');
  box.append(el('h2', 'enter', n.title), ...body);
  for (const [title, note, run] of choices) {
    const b = el('button', note ? 'enter' : 'btn enter');
    if (note) b.append(el('b', '', title), note); else b.textContent = title;
    b.onclick = () => { sfx('page'); run(); };
    box.append(b);
  }
  stage.append(box);
}

function playChoice(n) {
  pickPage(n, [], n.options.filter((o) => !o.needs || game.flags.includes(o.needs)).map((o) => [o.text, o.note, () => {
    if (o.flag) game.flags.push(o.flag);
    go(o.next);
  }]));
}

function playBoon(n) {
  pickPage(n, [el('p', '', n.text)], Object.entries(BOONS).map(([id, b]) => [b.name, b.text, () => { game.boons.push(id); go(n.next); }]));
}

function playEnd(n) {
  pickPage(n, [...n.text.map((t) => el('p', 'tale enter', t)), el('p', '', 'Fine. Le altre strade aspettano una nuova partita.')], [['Torna al titolo', '', () => { game = null; save(); title(); }]]);
}

async function playBattle(n) {
  $('#loading').hidden = false;
  try {
    await ensureBoard();
  } catch (err) {
    console.error(err);
    $('#loading').hidden = true;
    return pickPage({ bg: 'bruma', title: 'Il teatrino non si apre' }, [el('p', '', 'Questo browser non riesce a mostrare la grafica 3D (WebGL). Prova con Chrome aggiornato o con un altro dispositivo.')], [['Torna al titolo', '', title]]);
  }
  stage.hidden = true;
  stage.replaceChildren();
  $('#loading').hidden = true;
  const fresh = !game.battle;
  const party = typeof n.party === 'function' ? n.party(game.flags) : n.party;
  await battle.begin(game.battle || createBattle(n.map, party, { boons: game.boons, easy: opts.easy, extraFlame: game.bonus || 0 }), fresh);
}

function goalList(list) {
  const ul = el('ul', 'goals');
  for (const g of list) ul.append(el('li', g.done ? 'done' : '', g.text));
  return ul;
}

function victory(S) {
  const list = extras(S);
  // Il premio vale solo per la battaglia che segue.
  game.bonus = list.filter((g) => g.done).length;
  game.node = STORY[game.node].next;
  game.battle = null;
  save();
  const more = STORY[game.node].next === 'fine'
    ? 'La strada finisce qui: resta una sola scelta.'
    : game.bonus
      ? `La prossima battaglia comincia con ${game.bonus} ${game.bonus === 1 ? 'fiamma' : 'fiamme'} in più.`
      : 'Ogni obiettivo raggiunto regala una fiamma per la battaglia dopo.';
  openSheet('Vittoria', [['Continua', () => { closeSheet(); enter(); }, 'main']], [
    el('p', '', S.turn === 1 ? 'Vinta in un solo turno.' : `Vinta in ${S.turn} turni.`), goalList(list), el('p', '', more),
  ], true);
}

function defeat(S) {
  const nerea = S.units.find((u) => u.kind === 'nerea').hp > 0;
  openSheet('La lanterna si è spenta', [
    ['Riprova la battaglia', () => { closeSheet(); go(game.node); }, 'main'],
    ...(opts.easy ? [] : [['Riprova in modalità Racconto', () => { opts.easy = true; closeSheet(); go(game.node); }]]),
    ['Torna al titolo', () => { closeSheet(); game.battle = null; save(); title(); }],
  ], [el('p', '', `${nerea ? 'Il lume a vela si è spento a metà della scala, e al buio non si sale.' : 'Senza Nerea la bruma sale fino in cima.'} Per fortuna questa è solo una versione della storia.`)], true);
}

// --- titolo e menu ----------------------------------------------------------

function title() {
  battle?.stop();
  music('titolo');
  setStage('titolo');
  const t = el('div', 'title');
  const h = el('h1');
  h.append('Lanterne', el('span', '', 'di'), 'Bruma');
  const fig = figure('nerea');
  fig.className = 'hero enter';
  const m = el('div', 'menu');
  const add = (text, run, main) => {
    const b = el('button', `btn ${main ? 'main' : ''}`, text);
    b.onclick = () => { unlock(); sfx('page'); run(); };
    m.append(b);
  };
  if (game) add('Continua', enter, true);
  add('Nuova partita', () => (game ? openSheet('Ricominciare?', [['Sì, dall’inizio', newGame, 'main'], ['No', closeSheet]], [el('p', '', 'La partita salvata verrà sostituita.')]) : newGame()), !game);
  add('Come si gioca', help);
  t.append(h, fig, m);
  stage.append(t);
}

function newGame() {
  openSheet('Come vuoi giocare?', [
    ['Racconto', () => begin(true)],
    ['Tattica', () => begin(false)],
  ], [el('p', '', 'In Racconto i nemici fanno il 30% di danno in meno. Puoi cambiare idea dal menu: vale dalla battaglia successiva.')]);
}
function begin(easy) {
  opts.easy = easy;
  closeSheet();
  game = { node: START, flags: [], boons: [], battle: null };
  save();
  enter();
}

function openSheet(head, buttons, body = [], hold = false) {
  sheet.dataset.hold = hold ? 'yes' : '';
  const d = el('div');
  d.append(el('h2', '', head), ...body);
  for (const [text, run, cls = '', value] of buttons) {
    const b = el('button', `btn ${cls}`, text);
    if (value !== undefined) b.append(el('span', '', value));
    b.onclick = () => { unlock(); sfx('tap'); run(); };
    d.append(b);
  }
  sheet.replaceChildren(d);
  sheet.hidden = false;
  d.querySelector('button')?.focus({ preventScroll: true });
}
function closeSheet() { sheet.hidden = true; sheet.replaceChildren(); }

function menu() {
  const on = (v) => (v ? 'sì' : 'no');
  const flip = (k, apply) => () => { opts[k] = !opts[k]; apply?.(); save(); menu(); };
  openSheet('Pausa', [
    ['Riprendi', closeSheet, 'main'],
    ['Musica', flip('music', () => setAudio('music', opts.music)), '', on(opts.music)],
    ['Suoni', flip('sfx', () => setAudio('sfx', opts.sfx)), '', on(opts.sfx)],
    ['Animazioni veloci', flip('fast', () => { if (board) board.speed = opts.fast ? 2 : 1; }), '', on(opts.fast)],
    ['Scosse ai colpi', flip('shake', () => { if (board) board.shakeOn = opts.shake; }), '', on(opts.shake)],
    ['Grafica', () => {
      const names = Object.keys(LOOKS);
      opts.look = names[(names.indexOf(opts.look) + 1) % names.length];
      if (opts.look === 'auto') { opts.level = 0; if (board) board.pace.level = 0; }
      board?.setQuality(LOOKS[opts.look].level);
      save();
      menu();
    }, '', LOOKS[opts.look].name],
    ['Difficoltà', flip('easy'), '', opts.easy ? 'Racconto' : 'Tattica'],
    ['Come si gioca', help],
    ['Ricomincia la battaglia', () => { closeSheet(); go(game.node); }],
    ['Torna al titolo', () => { closeSheet(); title(); }],
  ], battle?.S ? [el('p', '', 'Obiettivi facoltativi: ognuno vale una fiamma in più nella battaglia dopo.'), goalList(extras(battle.S))] : []);
}

function help() {
  const dl = el('dl');
  for (const [a, b] of [
    ['Turni', 'Ogni eroe può muoversi e fare un’azione, nell’ordine che vuoi. Quando hai finito, tocca «Fine turno».'],
    ['Niente dadi', 'Il danno che leggi prima di confermare è quello che farai.'],
    ['Luce e bruma', 'Le creature della bruma subiscono di più alla luce e colpiscono di più al buio. Le persone, al buio, colpiscono peggio.'],
    ['Fiamme', 'Le abilità spendono fiamme comuni a tutta la compagnia. Ne tornano 2 a turno, più una per ogni braciere acceso.'],
    ['Quota', 'Colpire dall’alto dà il 12% in più per ogni livello, fino a 3. Le cadute fanno male, e oltre il bordo non si torna.'],
    ['Compagnia', 'Ogni alleato accanto al bersaglio aggiunge il 10% al danno.'],
    ['Pericolo', 'Il pulsante con l’occhio segna in rosso tutte le caselle che i nemici possono colpire nel prossimo turno.'],
    ['Vista', 'Trascina per spostarti, usa due dita per ingrandire e ruotare.'],
  ]) dl.append(el('dt', '', a), el('dd', '', b));
  openSheet('Come si gioca', [['Ho capito', closeSheet, 'main']], [dl]);
}

$('#menuBtn').onclick = menu;
sheet.addEventListener('click', (e) => { if (e.target === sheet && !sheet.dataset.hold) closeSheet(); });
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('keydown', unlock, { capture: true });
setAudio('music', opts.music);
setAudio('sfx', opts.sfx);

Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
  $('#loading').hidden = true;
  title();
});
