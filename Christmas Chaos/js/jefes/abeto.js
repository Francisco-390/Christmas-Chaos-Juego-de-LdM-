'use strict';

// Abeto · patrones, remate y variante de medianoche.
const abeto = {
  patterns: [
    (b, more, last) => {
      let duration = 3.45;
      bounce(0, 'bauble');
      if (more) bounce(1.4, 'bauble');
      if (last) {
        track(2.45, 'root');
        duration = 4.55;
      }
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'rope');
      lane(1.18, 'rope');
      if (last) lane(2.36, 'rope');
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      curtain(0, 'root', 105);
      curtain(1.14, 'root', 18);
      if (last) curtain(2.32, 'root', 105);
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'comet');
      duration = 4.35;
      return duration;
    },
  ],
  finale(b, g) {
    // Las raíces persiguen a Ginger y después salen en sentido inverso.
    for (let j = 0; j < 6; j++) column(j * .24, 64 + 140 * j, 'root');
    for (let j = 0; j < 6; j++) column(2.4 + j * .24, 764 - 140 * j, 'root');
  },
  title: 'Balcón de ramas',
  tip: 'Sube al tronco o salta la comba.',
  signature(b) {
    game.branch = {x: clamp(game.p.x, 130, 695), y: GROUND, age: 0};
    lane(.64, 'rope');
    lane(1.98, 'rope', false, true);
    return 4.55;
  },
  midnight(b) {
    for (let k = 0; k < 5; k++) column(k * .33, 75 + k * 170, 'root');
    bounce(2, 'bauble');
    if (b.secret) bounce(3.2, 'bauble');
  }
};
