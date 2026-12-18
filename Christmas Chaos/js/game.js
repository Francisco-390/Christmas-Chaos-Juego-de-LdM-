'use strict';

const $ = id => document.getElementById(id);
const W = 1280,
  H = 720,
  GROUND = 610;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  rnd = (a, b) => a + Math.random() * (b - a);
// Datos de los cinco actos, del pueblo al castillo.
const levels = [{
  name: 'La aldea helada',
  boss: 'Barón Escarcha',
  bg: 'village',
  sprite: 'snowman',
  hp: 380,
  color: '#94dbe8',
  attacks: ["Bolos de nieve", "Chistera de ida y vuelta", "Deshielo", "¡Achís!"]
}, {
  name: 'El lago de cristal',
  boss: 'Don Abeto',
  bg: 'sky',
  sprite: 'pine',
  hp: 420,
  color: '#66edb3',
  attacks: ["Adornos explosivos", "Comba de luces", "Látigos de raíz", "Estrella de vuelta"]
}, {
  name: 'La fábrica rebelde',
  boss: 'General Cascabel',
  bg: 'factory',
  sprite: 'nutcracker',
  hp: 460,
  color: '#f7bf62',
  attacks: ["Mandíbula de acero", "Cascanueces", "Pelotón de plomo", "Locomotora"]
}, {
  name: 'El teatro encantado',
  boss: 'Bufón Resorte',
  bg: 'theatre',
  sprite: 'jack',
  hp: 500,
  color: '#ff8db7',
  attacks: ["Puños de muelle", "Trile", "Regalos trampa", "Malabares"]
}, {
  name: 'La noche eterna',
  boss: 'Krampus',
  bg: 'castle',
  sprite: 'krampus',
  hp: 540,
  color: '#dca6f5',
  attacks: ["Cadenas", "El saco aspira", "Cornamenta", "Apagón"]
}];
const finales = ['Ventisca blanca', 'Raíces en fuga', 'Tren sin frenos', 'El telón de cajas', 'Las puertas del invierno'];
levels.forEach((l, i) => l.attacks.push(finales[i], ['Nieve negra', 'La poda', 'Relevo nocturno', 'Doble fondo', 'El último eslabón'][i]));
const keys = new Set(),
  pressed = new Set();
let screen = 'home',
  active = false,
  paused = false,
  level = 0,
  campaign = false,
  game = null,
  last = 0,
  sceneTime = 0,
  scoreSaved = false,
  finished = false;
const difficulties = {
  easy: {
    health: 3,
    speed: 1,
    delay: 1,
    damage: 1,
    mult: 1
  },
  normal: {
    health: 2,
    speed: 1.22,
    delay: .79,
    damage: .9,
    mult: 1.3
  },
  hard: {
    health: 2,
    speed: 1.35,
    delay: .68,
    damage: .8,
    mult: 1.7
  }
};
// Se conserva el dato antiguo para poder volver a la versión anterior.
const modes = {
  easy: 'Fácil',
  normal: 'Normal',
  hard: 'Pesadilla',
  legacy: 'Tranquila · archivo'
};
const migrate = k => ({
  normal: 'easy',
  hard: 'normal',
  easy: 'easy'
})[k] || 'easy';
if (readStorage('chaosCampaign4', 'pending') === 'pending') {
  const older = readStorage('chaosCampaign2', null);
  writeStorage('chaosCampaign4', older ? {
    ...older,
    dif: migrate(older.dif)
  } : false);
}
if (!readStorage('chaosScores4', null)) writeStorage('chaosScores4', readStorage('chaosScores', []).map(row => ({
  ...row,
  difficulty: row.difficulty === 'easy' ? 'legacy' : migrate(row.difficulty)
})));
let musicVol = .45,
  sfxVol = .7,
  muted = false,
  reduce = false;

function readStorage(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
}

function writeStorage(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
const opts = readStorage('chaosSettings', {});
musicVol = opts.music ?? .45;
sfxVol = opts.sfx ?? .7;
reduce = !!opts.reduce;
muted = !!opts.muted;
$('music').value = musicVol;
$('sfx').value = sfxVol;
$('reduce').checked = reduce;

function settings() {
  writeStorage('chaosSettings', {
    music: musicVol,
    sfx: sfxVol,
    reduce,
    muted
  });
  $('game').classList.toggle('reduced', reduce);
  $('sound').textContent = muted ? '♪̸' : '♫';
}
settings();
let ac,
  musicTimer = 0,
  beat = 0;

function audio() {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch {}
}

function tone(freq, duration, vol, type = 'triangle', end = freq, delay = 0) {
  if (!ac || muted || vol <= 0) return;
  const t = ac.currentTime + delay,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .009);
  g.gain.exponentialRampToValueAtTime(.0001, t + duration);
  o.connect(g);
  g.connect(ac.destination);
  o.start(t);
  o.stop(t + duration + .01);
}

function fx(name) {
  const v = sfxVol * .12;
  switch (name) {
    case 'shot':
      tone(880, .065, v * .27, 'triangle', 320);
      break;
    case 'jump':
      tone(260, .16, v * .6, 'triangle', 680);
      break;
    case 'dash':
      tone(150, .14, v, 'sawtooth', 750);
      break;
    case 'hit':
      tone(170, .25, v, 'square', 55);
      break;
    case 'bell':
      tone(1300, .3, v * .7, 'sine', 900);
      tone(1750, .25, v * .3, 'sine');
      break;
    case 'special':
      tone(180, .5, v, 'sawtooth', 1300);
      break;
    case 'win':
      for (let i = 0; i < 5; i++) tone([262, 330, 392, 523, 659][i], .4, v, 'triangle', [262, 330, 392, 523, 659][i], i * .12);
      break;
    case 'click':
      tone(480, .08, v * .5);
      break;
    case 'warn':
      tone(160, .22, v * .44, 'triangle', 120);
  }
}
// Cinco motivos de dieciséis notas. La fase controla el tempo.

