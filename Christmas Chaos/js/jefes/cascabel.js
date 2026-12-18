'use strict';

// Cascabel · patrones, remate y variante de medianoche.
const cascabel = {
  patterns: [
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'train', false, false, true);
      lane(1.36, 'gear', true);
      if (last) {
        track(2.45, 'gift');
        duration = 4.55;
      }
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      bounce(0, 'nut');
      if (more) bounce(1.5, 'nut');
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'army', false, false, true);
      lane(1.22, 'army', false, false, true);
      if (last) lane(2.44, 'army');
      duration = 4;
      return duration;
    },
    (b, more, last) => {
      let duration = 3.45;
      lane(0, 'gear', true, true);
      lane(1.52, 'train', false, true, more);
      return duration;
    },
  ],
  finale(b, g) {
    lane(0, 'train', false, false, true);
    lane(1.15, 'gear', true);
    lane(2.42, 'train', false, false, true);
  },
  title: 'A contratiempo',
  tip: 'Dos golpes bajos y uno alto.',
  signature(b) {
    // El reloj de combate rige el ritmo aunque el audio esté silenciado.
    const pulse = 1.48 / game.d.speed;
    game.pulse = pulse;
    for (let i = 0; i < 3; i++) {
      later(i * pulse, () => tone(i === 2 ? 880 : 440, .15, sfxVol * .18, 'triangle'));
      lane(i * pulse, i === 2 ? 'gear' : 'army', i === 2);
    }
    return 5.2;
  },
  midnight(b) {
    lane(0, 'army', false, true, true);
    lane(1.46, 'gear', true, true);
    lane(2.92, 'train', false, true, b.secret);
  }
};
