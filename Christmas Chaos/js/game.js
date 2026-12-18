'use strict';
// Compatibilidad con visores integrados que aún no incluyen replaceChildren.
if (typeof Element !== "undefined" && !Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function (...nodes) {
    this.textContent = "";
    this.append(...nodes);
  };
}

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
const signatures = [escarcha, abeto, cascabel, resorte, krampus];
levels.forEach((l,i) => l.attacks.push(signatures[i].title));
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
    health: 5,
    speed: 1,
    delay: 1,
    damage: 1,
    mult: 1
  },
  normal: {
    health: 3,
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
  legacy: 'Histórico · Tranquila'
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
  $('sound').classList.toggle('mutedIcon', muted);
  $('sound').textContent = muted ? 'Sin sonido' : 'Sonido';
}
settings();
let ac,
  musicTimer = 0,
  beat = 0;

function audio() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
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
    step = screen==='jukebox' ? .196-jukeboxTrack*.006 : combat ? game.mini ? .166 : .196 - level * .006 - (game.boss.phase - 1) * .012 : .25;
  musicTimer = step * (beat % 2 === 0 ? 1.18 : .82);
  const band = screen==='jukebox' ? jukeboxTrack : combat ? level : 0;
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
  if ((combat || screen==='jukebox') && beat % 4 === 0) tone(125, .14, musicVol * .092, 'sine', 39);
  if (combat && beat % 8 === 5) tone(root * 3, .16, musicVol * .024, 'square', root * 2.99);
  if (beat % 2) tone(2100, .035, musicVol * .009, 'square', 1200);
  // Segunda voz y respuesta instrumental al final de cada frase.
  const melody = root * Math.pow(2, note / 12);
  const solo = ['sine','triangle','square','triangle','sawtooth'][band];
  if (beat % 8 === 6 || (combat && game.boss.phase >= 3 && beat % 2 === 0)) {
    tone(melody * 3, step * 1.2, musicVol * .017, solo, melody * 3.02, step * .43);
    tone(root * 4, step * .75, musicVol * .013, 'sine', root * 4, step * .85);
  }
  if (beat % 16 === 15) tone(root, .17, musicVol * .053, 'triangle', root * .5);
  beat++;
}

function show(id) {
  if (id === 'select') {
    $('choices').hidden = false;
    $('campaign').textContent = 'Aventura completa ✦';
  }
  if (id === 'home') refreshHome();
  visit(id);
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
document.querySelectorAll('button').forEach(button => button.addEventListener('pointerenter', () => { if (!active && ac) tone(530,.065,sfxVol*.042,'triangle',760); }));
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
  const key = mapped(e.code);
  if (controlCodes.includes(key) && (active || e.code === 'Escape')) e.preventDefault();
  if (!keys.has(key)) pressed.add(key);
  keys.add(key);
  if (e.code === 'Escape' && !e.repeat && active) togglePause();
});
window.addEventListener('keyup', e => keys.delete(mapped(e.code)));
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