function music(dt) {
  if (!ac || muted || paused) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  const combat = active,
    step = combat ? game.mini ? .166 : .196 - level * .006 - (game.boss.phase - 1) * .012 : .25;
  musicTimer = step * (beat % 2 === 0 ? 1.18 : .82);
  const band = combat ? level : 0;
  const seq = [[0, 7, 10, 9, 7, 3, 5, 7, 0, 3, 7, 12, 10, 7, 5, 3], [7, 10, 11, 14, 12, 9, 5, 2, 4, 7, 11, 9, 5, 4, 2, 0], [0, 0, 7, 7, 8, 7, 3, 2, 0, 12, 12, 10, 8, 7, 5, 3], [12, 8, 5, 1, 7, 4, 0, 7, 11, 14, 12, 7, 6, 3, 2, -1], [0, 1, 3, 7, 6, 3, 1, -2, 0, 7, 6, 12, 8, 6, 3, 1]][band],
    bass = [[131, 131, 156, 175], [147, 196, 165, 220], [110, 147, 165, 110], [123, 165, 185, 139], [98, 104, 87, 123]][band];
  const root = bass[Math.floor(beat / 16) % 4],
    note = seq[beat % 16];
  if (beat % 2 === 0) tone(root * (beat % 4 === 0 ? 1 : 1.5), step * 1.6, musicVol * .055, 'triangle', root * .995);
  tone(root * 2 * Math.pow(2, note / 12), step * .82, musicVol * .035, 'triangle');
  if (beat % 4 === 2) {
    tone(root * 2 * 1.189, .13, musicVol * .019, 'triangle');
    tone(root * 3, .13, musicVol * .018, 'triangle');
  }
  if (combat && beat % 4 === 0) tone(125, .14, musicVol * .092, 'sine', 39);
  if (combat && beat % 8 === 5) tone(root * 3, .16, musicVol * .024, 'square', root * 2.99);
  if (beat % 2) tone(2100, .035, musicVol * .009, 'square', 1200);
  beat++;
}

function show(id) {
  if (id === 'select') {
    $('choices').hidden = false;
    $('campaign').textContent = 'Aventura completa ✦';
  }
  if (id === 'home') refreshHome();
  screen = id;
  document.body.dataset.view = id;
  $('world').classList.toggle('freeze', id === 'paused');
  document.querySelectorAll('.screen').forEach(el => el.hidden = el.id !== id);
  active = id === 'play' || id === 'paused';
  paused = id === 'paused';
  $('pause').hidden = !active;
  $('game').classList.toggle('playing', active);
  $('touch').hidden = id !== 'play' || !matchMedia('(pointer:coarse)').matches;
  if (document.activeElement?.blur) document.activeElement.blur();
  if (id === 'ranking') renderScores();
  if (id === 'home') {
    game = null;
    finished = false;
  }
  keys.clear();
  pressed.clear();
}
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => {
  audio();
  fx('click');
  show(b.dataset.open);
});
$('sound').onclick = () => {
  audio();
  muted = !muted;
  settings();
};
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();else await $('game').requestFullscreen();
  } catch {}
};
$('music').oninput = e => {
  musicVol = +e.target.value;
  settings();
};
$('sfx').oninput = e => {
  sfxVol = +e.target.value;
  settings();
};
$('reduce').onchange = e => {
  reduce = e.target.checked;
  settings();
};
// Entrada común para teclado, pantalla táctil y mando.
const controlCodes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyS', 'KeyJ', 'KeyK', 'KeyL', 'Space', 'ShiftLeft', 'ShiftRight', 'Escape', 'KeyW', 'KeyU', 'KeyI', 'KeyO'];
window.addEventListener('keydown', e => {
  if (screen === 'epilogue' && ['Space','Enter','Escape'].includes(e.code)) {e.preventDefault();show('result');return}
  if (screen === 'story' && ['Space', 'Enter', 'Escape'].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) {
      audio();
      if (e.code === 'Escape') show('home');else advanceStory();
    }
    return;
  }
  if (screen === 'workshop' && e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) beginMini();
    return;
  }
  if (e.code === 'KeyR' && screen === 'result' && !e.repeat && !['INPUT'].includes(document.activeElement.tagName)) {
    $('retry').click();
    return;
  }
  if (['INPUT', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (controlCodes.includes(e.code) && (active || e.code === 'Escape')) e.preventDefault();
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
  if (e.code === 'Escape' && !e.repeat && active) togglePause();
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => {
  keys.clear();
  pressed.clear();
  if (active && !paused) togglePause();
});
document.querySelectorAll('[data-key]').forEach(b => {
  let k = b.dataset.key;
  b.onpointerdown = e => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys.add(k);
    pressed.add(k);
    audio();
  };
  const release = () => keys.delete(k);
  b.onpointerup = release;
  b.onpointercancel = release;
  b.onlostpointercapture = release;
});
let padOld = new Set();

function pollPad() {
  const p = navigator.getGamepads?.()[0];
  let now = new Set();
  if (p) {
    if (p.axes[0] < -.35 || p.buttons[14]?.pressed) now.add('ArrowLeft');
    if (p.axes[0] > .35 || p.buttons[15]?.pressed) now.add('ArrowRight');
    if (p.axes[1] < -.5 || p.buttons[12]?.pressed) now.add('ArrowUp');
    if (p.axes[1] > .5 || p.buttons[13]?.pressed) now.add('ArrowDown');
    for (const [n, k] of [[0, 'Space'], [2, 'KeyJ'], [1, 'KeyK'], [3, 'KeyL'], [5, 'KeyI'], [4, 'KeyO'], [7, 'KeyU']]) if (p.buttons[n]?.pressed) now.add(k);
    if (p.buttons[9]?.pressed) now.add('Escape');
  }
  for (const k of padOld) if (!now.has(k)) keys.delete(k);
  for (const k of now) if (!padOld.has(k)) {
    pressed.add(k);
    keys.add(k);
    if (k === 'Escape' && active) togglePause();else if (screen === 'select' && !$('choices').hidden) {
      if (k === 'ArrowLeft' || k === 'ArrowRight') walk(destination + (k === 'ArrowLeft' ? -1 : 1));else if (k === 'Space') start(destination);
    } else if (screen === 'result' && k === 'Space') replay();
  }
  padOld = now;
}
const down = (...ks) => ks.some(k => keys.has(k)),
  tap = (...ks) => ks.some(k => pressed.has(k));
