let seed = 150;
Math.random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;

function step(n) {
  for (let i = 0; i < n && screen === "play"; i++) {
    update(1 / 120);
    pressed.clear();
  }
}
unlocked = true;
earn('flight');
for (let dif of ['easy', 'normal', 'hard']) {
  $('difficulty').value = dif;
  for (let i = 0; i < 5; i++) {
    let won = false;
    for (let trial = 0; trial < 64 && !won; trial++) {
      start(i);
      playAct(i,dif,trial);
      won = game.won;
    }
    if (!won) throw Error('Sin victoria en ' + dif + ' ' + i);
    console.log(dif, i, won, game.boss.phase, Math.round(game.elapsed), game.hits);
  }
}


function playAct(i,dif,trial) {
  keys.add('KeyJ');
  keys.add('KeyU');
  step(220);
  pressed.add('KeyI');
  pressed.add('KeyO');
  for (let k = 0; k < 900 && level===i && screen === 'play'; k++) {
    let g = game,
      p = g.p,
      b = g.boss;
    keys.delete('KeyA');
    keys.delete('KeyS');
    keys.delete('KeyD');
    let target = 684 + trial % 22 * 5;
    if (g.marks.some(m => !m.lane && !m.aim && Math.abs(m.x - p.x) < 60)) target = 500;
    if (i === 3 && [3,5].includes(b.pattern)) {
      const period = b.pattern === 5 ? 2.65 : 1.17;
      const elapsed = g.elapsed - g.called;
      if (elapsed < 4.12 && elapsed % period >= .9 + .04*(trial%8) && elapsed % period < 1 + .04*(trial%8)) pressed.add('Space');
    }
    if (i === 3 && b.pattern === 0 && g.elapsed < 2.8) target = 220;
    if (i === 3 && b.pattern === 1) target = 747 + trial % 6 * 8;
    if (i === 3 && b.pattern === 2) target = 730 + trial % 8 * 9;
    if (i === 3 && b.pattern === 4) target = [674, 422, 170][Math.min(2, Math.max(0, Math.floor((g.elapsed - g.called - .42) / 1.25)))];
    if (i === 4 && b.pattern === 6) target = g.elapsed - g.called < 2.12 ? 320 : 548;
    if (g.marks.some(m => m.aim) && g.marks.some(m => m.t < .15)) pressed.add('Space');
    let h = g.hazards.find(h => h.vx && (p.x - h.x) / h.vx > -.08 && (p.x - h.x) / h.vx < .34 && h.y > 450);
    if (h?.kind==='hat' || h?.y === 534) keys.add('KeyS');else if (h) pressed.add('Space');
    if (Math.abs(target - p.x) > 18) keys.add(target > p.x ? 'KeyD' : 'KeyA');
    if (p.charge >= 100 && !p.inv && (i !== 4 || dif !== 'hard' || [1,3,5].includes(b.pattern) && g.elapsed > 10 + trial%9)) pressed.add('KeyL');
    step(9);
  }
}

// Ruta completa con los corazones que quedan al cambiar de acto.
$('arcDifficulty').value = 'easy';
let completed = false;
for (let trial = 0; trial < 26 && !completed; trial++) {
  launch('rush');
  for(let i=0; i<5 && screen==='play' && level===i; i++) playAct(i,'easy',trial);
  completed = screen==='result' && level===4 && game.won;
}
if(!completed)throw Error('Cinco seguidos');
console.log('Cinco seguidos · Fácil', game.p.hp, 'vidas', (game.priorTime+game.elapsed).toFixed(1), 's');
