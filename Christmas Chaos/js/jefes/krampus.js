'use strict';

// Krampus · patrones, remate y variante de medianoche.
const krampus = {
  patterns: [
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'orb', false, false, true);
      lane(1.97, 'orb', true, true);
      duration = 4.25;
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      game.push = 128;
      later(2.8, () => game.push = 0);
      track(0, 'gift');
      track(.6, 'gift');
      snipe(1.28, 'orb', more ? 3 : 1);
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'horn', false, false, true);
      lane(1.48, 'horn', false, true);
      duration = 4.1;
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      game.dark = 2.7;
      snipe(0, 'orb', 3);
      snipe(1.1, 'orb', 3);
      if (more) lane(2, 'orb', false, false, last);
      duration = 4.35;
      return duration;
    },
  ],
  finale(b, g) {
    // Una oleada desde cada lateral y un remate dirigido.
    lane(0, 'orb', false, true);
    lane(1.84, 'orb', false, false, true);
    snipe(3.55, 'orb', 3);
    b.attackTimer = 6 * g.d.delay;

  },
  title: 'La estrella rota',
  tip: 'Busca la grieta entre los fragmentos.',
  signature(b) {
    for (let wave = 0; wave < 2; wave++) {
      const centre = wave ? 548 : 320;
      for (let k = 0; k < 9; k++) {
        const x = 36 + k * 99;
        if (Math.abs(x-centre) > 105) column(.46 + wave*1.72 + Math.abs(x-centre)/1300, x, 'shard');
      }
    }
    return 4.8;
  },
  midnight(b) {
    game.dark = 1.55;
    lane(0, 'orb', false, false, true);
    snipe(1.47, 'horn', 3);
    if (b.secret) lane(2.98, 'orb', true, true);
  }
};
