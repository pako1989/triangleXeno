# Lanterne di Bruma

Gioco di ruolo tattico a turni, in italiano, per browser e telefono. Storia, personaggi, mappe, grafica, interfaccia e musica sono originali.

A Valdilume una bruma ruba i ricordi a chi ci cade dentro. Nerea tiene accesa la lanterna del suo villaggio, finché scopre che cosa brucia davvero nell'olio.

## Giocare

Servono solo un browser recente e un server di file statici:

```
npm start        # poi apri http://localhost:8080
npm test         # regole, mappe, storia e battaglie automatiche (Node 22)
```

Non c'è nulla da compilare. Aprire `index.html` con un doppio clic non basta, perché i moduli JavaScript richiedono un server.

## Regole in breve

- Griglia a esagoni con quote. Ogni eroe si muove e agisce una volta per turno, nell'ordine che si vuole.
- Nessun tiro di dado: il danno mostrato è quello inflitto.
- La luce indebolisce le creature della bruma, il buio le rafforza. Bracieri e lumi si accendono e si spengono.
- Le abilità spendono fiamme, una riserva comune a tutta la compagnia.
- Le spinte fanno cadere dai dirupi e oltre il bordo della mappa.

## Dove si trova cosa

| Percorso | Contenuto |
| --- | --- |
| `js/data/` | Personaggi, abilità, mappe e storia: il posto giusto per aggiungere contenuti |
| `js/engine/` | Regole e IA, senza grafica, provate dai test |
| `js/view/` | Campo 3D, sagome di carta, fondali |
| `js/audio.js` | Musica e suoni sintetizzati |
| `js/battleui.js`, `js/main.js` | Comandi di battaglia, campagna, salvataggi |

## Licenze di terzi

- [three.js](https://threejs.org) 0.180, MIT: `vendor/three/LICENSE`
- Grenze Gotisch e Alegreya Sans, SIL Open Font License: `fonts/OFL-*.txt`
