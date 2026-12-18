'use strict';

// La física conserva coordenadas de 1280 × 720. Una escala adapta toda la escena.

function fit() {
  $('world').style.setProperty('--zoom', Math.min(innerWidth / 1280, innerHeight / 720));
}
window.addEventListener('resize', fit);
fit();

function el(kind, parent, tag = 'div') {
  const node = document.createElement(tag);
  node.className = kind;
  parent.append(node);
  return node;
}

function place(e, x, y) {
  e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
}

function bg(e, key) {
  e.style.backgroundImage = 'url("assets/' + key + '.webp")';
}

function say(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value;
}

function poseFor(p, pose, t) {
  p.pose = pose;
  p.poseTime = t;
}

function gStop(t) {
  if (!reduce) game.stop = t;
}

function spark(x, y, color, n) {
  if (reduce || screen !== 'play') return;
  let v = el(n === 1 ? 'dust' : n > 30 ? 'spark big' : 'spark', $('effects'));
  place(v, x, y);
  v.style.color = color;
  v.onanimationend = () => v.remove();
}

function impact(h) {
  if (reduce) return;
  let v = el('impact', $('effects'));
  place(v, h.x, h.y);
  bg(v, h.kind === 'bauble' ? 'atrezzo6' : h.clock ? 'reloj3' : h.picture || 'p' + h.art);
  tone(176+h.art*11,.09,sfxVol*.042,'triangle',64);
  v.style.setProperty('--extent', 1.5 + h.art % 5 * .24);
  v.style.setProperty('--spin', h.art * 37 + 'deg');
  v.onanimationend = () => v.remove();
}

function perform(n) {
  let i = n === 6 ? 30 + level : n === 5 ? 25 + level : level * 5 + n,
    e = $('enemy');
  e.className = 'attack a' + i;
  const f = 145 + i * 29;
  tone(f, .21, sfxVol * .09, ['triangle', 'square', 'sine', 'sawtooth', 'triangle'][level], f * (1.15 + n * .16));
  tone(f * .8, .32, sfxVol * .08, 'triangle', 60 + n * 50, .56);
  game.call = n === 6 ? director().tip : levels[level].attacks[n];
  if (n === 6) game.pulse = 0;
  game.called = game.elapsed;
}

function resetView() {
  for (const id of ['objects', 'effects']) $(id).replaceChildren();
  $('enemy').className = 'enter';
  $('enemy').hidden = false;
  $('world').className = profile.contrast ? 'contrast' : '';
  $('backdrop').style.backgroundImage = 'url(assets/' + levels[level].bg + '.webp)';
  $('game').style.setProperty('--accent', levels[level].color);
  $('bossArt').dataset.form = '';
  $('bossArt').style.setProperty('--strip', 'url(assets/' + levels[level].sprite + '_attack.webp)');
  $('slate').hidden = false;
  draw();
}

function state(p, g) {
  if (g.over) return g.won ? 'win' : 'lose';
  if (p.stun) return 'hurt';
  if (g.mode === 'flight') return p.shootCD ? 'shoot' : 'idle';
  if (p.dash) return 'dash';
  if (p.poseTime && ['special','parry'].includes(p.pose)) return p.pose;
  if (p.aim && !p.duck) return p.aim < -1 ? 'up' : 'diagonal';
  if (p.y < GROUND - .2 && !(p===g.partner ? p.grounded : g.grounded)) return p.shootCD ? 'airshot' : p.vy < 0 ? 'jump' : 'fall';
  if (p.poseTime && !(p.duck && ['start','turn'].includes(p.pose))) return p.pose;
  if (p.duck) return p.vx ? 'crawl' : p.recoil ? 'lowshot' : 'crouch';
  // Mantener la zancada al disparar. El fogonazo se activa por separado.
  return p.vx ? 'run' : p.shootCD ? 'shoot' : 'idle';
}
// Se conserva cada nodo hasta que el objeto abandona el nivel.

