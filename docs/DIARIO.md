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
- [ ] Rendere utili più spesso le abilità meno scelte (Fune d'aquilone, Ripiega, Contrordine).
- [ ] Confermare su un telefono vero che la grafica automatica scenda quando serve e non troppo presto.
- [ ] Riascoltare l'equilibrio tra musica e suoni.

## Registro

### Giro 8, 25 dicembre 2026

- L'anteprima di un colpo ora mostra tutto quello che succederà: danno totale con cadute e urti, casella d'arrivo di chi viene spinto o tirato, danno a chi sta attorno, e un avviso in rosso se restano feriti i propri eroi. Il motore gioca il colpo su una copia della battaglia, quindi anteprima e risultato coincidono sempre: un test lo controlla.

### Giro 7, 25 dicembre 2026

- I personaggi parlano durante le battaglie: rinforzi, cadute, spinte nel vuoto, esplosioni, bracieri. Una battuta per occasione, senza fermare il gioco. I testi stanno in `js/data/banter.js`.

### Giro 6, 25 dicembre 2026

- Battaglia nuova prima del Faro: «La scala dei portatori». Un lume a vela sale da solo di 3 caselle a turno lungo una strada segnata, si ferma se qualcuno è in mezzo e, se si spegne, si perde. Con una scena che lo presenta.
- Le partite simulate la vincono in 7 o 8 turni. Chi ha già superato quel punto la vede in una partita nuova.

### Giro 5, 25 dicembre 2026

- Riepilogo dopo ogni vittoria e due obiettivi facoltativi per mappa, visibili anche nel menu di pausa. Ognuno vale una fiamma in più all'inizio della battaglia dopo.

### Giro 4, 25 dicembre 2026

- La grafica si adatta da sola: se i fotogrammi arrivano tardi riduce risoluzione e ombre un gradino alla volta, e ricorda il livello. Dal menu si può fissare «leggera» o «ricca».
- Quando nulla si muove il campo si ridisegna a 30 fotogrammi al secondo, per consumare meno batteria.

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
