// Statistiche e abilità. Nessun numero nascosto: il danno mostrato è quello inflitto.

export const ABILITIES = {
  attacco: { name: 'Attacca', cost: 0, target: 'enemy', power: 1, text: 'Colpo di base, senza spendere fiamma.' },
  accendi: { name: 'Accendi', cost: 1, target: 'brazier', range: [1, 1], text: 'Accende un braciere vicino: luce fino a 2 caselle.' },
  soffoca: { name: 'Soffoca', cost: 0, target: 'lit', range: [1, 1], text: 'Spegne un braciere vicino.' },

  semina: { name: 'Semina luce', cost: 2, target: 'tile', range: [0, 3], text: 'Posa un lume che rischiara una casella e quelle attorno per 3 turni.' },
  vampa: { name: 'Vampa', cost: 3, target: 'enemy', range: [1, 3], power: 1.3, splash: 0.6, text: 'Fuoco a distanza. Scotta anche i nemici attorno al bersaglio.' },
  spallata: { name: 'Spallata', cost: 1, target: 'enemy', range: [1, 1], power: 0.8, push: 2, text: 'Colpisce e spinge di 2 caselle. Giù da un dirupo fa molto male.' },
  baluardo: { name: 'Baluardo', cost: 1, target: 'self', range: [0, 0], text: 'Dimezza i danni a Tobia e ne toglie un terzo agli alleati vicini, fino al prossimo turno.' },
  teso: { name: 'Tiro teso', cost: 2, target: 'enemy', range: [2, 5], power: 1.5, text: 'Una freccia lunga e potente.' },
  fune: { name: "Fune d'aquilone", cost: 2, target: 'other', range: [2, 4], power: 0.5, pull: 2, text: 'Tira verso di sé un alleato o un nemico di 2 caselle. Ferisce solo i nemici.' },
  rammenda: { name: 'Rammenda', cost: 2, target: 'ally', range: [0, 3], heal: 15, text: 'Ricuce le ferite: +15 vita.' },
  ripiega: { name: 'Ripiega', cost: 1, target: 'swap', range: [1, 5], usesMove: true, text: 'Scambia il posto con un alleato. Usa il movimento, non l’azione.' },
  stoccata: { name: 'Stoccata', cost: 2, target: 'enemy', range: [1, 2], power: 1.2, pierce: true, text: 'Affondo che ignora la difesa.' },
  ordine: { name: 'Contrordine', cost: 4, target: 'spent', range: [1, 3], text: 'Un alleato che ha già agito può muoversi e agire di nuovo.' },
  varco: { name: 'Varco', cost: 1, target: 'fogtile', range: [1, 6], usesMove: true, text: 'Riappare in una casella nella bruma. Usa il movimento, non l’azione.' },
  sussurro: { name: 'Nome sussurrato', cost: 2, target: 'enemy', range: [1, 3], power: 0.4, stun: true, text: 'Il nemico si ferma ad ascoltare e perde il prossimo turno. Non vale sui comandanti.' },

  urto: { name: 'Urto', cost: 0, target: 'enemy', range: [1, 1], power: 0.9, push: 1, text: 'Colpisce e spinge di una casella.' },
  timbro: { name: 'Timbro', cost: 0, target: 'ally', range: [0, 3], heal: 9, text: 'Cura un alleato di 9.' },
  rogo: { name: 'Rogo di pagine', cost: 0, target: 'enemy', range: [1, 3], power: 0.9, splash: 0.5, text: 'Fuoco che si allarga alle caselle vicine.' },
};

