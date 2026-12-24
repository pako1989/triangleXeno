# Diario di sviluppo

Il gioco cresce a giri: ogni giro sceglie il miglioramento più utile, lo costruisce, lo prova con tocchi veri, lo salva e aggiorna il link di gioco.

## Regole di un giro

1. Provare il gioco prima di toccarlo. I problemi che bloccano la partita vengono prima di tutto.
2. Un solo tema per giro, con i test che passano (`npm test`) e una prova su schermo da telefono (393 x 780).
3. Lanterne di Bruma resta un gioco originale: nomi, storia, personaggi, mappe, grafica e musica sono nostri.
4. I salvataggi già esistenti devono continuare a caricarsi.
5. Alla fine aggiornare questo file: la lista e una voce nel registro.

## Prossimi miglioramenti

- [ ] Provare il finale: Dravanti può cadere in 3 turni se tutti corrono in cima. Renderlo più interessante senza allungarlo a vuoto.
- [ ] Prima battaglia più guidata, con passi che si completano facendo e non solo leggendo.
- [ ] Battute brevi durante le battaglie, all'arrivo dei rinforzi o quando un eroe cade.
- [ ] Rendere utili più spesso le abilità meno scelte (Fune d'aquilone, Ripiega, Contrordine).
- [ ] Una mappa nuova con una regola tutta sua, per esempio lanterne che si spostano.
- [ ] Riepilogo a fine battaglia e obiettivi facoltativi.
- [ ] Prestazioni sui telefoni lenti: ombre e risoluzione che si adattano da sole.
- [ ] Riascoltare l'equilibrio tra musica e suoni.

## Registro

### Giro 1, 24 dicembre 2026

- Colpi con più peso: breve fermo, lampo e scossa proporzionati al danno. La scossa si spegne dal menu e parte spenta se il dispositivo chiede meno movimento.
- Pulsante con l'occhio: mostra tutte le caselle che i nemici possono colpire. Un test controlla che l'IA non colpisca mai fuori da quelle.
- Schermata del titolo: Nerea non copre più il titolo sugli schermi larghi.
- Guide consultate in [gamedev-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache 2.0): `game-loop`, `game-feel`, `web-game-playtest`. Usate come consigli, senza copiarne il codice né eseguirne gli script.
