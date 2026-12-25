// Battute brevi in battaglia. Per ogni occasione, chi può parlare e cosa dice:
// parla il primo ancora in piedi, e ogni occasione vale una volta per battaglia.

export const BANTER = {
  fall: [['tobia', 'Avevo detto «permesso».'], ['isotta', 'Da quassù sembrava più basso.']],
  accendi: [['nerea', 'Ecco. Adesso ci vediamo tutti in faccia.'], ['zenobio', 'Un punto di luce in più sulla mappa.']],
  blast: [['isotta', 'Di quelli ne restano altri, vero?'], ['tobia', 'Le mie sopracciglia ringraziano la porta.']],
  blaze: [['dravanti', 'Spegnete pure. Io ho riserve per mille notti.']],
  stuck: [['isotta', 'Prototipo non sa chiedere permesso! Liberategli la strada!'], ['nerea', 'Il lume è fermo. Fategli spazio!']],
  stun: [['eco', 'Ti ho chiamato per nome. Ascolta.']],
  ready: [['livia', 'Contrordine: si ricomincia da capo.']],
  baluardo: [['tobia', 'Tutti dietro la porta. E pulitevi i piedi.']],
  // Quando un eroe esce di scena: la voce è di chi resta.
  'die:tobia': [['nerea', 'Tobia, resta giù! Alla porta ci penso io.'], ['isotta', 'Tobia è a terra!']],
  'die:isotta': [['tobia', 'Hanno tirato giù Isotta. Adesso mi arrabbio.'], ['nerea', 'Isotta, tieniti al filo!']],
  'die:zenobio': [['isotta', 'Zenobio! Chi ci ricuce, adesso?'], ['nerea', 'Zenobio, non muoverti. Torno a prenderti.']],
  'die:livia': [['nerea', 'Livia, respira. Il resto lo leggiamo dopo.'], ['tobia', 'Hanno colpito la tenente!']],
  'die:eco': [['nerea', 'Eco! Il cartellino è ancora al suo posto. Resta con noi.'], ['zenobio', 'Eco si sta sfilacciando!']],
  // Arrivo dei rinforzi, per mappa.
  'wave:terrazze': [['tobia', 'Ancora? Ho solo una porta.'], ['nerea', 'State vicini alla luce.']],
  'wave:ponte': [['livia', 'Terza compagnia. Li riconosco dal passo svogliato.'], ['nerea', 'Ne arrivano altri. I carri, presto!']],
  'wave:borgo': [['eco', 'Non sono cattivi. Hanno freddo.'], ['nerea', 'Alle spalle! Non perdete i fuochi.']],
  'wave:scala': [['zenobio', 'Milleduecento gradini, e li salgono più in fretta di me.'], ['nerea', 'Attorno al lume, tutti!']],
  'wave:faro': [['zenobio', 'Anche la bruma ha fatto le scale.'], ['nerea', 'Tenete gli occhi su Dravanti.']],
  'calm:faro': [['eco', 'Restate lì. Vi racconto tutto dopo.']],
};

/** Occasione che un evento del motore offre, oppure null. */
export function occasion(e, S) {
  const unit = S.units.find((u) => u.id === e.id);
  if (e.t === 'die' && unit?.side === 'hero') return `die:${unit.kind}`;
  if (e.t === 'use' && unit?.side === 'hero' && BANTER[e.ab]) return e.ab;
  if (e.t === 'say') return `${e.calm ? 'calm' : 'wave'}:${S.mapId}`;
  return ['fall', 'blast', 'blaze', 'stuck', 'stun', 'ready'].includes(e.t) ? e.t : null;
}

/** Chi parla e cosa dice, tra chi è ancora in campo. */
export function pickLine(key, S) {
  return (BANTER[key] || []).find(([kind]) => S.units.some((u) => u.kind === kind && u.hp > 0)) || null;
}
