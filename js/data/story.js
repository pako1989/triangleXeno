// La campagna è un grafo: ogni nodo dice cosa mostrare e dove si va dopo.
// Le righe sono [chi parla, testo]; chi parla = null è la voce narrante.

const BASE = ['nerea', 'tobia', 'isotta', 'zenobio'];

export const START = 'prologo';

export const STORY = {
  prologo: {
    type: 'scene', chapter: 'Capitolo primo', title: 'La lanterna che tossiva', bg: 'villaggio', music: 'casa',
    left: ['nerea'], right: ['tobia', 'zenobio'],
    lines: [
      [null, 'Valdilume è un paese di terrazze appese sopra un mare di bruma. Chi scende nella bruma torna senza ricordi, oppure non torna.'],
      [null, 'Per questo ogni villaggio ha una lanterna, e ogni lanterna ha qualcuno che la tiene sveglia.'],
      ['tobia', 'Nerea, la lanterna grande tossisce di nuovo. Ho provato a guardarla male, ma non è bastato.'],
      ['nerea', 'È l’olio. Il Registro ce ne manda metà e lo segna doppio.'],
      ['zenobio', 'Orsola avrebbe saputo cosa fare.'],
      ['nerea', 'Orsola è scesa a cercare uno stoppino undici giorni fa. Finché non torna, so io cosa fare.'],
      ['tobia', 'E cosa facciamo?'],
      ['nerea', 'Ci sbrighiamo. La bruma sta salendo i gradini.'],
    ],
    next: 'b1',
  },
  b1: { type: 'battle', map: 'terrazze', party: ['nerea', 'tobia', 'zenobio', 'isotta'], music: 'battaglia', next: 'sciarpa' },

  sciarpa: {
    type: 'scene', chapter: 'Capitolo primo', title: 'Una sciarpa rammendata', bg: 'villaggio', music: 'casa',
    left: ['nerea', 'tobia'], right: ['isotta', 'zenobio'],
    lines: [
      ['isotta', 'Quello grosso, prima di sciogliersi, ha lasciato questa. È lana buona.'],
      ['nerea', 'È la sciarpa di Orsola. L’angolo l’ho cucito io, storto.'],
      ['tobia', 'Quindi quelle cose… sono persone?'],
      ['zenobio', 'Lo erano. Ho disegnato mappe per il Registro per trent’anni, e so da dove viene l’olio.'],
      ['zenobio', 'Il Faro Madre spreme i ricordi dei villaggi bassi e li imbottiglia. Ogni nostra lanterna brucia la vita di qualcuno.'],
      ['nerea', 'E tu l’hai saputo per trent’anni.'],
      ['zenobio', 'L’ho saputo per trent’anni, e ogni sera ho acceso la luce lo stesso.'],
      ['isotta', 'Dal cielo ho visto due cose. Un convoglio d’olio sul ponte dei carrettieri. E, giù nella bruma, una lucina che si muoveva.'],
      ['nerea', 'Orsola gira la lanterna due volte a sinistra quando ha paura. Come si muoveva?'],
      ['isotta', 'Due volte a sinistra.'],
    ],
    next: 'bivio',
  },
  bivio: {
    type: 'choice', bg: 'bivio', title: 'Si può arrivare in tempo a una cosa sola',
    options: [
      { text: 'Fermare il convoglio', note: 'Senza olio il Faro Madre non può più spremere nessuno. Affronterete i soldati del Registro.', flag: 'ponte', next: 'ponte1' },
      { text: 'Scendere a cercare Orsola', note: 'Nessuno è mai tornato intero dal borgo sommerso. Affronterete la bruma, a casa sua.', flag: 'borgo', next: 'borgo1' },
    ],
  },

  ponte1: {
    type: 'scene', chapter: 'Capitolo secondo', title: 'Merce fragile', bg: 'ponte', music: 'cammino',
    left: ['nerea', 'tobia'], right: ['livia', 'brasca'],
    lines: [
      ['brasca', 'Tre carri, sei timbri, zero domande. Tenente, legga il manifesto.'],
      ['livia', '«Olio di prima spremitura. Provenienza: Borgo Sant’Elmo, abitanti quaranta.» Capitano, qui poi c’è scritto: «abitanti zero».'],
      ['brasca', 'Refuso.'],
      ['livia', 'Io a Sant’Elmo ci sono nata.'],
      ['nerea', 'Allora spostati da quel carro, perché sta per avere un incidente.'],
      ['livia', 'Fanaliera, la spada ce l’ho già in mano. Dimmi solo da che parte si comincia.'],
    ],
    next: 'b2a',
  },
  b2a: { type: 'battle', map: 'ponte', party: [...BASE, 'livia'], music: 'battaglia', next: 'ponte2' },
  ponte2: {
    type: 'scene', chapter: 'Capitolo secondo', title: 'Quaranta nomi', bg: 'ponte', music: 'casa',
    left: ['nerea', 'tobia'], right: ['livia', 'isotta'],
    lines: [
      [null, 'L’olio brucia tutto insieme, e per un momento il ponte è pieno di voci: una ninna nanna, una lite, una ricetta.'],
      ['livia', 'Quella era mia madre. Ci metteva troppo rosmarino.'],
      ['tobia', 'Non è mai troppo.'],
      ['livia', 'Il Sommo Archivista ha i registri originali in cima al Faro. Se i nomi esistono ancora, sono lì. E lui stanotte vuole accendere la fiamma grande.'],
      ['nerea', 'Quanto grande?'],
      ['livia', 'Tutta la valle bassa. In una volta sola.'],
    ],
    next: 'dono',
  },

  borgo1: {
    type: 'scene', chapter: 'Capitolo secondo', title: 'Sotto il livello della bruma', bg: 'borgo', music: 'cammino',
    left: ['nerea', 'zenobio'], right: ['eco'],
    lines: [
      [null, 'Laggiù i suoni arrivano prima delle cose. Le case hanno ancora le tavole apparecchiate.'],
      ['eco', 'Ferma. Hai ancora il tuo nome addosso, e qui si sente l’odore.'],
      ['nerea', 'Tu parli. Gli altri non parlano.'],
      ['eco', 'Una donna con una lanterna mi ha cucito addosso un cartellino. Ha detto: quando te lo ricordi, scrivilo.'],
      ['zenobio', 'E che cosa ci hai scritto?'],
      ['eco', 'Ancora niente. Ma è da undici giorni che non mi dimentico di volerlo fare.'],
      ['nerea', 'Dov’è adesso quella donna?'],
      ['eco', 'Dietro la bruma più fitta. Se accendi i tre fuochi del borgo, la strada si apre.'],
    ],
    next: 'b2b',
  },
  b2b: { type: 'battle', map: 'borgo', party: [...BASE, 'eco'], music: 'bruma', next: 'borgo2' },
  borgo2: {
    type: 'scene', chapter: 'Capitolo secondo', title: 'Due volte a sinistra', bg: 'borgo', music: 'casa',
    left: ['nerea', 'eco'], right: ['orsola', 'tobia'],
    lines: [
      ['orsola', 'Hai cucito quell’angolo storto apposta per riconoscerlo, vero?'],
      ['nerea', 'No. L’ho cucito storto e basta. Andiamo a casa.'],
      ['orsola', 'Tra poco. Guarda che cosa succede quando si resta seduti accanto a loro abbastanza a lungo.'],
      ['eco', 'Mi piaceva il pane bruciato. Non so chi ero, però il pane lo so.'],
      ['orsola', 'I ricordi non si perdono, Nerea: vengono portati via. E quello che si porta via si può restituire.'],
      ['tobia', 'A chi andiamo a bussare?'],
      ['orsola', 'A Celso Dravanti, in cima al Faro Madre. Portati la porta, Tobia: ho idea che la sua sarà chiusa.'],
    ],
    next: 'dono',
  },

  dono: { type: 'boon', bg: 'bivio', title: 'Una notte di riposo', text: 'Prima della salita c’è tempo per preparare una cosa sola.', next: 'scala1' },

  scala1: {
    type: 'scene', chapter: 'Capitolo terzo', title: 'La scala dei portatori', bg: 'bivio', music: 'cammino',
    left: ['nerea', 'isotta'], right: ['tobia', 'zenobio'],
    lines: [
      ['zenobio', 'Milleduecento gradini. I portatori d’olio li salivano ogni notte, prima che la bruma si prendesse la scala.'],
      ['tobia', 'E adesso come si sale, a occhi chiusi?'],
      ['isotta', 'Con questo. Un aquilone, quattro ruote e la lanterna di scorta. Il vento lo spinge in su, noi gli teniamo la strada libera.'],
      ['nerea', 'E se si ferma?'],
      ['isotta', 'Se si ferma, chi c’è davanti si sposta. Se si spegne, preferirei non saperlo.'],
      ['tobia', 'Ha un nome?'],
      ['isotta', '«Prototipo». Quello prima si chiamava «Ultimo tentativo».'],
    ],
    next: 'b25',
  },
  b25: { type: 'battle', map: 'scala', party: (f) => [...BASE, f.includes('borgo') ? 'eco' : 'livia'], music: 'bruma', next: 'vetta' },

  vetta: {
    type: 'scene', chapter: 'Capitolo terzo', title: 'Il Faro Madre', bg: 'faro', music: 'cammino',
    left: ['nerea', 'tobia'], right: ['dravanti'],
    lines: [
      ['dravanti', 'Una fanaliera. Bene. Tu sai che cosa succede a un villaggio la notte in cui la lampada si spegne.'],
      ['nerea', 'So anche che cosa ci hai messo dentro, la lampada.'],
      ['dravanti', 'Ricordi. La gente ne ha così tanti, e li usa così male. Io ne faccio luce, e la luce non litiga e non si ammala.'],
      ['tobia', 'E non ti saluta la mattina.'],
      ['dravanti', 'Stanotte brucerò la valle bassa. Una volta sola, e non farà buio mai più. Troverai il conto esatto, se ti interessa.'],
      ['nerea', 'Mi interessa un nome qualsiasi. Dimmene uno, di quelli che hai bruciato.'],
      ['dravanti', '…'],
      ['nerea', 'Ecco.'],
    ],
    next: 'b3',
  },
  b3: { type: 'battle', map: 'faro', party: (f) => [...BASE, f.includes('borgo') ? 'eco' : 'livia'], music: 'faro', next: 'soglia' },

  soglia: {
    type: 'scene', chapter: 'Capitolo terzo', title: 'Una fiamma da decidere', bg: 'faro', music: 'casa',
    left: ['nerea', 'isotta'], right: ['zenobio', 'tobia'],
    lines: [
      [null, 'Dravanti siede contro il muro. Sfoglia un registro e non riconosce la propria calligrafia.'],
      ['zenobio', 'La fiamma madre è ancora accesa. Dentro ci sono tutti i ricordi che non sono stati consumati.'],
      ['isotta', 'Se la spegniamo, i ricordi tornano a casa. Ma la bruma salirà fino ai tetti, almeno per un po’.'],
      ['tobia', 'Se la lasciamo, la bruma resta giù. Con tutti quanti dentro.'],
      ['nerea', 'Tutti e due avete ragione, ed è una cosa molto scomoda.'],
    ],
    next: 'fine',
  },
  fine: {
    type: 'choice', bg: 'faro', title: 'Che cosa fa Nerea della fiamma?',
    options: [
      { text: 'La spegne', note: 'I ricordi tornano a chi li ha persi. I villaggi impareranno a vivere al buio.', next: 'finaleBuio' },
      { text: 'La divide in mille lanterne', note: 'Una fiamma piccola per ogni casa, tenuta viva da chi sceglie di raccontarle qualcosa.', next: 'finaleMille' },
      { text: 'Legge i nomi, uno per uno', note: 'Livia ha trovato i registri. Ci vorrà un anno, e la fiamma si consumerà piano.', needs: 'ponte', next: 'finaleNomi' },
      { text: 'La affida a Eco', note: 'Eco può entrare nella bruma e riportare ogni ricordo a mano.', needs: 'borgo', next: 'finaleEco' },
    ],
  },
  finaleBuio: {
    type: 'end', bg: 'bruma', music: 'casa', title: 'Il buio in compagnia',
    text: ['La notte dopo, la bruma arriva fino alle finestre. Nessuno dorme.', 'Verso l’alba qualcuno bussa. È una donna di Sant’Elmo, coperta di rugiada, e chiede se per caso avanza del pane.', 'A Valdilume non si dice più «accendi la luce». Si dice «vieni a sederti qui».'],
  },
  finaleMille: {
    type: 'end', bg: 'villaggio', music: 'casa', title: 'Mille lanterne piccole',
    text: ['Ogni casa ne riceve una, non più grande di una pera. Per tenerla accesa bisogna raccontarle una cosa vera ogni sera.', 'Tobia le racconta della sua porta. La lanterna di Tobia non si spegne mai, ma ogni tanto sbuffa.', 'La bruma resta a metà scala, come un vicino che non sa se entrare.'],
  },
  finaleNomi: {
    type: 'end', bg: 'ponte', music: 'casa', title: 'L’anno dei nomi',
    text: ['Livia legge, Nerea ripete, Zenobio corregge gli accenti. Quaranta nomi al giorno, dal ponte, ad alta voce.', 'A ogni nome la fiamma cala di un capello, e da qualche parte nella bruma una persona si volta.', 'L’ultimo nome è di Livia. Lo legge per ultimo, perché voleva essere sicura che ci fosse qualcuno ad ascoltare.'],
  },
  finaleEco: {
    type: 'end', bg: 'borgo', music: 'casa', title: 'La posta della bruma',
    text: ['Eco scende con la fiamma in una borsa da postino che Zenobio ha rammendato tre volte.', 'Consegna ricordi casa per casa. Alcuni li lascia sulla soglia. Altri li legge a voce alta, se glielo chiedono.', 'Una sera torna con il cartellino scritto. Non lo fa vedere a nessuno, ma per tutta la cena sorride.'],
  },
};
