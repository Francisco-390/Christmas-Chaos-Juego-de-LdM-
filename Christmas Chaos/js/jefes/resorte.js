'use strict';

// Resorte · patrones, remate y variante de medianoche.
const resorte = {
  patterns: [
    (b, more, last) => {
      let duration = 3.45;
      snipe(0, 'fist');
      snipe(1, 'fist');
      if (more) snipe(2, 'fist');
      if (last) {
        track(2.45, 'gift');
        duration = 4.55;
      }
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      for (let j = 0; j < 3; j++) {
        let hole = (b.sequence + j) % 3;
        for (let k = 0; k < 3; k++) if (k !== hole) column(j * 1.25, 145 + 245 * k, 'box');
      }
      duration = 4.4;
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      for (let j = 0; j < 6; j++) column(j * .19, more ? 804 - j * 150 : 50 + j * 150, 'gift');
      if (last) track(1.55, 'gift');
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      bounce(0, 'ball');
      bounce(1.17, 'ball');
      if (more) bounce(2.34, 'ball');
      return duration;
    },
  ],
  finale(b, g) {
    for (let j = 0; j < 3; j++) {
      let gap = [5, 3, 1][j];
      for (let k = 0; k < 7; k++) if (k !== gap) column(j * 1.25, 44 + 126 * k, 'gift');
    }
  },
  title: 'Correo de vuelta',
  tip: 'Dispara al regalo rosa para devolverlo.',
  signature(b) {
    for (let i = 0; i < 3; i++) later(i * 1.16, () => {
      cue(.72, {lane:true, y:GROUND-31, dir:-1}, () =>
        spawn(950, GROUND-31, -355*game.d.speed, 0, 27, 'returnable', {art:17}));
    });
    return 5;
  },
  midnight(b) {
    bounce(0, 'ball');
    for (const x of [104, 330, 556, 790]) column(1.32, x, 'gift');
    bounce(2.65, 'ball');
    if (b.secret) track(3, 'gift');
  }
};