function drawObjects(g) {
  const root = $('objects'),
    seen = new Set();
  function item(obj, cls, asset, x = obj.x, y = obj.y, size = 50) {
    let e = obj.node;
    if (!e) {
      e = obj.node = el('obj', root);
      el('', e, 'i');
    }
    seen.add(e);
    place(e, x, y);
    if (e.dataset.kind !== cls + asset) {
      e.dataset.kind = cls + asset;
      e.className = 'obj ' + cls;
      e.style.setProperty('--size', size + 'px');
      if (asset) bg(e.firstChild, asset);
    }
    return e;
  }
  if (g.mode === 'flight' && !g.won) item(g.boss, 'flying', 'imp', g.boss.x, g.boss.y, 285);
  if (g.mode === 'path') {
    for (let a of g.logs) item(a, 'log', 'log', a.x - g.scroll, a.y + 28, 201);
    for (let a of g.imps) if (a.hp) item(a, 'imp', 'imp', a.x - g.scroll, a.y, 97);
  }
  if (g.puddle) item(g.puddle,'pool','atrezzo4',g.puddle.x,GROUND-7,165);
  if (g.branch) item(g.branch, 'log', 'log', g.branch.x, g.branch.y + 28, 225);
  for (let h of g.hazards) item(h, 'threat t' + h.art + (h.kind === 'returnable' ? ' rose' : ''), h.clock ? 'reloj3' : h.picture || 'p' + h.art, h.x, h.y, h.r * 2.35);
  for (let s of g.shots) item(s, s.star ? 'starShot' : s.parcel ? 'parcel' : s.seek ? 'comet' : s.spread ? 'shot spread' : 'shot', s.star ? 'p8' : s.parcel ? 'p17' : s.seek ? 'p8' : 'atrezzo3', s.x, s.y, s.star ? 49 : s.parcel ? 58 : s.seek ? 28 : 17);
  for (let a of g.bells) item(a, 'sweet', 'pink', a.x, a.y, 74);
  for (let a of g.locks || []) {
    let e = item(a, 'lock ' + (a.hp ? 'closed' : 'open'), a.hp ? 'cage' : 'p8', a.x, a.y, a.hp ? 110 : 52);
    e.dataset.hits = '●'.repeat(a.hp);
  }
  for (let m of g.marks) {
    let e = item(m, 'warn ' + (m.lane ? 'lane' : m.aim ? 'aim' : m.bounce ? 'bounce' : 'column'), '', m.lane ? g.mini ? 630 : 455 : m.aim ? m.tx : m.x, m.lane ? m.y : m.aim ? m.ty : m.bounce ? 580 : 360);
    e.dataset.hint = m.lane ? (m.dir === 1 ? '▶ ' : '◀ ') + (m.high ? 'AGÁCHATE' : 'SALTA') : m.aim ? '✛' : m.up ? '▲' : '▼';
    e.style.setProperty('--fill', 1 - m.t / m.duration);
  }
  for (let e of Array.from(root.children)) if (!seen.has(e)) e.remove();
}

