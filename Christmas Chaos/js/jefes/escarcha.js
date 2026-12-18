'use strict';

// Escarcha · patrones, remate y variante de medianoche.
const escarcha = {
  patterns: [
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'snow');
      duration = 5.45;
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'hat', true);
      duration = 5.2;
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      game.puddle = {x:game.p.x};
      later(.83, () => { game.puddle = null; });
      track(0, 'ice');
      track(.83, 'ice');
      if (more) track(1.7, 'ice');
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      game.push = -92;
      later(2.6, () => game.push = 0);
      lane(.15, 'gust');
      if (more) lane(1.4, 'gust', true);
      duration = 4;
      return duration;
    },
  ],
  finale(b, g) {
    // Dos avalanchas que dejan libre un pasillo distinto.
    for (let j = 0; j < 3; j++) {
      let gap = [2, 4, 2][j];
      for (let k = 0; k < 7; k++) if (k !== gap) column(j * 1.35, 47 + k * 126, 'ice');
    }
  },
  title: 'Pista de cristal',
  tip: 'En el hielo, frena antes de girar.',
  signature(b) {
    game.ice = 4;
    lane(.28, 'skate');
    lane(1.7, 'skate', true, true);
    later(2.5, () => { game.ice = 0; });
    return 4.1;
  },
  midnight(b) {
    game.ice = 4;
    track(0, 'ice');
    lane(.8, 'snow');
    if (b.secret) track(2.85, 'ice');
  }
};
