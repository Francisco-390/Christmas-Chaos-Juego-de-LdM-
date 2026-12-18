'use strict';
// Los retos usan su propia ficha. No escriben sobre la campaña.
const profile = {
  coins:0, played:0, wins:0, parries:0, masks:[], times:{}, owned:[],
  charm:'', suit:'', rate:1, keys:{}, ...readStorage('chaosClub5',{})
};
const saveClub = () => writeStorage('chaosClub5',profile);
const events = {
  rush:'Cinco seguidos', timed:'Contrarreloj', train:'Ensayo',
  duo:'Dúo local', challenge:'A un corazón', secret:'Don Tic Tac', mirror:'Noche polar'
};
const goods = [
  ['heart','Corazón de nata',4,'Una vida más a cambio de un 15 % de daño.'],
  ['dash','Papel de plata',6,'El impulso protege durante los primeros 65 ms.'],
  ['berry','Traje de mora',3,'Bufanda violeta.'],
  ['mint','Traje de menta',3,'Glaseado verde.'],
  ['gold','Traje de gala',5,'Tinta dorada de época.'],
  ['comet','Cometa',9,'Disparo guiado. También se consigue en Los puentes.'],
  ['pepper','Pimienta',7,'Un 10 % más de daño. El impulso tarda 0,25 s más en recargar.']
];
function visit(id) {
  if (id === 'jukebox') previewRecord(0);
  if (id === 'arcade') {
    $('secret').disabled = profile.masks.length < 5;
    say('secretHint', $('secret').disabled ? 'Vence a todos en Pesadilla para abrir el reloj. '+profile.masks.length+' / 5' : 'Don Tic Tac te espera en la torre.');
    patterns();
  }
  if (id === 'store') storeFront();
  if (id === 'book') {
    say('totals', profile.played+' duelos · '+profile.wins+' victorias · '+profile.parries+' rebotes · '+profile.coins+' monedas');
    $('bests').replaceChildren();
    for (const [k,v] of Object.entries(profile.times).sort()) el('record',$('bests'),'p').textContent=k+' · '+v.toFixed(2)+' s';
    if (!Object.keys(profile.times).length) say('bests','Gana un reto para registrar tu mejor tiempo.');
    if (profile.egg) say('eggHint','Encontraste la moneda escondida en el cartel.');
  }
  if (id==='settings') bindings();
  if (id==='paused') $('leaveArcade').hidden = !game?.event;
}
function storeFront() {
  say('wallet',profile.coins+' monedas de chocolate');
  $('shelves').replaceChildren();
  for (const [id,label,price,description] of goods) {
    const group = ['mint','gold','berry'].includes(id) ? 'suit' : 'charm';
    const row=el('setting',$('shelves'));
    el('',row,'span').textContent=label+' · '+description;
    const btn=el('',row,'button'), owned=profile.owned.includes(id);
    if(id==='comet' && (owned || badges.includes('path'))){
      btn.disabled=true;
      btn.textContent='En el arsenal';
      continue;
    }
    btn.disabled=!owned && profile.coins<price;
    btn.textContent=profile[group]===id ? 'Quitar' : owned ? 'Equipar' : 'Comprar · '+price;
    btn.onclick=()=>{
      if (!profile.owned.includes(id)) {
        if (profile.coins<price) return;
        profile.coins-=price;
        profile.owned.push(id);
      }
      if(id!=='comet') profile[group]=profile[group]===id ? '' : id;
      saveClub(); fx('bell'); storeFront();
    };
  }
}
$('hiddenStar').onclick=()=>{
  if (!profile.egg) { profile.egg=true; profile.coins++; saveClub(); }
  audio(); fx('bell'); show('book');
};
function option(id,text,value) {
  const o=el('',$(id),'option');
  o.textContent=text; o.value=String(value);
}
levels.forEach((l,i)=>option('rival',l.boss,i));
function patterns(){
  const l=levels[Number($('rival').value)||0];
  $('pattern').replaceChildren();
  l.attacks.forEach((a,i)=>option('pattern',a,i));
}
$('rival').onchange=patterns;
for (const key of Object.keys(events)) $(key).onclick=()=>launch(key);
function outfit(g) {
  g.rate=profile.rate;
  g.charm=profile.charm;
  if (g.charm==='heart') {
    g.p.hp=++g.p.maxhp;
    g.d={...g.d,damage:g.d.damage*.85};
  }
  if (g.charm==='pepper') g.d={...g.d,damage:g.d.damage*1.1};
  $('player').dataset.suit=profile.suit;
  $('world').classList.toggle('contrast',!!profile.contrast);
}
function launch(event, index, previous) {
  if (event==='secret' && profile.masks.length<5) return;
  const i=index ?? (event==='rush'?0:event==='secret'?2:Number($('rival').value)||0);
  const old=$('difficulty').value;
  $('difficulty').value=$('arcDifficulty').value;
  start(i,false,previous ? {score:previous.score,hits:previous.priorHits+previous.hits,time:previous.priorTime+previous.elapsed}:null);
  $('difficulty').value=old;
  const g=game,b=g.boss;
  g.event=event;
  g.title=events[event]+(event==='secret'?'':' · '+levels[i].boss);
  g.charm='';
  g.d=difficulties[g.dif];
  g.p.maxhp=event==='challenge'?1:g.d.health;
  g.p.hp=previous ? previous.p.hp : g.p.maxhp;
  if (['rush','timed','challenge'].includes(event)) g.rate=1;
  if (event==='duo') {
    g.partner={...g.p,x:373};
    b.hp=b.max=Math.round(b.hp*1.45);
  }
  if (event==='train') {
    g.drill=Number($('pattern').value)||0;
    b.phase=g.drill===4?3:Number($('actPractice').value)||1;
    g.boxes=$('boxes').checked;
    g.intro=.85;
  }
  if (event==='secret') {
    b.hp=b.max=475;
    g.call='¡Llegas tarde!';
  }
  resetView();
  if (event==='mirror') bg($('backdrop'),['castle','village','sky','factory','theatre'][level]);
  if (event==='secret') bg($('backdrop'),'theatre');
}
function exhibition(dt,g,b) {
  if (g.event==='train') b.hp=b.max;
  else b.phase=b.hp/b.max>.66?1:b.hp/b.max>.33?2:3;
  b.attackTimer-=dt;
  if (b.attackTimer>0 || g.events.length || g.hazards.some(stillDangerous)) return;
  b.sequence++;
  if (g.event==='train') {
    b.pattern=g.drill;
    if (b.pattern===4) finale(b);
    else if (b.pattern===5) nightmare(b);
    else {perform(b.pattern);attack(b);}
    return;
  }
  // Las agujas frenan en cada segundo y recuperan el tiempo perdido.
  b.pattern=(b.sequence-1)%3;
  perform(b.pattern);
  g.call=['Tic · salto','Tac · agáchate','¡Cambio de hora!'][b.pattern];
  const count=b.phase+1;
  for(let n=0;n<count;n++){
    const high=b.pattern===1 || b.pattern===2 && n%2===1;
    const dir=b.pattern===2?1:-1, y=GROUND-(high?76:27);
    later(n*1.35,()=>cue(.78,{lane:true,y,high,dir},()=>{
      const v=dir*(340+20*b.phase)*g.d.speed;
      spawn(dir>0?-36:952,y,v,0,high?17:23,'watch',{clock:v});
      tone(high?810:420,.13,sfxVol*.14,'triangle');
    }));
  }
  b.attackTimer=(count*1.35+1)*g.d.delay;
}
function account(g,won,total) {
  $('returnArcade').hidden=!g.event;
  $('rollEnd').hidden=!(won && campaign && level===4);
  if(g.mode || g.event==='train') return;
  profile.played++;
  profile.parries+=g.parries||0;
  if (won) {
    profile.wins++;
    const prize=({easy:1,normal:2,hard:3})[g.dif]*(g.event==='rush'?5:1);
    profile.coins+=prize;
    if(g.dif==='hard' && !g.event && !profile.masks.includes(level)) profile.masks.push(level);
    const name=(g.event==='rush'||g.event==='secret'?events[g.event]:g.title||levels[level].boss)+' · '+modes[g.dif];
    const elapsed=g.event==='rush'?g.priorTime+g.elapsed:g.elapsed;
    if(g.rate===1 && !g.charm && !g.helped){
      profile.times[name]=Math.min(profile.times[name]??Infinity,elapsed);
    }
    $('resultText').textContent+=' +'+prize+' monedas.';
    if(g.event==='secret') say('resultTitle','¡El tiempo vuelve a correr!');
    if(g.event==='rush') say('resultTitle','¡Cinco de cinco!');
    if(campaign && level===4) say('ending',{
      easy:'Con la estrella reparada, Ginger guio el trineo hasta la última casa.',
      normal:'Los cinco guardianes pusieron su luz en la estrella y compartieron la cena con Ginger.',
      hard:'A medianoche se abrió la torre del reloj. Alguien había escondido una sexta campanada.'
    }[g.dif]);
  } else if (g.timeout) say('resultText','Se agotaron los 75 segundos. Inténtalo de nuevo.');
  if (g.event==='secret') say('resultText',won?'Don Tic Tac se ha quedado sin cuerda. Ganaste '+({easy:1,normal:2,hard:3})[g.dif]+' monedas.':'El tic marca una pausa. Espera al avance de la aguja.');
  saveClub();
}
function clubStep(g,dt) {
  if (g.event==='timed' && g.elapsed>=75) {
    g.over=1;g.timeout=true;g.won=false;return true;
  }
  if(g.event==='mirror' && g.elapsed%7<2) g.dark=2-g.elapsed%7;
  if(profile.assist && g.dif==='easy' && !g.event && !g.mode && !g.mini && g.p.y===GROUND && !g.p.duck){
    const danger=g.hazards.some(h=>h.vx && (g.p.x-h.x)/h.vx>0 && (g.p.x-h.x)/h.vx<.23 && h.y>GROUND-48);
    if(danger){pressed.add('Space');g.helped=true;}
  }
  const q=g.partner;
  if(!q) return false;
  const move=Number(down('KeyH'))-Number(down('KeyF'));
  for(const key of ['dash','dashCD','shootCD','recoil']) q[key]=Math.max(0,q[key]-dt);
  const standing = q.y>=GROUND || q.grounded;
  q.duck=down('KeyG') && standing && !q.dash;
  if(tap('KeyT') && standing && !q.duck) q.vy=-735;
  if(tap('KeyB') && !q.dashCD){q.dash=.155;q.dashCD=.86;q.dir=move||1;}
  q.vx=q.dash?q.dir*930:move*(q.duck?145:364);
  if (g.ice && !q.dash && !q.duck && standing) {
    q.vx=(q.slide||0)+clamp(q.vx-(q.slide||0),-1850*dt,1850*dt);
  }
  q.slide=q.dash?0:q.vx;
  q.x=clamp(q.x+(q.vx+(g.push||0))*dt,46,805);
  q.vy+=1750*dt;
  q.y=Math.min(GROUND,q.y+q.vy*dt);
  const a=g.branch;
  q.grounded=!!a && q.vy>=0 && Math.abs(q.x-a.x)<100 && q.y>=a.y && q.y-a.y<15;
  if(q.grounded)q.y=a.y;
  if(q.y>=GROUND || q.grounded)q.vy=0;
  if(down('KeyV') && !q.shootCD)fire(g,q);
  return false;
}
function partnerHit(g,h) {
  const q=g.partner;
  return !!q && Math.hypot(Math.max(0,Math.abs(h.x-q.x)-19),Math.max(0,q.y-(q.duck?52:77)-h.y,h.y-q.y+5))<h.r;
}
function drawClub(g) {
  const q=g.partner, bar=$('modeBar');
  $('partner').hidden=!q;
  if(q){
    place($('partner'),q.x,q.y);
    $('partner').classList.toggle('immune',g.p.inv>0);
    $('partnerPose').className='ginger '+state(q,g);
  }
  $('world').classList.toggle('showBoxes',!!g.boxes);
  $('world').classList.toggle('clockFight',g.event==='secret');
  if(g.event==='secret') {
    const art='reloj'+(g.boss.phase===3?2:g.elapsed-g.called<.85||g.boss.phase===2?1:0);
    if($('bossArt').dataset.clock!==art || $('bossArt').dataset.clockPhase!==String(g.boss.phase)){
      bg($('bossArt'),art);$('bossArt').dataset.clock=art;
      $('bossArt').dataset.clockPhase=String(g.boss.phase);
    }
  } else $('bossArt').dataset.clock='';
  if(g.boxes) {
    $('player').style.setProperty('--height',g.p.duck?'47px':'72px');
    for (const h of g.hazards) h.node?.style.setProperty('--diameter',h.r*2+'px');
  }
  bar.hidden=!g.event;
  if (g.event) say('modeBar',g.event==='train'?levels[level].attacks[g.drill]+' · '+g.hits+' golpes':
    g.event==='timed'?Math.max(0,75-g.elapsed).toFixed(1)+' s':
    g.event==='rush'?'Acto '+(level+1)+' de 5 · '+(g.priorTime+g.elapsed).toFixed(1)+' s':events[g.event]);
}