// Un duelo aislado nunca sobrescribe el progreso de aventura.

function start(i, all = false, carry = null) {
  audio();
  level = i;
  campaign = all;
  finished = false;
  scoreSaved = false;
  $('ice').hidden = equipment().length < 2;
  $('swap').hidden = !badges.includes('flight');
  $('special').hidden = false;
  let dif = $('difficulty').value,
    d = difficulties[dif],
    l = levels[i];
  game = {
    dif,
    d,
    elapsed: 0,
    intro: 1.8,
    p: {
      weapon: 'Menta',
      x: 220,
      y: GROUND,
      vx: 0,
      vy: 0,
      w: 54,
      h: 89,
      hp: d.health,
      maxhp: d.health,
      face: 1,
      recoil: 0,
      inv: 0,
      dash: 0,
      dashCD: 0,
      shootCD: 0,
      charge: 0,
      coyote: 0,
      buffer: 0,
      duck: false
    },
    boss: {
      x: 1015,
      y: GROUND,
      hp: l.hp,
      max: l.hp,
      phase: 1,
      attackTimer: .48,
      wind: 0,
      pattern: 0,
      sequence: 0,
      flash: 0,
      dead: false
    },
    shots: [],
    hazards: [],
    particles: [],
    bells: [],
    score: carry?.score ?? 0,
    priorTime: carry?.time ?? 0,
    priorHits: carry?.hits ?? 0,
    hits: 0,
    damage: 0,
    fired: 0,
    shake: 0,
    toast: '',
    toastTime: 0,
    over: 0,
    won: false,
    chapterCarry: carry,
    events: [],
    wave: 0,
    marks: [],
    trails: []
  };
  resetView();
  if (all) writeStorage('chaosCampaign4', {
    i,
    carry,
    dif
  });
  show('play');
}
levels.forEach((l, i) => {
  const a = document.createElement('button');
  a.className = 'level';
  a.innerHTML = '<img src="assets/' + l.sprite + '.webp" alt=""><div><small>ACTO ' + (i + 1) + '</small><h3>' + l.boss + '</h3><span>' + l.name + '</span></div>';
  a.onclick = () => start(i);
  $('choices').append(a);
});
document.querySelectorAll('[data-level]').forEach(b => b.onclick = () => start(+b.dataset.level));
$('campaign').onclick = () => start(0, true);

function togglePause() {
  if (!game || finished) return;
  if (paused) show('play');else show('paused');
}
$('pause').onclick = togglePause;
$('resume').onclick = togglePause;
$('restart').onclick = () => replay();
$('retry').onclick = () => replay();
$('next').onclick = () => {
  if (level < 4) start(level + 1, true, {
    score: game.score,
    time: game.priorTime + game.elapsed,
    hits: game.priorHits + game.hits
  });
};

function burst(x, y, color, n = 12) {
  spark(x, y, color, n);
}

function hurt() {
  const p = game.p;
  if (p.inv > 0 || game.over) return;
  p.hp--;
  gStop(.075);
  p.stun = .26;
  p.inv = 1.05;
  game.hits++;
  game.shake = .22;
  fx('hit');
  burst(p.x, p.y - 48, '#ffb396', 22);
  if (p.hp <= 0) {
    game.over = 1.1;
    game.won = false;
  }
}

function finish(won) {
  if (finished) return;
  finished = true;
  if (won && campaign && level === 4) writeStorage("chaosCampaign4", false);
  let g = game,
    p = g.p;
  const total = Math.floor((g.priorTime + g.elapsed) * 10) / 10,
    totalHits = g.priorHits + g.hits;
  const rank = won ? totalHits === 0 ? 'S' : totalHits <= 1 ? 'A' : totalHits <= 3 ? 'B' : 'C' : '—';
  if (won) {
    g.score += Math.round((1200 + p.hp * 350 + Math.max(0, 600 - g.elapsed * 8)) * g.d.mult);
    fx('win');
  }
  const advance = won && campaign && level < 4;
  if (advance) writeStorage('chaosCampaign4', {
    i: level + 1,
    dif: g.dif,
    carry: {
      score: g.score,
      time: g.priorTime + g.elapsed,
      hits: totalHits
    }
  });
  $('medal').textContent = rank === '—' ? '✧' : rank;
  $('resultTitle').textContent = won ? advance ? '¡Estrella recuperada!' : campaign ? '¡Navidad salvada!' : '¡Jefe derrotado!' : '¡Vaya, migas!';
  $('resultText').textContent = won ? advance ? 'Una pieza más. La aventura continúa.' : campaign ? 'La estrella vuelve a brillar gracias a Ginger.' : 'Has vencido a ' + levels[level].boss + '.' : 'Le quedaba un ' + Math.ceil(g.boss.hp / g.boss.max * 100) + ' % de vida. ' + ['Salta las bolas bajas y corre al ver el hielo.', 'Cambia de hueco cuando broten las raíces.', 'Espera a que se fije la mira y salta.', 'Mira dónde va a botar cada caja.', 'Vigila ambos lados y sal de las columnas.'][level];
  $('stats').innerHTML = '';
  for (const [v, k] of [[g.score, 'Puntos'], [total.toFixed(1) + ' s', 'Tiempo'], [totalHits, 'Golpes']]) {
    let el = document.createElement('div'),
      strong = document.createElement('strong'),
      small = document.createElement('small');
    strong.textContent = v;
    small.textContent = k;
    el.append(strong, small);
    $('stats').append(el);
  }
  $('next').hidden = !advance;
  $('savebox').hidden = advance || !won;
  $('saveScore').disabled = false;
  $('saveScore').textContent = 'Guardar récord';
  $('retry').textContent = 'Reintentar · R';
  bonusResults(g, won);
  show(won && campaign && level === 4 ? 'epilogue' : 'result');
}
$('saveScore').onclick = () => {
  if (scoreSaved || !game || !game.won) return;
  const g = game,
    items = readStorage('chaosScores4', []);
  items.push({
    name: $('nickname').value.trim().slice(0, 20) || 'Ginger',
    score: g.score,
    time: g.priorTime + g.elapsed,
    mode: g.title || (campaign ? 'Aventura' : levels[level].name),
    difficulty: g.dif
  });
  items.sort((a, b) => b.score - a.score || a.time - b.time);
  if (writeStorage('chaosScores4', items.slice(0, 20))) {
    scoreSaved = true;
    $('saveScore').disabled = true;
    $('saveScore').textContent = '¡Guardado!';
  } else $('saveScore').textContent = 'No se pudo guardar';
};

