'use strict';
/* Testi e mappa. Unità dei livelli = pixel virtuali, schermo alto 720. Salto: circa 160 in alto, 280 in lungo. */
let VERSES = [
  'Ho le scarpe slacciate e la coda nel vento', 'cado a ritmo di basso, ma cado contento',
  'Mamma, papà, vi cerco in ogni canzone', 'con la fame, la luna e un walkman arancione',
  'Questa strada è una molla e rimbalza nel cuore', 'se mi perdo mi trovo seguendo il rumore'];

let LEVEL = null; // il livello aperto: lo sceglie use() in game.js, i dati sono in levels.js

const TALK = {
  intro: [['Ferry', 'Mamma? Papà? ...Niente. Tre giorni che la cucina non canta più.'], ['Ferry', 'Da quando sono spariti, in città non si sente una nota. Vado a cercarli. Appena mi allaccio le scarpe. No, vado e basta.']],
  book: [['Ferry', 'Il mio taccuino! Dentro c\'è un verso solo: "Ho le scarpe slacciate e la coda nel vento".'], ['Ferry', 'Papà diceva che una canzone finita apre qualsiasi porta. Io non ne ho mai finita una.']],
  walk: [['Ferry', 'Il walkman della mamma! C\'è ancora dentro un nastro. Sull\'etichetta c\'è scritto: "Lato A, Funk".'], ['Ferry', 'Magari... premo play?']],
  after: [['Ferry', 'EHI! La strada! I miei pantaloni! I MIEI CAPELLI!']],
  zia1: [['Zia Vinile', 'Benvenuto a Groovopoli, ricciolone. Qui il mondo gira perché gira la musica.'], ['Zia Vinile', 'Quei tappi arancioni lavorano per il Silenzio. Dagli uno slap di basso: a tempo col battito fa il doppio, e ti si gonfia il groove. E l\'afro.'], ['Zia Vinile', 'Se il vuoto è largo, tieni premuto il salto: la coda fa da ombrello.']],
  zia2: [['Zia Vinile', 'Muro alto, eh? Certe cose esistono solo nella musica. Altre, solo quando la spegni.'], ['Zia Vinile', 'Le sagome tratteggiate sono dell\'altro mondo. Usa il walkman, anche a mezz\'aria.']],
  zia3: [['Zia Vinile', 'Due volpi? Le ho viste, sì. Cantavano. Il Gran Tappo le ha fatte portare via, dentro un nastro.'], ['Zia Vinile', 'È là davanti. Lì la musica non arriva: suoni solo tu, quando colpisci. E quando fa "shhh" diventa di gomma: aspetta.']],
  boss: [['Il Gran Tappo', 'Chi osa fare rumore nella mia piazza? Una volpe. Con dei pantaloni ridicoli.'], ['Ferry', 'Sono a zampa! E rivoglio i miei genitori!']],
  won: [['Il Gran Tappo', 'Noooo! Mi hai... stappaaatooo!'], ['Ferry', 'Ha perso una pagina! E dietro c\'è una porta a forma di giradischi. Serve una canzone finita.'], ['Ferry', 'Va bene, taccuino. Tocca a noi.']],
  end: [['Una voce dal nastro', '...Ferry? Sei tu? Che bella rima, amore.'], ['Ferry', 'MAMMA!'], ['Una voce dal nastro', 'Siamo dentro la cassetta, ma il nastro si è spezzato in tanti generi. Segui la musica, volpino. Papà ti saluta. Sta stonando.'], ['Ferry', 'Vi trovo. Una canzone alla volta.']],
};

const WORLDS = [
  ['funk', 'Funk', 'Groovopoli', 'Tutto rimbalza a tempo. Il walkman accende e spegne la città, il groove gonfia l\'afro.', '#ff7a1a', '#2b0b3f'],
  ['dub', 'Dub', 'Baia Bassa', 'Gravità lenta e echi: ogni salto di Ferry lascia una copia che lo ripete dopo due battiti e resta lì a fare da gradino.', '#0f7a55', '#fff1cf'],
  ['punk', 'Punk', 'Strappo City', 'Un mondo di carta a 180 battiti. Si strappano muri, pavimenti e, per sbaglio, i pantaloni.', '#f7ef3a', '#16060c'],
  ['jazz', 'Jazz', 'Notte Storta', 'Le strade improvvisano: il livello cambia forma ogni volta che Ferry azzarda una nota.', '#2c49a8', '#fff1cf'],
  ['techno', 'Techno', 'Fabbrica 4/4', 'Il mondo è un loop di quattro battute. Quello che registri nel primo giro ti aiuta nel secondo.', '#0a5f6c', '#e9f6f6'],
  ['opera', 'Opera', 'Gran Loggione', 'Teatri infiniti e velluto. Si tiene l\'acuto per rompere i vetri e commuovere i nemici.', '#8c1428', '#fff1cf'],
  ['rap', 'Rap', 'Palazzi Parlanti', 'Dischi giganti girano fra i tetti. Ogni slap è uno scratch: il disco fa un quarto di giro e ti porta dall\'altra parte.', '#c8402e', '#fff1cf'],
];
