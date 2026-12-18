'use strict';

// Álbum de logros y equipo compartido entre partidas.
const badges = readStorage('chaosAlbum', []);
const rewards = {
  parry: 'Manos de azúcar',
  perfect: 'Sin una sola miga',
  path: 'Puentes de hielo',
  flight: 'As del trineo',
  tutorial: 'Aprendiz',
  night: 'Medianoche',
  mini: 'Maestro de canela'
};
levels.forEach((l, i) => rewards[i] = 'Victoria · ' + l.boss);

function earn(id) {
  if (!badges.includes(id)) {
    badges.push(id);
    writeStorage('chaosAlbum', badges);
  }
}

function equipment() {
  return ['Menta', ...(unlocked ? ['Canela'] : []), ...(badges.includes('path') || profile.owned.includes('comet') ? ['Cometa'] : [])];
}
$('album').onclick = () => {
  $('badges').replaceChildren();
  for (const [k, v] of Object.entries(rewards)) {
    let ok = badges.includes(k),
      e = el(ok ? 'earned' : 'locked', $('badges'));
    const pin = el('',e,'img');
    pin.src = 'assets/' + (ok ? levels[k]?.sprite || ({mini:'p17',flight:'sleigh',path:'imp',perfect:'reloj4',parry:'pink',night:'p24',tutorial:'ginger'})[k] || 'p8' : 'cage') + '.webp';
    pin.alt = '';
    el('',e,'span').textContent = v;
  }
  show('collection');
};
// El mapa es una sección de HTML. Las posiciones se expresan en porcentajes.
let destination = 0;

function walk(i) {
  const from = destination;
  destination = (i + 5) % 5;
  let target = $('choices').children[destination],
    g = $('walker');
  g.style.left = target.style.left;
  g.style.top = target.style.top;
  g.style.setProperty('--direction',destination < from ? -1 : 1);
  g.className = 'ginger run';
  for (let node of $('choices').children) node.classList.toggle('chosen', node === target);
  say('route', levels[destination].name + ' · ' + signatures[destination].tip);
  say('duel', 'Jugar · ' + levels[destination].boss);
  clearTimeout(walk.timer);
  walk.timer = setTimeout(() => {g.className = 'ginger idle';g.style.setProperty('--direction',1)}, 550);
}
for (let [i, [x, y]] of [[12, 64], [30, 40], [49, 62], [68, 37], [87, 58]].entries()) {
  let node = $('choices').children[i];
  node.style.left = x + '%';
  node.style.top = y + '%';
  node.onclick = () => {
    fx('click');
    walk(i);
  };
}
$('duel').onclick = () => start(destination);
walk(0);
window.addEventListener('keydown', e => {
  if (screen !== 'select' || $('choices').hidden || document.activeElement?.tagName === 'SELECT') return;
  if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
    e.preventDefault();
    walk(destination + (e.code === 'ArrowRight' ? 1 : -1));
  }
  if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') start(destination);
});
const extraNames = {
  tutorial: 'Escuela de azúcar',
  path: 'Los puentes de hielo',
  flight: 'Duelo sobre las nubes'
};
for (let mode of Object.keys(extraNames)) $(mode).onclick = () => side(mode);

function side(mode) {
  start(mode === 'tutorial' ? 0 : 1);
  let g = game,
    p = g.p,
    b = g.boss;
  g.mode = mode;
  g.charm = '';
  g.d = difficulties[g.dif];
  p.hp = p.maxhp = g.d.health;
  g.title = extraNames[mode];
  g.intro = 1.35;
  g.step = 0;
  g.scroll = 0;
  if (mode === 'tutorial') {
    g.d = difficulties.easy;
    p.hp = p.maxhp = g.d.health;
  }
  if (mode === 'flight') {
    p.y = 420;
    b.y = 340;
    b.hp = b.max = 215;
  }
  if (mode === 'path') {
    g.logs = [565, 492, 410, 510, 427, 340, 442, 360, 485, 409, 330, 450].map((y, i) => ({
      x: 135 + i * 221,
      y
    }));
    g.imps = [2, 4, 6, 8, 10].map(i => ({
      x: g.logs[i].x,
      y: g.logs[i].y - 52,
      hp: 3
    }));
    p.x = 135;
    p.y = g.logs[0].y;
    g.grounded = true;
    g.at = 0;
    g.far = 0;
  }
  resetView();
}

function replay() {
  if (game.event) return launch(game.event, game.event === 'rush' ? 0 : level);
  if (game.mini) return beginMini();
  if (game.mode) return side(game.mode);
  start(level, campaign, game.chapterCarry);
  game.intro = .36;
}

function practice(g, p) {
  const text = ['Camina con A o D hasta la derecha', 'Salta con Espacio', 'Pulsa K para impulsarte', 'Mantén J para disparar', 'Salta y vuelve a pulsar salto junto al caramelo rosa', 'Pulsa L para lanzar tu especial'];
  if (g.step === 4 && g.bells.length && Math.abs(g.bells[0].x-p.x)>230) g.bells[0].x=p.x;
  if (g.step === 4 && !p.dash && !g.bells.length) g.bells.push({
    x: p.x,
    y: GROUND - 152,
    life: 1000
  });
  if ([p.x > 310, p.vy < 0, p.dash > 0, g.fired > 0, g.parries > 0, g.wave > 0][g.step]) {
    g.step++;
    fx('bell');
    if (g.step === 5) p.charge = 100;
  }
  g.tip = text[g.step];
  if (g.step === 6) clearSide(g);
}

