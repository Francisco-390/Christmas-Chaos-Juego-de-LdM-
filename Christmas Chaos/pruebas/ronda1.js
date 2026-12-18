function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function tick(n = 1) {
  for (let k = 0; k < n; k++) {
    update(1 / 120);
    pressed.clear();
  }
}
$('continue').onclick();
check(level === 2 && game.dif === 'normal' && game.p.hp === 3, 'Campaña antigua');
const scores = readStorage('chaosScores4', []);
check(scores.map(r => r.difficulty).join() === 'legacy,easy,normal' &&
  scores.every(r => r.score === 350), 'Récords antiguos');
const intervals = [];
for (const [dif, lives] of [['easy', 5], ['normal', 3], ['hard', 2]]) {
  $('difficulty').value = dif;
  start(0, true);
  $('continue').onclick();
  game.intro = 0;
  draw();
  check(game.p.hp === lives && game.dif === dif &&
    $('health').textContent.split('♥').length === lives + 1, 'Vidas y guardado ' + dif);
  game.p.inv = 20; // Cronometrar sin retirar proyectiles por daño.
  while (game.boss.sequence < 1 && game.elapsed < 2) tick();
  const t = game.elapsed;
  while (game.boss.sequence < 2 && game.elapsed < 10) tick();
  check(game.boss.sequence === 2, 'Secuencia incompleta');
  intervals.push(game.elapsed - t);
  beginMini();
  check(game.d === difficulties.normal && game.dif === 'normal' && game.p.hp === 3, 'Fábrica');
}
console.log('Intervalos del Barón en segundos', intervals.map(n => n.toFixed(2)));
check(intervals[0] > intervals[1] && intervals[1] > intervals[2], 'Ritmo');
start(0);
game.intro = 0;
game.boss.attackTimer = 15;
keys.add('KeyS');
tick();
check(state(game.p, game) === 'kneel', 'Bajar');
tick(22);
check(state(game.p, game) === 'crouch', 'Postura baja');
keys.add('KeyJ');
tick();
check(state(game.p, game) === 'lowshot', 'Disparo bajo');
keys.add('KeyD');
tick();
check(state(game.p, game) === 'crawl' && game.p.vx === 145, 'Paso bajo con disparo');
keys.clear();
tick();
check(state(game.p, game) === 'rise', 'Levantarse');
check(stillDangerous({x: -5, vx: -1, r: 12, kind: 'hat'}), 'Retorno del sombrero');
console.log('OK Ronda 1');