// La asignación solo afecta al teclado. Mando y táctil usan acciones internas.
const remapLabels={KeyA:'Izquierda',KeyD:'Derecha',KeyS:'Agacharse',Space:'Saltar',KeyJ:'Disparo',KeyK:'Impulso',KeyL:'Especial',KeyI:'Arma',KeyO:'Cambiar especial',KeyU:'Fijar puntería'};
function mapped(code){
  const found=Object.keys(profile.keys).find(k=>profile.keys[k]===code);
  return found || (profile.keys[code] ? '' : code);
}
function bindings(){
  $('binds').replaceChildren();
  for(const [key,text] of Object.entries(remapLabels)){
    const row=el('setting',$('binds'));
    el('',row,'span').textContent=text;
    const btn=el('',row,'button');
    btn.textContent=profile.keys[key]||key;
    btn.onclick=()=>{
      btn.textContent='Pulsa una tecla';
      btn.onblur=()=>{btn.textContent=profile.keys[key]||key;btn.onkeydown=null;};
      btn.onkeydown=e=>{
        e.preventDefault();e.stopPropagation();
        if(e.code==='Escape'){bindings();return;}
        if(!/^(Key[A-Z]|Digit[0-9]|Space)$/.test(e.code)||['KeyR','KeyW','KeyT','KeyF','KeyG','KeyH','KeyV','KeyB'].includes(e.code)){
          btn.textContent='Tecla reservada';return;
        }
        const original=profile.keys[key]||key;
        const other=Object.keys(remapLabels).find(k=>(profile.keys[k]||k)===e.code);
        if(other)profile.keys[other]=original;
        profile.keys[key]=e.code;
        saveClub();bindings();
      };
    };
  }
}
$('defaults').onclick=()=>{profile.keys={};saveClub();bindings();};
$('tempo').value=String(profile.rate);
$('tempo').onchange=()=>{profile.rate=Number($('tempo').value);saveClub();};
for(const id of ['contrast','assist']){
  $(id).checked=!!profile[id];
  $(id).onchange=()=>{profile[id]=$(id).checked;saveClub();};
}

// El gramófono reutiliza las partituras de cada guardián.
let jukeboxTrack=-1;
const records=['Bajo cero','Las luces del lago','Marcha de latón','Trile en el teatro','Medianoche'];
function previewRecord(index){
  jukeboxTrack=index;
  beat=musicTimer=0;
  $('showcase').replaceChildren();
  for(const key of [levels[index].sprite,'b'+index+'-2','b'+index+'-3']){
    const img=el('',$('showcase'),'img');
    img.src='assets/'+key+'.webp';img.alt=levels[index].boss;
  }
  say('trackTitle',levels[index].boss+' · '+records[index]);
}
records.forEach((name,i)=>{
  const button=el('',$('discs'),'button');
  button.textContent=name;
  button.onclick=()=>{audio();previewRecord(i);};
});
$('stopDisc').onclick=()=>{jukeboxTrack=-1;say('trackTitle','Disco detenido');};