function renderScores() {
  const box = $('scores');
  box.replaceChildren();
  let items = readStorage('chaosScores4', []);
  if (!items.length) {
    let p = document.createElement('div');
    p.className = 'empty';
    p.textContent = 'Todavía no hay récords. ¡Sé el primero!';
    box.append(p);
  }
  items.slice(0, 8).forEach((a, i) => {
    let r = document.createElement('div');
    r.className = 'score-row';
    let n = document.createElement('strong');
    n.textContent = '#' + (i + 1);
    let who = document.createElement('div');
    who.textContent = a.name;
    let small = document.createElement('small');
    small.textContent = a.mode + ' · ' + (modes[a.difficulty] || 'Fácil') + ' · ' + a.time.toFixed(1) + ' s';
    who.append(small);
    let pts = document.createElement('strong');
    pts.textContent = a.score;
    r.append(n, who, pts);
    box.append(r);
  });
}
// Cada compás programa sus avisos y sus impactos en el mismo reloj de juego.

function later(delay, run) {
  game.events.push({
    delay,
    run
  });
}

function cue(duration, shape, fire) {
  const mark = {
    ...shape,
    t: duration,
    duration
  };
  game.marks.push(mark);
  later(duration, () => {
    mark.t = 0;
    fire();
  });
}

function spawn(x, y, vx, vy, r, kind, extra = {}) {
  let h = {
    x,
    y,
    vx,
    vy,
    r,
    kind,
    g: 0,
    life: 8,
    rot: 0,
    age: 0,
    ...extra
  };
  h.art = game.mini ? kind === 'train' ? 13 : 14 : level * 5 + (game.boss.pattern === 5 ? kind === "shadow" ? 0 : 2 : game.boss.pattern);
  game.hazards.push(h);
  return h;
}

function lane(delay, kind, high = false, back = false, pair = false) {
  later(delay, () => {
    const speed = (385 + level * 14 + game.boss.phase * 16) * game.d.speed;
    const y = GROUND - (high ? 76 : 27),
      x = back ? -28 : 926,
      dir = back ? 1 : -1;
    cue(.68, {
      x,
      y,
      dir,
      high,
      lane: true
    }, () => {
      spawn(x, y, dir * speed, 0, high ? 18 : 24, kind);
      if (pair) spawn(x - dir * 70, y, dir * speed, 0, 21, kind);
      fx('warn');
    });
  });
}

function column(delay, x, kind) {
  later(delay, () => {
    const up = kind === 'root',
      a = clamp(typeof x === 'function' ? x() : x, 38, 823);
    cue(.83, {
      x: a,
      up
    }, () => spawn(a, up ? GROUND : 70, 0, (up ? -670 : 740) * game.d.speed, 25, kind));
  });
}

function track(delay, kind) {
  column(delay, () => game.p.x, kind);
}

function curtain(delay, kind, offset) {
  for (let x = offset; x < 865; x += 175) column(delay, x, kind);
}

function snipe(delay, kind, count = 1) {
  later(delay, () => {
    let x = 940,
      y = 385,
      tx = game.p.x,
      ty = game.p.y - 39,
      a = Math.atan2(ty - y, tx - x);
    cue(.72, {
      x,
      y,
      tx,
      ty,
      aim: true
    }, () => {
      for (let j = 0; j < count; j++) {
        let angle = a + (j - (count - 1) / 2) * .24,
          v = 520 * game.d.speed;
        spawn(x, y, Math.cos(angle) * v, Math.sin(angle) * v, 16, kind);
      }
    });
  });
}

function bounce(delay, kind) {
  later(delay, () => {
    let tx = clamp(game.p.x, 78, 770),
      time = 1.13 / game.d.speed;
    cue(.56, {
      x: tx,
      bounce: true
    }, () => spawn(925, 392, (tx - 925) / time, -285, 22, kind, {
      g: 2 * (196 + 285 * time) / time ** 2,
      rebound: true
    }));
  });
}