function clearSide(g) {
  g.won = true;
  g.over = 1.25;
  g.hazards = [];
  g.events = [];
  g.boss.dead = true;
  fx('win');
}
// Troncos de una sola dirección. Se aterriza al cruzar el borde superior.

function platform(dt, g, p, move) {
  let x = p.x + g.scroll,
    y0 = p.y;
  x = clamp(x + p.vx * dt, 46, g.logs.at(-1).x + 20);
  g.scroll = clamp(x - 410, 0, g.logs.at(-1).x - 920);
  p.x = x - g.scroll;
  p.vy += 1750 * dt;
  p.y += p.vy * dt;
  g.grounded = false;
  for (let [i, a] of g.logs.entries()) {
    if (Math.abs(x - a.x) < 84 && p.vy >= 0 && y0 <= a.y && p.y >= a.y) {
      if (p.vy > 250) {
        poseFor(p, 'land', .14);
        burst(p.x, a.y, '#ffe9bd', 8);
      }
      p.y = a.y;
      p.vy = 0;
      g.grounded = true;
      g.at = i;
      g.far = Math.max(g.far, i);
      break;
    }
  }
  if (p.y > 728) {
    hurt();
    let safe = g.logs[g.at];
    p.x = safe.x - g.scroll;
    p.y = safe.y;
    p.vy = 0;
    p.dash = 0;
    g.grounded = true;
  }
  for (let a of g.imps) {
    a.y = g.logs[Math.round((a.x - 135) / 221)].y - 57 + Math.sin(g.elapsed * 4 + a.x) * 15;
    if (a.hp && Math.abs(x - a.x) < 40 && Math.abs(p.y - 40 - a.y) < 49) hurt();
  }
  g.tip = g.elapsed < 4 ? 'Cruza los troncos y dispara a los duendes' : '';
  if (g.at === g.logs.length - 1 && !g.over) clearSide(g);
}

function fly(dt, g, p, b) {
  p.y = clamp(p.y + 340 * dt * (Number(down('ArrowDown', 'KeyS')) - Number(down('ArrowUp', 'KeyW', 'Space'))), 195, 589);
  p.face = 1;
  p.aim = 0;
  p.vy = 0;
  p.duck = false;
  b.y = 364 + Math.sin(g.elapsed * 1.35) * 143;
  b.phase = b.hp > b.max * .5 ? 1 : 2;
  if ((b.attackTimer -= dt) <= 0) {
    let x = 961,
      y = b.y,
      tx = p.x,
      ty = p.y - 40;
    cue(.66, {
      aim: true,
      tx,
      ty
    }, () => {
      for (let j = -b.phase; j <= b.phase; j++) {
        let a = Math.atan2(ty - y, tx - x) + j * .26;
        let h = spawn(x, y, Math.cos(a) * 375 * g.d.speed, Math.sin(a) * 375 * g.d.speed, 18, 'coal');
        h.art = 23;
      }
    });
    b.attackTimer = (b.phase === 1 ? 2.45 : 1.9) * g.d.delay;
  }
  g.tip = g.elapsed < 4 ? 'Sube y baja con ↑ y ↓  ·  Dispara con J' : '';
}

function parry(g, p) {
  for (let a of g.bells) {
    if (a.life > 0 && Math.hypot(a.x - p.x, a.y - p.y + 44) < 83) {
      a.life = 0;
      p.vy = -525;
      poseFor(p,'parry',.33);
      p.buffer = 0;
      p.charge = Math.min(100, p.charge + 47);
      g.toast = '¡Rebote!  +47 de energía';
      g.toastTime = .65;
      tone(880,.2,sfxVol*.12,'sine',1320);
      g.parries = (g.parries || 0) + 1;
      g.score += Math.round(150 * g.d.mult);
      earn('parry');
      fx('bell');
      gStop(.06);
      burst(p.x, p.y - 55, '#ff93cb', 45);
      return;
    }
  }
}

function bonusResults(g, won) {
  let b = g.boss;
  let progress = g.mode === 'path' ? g.far / 11 : g.mode === 'tutorial' ? g.step / 6 : 1 - b.hp / b.max;
  if (!g.mode && g.dif === 'hard') progress = b.secret ? .8 + progress * .2 : progress * .8;
  $('distance').hidden = won;
  $('distance').value = progress;
  if (won && g.event !== 'secret') {
    earn(g.mode || String(level));
    if (!g.hits && !g.mode) earn('perfect');
    if (b.secret) earn('night');
  }
  if (g.mode) {
    say('resultTitle', won ? '¡Reto superado!' : '¡Vaya, migas!');
    say('resultText', won ? {
      tutorial: 'Ya puedes enfrentarte a los guardianes.',
      path: 'Arma desbloqueada · Cometa. Pulsa I para elegirla.',
      flight: 'Especial desbloqueado · Aurora. Pulsa O para equiparlo.'
    }[g.mode] : g.title + ' · ' + Math.round(progress * 100) + ' % completado');
  } else if (!won) say('resultText', Math.round(progress * 100) + ' % del duelo completado. ' + ['Salta la cabeza también al volver.', 'Aléjate del adorno antes de que explote.', 'Salta al pelotón de un solo impulso.', 'Busca el hueco entre las cajas.', 'Muévete en contra de la corriente del saco.'][level]);
}


$('endFilm').onclick = () => show('result');
