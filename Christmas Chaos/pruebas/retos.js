function step(n) {
  for (let j = 0; j < n && screen === 'play'; j++) {
    update(1 / 120);
    pressed.clear();
  }
}

function press(k) {
  pressed.add(k);
  step(1);
}
$('difficulty').value = 'easy';
side('tutorial');
step(180);
keys.add('KeyD');
step(36);
keys.clear();
press('Space');
press('KeyK');
press('KeyJ');
step(120);
press('Space');
step(29);
press('Space');
press('KeyL');
step(180);
draw();
if (!game.won) throw Error('tutorial');
console.log('tutorial', game.step, game.won, game.parries, screen);
side('path');
step(180);
for (let t = 0; t < 2200 && screen === 'play'; t++) {
  let g = game,
    p = g.p,
    target = g.logs[g.at + 1];
  if (!target) break;
  keys.clear();
  keys.add('KeyJ');
  keys.add('KeyU');
  if (g.grounded && t % 146 === 0) pressed.add('Space');
  if ((!g.grounded || pressed.has('Space')) && p.x + g.scroll < target.x) keys.add('KeyD');
  step(1);
  if (t % 50 === 0) draw();
}
step(200);
console.log('path', game.far, game.hits, game.won, screen, game.imps.map(i => i.hp));
if (!game.won) throw Error('puentes');
for (let dif of ['easy', 'normal', 'hard']) {
  for (let trial = 1; trial <= 30; trial++) {
    $('difficulty').value = dif;
    side('flight');
    step(180);
    keys.add('KeyJ');
    press('KeyI');
    for (let i = 0; i < 5000 && screen === 'play'; i++) {
      let g = game,
        p = g.p;
      keys.delete('KeyS');
      keys.delete('KeyW');
      if (p.x < 710) keys.add('KeyD');else keys.delete('KeyD');
      if (g.marks.length && g.marks[0].ty !== g.from) {
        g.from = g.marks[0].ty;
        g.goal = p.y > 385 ? 220 + trial : 570 - trial;
      }
      if (p.y < g.goal - 3) keys.add('KeyS');else if (p.y > g.goal + 3) keys.add('KeyW');
      if (p.charge >= 100) pressed.add('KeyL');
      step(1);
      if (i % 50 === 0) draw();
    }
    if (!game.won && trial === 30) throw Error('vuelo ' + dif);
    if (!game.won && trial < 30) continue;
    console.log('flight', trial, dif, game.won, game.boss.hp, game.hits, screen);
    break;
  }
}