function attack(b) {
  const n = b.pattern,
    p = b.phase,
    more = p > 1,
    last = p === 3;
  let duration = 3.45;
  switch (level * 4 + n) {
    case 0:
      lane(0, 'snow');
      duration = 5.45;
      break;
    case 1:
      lane(0, 'hat', true);
      duration = 5.2;
      break;
    case 2:
      track(0, 'ice');
      track(.83, 'ice');
      if (more) track(1.7, 'ice');
      break;
    case 3:
      game.push = -92;
      later(2.6, () => game.push = 0);
      lane(.15, 'gust');
      if (more) lane(1.4, 'gust', true);
      duration = 4;
      break;
    case 4:
      bounce(0, 'bauble');
      if (more) bounce(1.4, 'bauble');
      break;
    case 5:
      lane(0, 'rope');
      lane(1.18, 'rope');
      if (last) lane(2.36, 'rope');
      break;
    case 6:
      curtain(0, 'root', 105);
      curtain(1.14, 'root', 18);
      if (last) curtain(2.32, 'root', 105);
      break;
    case 7:
      lane(0, 'comet');
      duration = 4.35;
      break;
    case 8:
      lane(0, 'train', false, false, true);
      lane(1.36, 'gear', true);
      break;
    case 9:
      bounce(0, 'nut');
      if (more) bounce(1.5, 'nut');
      break;
    case 10:
      lane(0, 'army', false, false, true);
      lane(1.22, 'army', false, false, true);
      if (last) lane(2.44, 'army');
      duration = 4;
      break;
    case 11:
      lane(0, 'gear', true, true);
      lane(1.52, 'train', false, true, more);
      break;
    case 12:
      snipe(0, 'fist');
      snipe(1, 'fist');
      if (more) snipe(2, 'fist');
      break;
    case 13:
      for (let j = 0; j < 3; j++) {
        let hole = (b.sequence + j) % 3;
        for (let k = 0; k < 3; k++) if (k !== hole) column(j * 1.25, 145 + 245 * k, 'box');
      }
      duration = 4.4;
      break;
    case 14:
      for (let j = 0; j < 6; j++) column(j * .19, more ? 804 - j * 150 : 50 + j * 150, 'gift');
      if (last) track(1.55, 'gift');
      break;
    case 15:
      bounce(0, 'ball');
      bounce(1.17, 'ball');
      if (more) bounce(2.34, 'ball');
      break;
    case 16:
      lane(0, 'orb', false, false, true);
      lane(1.97, 'orb', true, true);
      duration = 4.25;
      break;
    case 17:
      game.push = 128;
      later(2.8, () => game.push = 0);
      track(0, 'gift');
      track(.6, 'gift');
      snipe(1.28, 'orb', more ? 3 : 1);
      break;
    case 18:
      lane(0, 'horn', false, false, true);
      lane(1.48, 'horn', false, true);
      duration = 4.1;
      break;
    case 19:
      game.dark = 2.7;
      snipe(0, 'orb', 3);
      snipe(1.1, 'orb', 3);
      if (more) lane(2, 'orb', false, false, last);
      duration = 4.35;
      break;
  }
  if (last && [4, 8, 12].includes(level * 4 + n)) {
    track(2.45, level === 1 ? 'root' : 'gift');
    duration = 4.55;
  }
  if (b.sequence % 2 === 1) game.bells.push({
    x: clamp(game.p.x + 100, 150, 730),
    y: GROUND - 155,
    life: 5
  });
  b.attackTimer = (duration - (p - 1) * .19) * game.d.delay;
}
// Cada jefe reserva una secuencia para la fase final.

function finale(b) {
  const g = game;
  b.wind = 1.07;
  b.finalUsed = true;
  b.pattern = 4;
  perform(4);
  b.attackTimer = 5.55 * g.d.delay;
  fx('special');
  if (level === 0) {
    // Dos avalanchas que dejan libre un pasillo distinto.
    for (let j = 0; j < 3; j++) {
      let gap = [2, 4, 2][j];
      for (let k = 0; k < 7; k++) if (k !== gap) column(j * 1.35, 47 + k * 126, 'ice');
    }
  } else if (level === 1) {
    // Las raíces persiguen a Ginger y después salen en sentido inverso.
    for (let j = 0; j < 6; j++) column(j * .24, 64 + 140 * j, 'root');
    for (let j = 0; j < 6; j++) column(2.4 + j * .24, 764 - 140 * j, 'root');
  } else if (level === 2) {
    lane(0, 'train', false, false, true);
    lane(1.15, 'gear', true);
    lane(2.42, 'train', false, false, true);
  } else if (level === 3) {
    for (let j = 0; j < 3; j++) {
      let gap = [5, 3, 1][j];
      for (let k = 0; k < 7; k++) if (k !== gap) column(j * 1.25, 44 + 126 * k, 'gift');
    }
  } else {
    // Una oleada desde cada lateral y un remate dirigido.
    lane(0, 'orb', false, true);
    lane(1.84, 'orb', false, false, true);
    snipe(3.55, 'orb', 3);
    b.attackTimer = 6 * g.d.delay;
  }
}

// Dos ritmos simultáneos para Pesadilla. Los avisos dejan tiempo para cambiar de calle.

function nightmare(b) {
  b.pattern = 5;
  perform(5);
  b.attackTimer = 5.8 * game.d.delay;
  const kind = ['ice', 'root', 'gear', 'gift', 'orb'][level];
  track(0, kind);
  track(.58, kind);
  lane(.86, 'shadow', false);
  if (b.secret) {
    lane(2.12, 'shadow', true);
    track(2.76, kind);
  }
}

function combat(dt, g, b) {
  g.dark = Math.max(0, (g.dark || 0) - dt);
  let phase = b.secret ? 4 : b.hp / b.max > .65 ? 1 : b.hp / b.max > .32 ? 2 : 3;
  if (phase !== b.phase) {
    b.phase = phase;
    g.toast = phase === 4 ? 'IV   ✦   Medianoche' : 'FASE ' + phase + '  •  ' + (phase === 2 ? '¡Sube el ritmo!' : '¡Último asalto!');
    g.toastTime = 1.15;
    burst(b.x, b.y - 150, levels[level].color, 34, 270);
    g.shake = .18;
    fx('bell');
  }
  b.wind = Math.max(0, b.wind - dt);
  b.attackTimer -= dt;
  // El compás de espera es independiente de los proyectiles que siguen en vuelo.
  if (b.attackTimer <= 0 && !g.events.length && !g.hazards.length) {
    if (phase === 4 || g.dif === 'hard' && b.sequence % 4 === 2 && !(phase === 3 && !b.finalUsed)) {
      b.sequence++;
      nightmare(b);
      return;
    }
    if (phase === 3 && !b.finalUsed) {
      finale(b);
      return;
    }
    if (!b.deck?.length) {
      let deck = [0, 1, 2, 3];
      if (b.sequence) {
        for (let j = 3; j > 0; j--) {
          let k = Math.floor(Math.random() * (j + 1));
          [deck[j], deck[k]] = [deck[k], deck[j]];
        }
        if (deck[0] === b.pattern) deck.reverse();
      }
      b.deck = deck;
    }
    b.pattern = b.deck.shift();
    b.sequence++;
    b.wind = 1.07;
    perform(b.pattern);
    attack(b);
  }
}
// Las tres armas comparten el mismo tiempo de recuperación al intercambiarlas.