// brume: nasce dalla bruma (forte al buio, fragile alla luce)
export const UNITS = {
  nerea: { name: 'Nerea', role: 'Fanaliera', hp: 34, atk: 11, def: 4, mov: 4, jump: 2, range: [1, 1], light: 1, skills: ['semina', 'vampa'], text: 'Porta con sé una lanterna: le caselle attorno a lei sono sempre in luce. Se cade, la battaglia è persa.' },
  tobia: { name: 'Tobia', role: 'Minatore', hp: 42, atk: 12, def: 7, mov: 3, jump: 1, range: [1, 1], skills: ['spallata', 'baluardo'], text: 'Usa la porta di casa sua come scudo.' },
  isotta: { name: 'Isotta', role: 'Aquilonaia', hp: 25, atk: 11, def: 3, mov: 5, jump: 3, range: [2, 4], skills: ['teso', 'fune'], text: 'Salta dove gli altri si arrampicano. Non può colpire chi le sta addosso.' },
  zenobio: { name: 'Zenobio', role: 'Cartografo', hp: 26, atk: 8, def: 3, mov: 4, jump: 1, range: [1, 2], skills: ['rammenda', 'ripiega'], text: 'Rammenda mappe, giacche e persone.' },
  livia: { name: 'Livia', role: 'Disertrice', hp: 32, atk: 13, def: 5, mov: 5, jump: 2, range: [1, 1], skills: ['stoccata', 'ordine'], text: 'Conosce i regolamenti del Registro abbastanza bene da infrangerli.' },
  eco: { name: 'Eco', role: 'Senza nome', hp: 28, atk: 12, def: 4, mov: 4, jump: 2, range: [1, 1], brume: true, skills: ['varco', 'sussurro'], text: 'Una creatura della bruma: colpisce più forte al buio, e la luce la ferisce.' },

  smemorato: { name: 'Smemorato', role: 'Creatura della bruma', hp: 20, atk: 11, def: 2, mov: 4, jump: 2, range: [1, 1], brume: true, skills: ['soffoca'], text: 'Cerca il calore delle lanterne, e le spegne.' },
  ululo: { name: 'Ululo', role: 'Creatura della bruma', hp: 16, atk: 10, def: 1, mov: 3, jump: 2, range: [2, 3], brume: true, skills: ['soffoca'], text: 'Una voce rimasta senza bocca. Colpisce da lontano.' },
  colosso: { name: 'Colosso di cappotti', role: 'Creatura della bruma', hp: 38, atk: 14, def: 5, mov: 2, jump: 1, range: [1, 1], brume: true, heavy: 1, skills: ['urto', 'soffoca'], text: 'Tutti i cappotti che nessuno è tornato a prendere.' },
  guardia: { name: 'Guardia del Registro', role: 'Soldato', hp: 24, atk: 11, def: 5, mov: 3, jump: 1, range: [1, 1], light: 1, skills: [], text: 'Porta un lume d’ordinanza: spegnerlo non è previsto.' },
  balestriere: { name: 'Balestriere', role: 'Soldato', hp: 18, atk: 9, def: 2, mov: 3, jump: 1, range: [2, 4], skills: [], text: 'Pericoloso dall’alto, indifeso da vicino.' },
  scrivano: { name: 'Scrivano', role: 'Soldato', hp: 18, atk: 7, def: 2, mov: 3, jump: 1, range: [1, 2], skills: ['timbro'], text: 'Un timbro e la ferita risulta archiviata.' },
  brasca: { name: 'Capitano Brasca', role: 'Comandante', hp: 44, atk: 13, def: 6, mov: 3, jump: 2, range: [1, 1], light: 1, boss: true, heavy: 1, skills: ['urto'], text: 'Scorta l’olio e non fa domande.' },
  dravanti: { name: 'Celso Dravanti', role: 'Sommo Archivista', hp: 74, atk: 13, def: 5, mov: 3, jump: 2, range: [1, 1], boss: true, heavy: 9, skills: ['rogo'], text: 'La sua corona dimezza i danni finché un braciere arde entro 4 caselle. Se è ferito ne beve uno a turno e recupera 8 vita. A metà vita li riaccende tutti.' },
  lume: { name: 'Lume a vela', role: 'Da scortare', hp: 55, atk: 0, def: 3, mov: 0, jump: 0, range: [0, 0], light: 2, object: true, heavy: 9, skills: [], text: 'All’inizio di ogni vostro turno avanza di 3 caselle lungo gli anelli chiari. Si ferma se qualcuno è in mezzo, eroi compresi.' },
  carro: { name: "Carro d'olio", role: 'Obiettivo', hp: 20, atk: 0, def: 2, mov: 0, jump: 0, range: [0, 0], object: true, heavy: 9, skills: [], text: 'Quando va in pezzi esplode: 9 danni a chiunque sia vicino.' },
};

export const BOONS = {
  olio: { name: 'Olio di scorta', text: 'Ogni battaglia comincia con 2 fiamme in più.', flame: 2 },
  punti: { name: 'Doppia cucitura', text: 'Tutta la compagnia ha 6 punti vita in più.', hp: 6 },
  filo: { name: 'Filo nuovo', text: 'Tutta la compagnia ha 2 punti di forza in più.', atk: 2 },
  suole: { name: 'Suole di feltro', text: 'Tutta la compagnia si muove di una casella in più.', mov: 1 },
  lente: { name: 'Lente di Orsola', text: 'La lanterna di Nerea rischiara 2 caselle invece di una.', light: 1 },
};
