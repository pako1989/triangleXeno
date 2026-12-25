// Ogni casella è "altezza + terreno".
// e erba  t argilla  s sentiero  p pietra  l assi  n rovi (costano 2)
// Non attraversabili: C casa  A albero  R roccia  F faro.   -- vuoto

const rows = (text) => text.trim().split('\n').map((r) => r.trim().split(/\s+/));

export const MAPS = {
  terrazze: {
    name: 'Le terrazze di Pietrachiara',
    goal: { type: 'tutti', text: 'Sconfiggi tutte le creature della bruma' },
    extras: ['salvi', 'bracieri'],
    rows: rows(`
      -- 5C 5e 5C 5p 5C 5A -- --
      5A 4e 4e 4s 4s 4e 4e 5R --
      4e 4e 4e 4s 4e 4e 4t 4t 4A
      3t 3t 4n 3s 3s 3t 3t 3e 3e
      2t 3t 2t 2s 3t 3t 2t 2n 3A
      2C 2t 2t 2s 2t 2t 1t 2t 2t
      1e 1e 1n 1s 1s 1e 1e 1e 1C
      0e 1e 1e 0s 0e 1R 0e 0n 0e
      -- 0e 0A 0s 0e 0e 0e 0A --
      -- -- 0e 0e 0s 0e -- -- --`),
    heroes: [[3, 2], [4, 3], [2, 2], [5, 2]],
    enemies: [['smemorato', 3, 7], ['smemorato', 6, 6], ['smemorato', 1, 6], ['ululo', 4, 8]],
    braziers: [[4, 2, true], [2, 5, false], [7, 4, false]],
    waves: [{ turn: 3, text: 'Altre sagome risalgono il sentiero!', units: [['smemorato', 3, 9], ['ululo', 6, 8]] }],
    // Passi che si completano facendo. at: casella o personaggio da indicare; last: turno dopo il quale il passo decade.
    lessons: [
      { on: 'select', at: 'tobia', text: 'Tocca Tobia: è il più robusto, conviene che vada avanti lui.' },
      { on: 'move', at: [3, 4], text: 'Le caselle azzurre sono i suoi passi. Fallo scendere accanto al braciere spento.' },
      { on: 'accendi', at: [2, 5], last: 2, text: 'Un eroe vicino a un braciere spento può accenderlo: scegli «Accendi», poi tocca il braciere.' },
      { on: 'end', text: 'Tieni Nerea al riparo: se cade, si perde. Quando hai finito, tocca «Fine turno».' },
      { on: 'preview', text: 'Scegli un eroe e tocca un nemico a portata. Leggerai il danno esatto prima di colpire.' },
      { on: 'hit', text: 'Conferma il colpo. Alla luce, le creature della bruma subiscono di più.' },
    ],
    hints: {
      3: 'Le fiamme in alto sono di tutta la compagnia. Ne tornano 2 a turno, più una per ogni braciere acceso.',
      4: 'Chi colpisce dall’alto fa più danno, e lo stesso vale per chi ha alleati attorno al bersaglio.',
    },
  },

  ponte: {
    name: 'Il ponte dei carrettieri',
    goal: { type: 'carri', text: "Distruggi i 3 carri d'olio" },
    extras: ['salvi', 'dirupo'],
    rows: rows(`
      4A 4e 4e 3e -- -- 3e 4e 4A
      4e 4e 3e 3n -- -- 3e 3e 4R
      3e 3s 3e 2e -- -- 2e 3e 3e
      3s 3s 2s 2s 2l 2l 2s 2s 3e
      2e 2s 2e 1R -- -- 2R 2s 2s
      2e 2e 2n -- -- -- 1e 1s 1e
      1e 1e 1e -- -- 1e 1e 1s 1A
      1e 1s 1s 1l 1l 1s 1s 1s 1e
      2C 1e 1e -- -- 1e 1n 1e 2e
      -- 1A 1e 0R -- 1e 1e 2e 2C`),
    heroes: [[1, 2], [0, 4], [1, 4], [0, 3], [1, 0]],
    enemies: [
      ['carro', 6, 3], ['carro', 7, 5], ['carro', 6, 7],
      ['guardia', 4, 3], ['guardia', 2, 7], ['balestriere', 7, 1], ['scrivano', 7, 4], ['balestriere', 5, 6], ['brasca', 7, 7],
    ],
    braziers: [[2, 1, false], [2, 6, false], [8, 5, true]],
    waves: [{ turn: 4, text: 'Dal fondo della strada arrivano rinforzi!', units: [['guardia', 8, 7], ['guardia', 7, 9]] }],
    hints: { 1: 'I carri esplodono quando vanno in pezzi, e ogni spinta giù dal ponte è definitiva. Tobia aspettava da anni un’occasione così.' },
  },

  borgo: {
    name: 'Il borgo sommerso',
    goal: { type: 'fuochi', text: 'Tieni accesi tutti e 3 i bracieri fino alla fine del turno nemico' },
    extras: ['salvi', 'svelti'],
    fast: 7,
    rows: rows(`
      -- 3C 2e 2p 3C 2e 3A 3e --
      3A 2e 2e 2p 2p 2e 2e 3e 3e
      2C 1e 1e 1p 1e 1e 3C 2e 3A
      1e 1e 1A 1p 1p 1e 1e 1e 2e
      0e 1e 0e 0p 0p 0p 1C 1e 1e
      0C 0n 0p 0p 1p 0p 0p 0e 0e
      0e 0e 0e 0p 0p 0e 0n 0e 1A
      1A 1e 0C 0e 0p 0e 1e 1e 1e
      1e 2e 1e 0e 0p 1e 1C 2e 2e
      -- 2C 1e 1e 0p 1e 2e 2A --`),
    heroes: [[4, 9], [3, 8], [4, 7], [5, 8], [3, 9]],
    enemies: [
      ['smemorato', 2, 5], ['smemorato', 6, 5], ['smemorato', 3, 4], ['ululo', 4, 2], ['ululo', 7, 3], ['colosso', 4, 1], ['smemorato', 1, 3],
    ],
    braziers: [[1, 4, false], [7, 5, false], [3, 1, false]],
    waves: [{ turn: 4, text: 'La bruma si richiude alle vostre spalle.', units: [['smemorato', 0, 8]] }],
    hints: { 1: 'Non serve abbattere tutti: contano i bracieri. Ma ogni creatura rimasta proverà a spegnerli.' },
  },

  scala: {
    name: 'La scala dei portatori',
    goal: { type: 'scorta', text: 'Porta il lume a vela in cima' },
    extras: ['salvi', 'svelti'],
    fast: 8,
    rows: rows(`
      -- -- 5p 5p 5p 5A -- -- --
      -- 4e 4p 5s 5p 4e 4e -- --
      3A 4e 4s 4s 4e 4e 3e 3R --
      3e 3s 3s 3e 3n 3e 3e 3e 3e
      2e 2s 2e 2C 2e 3e 2e 2e 2A
      2e 2s 2s 2s 2s 2s 2e 2t 2t
      1A 1e 1e 1n 1e 1s 1s 1t 1t
      0e 1e 1R 1e 1e 1e 1s 1e 1C
      -- 0e 0e 0s 0s 1s 1s 0e --
      -- -- 0e 0s 0e 0e 0A -- --`),
    heroes: [[3, 8], [5, 7], [4, 9], [3, 9], [4, 7]],
    // Il lume percorre queste caselle, a partire dalla prima.
    escort: { kind: 'lume', pace: 3, path: [[4, 8], [5, 8], [6, 8], [6, 7], [6, 6], [5, 6], [5, 5], [4, 5], [3, 5], [2, 5], [1, 5], [1, 4], [1, 3], [2, 3], [3, 2], [3, 1], [3, 0]] },
    enemies: [['smemorato', 7, 5], ['smemorato', 3, 5], ['ululo', 5, 3], ['smemorato', 2, 3], ['colosso', 2, 2]],
    braziers: [[6, 4, false], [0, 4, false]],
    waves: [
      { turn: 2, text: 'Qualcosa risale i gradini alle vostre spalle.', units: [['smemorato', 2, 9]] },
      { turn: 4, text: 'La bruma prova a chiudere la scala!', units: [['smemorato', 0, 3], ['ululo', 6, 2]] },
    ],
    hints: {
      1: 'Il lume a vela sale da solo all’inizio di ogni vostro turno. Tenetegli libera la strada e non lasciatelo spegnere.',
      2: 'Chi sta vicino al lume combatte in luce: le creature della bruma lì sono fragili.',
    },
  },

  faro: {
    name: 'La cima del Faro Madre',
    goal: { type: 'capo', kind: 'dravanti', text: 'Ferma Celso Dravanti' },
    extras: ['salvi', 'svelti'],
    fast: 7,
    rows: rows(`
      -- -- 5p 6F 5p 5p -- -- --
      -- 4p 5p 5p 5p 4p 4R -- --
      3R 4p 4p 5p 4p 4p 3p 3p --
      3p 3p 4p 4s 4p 3p 3p 3e 3A
      2e 3p 3p 3s 3s 3p 2p 2e 2e
      2e 2e 2R 2s 3p 2p 2p 2n 2e
      1A 1e 2e 2s 2s 2e 1R 1e 1e
      -- 1e 1n 1s 1e 1e 1e 1e --
      -- 0e 1e 1s 1s 0e 1e 0A --
      -- -- 0e 0s 0e 0e -- -- --`),
    heroes: [[3, 8], [4, 8], [2, 7], [4, 9], [3, 9]],
    enemies: [
      ['dravanti', 3, 1], ['guardia', 3, 4], ['guardia', 5, 4], ['balestriere', 1, 3], ['balestriere', 6, 3], ['scrivano', 4, 2],
    ],
    braziers: [[1, 4, true], [7, 4, true], [4, 1, true]],
    waves: [{ turn: 3, text: 'La bruma scavalca il muro di cinta: non sta dalla parte di nessuno, ma ha scelto voi.', units: [['smemorato', 0, 5], ['smemorato', 8, 6]], calm: { kind: 'eco', text: 'La bruma scavalca il muro di cinta, riconosce Eco e si ferma a guardare.' } }],
    hints: { 1: 'Finché un braciere arde entro 4 caselle da Dravanti, la sua corona dimezza i danni. Avvicinati ai bracieri e usa Soffoca.' },
    heroSkills: ['soffoca'],
  },
};