function fire(g, p) {
  const seek = p.weapon === 'Cometa',
    spread = p.spread,
    angle = spread ? .155 : 0;
  p.shootCD = seek ? .205 : spread ? .49 : .13;
  p.recoil = .14;
  g.fired++;
  const x = p.x + p.face * (p.aim ? 27 : p.vx && !p.duck ? 58 : 50),
    y = p.y - (p.duck ? 29 : p.aim ? 85 : 55);
  for (let j = spread ? -2 : 0; j <= (spread ? 2 : 0); j++) {
    let speed = spread ? 820 : 920;
    g.shots.push({
      x,
      y,
      vx: speed * p.face * Math.cos(p.aim + j * angle),
      vy: speed * Math.sin(p.aim + j * angle),
      life: spread ? .35 : 1.55,
      r: spread ? 10 : 8,
      spread,
      seek,
      damage: seek ? 2.45 : spread ? 3.05 : 2.1
    });
  }
  if (spread) {
    tone(135, .23, sfxVol * .18, 'sawtooth', 32);
    tone(300, .09, sfxVol * .09, 'square', 60);
    burst(x, y, '#ffb44d', 12, 170);
    g.shake = .07;
  } else fx('shot');
}

function update(dt) {
  let g = game,
    p = g.p,
    b = g.boss;
  if (g.intro > 0) {
    g.intro -= dt;
    return;
  }
  for (let k of ['stun', 'poseTime', 'shield']) p[k] = Math.max(0, (p[k] || 0) - dt);
  p.aim = down('ArrowUp') ? down('ArrowRight', 'ArrowLeft', 'KeyD', 'KeyA') ? -.785 : -1.571 : 0;
  if (g.over && !g.won && tap('KeyR')) {
    replay();
    return;
  }
  if (g.over > 0) {
    g.over -= dt;
    if (g.over <= 0) {
      if (g.mini) endMini();else finish(g.won);
      return;
    }
  } else {
    g.elapsed += dt;
    for (let k of ['inv', 'dashCD', 'shootCD', 'dash', 'recoil']) p[k] = Math.max(0, (p[k] || 0) - dt);
    if (p.vx && p.y === GROUND && Math.floor(g.elapsed / .32) !== p.lastStep) {
      p.lastStep = Math.floor(g.elapsed / .32);
      spark(p.x - p.face * 19, p.y - 4, '#e7d3b1', 1);
    }
    const move = Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft'));
    let oldDuck = p.duck,
      oldFace = p.face,
      wasMoving = !!p.vx;
    p.duck = down('KeyS', 'ArrowDown') && (p.y >= GROUND - 1 || g.grounded) && !p.dash;
    if (!p.dash) p.face = move || 1;
    if (g.mini || down('KeyU')) p.face = 1;
    if (oldDuck !== p.duck) poseFor(p, p.duck ? 'kneel' : 'rise', .12);else if (oldFace !== p.face) poseFor(p, 'turn', .12);else if (!wasMoving && move) poseFor(p, 'start', .1);
    if (g.grounded || p.y >= GROUND - .1 && g.mode !== 'path') p.coyote = .105;else p.coyote -= dt;
    if (tap('Space', 'KeyW') && g.mode !== 'flight') {
      p.buffer = .12;
      if (p.coyote <= 0) parry(g, p);
    } else p.buffer -= dt;
    if (p.buffer > 0 && p.coyote > 0 && !p.duck && !p.dash) {
      p.vy = -735;
      p.buffer = p.coyote = 0;
      fx('jump');
      burst(p.x, p.y, '#fff6dc', 7, 75);
    }
    if (tap('KeyK', 'ShiftLeft', 'ShiftRight') && !p.dashCD) {
      p.dash = .155;
      p.dashCD = .86;
      p.dir = move || p.face;
      p.duck = false;
      fx('dash');
      burst(p.x, p.y - 35, '#f9d79c', 12);
    }
    p.vx = p.dash ? p.dir * 930 : move * (p.duck ? 145 : 364);
    if (g.mode === 'path') platform(dt, g, p, move);else {
      p.x = clamp(p.x + (p.vx + (g.push || 0)) * dt, 46, g.mini ? 1025 : 805);
      if (g.mode === 'flight') fly(dt, g, p, b);else {
        p.vy += 1750 * dt;
        p.y += p.vy * dt;
        if (p.y >= GROUND) {
          if (p.vy > 250) {
            poseFor(p, 'land', .14);
            burst(p.x, GROUND, '#fff5cd', 7);
          }
          p.y = GROUND;
          p.vy = 0;
        }
      }
    }
    if (tap('KeyI') && !g.mini) {
      let guns = equipment();
      p.weapon = guns[(guns.indexOf(p.weapon) + 1) % guns.length];
      p.spread = p.weapon === 'Canela';
      fx('click');
    }
    if (tap('KeyO') && badges.includes('flight') && !g.mini) {
      p.aurora = !p.aurora;
      fx('bell');
    }
    if ((down('KeyJ') || tap('KeyJ')) && !p.shootCD) fire(g, p);
    if (!g.mini && tap('KeyL') && p.charge >= 100) {
      g.wave = .55;
      poseFor(p, 'special', .5);
      p.charge = 0;
      if (p.aurora) {
        p.inv = 3.2;
        p.shield = 3.2;
      } else b.hp = Math.max(0, b.hp - 30 * g.d.damage);
      b.flash = .2;
      g.shake = .26;
      g.hazards = [];
      g.score += Math.round(150 * g.d.mult);
      fx('special');
      burst(b.x, b.y - 150, '#ffdf84', 55, 370);
    }
    g.wave = Math.max(0, g.wave - dt);
    if (g.mini) workshop(dt, g, p);else if (g.mode === 'tutorial') practice(g, p);else if (!g.mode) combat(dt, g, b);
    for (let m of g.marks) m.t -= dt;
    for (let e of g.events) {
      e.delay -= dt;
      if (e.delay <= 0) e.run();
    }
    g.events = g.events.filter(e => e.delay > 0);
    g.marks = g.marks.filter(m => m.t > 0);
    for (const s of g.shots) {
      if (s.seek && (!g.mode || g.mode === 'flight')) {
        const a = Math.atan2((g.mode ? b.y : b.y - 145) - s.y, b.x - s.x);
        s.vx = Math.cos(a) * 710;
        s.vy = Math.sin(a) * 710;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0 || s.y > GROUND || s.y < 0 || s.x < 0 || s.x > 1280) {
        s.life = 0;
        continue;
      }
      if (g.mini) {
        hitLock(g, s);
        continue;
      }
      if (g.mode === 'path') {
        let target = g.imps.find(a => a.hp && Math.hypot(a.x - g.scroll - s.x, a.y - s.y) < 40);
        if (target) {
          target.hp--;
          s.life = 0;
          g.score += Math.round(25 * g.d.mult);
          burst(s.x, s.y, '#ffb566', 12);
        }
        continue;
      }
      if (g.mode === 'tutorial') continue;
      if (g.mode === 'flight' ? Math.hypot(s.x - b.x, s.y - b.y) < 93 : s.x > b.x - 118 && s.x < b.x + 120 && s.y > GROUND - 300 && s.y < GROUND - 10) {
        s.life = 0;
        b.hp = Math.max(0, b.hp - s.damage * g.d.damage);
        p.charge = Math.min(100, p.charge + s.damage * .56);
        g.score += Math.round(s.damage * 4 * g.d.mult);
        g.damage++;
        b.flash = .045;
        if (s.spread && Math.abs(s.vy) < 1) gStop(.026);
        burst(s.x, s.y, '#ffe2a1', 3, 90);
      }
    }
    for (const h of g.hazards) {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vy += h.g * dt;
      h.rot += dt * 3;
      h.life -= dt;
      h.age += dt;
      if (h.rebound && h.y + h.r > GROUND && ['bauble', 'nut'].includes(h.kind)) {
        h.life = 0;
        impact(h);
        for (let sign of [-1, 1]) spawn(h.x, GROUND - 20, sign * 306 * g.d.speed, -155, 13, h.kind, {
          g: 420
        });
        continue;
      }
      if (h.rebound && h.y + h.r > GROUND) {
        impact(h);
        h.y = GROUND - h.r;
        h.vy = -530;
        h.g = 1150;
        h.rebound = false;
        burst(h.x, h.y, '#ffecb4', 6);
      }
      if (!g.mini && ['comet', 'snow', 'hat'].includes(h.kind) && h.x < 0 && h.vx < 0) {
        h.x = 0;
        h.vx *= -1;
      }
      if (h.y < -60 || h.y > GROUND + 45 || h.x < -120 || h.x > W + 100) h.life = 0;
      // La colisión se comprueba también durante el dash.
      const dx = Math.max(0, Math.abs(h.x - p.x) - 19),
        dy = Math.max(0, p.y - (p.duck ? 45 : 77) - h.y, h.y - p.y + 5);
      if (h.life <= 0 && h.y > GROUND) impact(h);
      if (h.life > 0 && dx * dx + dy * dy < h.r * h.r) {
        hurt();
        h.life = 0;
        impact(h);
        burst(h.x, h.y, '#ffdbb0', 9);
      }
    }
    for (const bell of g.bells) bell.life -= dt;
    if (g.mode === 'flight' && !g.over && b.hp <= 0) clearSide(g);
    if (!g.mode && !g.mini && g.dif === 'hard' && b.hp <= 0 && !b.secret && !g.over) {
      b.secret = true;
      b.hp = b.max = Math.ceil(levels[level].hp * .24);
      b.attackTimer = .56;
      g.push = 0;
      g.hazards = [];
      g.events = [];
      g.marks = [];
      g.shots = [];
      g.dark = 0;
      g.toast = '¡Medianoche!';
      g.toastTime = 1.2;
    }
    if (!g.mode && !g.mini && b.hp <= 0 && !g.over) {
      g.won = true;
      g.over = 1.6;
      b.dead = true;
      g.hazards = [];
      g.shots = [];
      g.marks = [];
      g.shake = .4;
      burst(b.x, b.y - 140, '#ffdf89', 110, 500);
      fx('special');
    }
  }
  b.flash = Math.max(0, b.flash - dt);
  g.shake = Math.max(0, g.shake - dt);
  g.toastTime = Math.max(0, g.toastTime - dt);
  for (const key of ['shots', 'hazards', 'bells']) g[key] = g[key].filter(o => o.life > 0);
}
// Subpasos de hasta 1/120 s para no atravesar proyectiles al usar el dash.

