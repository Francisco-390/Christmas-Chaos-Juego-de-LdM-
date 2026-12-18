let seed = 3514;
Math.random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;

function step(n) {
  for (let i = 0; i < n && screen === "play"; i++) {
    update(1 / 120);
    pressed.clear();
  }
}
let report = [],
  fail = [];
for (let dif of ['easy', 'normal', 'hard']) {
  $('difficulty').value = dif;
  for (let i = 0; i < 5; i++) for (let phase = 1; phase <= (dif === 'hard' ? 4 : 3); phase++) for (let n of phase === 4 ? [5] : [0, 1, 2, 3, 6, ...(phase === 3 ? [4] : []), ...(dif === 'hard' ? [5] : [])]) {
    let ok = false;
    for (let trial = 0; trial < 260 && !ok; trial++) {
      start(i);
      game.intro = 0;
      let b = game.boss;
      b.hp = b.max * [0, .92, .6, .27, .15][phase];
      b.phase = phase;
      b.secret = phase === 4;
      b.attackTimer = 100;
      b.pattern = n;
      b.sequence = 1;
      if (n === 4) finale(b);else if (n === 5) nightmare(b);else {
        perform(n);
        attack(b);
      }
      b.attackTimer = 100;
      let dir = 0;
      for (let k = 0; k < 110 && !game.hits; k++) {
        const p = game.p;
        let danger = game.hazards.find(h => h.vx && (p.x - h.x) / h.vx > -.08 && (p.x - h.x) / h.vx < .34 && h.y > 475);
        keys.clear();
        if (danger && (danger.kind==='hat' || danger.y === 534)) keys.add('KeyS');else if (danger) pressed.add('Space');
        if (trial && k % 4 === 0) dir = Math.floor(Math.random() * 3) - 1;
        if (dir) keys.add(dir === 1 ? 'KeyD' : 'KeyA');
        if (trial > 40 && Math.random() < .14) pressed.add('Space');
        if (n === 4 && (i === 0 || i === 3)) {
          const target = (i ? [674, 422, 170] : [299, 551, 299])[Math.min(2, Math.max(0, Math.floor((k * .1 - .42) / (i ? 1.25 : 1.35))))];
          keys.clear();
          if (Math.abs(target - p.x) > 19) keys.add(target > p.x ? 'KeyD' : 'KeyA');
        }
        step(12);
        if (trial === 0 && k % 6 === 0) draw();
        if (!game.events.length && !game.hazards.length) break;
      }
      ok = !game.hits && !game.events.length && !game.hazards.length;
      if (ok) report.push([dif, i, phase, n, trial]);
    }
    if (!ok) fail.push([dif, i, phase, n]);
  }
}
console.log('Rutas limpias', report.length, 'Fallos', JSON.stringify(fail));
if (fail.length || report.length !== 260) throw Error('Falta una ruta');

