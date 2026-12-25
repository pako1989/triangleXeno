// Dalla mano di chi gioca al motore: selezione, anteprime, conferme, turni.

import { MAPS } from './data/maps.js';
import { BANTER, occasion, pickLine } from './data/banter.js';
import { ABILITIES } from './data/units.js';
import { aiTurn } from './engine/ai.js';
import * as B from './engine/battle.js';
import { distance } from './engine/hex.js';
import { bust } from './view/puppets.js';
import { sfx } from './audio.js';

const $ = (s) => document.querySelector(s);
const pct = (x) => `${x > 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)}%`;

export class BattleUI {
  constructor(board, { onEnd, onSave }) {
    Object.assign(this, { board, onEnd, onSave, S: null, sel: null, aim: null, shot: null, look: null, undo: null, busy: false });
    board.onTap = (i, ground) => this.tap(i, ground);
    board.onFloat = (...a) => this.float(...a);
    $('#panel').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b && !this.busy) this.command(b.dataset.do, b.dataset.ab);
    });
    $('#view').addEventListener('click', (e) => {
      const v = e.target.closest('button')?.dataset.view;
      if (v === 'left' || v === 'right') board.rotate(v === 'left' ? -1 : 1);
      if (v === 'danger') { this.danger = !this.danger; if (!this.busy) this.render(); }
      if (v === 'in' || v === 'out') board.zoom(v === 'in' ? 0.8 : 1.25);
    });
    addEventListener('keydown', (e) => {
      if (!this.S || $('#hud').hidden || !$('#sheet').hidden) return;
      const k = e.key.toLowerCase();
      if (k === 'q') board.rotate(-1);
      else if (k === 'e') board.rotate(1);
      else if (this.busy) return;
      else if (k === 'escape') this.back();
      else if (k === 'z') this.command('undo');
      else if (k === 'tab') { e.preventDefault(); this.nextHero(); }
    });
  }

  async begin(S, fresh) {
    this.S = S;
    this.said = new Set();
    $('#quip').hidden = true;
    this.clear();
    $('#hud').hidden = false;
    this.board.active = true;
    this.board.load(S);
    const [light] = B.openingEvents(S);
    await this.board.play([light], sfx);
    this.board.setLight(light.map, true);
    this.board.sync(S);
    this.showHint();
    this.render();
    if (fresh) await this.banner(MAPS[S.mapId].name);
    this.onSave(S);
  }

  stop() {
    this.S = null;
    this.busy = false;
    $('#quip').hidden = true;
    $('#hud').hidden = true;
    this.board.active = false;
  }

  clear() {
    this.sel = this.aim = this.shot = this.look = this.undo = null;
    this.sure = false;
  }

  banner(text, foe) {
    const d = document.createElement('div');
    d.textContent = text;
    if (foe) d.className = 'foe';
    $('#banner').replaceChildren(d);
    return new Promise((r) => setTimeout(() => { d.remove(); r(); }, 1250 / this.board.speed));
  }

  /** Fa parlare qualcuno se gli eventi ne danno l'occasione: al massimo una battuta per volta. */
  chatter(ev) {
    const { S } = this;
    const keys = ev.map((e) => occasion(e, S)).filter((k) => BANTER[k] && !this.said.has(k));
    // Chi cade e chi arriva contano più del resto.
    const key = keys.find((k) => k.includes(':')) || keys[0];
    const line = key && pickLine(key, S);
    if (!line) return;
    this.said.add(key);
    const [kind, text] = line;
    const face = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
    face.getContext('2d').drawImage(bust(kind), 0, 0);
    const p = document.createElement('p');
    p.append(Object.assign(document.createElement('b'), { textContent: B.info({ kind }).name }), text);
    const box = $('#quip');
    box.replaceChildren(face, p);
    box.hidden = false;
    clearTimeout(this.quiet);
    this.quiet = setTimeout(() => { box.hidden = true; }, 1700 + text.length * 45);
  }

  /** Il passo della guida ancora da fare, se la mappa ne ha una. */
  lesson() {
    const { S } = this;
    // I salvataggi più vecchi non hanno il campo: la guida resta spenta.
    if (!S.learned) return null;
    return (MAPS[S.mapId].lessons || []).find((l) => !S.learned.includes(l.on) && !(l.last < S.turn)) || null;
  }

  learn(what) {
    const { S } = this;
    if (!S.learned || S.learned.includes(what) || !MAPS[S.mapId].lessons?.some((l) => l.on === what)) return;
    const now = this.lesson()?.on === what;
    S.learned.push(what);
    if (now) sfx('heal');
    if (S.phase === 'player') this.showHint();
  }

  showHint(text = this.lesson()?.text || MAPS[this.S.mapId].hints?.[this.S.turn]) {
    const box = $('#hint');
    box.replaceChildren();
    if (!text) return;
    const p = document.createElement('p');
    p.textContent = text;
    box.append(p);
    if (this.lesson()?.text !== text) return;
    const skip = document.createElement('button');
    skip.textContent = 'Salta la guida';
    skip.onclick = () => {
      this.S.learned = MAPS[this.S.mapId].lessons.map((l) => l.on);
      this.showHint();
      if (!this.busy) { this.onSave(this.S); this.render(); }
    };
    p.append(skip);
  }

  float(id, text, cls, note) {
    const p = this.board.puppets.get(id);
    if (!p) return;
    const at = this.board.screen(p.i, 1.7);
    const d = document.createElement('div');
    d.className = `float ${cls}`;
    d.textContent = cls === 'name' ? ABILITIES[note].name : text;
    if (cls !== 'name' && note) d.append(Object.assign(document.createElement('small'), { textContent: note }));
    const w = this.board.canvas.clientWidth;
    d.style.left = `${Math.max(70, Math.min(w - 70, at.x))}px`;
    d.style.top = `${Math.max(90, at.y)}px`;
    $('#floats').append(d);
    setTimeout(() => d.remove(), 1100);
  }

  // --- tocchi --------------------------------------------------------------

  tap(i, ground) {
    const { S } = this;
    if (!S || this.busy || S.over) return;
    this.sure = false;
    if (this.aim) {
      const list = B.targets(S, this.sel, this.aim);
      const at = list.includes(i) ? i : list.includes(ground) ? ground : -1;
      if (at < 0) return this.back();
      const p = B.preview(S, this.sel, this.aim, at);
      if (p && this.shot?.target !== at) { this.shot = { target: at, p }; sfx('tap'); this.learn('preview'); return this.render(); }
      return this.fire(at);
    }
    const u = i >= 0 ? B.unitAt(S, i) : null;
    if (u?.side === 'hero' && !B.info(u).object) return this.select(u);
    if (u && this.sel && !this.sel.acted && B.targets(S, this.sel, 'attacco').includes(i)) {
      this.aim = 'attacco';
      this.shot = { target: i, p: B.preview(S, this.sel, 'attacco', i) };
      sfx('tap');
      this.learn('preview');
      return this.render();
    }
    // Un nemico davanti a una casella azzurra non deve bloccare il passaggio.
    if (this.sel && !this.sel.moved) {
      const spots = B.reachable(S, this.sel);
      const to = !u && spots.has(i) ? i : -1;
      if (to >= 0 && to !== this.sel.i) return this.walk(to);
    }
    if (u) { this.look = u; this.sel = null; sfx('tap'); return this.render(); }
    this.sel = this.look = null;
    this.render();
  }

  select(u) {
    this.sel = u;
    this.look = this.aim = this.shot = null;
    this.board.focus(u.i);
    sfx('tap');
    this.learn('select');
    this.render();
  }

  nextHero() {
    const list = B.alive(this.S, 'hero').filter((u) => !B.info(u).object && (!u.acted || !u.moved));
    if (list.length) this.select(list[(list.indexOf(this.sel) + 1) % list.length]);
  }

  back() {
    if (this.shot) this.shot = null;
    else if (this.aim) this.aim = null;
    else this.sel = this.look = null;
    this.render();
  }

  command(what, ab) {
    const { S, sel } = this;
    if (what === 'back') return this.back();
    if (what === 'fire') return this.fire(this.shot.target);
    if (what === 'next') return this.nextHero();
    if (what === 'undo' && this.undo) {
      const flameSame = this.undo;
      this.S = JSON.parse(flameSame);
      const id = sel?.id;
      this.board.load(this.S);
      const [light] = B.openingEvents(this.S);
      this.board.play([light], sfx);
      this.board.setLight(light.map, true);
      this.board.sync(this.S);
      this.clear();
      this.sel = B.byId(this.S, id) || null;
      this.onSave(this.S);
      return this.render();
    }
    if (what === 'end') {
      const left = B.alive(S, 'hero').filter((u) => !u.acted && !B.info(u).object).length;
      if (left && !this.sure) { this.sure = true; return this.render(); }
      return this.endTurn();
    }
    if (what === 'ability') {
      const why = B.blocked(S, sel, ab);
      if (why) { this.why = `${ABILITIES[ab].name}: ${why.toLowerCase()}.`; this.aim = this.shot = null; this.render(); this.why = null; return; }
      sfx('tap');
      this.shot = null;
      this.aim = this.aim === ab ? null : ab;
      if (this.aim && ABILITIES[ab].target === 'self') return this.fire(sel.i);
      const list = this.aim ? B.targets(S, sel, ab) : [];
      if (list.length === 1 && ABILITIES[ab].power) this.shot = { target: list[0], p: B.preview(S, sel, ab, list[0]) };
      if (this.shot && !this.shot.p) this.shot = null;
      if (this.shot) this.learn('preview');
      this.render();
    }
  }

  // --- azioni --------------------------------------------------------------

  async run(ev) {
    this.busy = true;
    this.board.clearMarks();
    this.render();
    await this.board.play(ev, sfx);
    this.chatter(ev);
    this.board.sync(this.S);
    this.busy = false;
  }

  async walk(to) {
    const before = JSON.stringify(this.S);
    const ev = B.move(this.S, this.sel, to);
    if (!ev) return;
    this.undo = before;
    this.learn('move');
    await this.run(ev);
    this.onSave(this.S);
    this.render();
  }

  async fire(target) {
    const used = this.aim;
    const ev = B.act(this.S, this.sel, used, target);
    if (!ev) return this.back();
    this.learn(used === 'accendi' ? 'accendi' : ABILITIES[used].power ? 'hit' : used);
    this.aim = this.shot = this.undo = null;
    await this.run(ev);
    if (await this.finished()) return;
    if (this.sel && (this.sel.hp <= 0 || (this.sel.acted && this.sel.moved))) this.sel = null;
    this.onSave(this.S);
    this.render();
  }

  async endTurn() {
    const { S } = this;
    this.learn('end');
    this.clear();
    this.busy = true;
    this.board.clearMarks();
    this.showHint('');
    this.render();
    const start = B.startEnemyPhase(S);
    sfx('foe');
    await this.banner('Turno nemico', true);
    for (const e of start) {
      if (e.t === 'say') this.showHint(e.text);
      await this.board.playOne(e, sfx);
    }
    this.chatter(start);
    for (const u of B.alive(S, 'enemy')) {
      if (this.S !== S) return;
      if (S.over || u.hp <= 0) continue;
      const ev = aiTurn(S, u);
      B.checkEnd(S);
      await this.board.play(ev, sfx);
      this.chatter(ev);
      if (ev.length) await new Promise((r) => setTimeout(r, 140 / this.board.speed));
    }
    if (this.S !== S) return;
    this.busy = false;
    if (await this.finished()) return;
    this.busy = true;
    const dawn = B.startPlayerPhase(S);
    await this.board.play(dawn, sfx);
    this.chatter(dawn);
    this.busy = false;
    if (await this.finished()) return;
    this.board.sync(S);
    this.board.regroup();
    sfx('turn');
    this.showHint();
    this.onSave(S);
    this.render();
    this.banner(`Turno ${S.turn}`);
  }

  async finished() {
    const { S } = this;
    if (!S.over) return false;
    this.busy = true;
    this.clear();
    this.render();
    sfx(S.over === 'won' ? 'win' : 'lose');
    await this.banner(S.over === 'won' ? 'Vittoria' : 'La lanterna si spegne', S.over !== 'won');
    this.busy = false;
    this.onEnd(S.over, S);
    return true;
  }

  // --- pannello ------------------------------------------------------------

  render() {
    const { S, sel, aim, shot, look, board } = this;
    if (!S) return;
    const map = MAPS[S.mapId];
    const done = S.braziers.filter((b) => b.lit).length;
    const escort = B.escortOf(S);
    const count = {
      scorta: escort ? (escort.road.length === 1 ? ' (manca 1 casella)' : ` (mancano ${escort.road.length} caselle)`) : '',
      fuochi: ` (${done} di 3)`, carri: ` (ne restano ${B.alive(S, 'enemy').filter((u) => u.kind === 'carro').length})` }[map.goal.type] || '';
    $('#goal').innerHTML = `<b>Turno ${S.turn}</b>${map.goal.text}${count}`;

    board.clearMarks();
    if (escort && !this.busy) board.mark('road', escort.road);
    if (sel && !this.busy) {
      board.mark('pick', [sel.i]);
      if (aim) {
        const list = B.targets(S, sel, aim);
        const a = ABILITIES[aim];
        const [lo, hi] = B.rangeOf(sel, aim);
        board.mark('range', S.tiles.map((t, i) => i).filter((i) => S.tiles[i] && distance(S.w, i, sel.i) <= hi && distance(S.w, i, sel.i) >= lo && !list.includes(i)));
        const all = shot && B.outcome(S, sel, aim, shot.target);
        if (shot) shot.all = all;
        board.mark(shot || (a.power && a.target === 'enemy') ? 'target' : 'help', shot ? [shot.target, ...all.others.map((x) => x.unit.i)] : list);
        // Dove finisce chi viene spinto o tirato.
        if (all && all.to !== null && !all.kills) board.mark('help', [all.to]);
      } else {
        if (!sel.moved) board.mark('move', [...B.reachable(S, sel).keys()].filter((i) => i !== sel.i));
        if (!sel.acted) board.mark('target', B.targets(S, sel, 'attacco'));
      }
    } else if (look && !this.busy) {
      board.mark('pick', [look.i]);
      board.mark('threat', B.reach(S, look));
    }
    // Il pericolo di tutti i nemici insieme, quando non se ne osserva uno solo.
    const eye = $('[data-view=danger]');
    eye.classList.toggle('on', !!this.danger);
    eye.setAttribute('aria-pressed', !!this.danger);
    if (this.danger && !this.busy && !aim && !look) {
      board.mark('threat', [...new Set(B.alive(S, 'enemy').flatMap((e) => B.reach(S, e)))]);
    }

    const lesson = this.lesson();
    $('#hint').classList.toggle('low', !!(sel || look) && !lesson);
    if (lesson?.at && !this.busy) {
      const [x, y] = lesson.at;
      const who = typeof lesson.at === 'string' && S.units.find((u) => u.kind === lesson.at && u.hp > 0);
      board.mark('lesson', [who ? who.i : y * S.w + x]);
    }

    const cost = aim ? ABILITIES[aim].cost : 0;
    const heroes = B.alive(S, 'hero').filter((u) => !B.info(u).object);
    const idle = heroes.filter((u) => !u.acted).length;
    const flames = Array.from({ length: B.MAX_FLAME }, (_, n) => `<i class="${n < S.flame - cost ? 'on' : n < S.flame ? 'use' : ''}"></i>`).join('');
    let html = `<div class="bar"><div class="flames" role="img" aria-label="Fiamme: ${S.flame} su ${B.MAX_FLAME}">${flames}</div>
      <button class="end ${idle && lesson?.on !== 'end' ? '' : 'ready'}" data-do="end" ${this.busy ? 'disabled' : ''}>${this.sure ? (idle === 1 ? 'Manca 1 eroe: finire?' : `Mancano ${idle} eroi: finire?`) : 'Fine turno'}</button></div>`;

    const u = shot ? B.unitAt(S, shot.target) : sel || look;
    if (u && !this.busy) html += `<div class="card">${shot ? this.duel(u) : this.sheet(u)}</div>`;
    const panel = $('#panel');
    panel.innerHTML = html;
    const slot = panel.querySelector('.who');
    if (slot) slot.prepend(Object.assign(document.createElement('canvas'), { width: 128, height: 128 }));
    slot?.firstChild.getContext('2d').drawImage(bust(u.kind), 0, 0);
  }

  head(u, lose = 0) {
    const d = B.info(u);
    const lit = B.isLit(this.S, u.i);
    const after = Math.max(0, u.hp - lose);
    const crown = B.crowned(this.S, u) ? '<em class="lit">Corona accesa</em>' : '';
    return `<div class="who ${u.side === 'enemy' ? 'foe' : ''}"><div><h3>${d.name}<span>${lose ? `${u.hp} → ${after}` : `${u.hp} / ${u.max}`}</span></h3>
      <div class="hp"><i class="lose" style="width:${(u.hp / u.max) * 100}%"></i><i style="width:${(after / u.max) * 100}%"></i></div>
      <div class="stats">${d.object ? '' : `<span>Forza ${u.atk}</span>`}<span>Difesa ${u.def}</span>${d.object ? '' : `<span>Passi ${u.mov}</span><span>Salto ${u.jump}</span>`}<em class="${lit ? 'lit' : ''}">${lit ? 'In luce' : 'Nella bruma'}</em>${crown}</div></div></div>`;
  }

  sheet(u) {
    const { S, aim } = this;
    if (u.side === 'enemy' || B.info(u).object) return `${this.head(u)}<p class="tip">${B.info(u).text}${B.info(u).object ? '' : ' Gli anelli rossi segnano dove può colpire.'}</p>`;
    const near = B.targets(S, u, 'accendi').length > 0;
    const buttons = B.abilitiesOf(u)
      .filter((ab) => (ab !== 'accendi' || near) && (ab !== 'soffoca' || B.targets(S, u, ab).length))
      .map((ab) => {
        const a = ABILITIES[ab];
        const why = B.blocked(S, u, ab);
        return `<button data-do="ability" data-ab="${ab}" class="${aim === ab ? 'on' : why ? 'off' : ''}">${a.name}<small>${a.cost ? `${a.cost} ${a.cost === 1 ? 'fiamma' : 'fiamme'}` : 'gratis'}</small></button>`;
      }).join('');
    const undo = this.undo && u.moved && !u.acted ? '<button data-do="undo">Annulla<small>la mossa</small></button>' : '';
    const tip = this.why || (aim ? `${ABILITIES[aim].text} Tocca un bersaglio.` : u.acted ? (u.moved ? 'Ha finito per questo turno.' : 'Ha agito: può ancora muoversi.') : u.moved ? '' : B.info(u).text);
    return `${this.head(u)}<div class="acts">${buttons}${undo}</div>${tip ? `<p class="tip">${tip}</p>` : ''}`;
  }

  duel(v) {
    const { p, all } = this.shot;
    const a = ABILITIES[this.aim];
    const mods = p.parts.map(([l, x]) => `<span class="${x > 0 ? 'plus' : 'minus'}">${l} ${pct(x)}</span>`).join('')
      + all.notes.map(([l, n]) => `<span class="plus">${l} −${n}</span>`).join('');
    const names = (side) => all.others.filter((x) => (x.unit.side === 'hero') === side)
      .map((x) => `${B.info(x.unit).name} −${x.lose}${x.kills ? ' (fuori gioco)' : ''}`).join(', ');
    const foes = names(false);
    const mates = [names(true), all.counter && !p.counter ? `${this.selName()} −${all.counter}` : ''].filter(Boolean).join(', ');
    const extra = [
      p.turns ? 'Il colpo lo ferma a metà vita, e la corona divampa.' : '',
      all.falls ? 'Vola oltre il bordo: fuori gioco.' : all.kills ? 'Il colpo lo mette fuori gioco.' : p.counter ? `Risponde al colpo: ${this.selName()} perde ${p.counter}.` : 'Non può rispondere.',
      !all.kills && (a.push || a.pull) ? (all.to === null ? 'Non si sposta.' : 'La casella gialla segna dove finisce.') : '',
      foes ? `Colpisce anche: ${foes}.` : '',
      a.stun && !all.kills && !B.info(v).boss && !B.info(v).object ? 'Perde il prossimo turno.' : '',
    ].filter(Boolean).join(' ');
    const alarm = mates || all.defeat ? `<p class="tip alarm">${mates ? `Attenzione, ferisce anche i tuoi: ${mates}.` : ''}${all.defeat ? ' Con questo colpo perdi la battaglia.' : ''}</p>` : '';
    return `<div class="duel">${this.head(v, all.lose)}<div class="big">−${all.lose}<small>danno</small></div></div><div class="mods">${mods}</div><p class="tip">${extra}</p>${alarm}
      <div class="acts"><button data-do="back">Indietro</button><button class="main" data-do="fire">${a.name}${a.cost ? `<small>${a.cost} ${a.cost === 1 ? 'fiamma' : 'fiamme'}</small>` : ''}</button></div>`;
  }

  selName() { return B.info(this.sel).name; }
}
