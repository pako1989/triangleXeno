# Diario di sviluppo

Il gioco cresce a giri: ogni giro sceglie il miglioramento più utile, lo costruisce, lo prova con tocchi veri, lo salva e aggiorna il link di gioco.

## Regole di un giro

1. Provare il gioco prima di toccarlo. I problemi che bloccano la partita vengono prima di tutto.
2. Un solo tema per giro, con i test che passano (`npm test`) e una prova su schermo da telefono (393 x 780).
3. Lanterne di Bruma resta un gioco originale: nomi, storia, personaggi, mappe, grafica e musica sono nostri.
4. I salvataggi già esistenti devono continuare a caricarsi.
5. Alla fine aggiornare questo file: la lista e una voce nel registro.

## Prossimi miglioramenti

- [ ] Far provare la nuova battaglia finale a una persona: con Eco le simulazioni la perdono, ma l'IA non usa Varco, Ripiega, Fune e Semina luce.
- [ ] Battute brevi durante le battaglie, all'arrivo dei rinforzi o quando un eroe cade.
- [ ] Rendere utili più spesso le abilità meno scelte (Fune d'aquilone, Ripiega, Contrordine).
- [ ] Una mappa nuova con una regola tutta sua, per esempio lanterne che si spostano.
- [ ] Riepilogo a fine battaglia e obiettivi facoltativi.
- [ ] Prestazioni sui telefoni lenti: ombre e risoluzione che si adattano da sole.
- [ ] Riascoltare l'equilibrio tra musica e suoni.

## Registro

### Giro 3, 24 dicembre 2026

- La prima battaglia si impara facendo: sei passi, con la casella giusta che lampeggia. Si può saltare, e un test controlla che i primi passi siano davvero eseguibili.
- La guida manda avanti Tobia: provandola con Nerea, finiva circondata al primo turno.
- Una creatura in meno nella prima battaglia. A ogni nuovo turno la vista torna sulla compagnia.

### Giro 2, 24 dicembre 2026

- Battaglia finale in due fasi. La corona di Dravanti dimezza i danni finché un braciere arde entro 4 caselle; a metà vita lui li riaccende tutti. Nessun colpo può saltare la seconda fase, e l'anteprima lo dice.
- Scegliere il borgo ora conta anche al Faro: la bruma riconosce Eco e non attacca.

### Giro 1, 24 dicembre 2026

- Colpi con più peso: breve fermo, lampo e scossa proporzionati al danno. La scossa si spegne dal menu e parte spenta se il dispositivo chiede meno movimento.
- Pulsante con l'occhio: mostra tutte le caselle che i nemici possono colpire. Un test controlla che l'IA non colpisca mai fuori da quelle.
- Schermata del titolo: Nerea non copre più il titolo sugli schermi larghi.
- Guide consultate in [gamedev-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache 2.0): `game-loop`, `game-feel`, `web-game-playtest`. Usate come consigli, senza copiarne il codice né eseguirne gli script.
