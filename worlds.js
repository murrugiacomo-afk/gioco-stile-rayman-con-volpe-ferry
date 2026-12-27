'use strict';
/* I mondi, nell'ordine della mappa. Un mondo senza livelli registrati appare come "In arrivo".
   Ai versi si può solo aggiungere in fondo: i salvataggi ne ricordano la posizione. */
Levels.addWorld({
  id: 'funk', name: 'Funk', place: 'Groovopoli', color: '#ff7a1a', ink: '#2b0b3f',
  about: 'Tutto rimbalza a tempo. Il walkman accende e spegne la città, il groove gonfia l\'afro.',
  bookVerse: 0,
  verses: [
    'Ho le scarpe slacciate e la coda nel vento',
    'cado a ritmo di basso, ma cado contento',
    'Mamma, papà, vi cerco in ogni canzone',
    'con la fame, la luna e un walkman arancione',
    'Questa strada è una molla e rimbalza nel cuore',
    'se mi perdo mi trovo seguendo il rumore',
  ],
});
Levels.addWorld({
  id: 'dub', name: 'Dub', place: 'Baia Bassa', color: '#0f7a55', ink: '#fff1cf',
  about: 'Gravità lenta e echi: ogni salto di Ferry lascia una copia che lo ripete dopo due battute.',
});
Levels.addWorld({
  id: 'punk', name: 'Punk', place: 'Strappo City', color: '#f7ef3a', ink: '#16060c',
  about: 'Un mondo di carta a 180 battiti. Si strappano muri, pavimenti e, per sbaglio, i pantaloni.',
});
Levels.addWorld({
  id: 'jazz', name: 'Jazz', place: 'Notte Storta', color: '#2c49a8', ink: '#fff1cf',
  about: 'Le strade improvvisano: il livello cambia forma ogni volta che Ferry azzarda una nota.',
});
Levels.addWorld({
  id: 'techno', name: 'Techno', place: 'Fabbrica 4/4', color: '#0a5f6c', ink: '#e9f6f6',
  about: 'Il mondo è un loop di quattro battute. Quello che registri nel primo giro ti aiuta nel secondo.',
});
Levels.addWorld({
  id: 'opera', name: 'Opera', place: 'Gran Loggione', color: '#8c1428', ink: '#fff1cf',
  about: 'Teatri infiniti e velluto. Si tiene l\'acuto per rompere i vetri e commuovere i nemici.',
});