function draw() {
  if (!game) return;
  const g = game,
    p = g.p,
    b = g.boss,
    l = levels[level],
    hero = $('player'),
    foe = $('enemy'),
    art = $('bossArt');
  place(hero, p.x, p.y);
  $('world').classList.toggle('work', !!g.mini);
  $('world').classList.toggle('skyRide', g.mode === 'flight');
  $('world').style.setProperty('--parallax', reduce ? '0px' : -.11 * ((g.scroll || 0) + p.x) + 'px');
  hero.style.setProperty('--face', p.face);
  hero.className = (p.shield ? 'shield ' : p.inv ? 'immune ' : '') + (p.spread ? 'gun ' : '') + (g.wave ? 'wave' : '');
  if (p.recoil > .055) hero.className += ' firing';
  if (p.vy && !g.grounded) hero.className += ' footAir';
  let cls = 'ginger ' + state(p, g);
  if ($('pose').className !== cls) $('pose').className = cls;
  $('stage').classList.toggle('shake', !reduce && g.shake > 0);
  $('backdrop').style.setProperty('--drift', reduce ? '0px' : (490 - p.x) * .04 + 'px');
  $('stage').classList.toggle('icy', g.ice > 0);
  $('stage').classList.toggle('giant', level === 4 && b.phase >= 3);
  $('stage').classList.toggle('pendulum', level === 2 && b.pattern === 6);
  if (g.pulse) $('enemy').style.setProperty('--pulse', g.pulse+'s');
  foe.classList.toggle('melting', !!g.puddle);
  foe.classList.toggle('horns', level===4 && b.pattern===2 && !b.dead);
  foe.classList.toggle('clockwork', g.event==='secret');
  foe.hidden = !!(g.mini || g.mode);
  $('stage').classList.toggle('flight', g.mode === 'flight');
  $('stage').classList.toggle('platform', g.mode === 'path');
  $('stage').classList.toggle('dark', g.dark > 0 && !reduce);
  if (art.dataset.form !== String(b.phase)) {
    art.dataset.form = b.phase;
    bg(art, b.phase === 1 ? l.sprite : 'b' + level + '-' + Math.min(3, b.phase));
    if (b.phase > 1) foe.className = 'morph';
  }
  if (g.elapsed - g.called > 1.3 && !b.dead && foe.className.startsWith('attack')) foe.className = '';
  if (b.dead) foe.className = 'out';
  art.classList.toggle('flash', b.flash > 0 && !reduce);
  drawObjects(g);
  drawClub(g);
  say('health', '♥ '.repeat(Math.max(0, p.hp)) + '♡ '.repeat(Math.max(0, p.maxhp - p.hp)));
  say('name', g.title || (g.mini ? 'Fábrica de canela' : l.boss));
  say('phase', g.mode === 'path' ? 'TRONCO ' + (g.at + 1) + ' / 12' : g.mode === 'tutorial' ? 'LECCIÓN ' + Math.min(6, g.step + 1) + ' / 6' : g.mini ? g.stars + ' / 7 estrellas   ·   ' + g.sent + ' / 10 jaulas' : b.secret ? 'IV · MEDIANOCHE' : 'FASE ' + b.phase);
  $('hp').style.width = 100 * (g.mode === 'path' ? g.far / 11 : g.mode === 'tutorial' ? g.step / 6 : g.mini ? g.stars / 7 : b.hp / b.max) + '%';
  $('charge').style.width = p.charge + '%';
  say('power', g.mini ? 'Dispara y recoge' : 'L  ✦  ' + (p.aurora ? 'Aurora' : 'Azúcar') + (p.charge >= 100 ? '  ¡LISTO!' : ''));
  say('weapon', (equipment().length > 1 && !g.mini ? 'I  ⇄  ' : 'J  ·  ') + p.weapon);
  say('dash', p.dashCD ? 'K   ' + p.dashCD.toFixed(1) + ' s' : 'K   Dash');
  say('points', g.score + ' pts  ·  ' + Math.floor(g.priorTime + g.elapsed) + ' s');
  say('call', g.intro > .62 && !g.event && !g.mode && !g.mini ?
    ['«¡Te vas a quedar de piedra!»','«¿Vienes a por la estrella?»','«¡A mi señal, soldados!»','«¿Qué caja eliges, galleta?»','«Tu luz se apaga aquí.»'][level] : g.tip ? g.tip : g.toastTime ? g.toast : g.elapsed - g.called < 1.38 ? g.call : '');
  $('slate').hidden = !(g.intro > 0 || g.over > 0);
  say('slate', g.over ? g.won ? '¡Bravo!' : '¡Vaya, migas!' : g.intro < .62 ? '¡A luchar!' : g.title || (g.mini ? 'Atrapa 7 estrellas' : l.name));
}
// Contador opcional con el tiempo real de requestAnimationFrame.
let meterStart = 0,
  meterCount = 0;
$('fpsToggle').onchange = () => {
  $('performanceMeter').hidden = !$('fpsToggle').checked;
  meterStart = 0;
  meterCount = 0;
};

function meter(now) {
  if ($('performanceMeter').hidden) return;
  if (!meterStart) meterStart = now;
  meterCount++;
  if (now - meterStart >= 1000) {
    say('performanceMeter', Math.round(1000 * meterCount / (now - meterStart)) + ' FPS');
    meterStart = now;
    meterCount = 0;
  }
}

