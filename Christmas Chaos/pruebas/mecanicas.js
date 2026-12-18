function step(n) {
  for (let i = 0; i < n && screen === "play"; i++) {
    update(1 / 120);
    pressed.clear();
  }
}

function assert(value, message) {
  if (!value) throw Error(message);
  console.log('OK', message);
}
$('difficulty').value = 'easy';
start(0);
game.intro = 0;
pressed.add('KeyK');
spawn(282, 564, 0, 0, 15, 'snow');
step(10);
assert(game.p.dash > 0 && game.p.hp === 2, 'El dash permite recibir daño');
togglePause();
const before = game.elapsed;
frame(20);
assert(game.elapsed === before, 'Pausa');
togglePause();
unlocked = true;
let hp = [220, 750].map(x => {
  start(0);
  game.intro = 0;
  game.p.x = x;
  pressed.add('KeyI');
  keys.add('KeyJ');
  step(54);
  return game.boss.hp;
});
assert(hp[0] === 380 && hp[1] < 365, 'Alcance de Canela');
start(1, true);
game.won = true;
finish(true);
assert(readStorage('chaosCampaign4', null).i === 2, 'Avance entre actos');
start(4, true);
game.won = true;
finish(true);
assert(screen === 'epilogue', 'Epílogo');
$('endFilm').onclick();
assert(screen === 'result', 'Notas finales');
beginMini();
keys.add('KeyJ');
for (let j = 0; j < 4400 && screen === 'play'; j++) {
  let p = game.p;
  let h = game.hazards.find(a => a.x > p.x - 55 && a.x < p.x + Math.abs(a.vx) * .33);
  keys.delete('KeyS');
  if (h?.kind === 'gear') keys.add('KeyS');else if (h?.kind === 'train' && h.x > p.x) pressed.add('Space');else if (game.locks.some(a => a.hp && a.y < 450 && a.x > p.x + 155) && !game.hazards.some(a => a.x > p.x && a.x < p.x + 380)) pressed.add('Space');
  step(1);
}
console.log('mini', game.stars, game.p.hp, game.won, screen);
if (!game.won || !unlocked) throw Error('minijuego');


// El fogonazo no debe reiniciar el ciclo de los pies.
start(0);
game.intro = 0;
game.boss.attackTimer = 30;
keys.add('KeyD');
step(20);
draw();
assert($('pose').className === 'ginger run', 'Se inicia el ciclo ilustrado');
keys.add('KeyJ');
step(1);
draw();
assert($('player').className.includes('firing') && $('pose').className === 'ginger run', 'Disparo independiente de la zancada');
keys.delete('KeyJ');
step(23);
draw();
assert(!$('player').className.includes('firing') && $('pose').className === 'ginger run', 'Al soltar J continúa la carrera');
keys.delete('KeyD');
keys.add('KeyA');
step(20);
draw();
assert(game.p.face === -1 && $('pose').className === 'ginger run', 'Carrera hacia la izquierda');
