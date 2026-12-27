# Lavorare in squadra su Ferry

Script classici, nessuna build, nessuna dipendenza oltre a three.js: il gioco si apre da `index.html`, anche con `file://`. I file condividono le variabili globali, quindi l'ordine in `index.html` conta.

## File

| File | Cosa contiene | Chi ci lavora |
|---|---|---|
| `core.js` | matematica, `STYLES` (cielo, luci, abiti di ogni genere) | grafica |
| `dsp.js`, `audio.js` | strumenti e partiture; mixer, effetti, tempo | musica |
| `levels.js` | registro `Levels`, attrezzi di `build()`, valori predefiniti | motore |
| `worlds.js` | i mondi della mappa e i loro versi | livelli |
| `levels/*.js` | un livello per file, solo dati | livelli |
| `sculpt.js`, `tex.js`, `grass.js`, `models.js` | forme, materiali, erba, personaggi | grafica |
| `scenery.js` | costruisce i pezzi della scena: terreno, torri, arredi, piattaforme, oggetti | grafica |
| `world.js`, `post.js` | carica, disegna e smonta il livello; effetti finali | grafica |
| `state.js` | `Game`, lo stato condiviso; timer di gioco; particelle | motore |
| `save.js` | salvataggi (`ferry-save-2`) e migrazione dalla demo | motore |
| `input.js`, `ui.js`, `book.js`, `hud.js` | comandi; schermate e dialoghi; taccuino; pannelli 2D | interfaccia |
| `rules.js`, `boss.js`, `main.js` | regole; boss; ciclo, telecamera, avvio | motore |

## Aggiungere un livello

1. Crea `levels/funk-1.js` con `Levels.add({ ... })`.
2. Aggiungi la riga `<script src="levels/funk-1.js"></script>` in `index.html`, accanto agli altri livelli.

L'ordine nel mondo lo dà `order`: il finale del Funk ha 100, gli altri stanno sotto. Il livello dopo si apre finendo quello prima. L'`id` finisce nei salvataggi: non cambiarlo più. Lo stesso vale per l'ordine di `notes` e `cps`.

**Attenzione, quando arriveranno livelli prima di `funk-finale`:** oggi introduzione, taccuino e walkman si trovano lì. Il primo livello del mondo dovrà avere i suoi `book`, `walk`, `gate` e i dialoghi relativi. Se Ferry arriva al finale con taccuino e walkman, lì non li ritrova, ma il dialogo `intro` parte comunque: va spostato nel primo livello.

### Campi

Unità: pixel virtuali, y verso il basso, schermo alto 720. Un oggetto a `y: 600` poggia a quota 600.