function frame(ts) {
  meter(ts);
  let dt = Math.min(.075, (ts - last) / 1000 || .016);
  last = ts;
  sceneTime += dt;
  pollPad();
  if (screen === 'story') {
    pageTime += dt;
    $('progress').style.width = 100 * pageTime / 7 + '%';
    if (pageTime >= 7) advanceStory();
  }
  if (screen === 'play' && game) {
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let j = 0; j < steps && screen === 'play'; j++) {
      if (game.stop > 0) game.stop -= dt / steps;
      else {
        update(dt / steps);
        pressed.clear();
      }
    }
  }
  music(dt);
  if (screen === "play") draw();else pressed.clear();
  requestAnimationFrame(frame);
}
const story = [[0, 'La última luz', 'Cada Nochebuena, una estrella guiaba el trineo de Noel hasta la última casa del valle.', 'ginger'], [4, 'El robo de medianoche', 'Krampus agarró la estrella para guardársela en su castillo. Al arrancarla del cielo, se rompió en cinco pedazos.', 'krampus'], [1, 'Cinco destellos', 'Cuatro fragmentos despertaron a los guardianes del valle. Krampus se quedó con el último. Sin su luz, Noel había perdido el rumbo.', 'pine'], [1, 'Una galleta al rescate', 'Ginger salió de la pastelería con su bastón de caramelo. Quedaba una sola noche para reunir los cinco fragmentos.', 'ginger']];
let page = 0,
  pageTime = 0,
  unlocked = readStorage('chaosCinnamon', false);