// QtWebEngine 5 puede fallar en equipos sin lector de mandos.
const supportsPad = !String(navigator.userAgent).includes('QtWebEngine/5.');
function pollPad() {
  const p = supportsPad && Array.from(navigator.getGamepads?.() || []).find(Boolean);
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
  beat = musicTimer = 0;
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
  outfit(game);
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
  if (game.event === 'train') {
    game.hits++;
    p.inv = .65;
    fx('hit');
    return;
  }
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
  if (won && game.event === 'rush' && level < 4) {
    launch('rush', level+1, game);
    return;
  }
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
  account(g, won, total);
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
    mode: (g.title || (campaign ? 'Aventura' : levels[level].name)) +
      (g.rate!==1 || g.helped || g.charm ? ' · personalizado' : ''),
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
  if (!game.mode && !game.mini) {
    const art = {skate:4, rope:6, root:7, gear:14, army:12, returnable:17,
      shard:24, horn:22, fist:15, ball:18, bauble:5, ice:4, snow:0};
    if (game.boss.pattern === 6 || game.boss.pattern === 5) h.art = art[kind] ?? level * 5;
    if (kind === 'gift' && level === 3) h.art = 17;
    if (kind === 'train' && level === 2 && game.boss.pattern !== 0) h.art = 13;
  }
  if (!game.mode && !game.mini) {
    h.picture = {rope:'atrezzo5', skate:'atrezzo9', returnable:'atrezzo10', shard:'atrezzo11'}[kind];
    if (level===4 && game.boss.pattern===0) h.picture='atrezzo8';
    if (level===0 && kind==='ice') h.picture='atrezzo9';
  }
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

function director() {
  return signatures[level];
}

function attack(b) {
  const p = b.phase;
  const duration = b.pattern === 6 ? director().signature(b) : director().patterns[b.pattern](b, p > 1, p === 3);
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
  director().finale(b, g);
}

function nightmare(b) {
  b.pattern = 5;
  perform(5);
  b.attackTimer = 5.8 * game.d.delay;
  director().midnight(b);
}

// Ginger se mueve entre x=46 y x=805. No esperar a que el motor
// retire objetos que ya han abandonado su zona y no pueden volver.
function stillDangerous(h) {
  if (h.rebound) return true;
  if (h.vx > 0 && h.x - h.r > 805 + 19) return false;
  if (h.vx < 0 && h.x + h.r < 46 - 19)
    return ['comet', 'snow', 'hat'].includes(h.kind);
  return true;
}

function combat(dt, g, b) {
  if (g.event === 'train' || g.event === 'secret') {
    exhibition(dt,g,b);
    return;
  }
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
  // Mantener los avisos pendientes y los rebotes aunque venza el temporizador.
  if (b.attackTimer <= 0 && !g.events.length && !g.hazards.some(stillDangerous)) {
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
      let deck = [0, 6, 1, 2, 3];
      if (b.sequence) {
        for (let j = deck.length - 1; j > 0; j--) {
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
  const x = p.x + p.face * (p.aim ? 27 : p.vx || p.duck ? 58 : 50),
    y = p.y - (p.duck ? 45 : p.aim ? 85 : 55);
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
      damage: seek ? 2.85 : spread ? 3.05 : 2.1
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
    if (clubStep(g,dt)) return;
    for (let k of ['inv', 'dashCD', 'shootCD', 'dash', 'recoil']) p[k] = Math.max(0, (p[k] || 0) - dt);
    if (p.vx && p.y === GROUND && Math.floor(g.elapsed / .32) !== p.lastStep) {
      p.lastStep = Math.floor(g.elapsed / .32);
      spark(p.x - p.face * 19, p.y - 4, '#e7d3b1', 1);
    }
    if (g.ice) g.ice = Math.max(0, g.ice - dt);
    if (g.branch) {
      const a = g.branch;
      a.age += dt;
      a.y = GROUND - 95 * clamp(Math.min(a.age*2, (4.45-a.age)*2), 0, 1);
      if (a.age >= 4.45) { g.branch = null; g.grounded = false; }
    }
    const move = Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft'));
    let oldDuck = p.duck,
      oldFace = p.face,
      wasMoving = !!p.vx;
    p.duck = down('KeyS', 'ArrowDown') && (p.y >= GROUND - 1 || g.grounded) && !p.dash;
    if (p.duck) p.aim = 0;
    if (!p.dash) p.face = move || 1;
    if (g.mini || down('KeyU')) p.face = 1;
    if (oldDuck !== p.duck) poseFor(p, p.duck ? 'kneel' : 'rise', .16);
    else if (!p.duck && oldFace !== p.face) poseFor(p, 'turn', .12);else if (!p.duck && !wasMoving && move) poseFor(p, 'start', .1);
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
      p.dashCD = g.charm === 'pepper' ? 1.11 : .86;
      if (g.charm === 'dash') p.inv = Math.max(p.inv,.065);
      p.dir = move || p.face;
      p.duck = false;
      fx('dash');
      burst(p.x, p.y - 35, '#f9d79c', 12);
    }
    p.vx = p.dash ? p.dir * 930 : move * (p.duck ? 145 : 364);
    if (g.ice && !p.dash && !p.duck && p.y === GROUND) {
      p.vx = (p.slide || 0) + clamp(p.vx - (p.slide || 0), -1850*dt, 1850*dt);
    }
    p.slide = p.dash ? 0 : p.vx;
    if (g.mode === 'path') platform(dt, g, p, move);else {
      p.x = clamp(p.x + (p.vx + (g.push || 0)) * dt, 46, g.mini ? 1025 : 805);
      if (g.mode === 'flight') fly(dt, g, p, b);else {
        p.vy += 1750 * dt;
        p.y += p.vy * dt;
        if (g.branch) {
          const a = g.branch;
          g.grounded = p.vy >= 0 && Math.abs(p.x-a.x) < 100 && p.y >= a.y && p.y-a.y < 15;
          if (g.grounded) { p.y = a.y; p.vy = 0; }
        }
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
      } else {
        b.hp = Math.max(0, b.hp - 24 * g.d.damage);
        // Cinco estrellas siguen el arco del bastón. El centro hace más daño.
        for (let j = -2; j <= 2; j++) {
          const velocity = 890;
          const angle = Math.atan2((g.mode === 'flight' ? b.y : GROUND-145) - p.y + 65, b.x - p.x) + j*.14;
          g.shots.push({x:p.x, y:p.y-65, vx:velocity*Math.cos(angle),vy:velocity*Math.sin(angle),
            damage:j === 0 ? 6 : 2, life:1.55, star:true, r:14});
        }
      }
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
      const parcel = level===3 && b.pattern===6 && g.hazards.find(h => h.life > 0 && h.kind === 'returnable' &&
        Math.hypot(s.x-h.x,s.y-h.y) < 38);
      if (parcel) {
        s.life = parcel.life = 0;
        g.shots.push({x:parcel.x,y:parcel.y,vx:740,vy:-52,r:18,life:2,damage:14,parcel:true});
        fx('bell');
        continue;
      }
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
      if (h.clock) {
        const rate = (h.age % 1) < .24 ? .24 : 1.24;
        h.vx = h.clock * rate;
      }
      h.x += h.vx * dt;
      // Trayectorias de ida y vuelta diferenciadas. La chistera sube al girar.
      if (h.kind==='hat') h.y=GROUND-76-42*Math.pow(Math.sin(Math.PI*clamp(h.x/926,0,1)),2);
      if (h.kind==='comet') h.y=GROUND-27-12*Math.abs(Math.sin(h.x/83));
      if (h.kind==='army') h.y=GROUND-27-5*Math.abs(Math.sin(h.age*12));
      if (h.kind==='gear' && h.vy===0 && h.y<GROUND-62) h.y=GROUND-76-8*Math.abs(Math.sin(h.age*8));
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
        dy = Math.max(0, p.y - (p.duck ? 52 : 77) - h.y, h.y - p.y + 5);
      if (h.life <= 0 && h.y > GROUND) impact(h);
      if (h.life > 0 && (dx * dx + dy * dy < h.r * h.r || partnerHit(g,h))) {
        hurt();
        h.life = 0;
        impact(h);
        burst(h.x, h.y, '#ffdbb0', 9);
      }
    }
    for (const bell of g.bells) bell.life -= dt;
    if (g.mode === 'flight' && !g.over && b.hp <= 0) clearSide(g);
    if (!g.mode && !g.mini && !['secret','train'].includes(g.event) && g.dif === 'hard' && b.hp <= 0 && !b.secret && !g.over) {
      b.secret = true;
      b.hp = b.max = Math.ceil(levels[level].hp * .24);
      b.attackTimer = .56;
      g.push = 0;
      g.hazards = [];
      g.events = [];
      g.marks = [];
      g.shots = [];
      g.dark = g.ice = g.push = 0;
      g.branch = g.puddle = null; g.grounded = false;
      g.toast = '¡Medianoche!';
      g.toastTime = 1.2;
    }
    if (!g.mode && !g.mini && g.event !== 'train' && b.hp <= 0 && !g.over) {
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
    dt *= game.rate;
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let j = 0; j < steps && screen === 'play'; j++) {
      if (game.stop > 0) game.stop -= dt / steps;
      else {
        update(dt / steps);
        pressed.clear();
      }
    }
  }
  if (screen !== 'jukebox' || jukeboxTrack >= 0) music(dt);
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
    dif: 'normal',
    d: difficulties.normal
  });
  g.charm = ''; g.p.hp = g.p.maxhp = g.d.health;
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
    g.nextLock = (3.1 - j * .07) * g.d.delay;
    if (j > 0) {
      const low = [1, 3, 4, 7, 9].includes(j),
        speed = (360 + j * 13) * g.d.speed;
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