| Campo | Significato |
|---|---|
| `id`, `world`, `order`, `name` | identità, mondo, posizione, nome mostrato |
| `bpm`, `track`, `trackOff` | tempo; brano a musica accesa e spenta (`DSP.addTrack`). Predefiniti: 108, nessuno, `'sad'` |
| `style`, `styleOff` | voci di `STYLES` a musica accesa e spenta (`'street'`) |
| `start: {x, y}` | dove si comincia (obbligatorio) |
| `bounds: {a, b}` | limiti di Ferry; il paesaggio si estende da solo oltre (obbligatorio) |
| `floor`, `deathY` | quota base per telecamera e nebbia (600); quota in cui si cade nel vuoto (1150) |
| `showcase: {x, y}` | punto piano dove Ferry posa per titolo e mappa; se manca vale `start` |
| `build(attrezzi)` | posa terreno, piattaforme, note, nemici (sotto) (obbligatorio) |
| `pages: [{x, y, v}]` | versi da trovare; `v` è l'indice nei `verses` del mondo |
| `cps: [{x, y, hidden}]` | jukebox di ripartenza, in ordine di percorso; `hidden` = invisibile. Servono solo a chi ha il walkman |
| `zia: [{x, y, id}]` | Zia Vinile; `id` è il dialogo |
| `props: [{k, x, y}]` | pezzi unici: `casa`, `manifesto` (altri in `PROPS`, `scenery.js`) |
| `given: ['book', 'walk']` | cose che il livello dà per già trovate |
| `book: {x, y, v}`, `walk: {x, y}` | taccuino e walkman da raccogliere |
| `gate: {x, near, book, walk}` | muro invisibile per chi non ha il walkman, e i due suggerimenti |
| `goal: {x, y}` | traguardo: si finisce toccando terra da `x - 50` in poi. Obbligatorio se non c'è `boss` |
| `arena: {a, b, y}` | obbligatoria con `boss`: bordi e quota del pavimento (quella del Gran Tappo è larga 980) |
| `boss: {name, hp, trigger, x, back, verse}` | parte quando Ferry supera `trigger`; `x` dove appare il boss; `back` dove si riprende dopo la vittoria; `verse` facoltativo |
| `door: {x, y}`, `finale: 'song'` | porta a giradischi e canzone finale. Senza `finale`, vinto il boss il livello finisce (o si va al `goal`, se c'è) |
| `hints: [{a, b, keys, touch, below, off}]` | testo tra le x `a` e `b`; `below`: solo sotto quella quota; `off`: testo a musica spenta |
| `remindWalkman` | fino a che x ricordare di riaccendere la musica |
| `talk` | dialoghi `[chi, testo]`: `intro`, `book`, `walk`, `after`, `boss`, `won`, `end`, più gli id di `zia` |

### Attrezzi di `build`

- `ground(x, y, larghezza, altezza)`: terreno solido.
- `plat(tipo, x, y, larghezza, opzioni)`: `n` normale; `s` solo a musica spenta; `f` solo accesa; `beat` a turno ogni due battiti (`i: 0` o `1`); `mov` mobile (`ax`, `ay`: quanto si sposta); `speaker` cassa che rimbalza.
- `notes(x, y, quante, passo, arco)`, `tappo(x, y, raggio)`, `labbra(x, y, raggio)`, `spikes(x, y, larghezza)`: per le spine usare 78, la grafica disegna cinque punte fisse.
- `decor([[x, tipo], ...])`: 0 fiore-tromba e lampione, 1 fungo, 2 albero di vinili, 3 solo luce.

### Limiti del salto

Misurati sulle regole vere, in corsa piena (390 al secondo), distanza dal punto di stacco a quando si torna alla stessa quota:

| | altezza | distanza | con planata |
|---|---|---|---|
| Salto | 161 | 293 | 660 |
| Cassa | 273 | 380 | 1053 |
| Cassa a tempo | 362 | 442 | 1362 |
| Salto verso un piano 100 più in alto | | 237 | 348 |
| Salto verso un piano 140 più in alto | | 202 | 224 |

Resta sotto: gradini fino a 140, vuoti fino a 240 senza planata e 500 con. Il percorso principale non deve chiedere il rimbalzo a tempo.

## Aggiungere un mondo

`Levels.addWorld({ id, name, place, color, ink, about, verses, bookVerse })` in `worlds.js`, uno stile con lo stesso `id` in `STYLES`, un brano con `DSP.addTrack('nome', (i, S) => note)`, poi i suoi livelli. Finché non ha livelli appare "In arrivo". Ai versi si aggiunge solo in fondo. Parti ancora legate al Funk: i colori di alberi, funghi e bagliori in `scenery.js`, il boss, e i generi della canzone finale (`SONG_LOOK` in `main.js` e partitura `funk`).

## Regole del motore

- Per far succedere qualcosa più tardi: `Game.later(secondi, fn, seAnnullato)`, mai `setTimeout`.
- Una scena di livello non crea materiali o texture nuovi a ogni caricamento: usa `MATS` o `keep(nome, crea)` in `scenery.js`. Le geometrie vengono liberate da sole in `Gfx.unload()`.
- Cambiare i numeri in cima a `rules.js` cambia tutti i livelli.

## Prove

Script Playwright fuori dal repo, in `/home/claude/test-gioco`: `sh copia.sh` (copia del gioco con due livelli finti), poi `python3 prove.py` (regole e difetti, senza grafica), `grafica.py` (memoria e cambio livello), `flusso.py` (partita fino al finale). `vis.py` e `trace.py` confrontano immagini e movimenti con la versione originale.

Appigli: prima di caricare la pagina, `window.NOGFX = 1` salta la grafica e `window.NOLOOP = 1` ferma il ciclo. Poi `ferry.tick(ms)` avanza di un fotogramma, `ferry.start('id')` apre un livello, `ferry.warp(x, y)`, `ferry.press('jump')`, `ferry.S`, `ferry.state`.