function refreshHome() {
  const save = readStorage('chaosCampaign4', null);
  $('continue').hidden = !save;
  if (save) $('continue').textContent = 'Continuar · ' + levels[save.i].boss;
  $('mini').textContent = unlocked ? 'Fábrica de canela ✓' : 'Fábrica de canela';
}
$('continue').onclick = () => {
  let a = readStorage('chaosCampaign4', null);
  if (a) {
    $('difficulty').value = a.dif;
    start(a.i, true, a.carry);
  }
};
$('new').onclick = () => {
  audio();
  show('select');
  $('choices').hidden = true;
  $('campaign').textContent = 'Empezar aventura';
};

function chapter() {
  pageTime = 0;
  $('story').style.setProperty('--scene', 'url(assets/' + levels[story[page][0]].bg + '.webp)');
  $('actor').src = 'assets/' + story[page][3] + '.webp';
  $('act').textContent = 'PRÓLOGO   •   ' + (page + 1) + ' / 4';
  $('storyTitle').textContent = story[page][1];
  $('storyLine').textContent = story[page][2];
  $('forward').textContent = page === 3 ? 'Ir al menú' : 'Siguiente';
  $('progress').style.width = '0%';
}

function advanceStory() {
  if (page === 3) show('home');else {
    page++;
    chapter();
    fx('bell');
  }
}
$('forward').onclick = () => {
  audio();
  advanceStory();
};
$('skip').onclick = () => {
  audio();
  show('home');
};
$('repeat').onclick = () => {
  page = 0;
  chapter();
  show('story');
};

function beginMini() {
  start(2);
  let g = game;
  Object.assign(g, {
    mini: true,
    intro: 2.6,
    locks: [],
    stars: 0,
    sent: 0,
    nextLock: .3,
    d: difficulties.easy
  });
  g.p.hp = g.p.maxhp = 3;
  $('ice').hidden = true;
  $('special').hidden = true;
}
$('mini').onclick = () => {
  $('round').textContent = 'Rompe las jaulas con J y atrapa 7 de las 10 estrellas. Salta para disparar a las altas. Esquiva los trenes y agáchate bajo los engranajes.';
  $('strike').textContent = 'Entrar en la fábrica';
  show('workshop');
};
$('strike').onclick = beginMini;

function endMini() {
  finished = true;
  if (game.won) {
    unlocked = true;
    earn('mini');
    $('round').textContent = '¡Escopeta de canela desbloqueada! Pulsa I para cambiar de arma y J para disparar. Los cinco perdigones se deshacen a corta distancia.' + (writeStorage('chaosCinnamon', true) ? '' : ' Disponible solo durante esta sesión.');
    fx('win');
  } else $('round').textContent = 'Has recogido ' + game.stars + ' de 7 estrellas. Dispara desde la izquierda y corre hacia las estrellas al abrir las jaulas.';
  $('strike').textContent = 'Repetir reto';
  show('workshop');
}

function hitLock(g, s) {
  for (let a of g.locks) {
    if (a.hp > 0 && Math.abs(a.x - s.x) < 44 && Math.abs(a.y - s.y) < 45) {
      s.life = 0;
      a.hp--;
      burst(a.x, a.y, '#ffcb71', 7, 130);
      fx('click');
      if (!a.hp) {
        a.vy = -110;
        fx('bell');
      }
      break;
    }
  }
}

function workshop(dt, g, p) {
  g.nextLock -= dt;
  if (g.nextLock <= 0 && g.sent < 10) {
    const j = g.sent++,
      high = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1][j];
    g.locks.push({
      x: 1230,
      y: high ? 418 : 545,
      vx: -206 - j * 7,
      vy: 0,
      hp: j < 3 ? 2 : 3
    });
    g.nextLock = 3.1 - j * .07;
    if (j > 0) {
      const low = [1, 3, 4, 7, 9].includes(j),
        speed = 360 + j * 13;
      later(.36, () => cue(.78, {
        x: 1250,
        y: low ? GROUND - 26 : GROUND - 77,
        dir: -1,
        lane: true,
        high: !low
      }, () => spawn(1250, low ? 584 : 533, -speed, 0, low ? 24 : 18, low ? 'train' : 'gear')));
    }
  }
  for (const a of g.locks) {
    a.x += a.vx * dt;
    if (a.hp) continue;
    a.vy += 580 * dt;
    a.y += a.vy * dt;
    if (a.y > 568) {
      a.y = 568;
      a.vy = -230;
    }
    if (Math.hypot(p.x - a.x, p.y - 45 - a.y) < 62) {
      g.stars++;
      a.taken = true;
      burst(a.x, a.y, '#ffdb68', 22);
      fx('bell');
    }
  }
  g.locks = g.locks.filter(a => a.x > -55 && !a.taken);
  if (g.stars >= 7 || g.sent === 10 && !g.locks.length) {
    g.over = 1.1;
    g.won = g.stars >= 7;
    g.hazards = [];
    g.events = [];
    g.marks = [];
    if (g.won) burst(p.x, p.y - 80, '#ffd344', 65, 325);
  }
}

