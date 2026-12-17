'use strict';
const $=id=>document.getElementById(id);
const canvas=$('canvas'), c=canvas.getContext('2d'), W=1280,H=720,GROUND=610;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=(a,b)=>a+Math.random()*(b-a);
const levels=[
 {name:'La aldea helada',boss:'Barón Escarcha',bg:'village',sprite:'snowman',hp:380,color:'#94dbe8',attacks:["Alud de hielo", "Pisadas de escarcha", "Bola con efecto", "Cortina de hielo"]},
 {name:'El lago de cristal',boss:'Don Abeto',bg:'sky',sprite:'pine',hp:420,color:'#66edb3',attacks:["Guirnalda doble", "Bosque de espinas", "Agujas de pino", "Viento del oeste"]},
 {name:'La fábrica rebelde',boss:'General Cascabel',bg:'factory',sprite:'nutcracker',hp:460,color:'#f7bf62',attacks:["Expreso de medianoche", "Tiro al blanco", "Cadena de montaje", "Marcha atrás"]},
 {name:'El teatro encantado',boss:'Bufón Resorte',bg:'theatre',sprite:'jack',hp:500,color:'#ff8db7',attacks:["Regalos de goma", "Cambio de ritmo", "Dominó de cajas", "Truco de espejos"]},
 {name:'La noche eterna',boss:'Krampus',bg:'castle',sprite:'krampus',hp:540,color:'#dca6f5',attacks:["La pinza", "El saco maldito", "Danza del inframundo", "Última campanada"]}
];
const finales=['Ventisca blanca','Raíces en fuga','Tren sin frenos','El telón de cajas','Las puertas del invierno'];
levels.forEach((l,i)=>l.attacks.push(finales[i]));
const images={};for(const key of ['theatre','ginger_run','ginger_jump','ginger_shoot',...levels.map(l=>l.sprite+'_attack'),'sky','pine','jack','village','factory','castle','ginger','snowman','nutcracker','krampus']){const i=new Image();i.src='assets/'+key+(['sky','village','factory','castle','theatre'].includes(key)?'.webp':'.png');images[key]=i;}
const ready=i=>i&&i.complete&&i.naturalWidth;
const keys=new Set(), pressed=new Set();let screen='home',active=false,paused=false,level=0,campaign=false,game=null,last=0,sceneTime=0,scoreSaved=false,finished=false;
const difficulties={easy:{health:5,speed:.76,delay:1.28,damage:1.35,mult:.85},normal:{health:3,speed:1,delay:1,damage:1,mult:1},hard:{health:2,speed:1.22,delay:.79,damage:.9,mult:1.3}};
let musicVol=.45,sfxVol=.7,muted=false,reduce=false;
function readStorage(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function writeStorage(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const opts=readStorage('chaosSettings',{});musicVol=opts.music??.45;sfxVol=opts.sfx??.7;reduce=!!opts.reduce;muted=!!opts.muted;
$('music').value=musicVol;$('sfx').value=sfxVol;$('reduce').checked=reduce;
function settings(){writeStorage('chaosSettings',{music:musicVol,sfx:sfxVol,reduce,muted});$('game').classList.toggle('reduced',reduce);$('sound').textContent=muted?'♪̸':'♫';}
settings();
let ac, musicTimer=0, beat=0;
function audio(){try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});}catch{}}
function tone(freq,duration,vol,type='triangle',end=freq,delay=0){if(!ac||muted||vol<=0)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+duration+.01);}
function fx(name){const v=sfxVol*.12;switch(name){case 'shot':tone(880,.065,v*.27,'triangle',320);break;case 'jump':tone(260,.16,v*.6,'triangle',680);break;case 'dash':tone(150,.14,v,'sawtooth',750);break;case 'hit':tone(170,.25,v,'square',55);break;case 'bell':tone(1300,.3,v*.7,'sine',900);tone(1750,.25,v*.3,'sine');break;case 'special':tone(180,.5,v,'sawtooth',1300);break;case 'win':for(let i=0;i<5;i++)tone([262,330,392,523,659][i],.4,v,'triangle', [262,330,392,523,659][i],i*.12);break;case 'click':tone(480,.08,v*.5);break;case 'warn':tone(160,.22,v*.44,'triangle',120);}}
function music(dt){if(!ac||muted||paused)return;musicTimer-=dt;if(musicTimer>0)return;const combat=active, step=combat?(game.mini?.166:.196-level*.006-(game.boss.phase-1)*.012):.25;musicTimer=step*(beat%2===0?1.18:.82);const seq=[0,7,10,9,7,3,5,7,0,3,7,12,10,7,5,3],bass=[130.81,130.81,155.56,174.61];const root=bass[Math.floor(beat/16)%4],note=seq[beat%16];if(beat%2===0)tone(root*(beat%4===0?1:1.5),step*1.6,musicVol*.055,'triangle',root*.995);tone(root*2*Math.pow(2,note/12),step*.82,musicVol*.035,'triangle');if(beat%4===2){tone(root*2*1.189,.13,musicVol*.019,'triangle');tone(root*3,.13,musicVol*.018,'triangle');}if(combat&&beat%4===0)tone(125,.14,musicVol*.092,'sine',39);if(combat&&beat%8===5)tone(root*3,.16,musicVol*.024,'square',root*2.99);if(beat%2)tone(2100,.035,musicVol*.009,'square',1200);beat++;}
function show(id){if(id==='select'){$('choices').hidden=false;$('campaign').textContent='Aventura completa ✦'}if(id==='home')refreshHome();screen=id;document.querySelectorAll('.screen').forEach(el=>el.hidden=el.id!==id);active=id==='play'||id==='paused';paused=id==='paused';$('pause').hidden=!active;$('game').classList.toggle('playing',active);$('touch').hidden=id!=='play'||!matchMedia('(pointer:coarse)').matches;if(document.activeElement?.blur)document.activeElement.blur();if(id==='ranking')renderScores();if(id==='home'){game=null;finished=false;}keys.clear();pressed.clear();}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{audio();fx('click');show(b.dataset.open);});
$('sound').onclick=()=>{audio();muted=!muted;settings();};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen();}catch{}};
$('music').oninput=e=>{musicVol=+e.target.value;settings();};$('sfx').oninput=e=>{sfxVol=+e.target.value;settings();};$('reduce').onchange=e=>{reduce=e.target.checked;settings();};
const controlCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyS','KeyJ','KeyK','KeyL','Space','ShiftLeft','ShiftRight','Escape','KeyW','KeyU','KeyI'];
window.addEventListener('keydown',e=>{if(screen==='story'&&['Space','Enter','Escape'].includes(e.code)){e.preventDefault();if(!e.repeat){audio();if(e.code==='Escape')show('home');else advanceStory()}return}
if(screen==='workshop'&&e.code==='Space'){e.preventDefault();if(!e.repeat)beginMini();return}if(e.code==='KeyR'&&screen==='result'&&!e.repeat&&!['INPUT'].includes(document.activeElement.tagName)){$('retry').click();return}
if(['INPUT','SELECT'].includes(document.activeElement?.tagName))return;if(controlCodes.includes(e.code)&&(active||e.code==='Escape'))e.preventDefault();if(!keys.has(e.code))pressed.add(e.code);keys.add(e.code);if(e.code==='Escape'&&!e.repeat&&active)togglePause();});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();pressed.clear();if(active&&!paused)togglePause();});
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);pressed.add(k);audio()};const release=()=>keys.delete(k);b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;});
let padOld=new Set();function pollPad(){const p=navigator.getGamepads?.()[0];let now=new Set();if(p){if(p.axes[0]<-.35||p.buttons[14]?.pressed)now.add('ArrowLeft');if(p.axes[0]>.35||p.buttons[15]?.pressed)now.add('ArrowRight');if(p.axes[1]>.5||p.buttons[13]?.pressed)now.add('ArrowDown');for(const [n,k] of [[0,'Space'],[2,'KeyJ'],[1,'KeyK'],[3,'KeyL'],[5,'KeyI']])if(p.buttons[n]?.pressed)now.add(k);if(p.buttons[9]?.pressed)now.add('Escape');}for(const k of padOld)if(!now.has(k))keys.delete(k);for(const k of now)if(!padOld.has(k)){pressed.add(k);keys.add(k);if(k==='Escape'&&active)togglePause();}padOld=now;}
const down=(...ks)=>ks.some(k=>keys.has(k)), tap=(...ks)=>ks.some(k=>pressed.has(k));
function start(i,all=false,carry=null){audio();level=i;campaign=all;finished=false;scoreSaved=false;$('ice').hidden=!unlocked;$('special').hidden=false;let dif=$('difficulty').value, d=difficulties[dif], l=levels[i];game={dif,d,elapsed:0,intro:1.8,p:{x:220,y:GROUND,vx:0,vy:0,w:54,h:89,hp:d.health,maxhp:d.health,face:1,recoil:0,inv:0,dash:0,dashCD:0,shootCD:0,charge:0,coyote:0,buffer:0,duck:false},boss:{x:1015,y:GROUND,hp:l.hp,max:l.hp,phase:1,attackTimer:.48,wind:0,pattern:0,sequence:0,flash:0,dead:false},shots:[],hazards:[],particles:[],bells:[],score:carry?.score??0,priorTime:carry?.time??0,priorHits:carry?.hits??0,hits:0,damage:0,fired:0,shake:0,toast:'',toastTime:0,over:0,won:false,chapterCarry:carry,events:[],wave:0,marks:[],trails:[]};if(all)writeStorage('chaosCampaign2',{i,carry,dif});show('play');}
levels.forEach((l,i)=>{const a=document.createElement('button');a.className='level';a.innerHTML='<img src="assets/'+l.sprite+'.png" alt=""><div><small>ACTO '+(i+1)+'</small><h3>'+l.boss+'</h3><span>'+l.name+'</span></div>';a.onclick=()=>start(i);$('choices').append(a)});
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>start(+b.dataset.level));$('campaign').onclick=()=>start(0,true);
function togglePause(){if(!game||finished)return;if(paused)show('play');else show('paused');}
$('pause').onclick=togglePause;$('resume').onclick=togglePause;$('restart').onclick=()=>game.mini?beginMini():start(level,campaign,game?.chapterCarry);$('retry').onclick=()=>start(level,campaign,game?.chapterCarry);
$('next').onclick=()=>{if(level<4)start(level+1,true,{score:game.score,time:game.priorTime+game.elapsed,hits:game.priorHits+game.hits});};
function burst(x,y,color,n=12,speed=180){for(let i=0;i<n;i++){let a=rnd(0,Math.PI*2),v=rnd(35,speed);game.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.25,.65),max:.65,color,r:rnd(2,7)});}}
function hurt(){const p=game.p;if(p.inv>0||game.over)return;p.hp--;p.inv=1.05;game.hits++;game.shake=.22;fx('hit');burst(p.x,p.y-48,'#ffb396',22);if(p.hp<=0){game.over=1.1;game.won=false;}}
function finish(won){if(finished)return;finished=true;if(won&&campaign&&level===4)writeStorage("chaosCampaign2",null);let g=game,p=g.p;const total=Math.floor((g.priorTime+g.elapsed)*10)/10,totalHits=g.priorHits+g.hits;const rank=won?(totalHits===0?'S':totalHits<=1?'A':totalHits<=3?'B':'C'):'—';if(won){g.score+=Math.round((1200+p.hp*350+Math.max(0,600-g.elapsed*8))*g.d.mult);fx('win');}const advance=won&&campaign&&level<4;if(advance)writeStorage('chaosCampaign2',{i:level+1,dif:g.dif,carry:{score:g.score,time:g.priorTime+g.elapsed,hits:totalHits}});$('medal').textContent=rank==='—'?'✧':rank;$('resultTitle').textContent=won?(advance?'¡Estrella recuperada!':campaign?'¡Navidad salvada!':'¡Jefe derrotado!'):'¡Vaya, migas!';$('resultText').textContent=won?(advance?'Una pieza más. La aventura continúa.':campaign?'La estrella vuelve a brillar gracias a Ginger.':'Has vencido a '+levels[level].boss+'.'):'Le quedaba un '+Math.ceil(g.boss.hp/g.boss.max*100)+' % de vida. '+['Salta las bolas bajas y corre al ver el hielo.','Cambia de hueco cuando broten las raíces.','Espera a que se fije la mira y salta.','Mira dónde va a botar cada caja.','Vigila ambos lados y sal de las columnas.'][level];$('stats').innerHTML='';for(const [v,k] of [[g.score,'Puntos'],[total.toFixed(1)+' s','Tiempo'],[totalHits,'Golpes']]){let el=document.createElement('div'), strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=v;small.textContent=k;el.append(strong,small);$('stats').append(el);} $('next').hidden=!advance;$('savebox').hidden=advance||!won;$('saveScore').disabled=false;$('saveScore').textContent='Guardar récord';$('retry').textContent='Reintentar · R';show('result');}
$('saveScore').onclick=()=>{if(scoreSaved||!game||!game.won)return;const g=game,items=readStorage('chaosScores',[]);items.push({name:$('nickname').value.trim().slice(0,20)||'Ginger',score:g.score,time:g.priorTime+g.elapsed,mode:campaign?'Aventura':levels[level].name,difficulty:g.dif});items.sort((a,b)=>b.score-a.score||a.time-b.time);if(writeStorage('chaosScores',items.slice(0,20))){scoreSaved=true;$('saveScore').disabled=true;$('saveScore').textContent='¡Guardado!';}else $('saveScore').textContent='No se pudo guardar';};
function renderScores(){const box=$('scores');box.replaceChildren();let items=readStorage('chaosScores',[]);if(!items.length){let p=document.createElement('div');p.className='empty';p.textContent='Todavía no hay récords. ¡Sé el primero!';box.append(p);}items.slice(0,8).forEach((a,i)=>{let r=document.createElement('div');r.className='score-row';let n=document.createElement('strong');n.textContent='#'+(i+1);let who=document.createElement('div');who.textContent=a.name;let small=document.createElement('small');small.textContent=a.mode+' · '+({easy:'Tranquila',normal:'Clásica',hard:'Caótica'}[a.difficulty]||'Clásica')+' · '+a.time.toFixed(1)+' s';who.append(small);let pts=document.createElement('strong');pts.textContent=a.score;r.append(n,who,pts);box.append(r);});}
// Cada compás programa sus avisos y sus impactos en el mismo reloj de juego.
function later(delay,run){game.events.push({delay,run})}
function cue(duration,shape,fire){
 const mark={...shape,t:duration,duration};
 game.marks.push(mark);
 later(duration,()=>{mark.t=0;fire()});
}
function spawn(x,y,vx,vy,r,kind,extra={}){
 let h={x,y,vx,vy,r,kind,g:0,life:8,rot:0,age:0,...extra};game.hazards.push(h);return h
}
function lane(delay,kind,high=false,back=false,pair=false){
 later(delay,()=>{
 const speed=(385+level*14+game.boss.phase*16)*game.d.speed;
 const y=GROUND-(high?76:27),x=back?-28:926,dir=back?1:-1;
 cue(.68,{x,y,dir,high,lane:true},()=>{
 spawn(x,y,dir*speed,0,high?18:24,kind);
 if(pair)spawn(x-dir*70,y,dir*speed,0,21,kind);
 fx('warn')
 })
 })
}
function column(delay,x,kind){
 later(delay,()=>{
 const up=kind==='root',a=clamp(typeof x==='function'?x():x,38,823);
 cue(.83,{x:a,up},()=>spawn(a,up?GROUND:70,0,(up?-670:740)*game.d.speed,25,kind))
 })
}
function track(delay,kind){column(delay,()=>game.p.x,kind)}
function curtain(delay,kind,offset){
 for(let x=offset;x<865;x+=175)column(delay,x,kind)
}
function snipe(delay,kind,count=1){
 later(delay,()=>{
 let x=940,y=385,tx=game.p.x,ty=game.p.y-39,a=Math.atan2(ty-y,tx-x);
 cue(.72,{x,y,tx,ty,aim:true},()=>{
 for(let j=0;j<count;j++){
 let angle=a+(j-(count-1)/2)*.24,v=520*game.d.speed;
 spawn(x,y,Math.cos(angle)*v,Math.sin(angle)*v,16,kind)
 }
 })
 })
}
function bounce(delay,kind){
 later(delay,()=>{
 let tx=clamp(game.p.x,78,770),time=1.13/game.d.speed;
 cue(.56,{x:tx,bounce:true},()=>spawn(925,392,(tx-925)/time,-285,22,kind,{g:2*(196+285*time)/time**2,rebound:true}))
 })
}
function attack(b){
 const n=b.pattern,p=b.phase,more=p>1,last=p===3;
 let duration=3.45;
 switch(level*4+n){
 case 0:lane(0,'snow',false,false,more);if(more)lane(1.34,'snow',true);break;
 case 1:track(0,'ice');track(.64,'ice');if(more)track(1.28,'ice');if(last)track(1.92,'ice');break;
 case 2:bounce(0,'snow');if(more)bounce(1.24,'snow');break;
 case 3:curtain(0,'ice',85);if(more)curtain(1.25,'ice',170);break;
 case 4:lane(0,'leaf',true);lane(1.18,'leaf',false,false,more);break;
 case 5:curtain(0,'root',105);curtain(1.1,'root',18);if(last)curtain(2.2,'root',105);break;
 case 6:snipe(0,'leaf',3);if(more)snipe(1.28,'leaf',3);break;
 case 7:lane(0,'leaf',false,true);lane(1.97,'leaf',false,false,more);duration=4.35;break;
 case 8:lane(0,'train',false,false,true);lane(1.36,'gear',true);break;
 case 9:snipe(0,'gear');snipe(.76,'gear');if(more)snipe(1.52,'gear');break;
 case 10:curtain(0,'gift',55);curtain(1.12,'gift',142);if(last)curtain(2.24,'gift',55);duration=4;break;
 case 11:lane(0,'gear',true,true);lane(1.52,'train',false,true,more);break;
 case 12:bounce(0,'gift');bounce(1.25,'gift');break;
 case 13:lane(0,'confetti',true);lane(1.08,'gift');if(more)lane(2.2,'confetti',true);duration=4.4;break;
 case 14:for(let j=0;j<6;j++)column(j*.19,more?804-j*150:50+j*150,'gift');if(last)track(1.55,'gift');break;
 case 15:snipe(0,'confetti',3);track(.96,'root');if(more)track(1.65,'root');break;
 case 16:lane(0,'orb',false,false,true);lane(1.97,'orb',true,true);duration=4.25;break;
 case 17:track(0,'gift');track(.6,'gift');snipe(1.28,'orb',more?3:1);break;
 case 18:curtain(0,'root',45);curtain(1.07,'gift',132);curtain(2.22,'root',45);duration=4.1;break;
 case 19:snipe(0,'orb',3);snipe(1.1,'orb',3);if(more)lane(2,'orb',false,false,last);duration=4.35;break;
 }
 if(last&&[0,4,8,12].includes(level*4+n)){track(2.45,level===1?'root':'gift');duration=4.55}
 if(b.sequence%2===0)game.bells.push({x:rnd(160,665),y:GROUND-rnd(105,165),life:5});
 b.attackTimer=Math.max(duration-.6,duration*game.d.delay-(p-1)*.19);
}
// Cada jefe reserva una secuencia para la fase final.
function finale(b){
 const g=game;
 b.wind=1.07;b.finalUsed=true;b.pattern=4;b.attackTimer=5.55;fx('special');
 if(level===0){
 // Dos avalanchas que dejan libre un pasillo distinto.
 for(let j=0;j<3;j++){
 let gap=[2,4,1][j];
 for(let k=0;k<7;k++)if(k!==gap)column(j*1.35,47+k*126,'ice')
 }
 }else if(level===1){
 // Las raíces persiguen a Ginger y después salen en sentido inverso.
 for(let j=0;j<6;j++)column(j*.24,64+140*j,'root');
 for(let j=0;j<6;j++)column(2.4+j*.24,764-140*j,'root')
 }else if(level===2){
 lane(0,'train',false,false,true);lane(1.15,'gear',true);lane(2.42,'train',false,false,true);
 }else if(level===3){
 for(let j=0;j<3;j++){
 let gap=[5,3,1][j];
 for(let k=0;k<7;k++)if(k!==gap)column(j*1.25,44+126*k,'gift')
 }
 }else{
 // Una oleada desde cada lateral y un remate dirigido.
 lane(0,'orb',false,true);lane(1.84,'orb',false,false,true);snipe(3.55,'orb',3);
 b.attackTimer=6
 }
}

function combat(dt,g,b){
 let phase=b.hp/b.max>.65?1:b.hp/b.max>.32?2:3;
 if(phase!==b.phase){
 b.phase=phase;g.toast='FASE '+phase+'  •  '+(phase===2?'¡Sube el ritmo!':'¡Último asalto!');g.toastTime=1.15;
 burst(b.x,b.y-150,levels[level].color,34,270);g.shake=.18;fx('bell')
 }
 b.wind=Math.max(0,b.wind-dt);b.attackTimer-=dt;
 if(b.attackTimer<=0){
 if(phase===3&&!b.finalUsed){finale(b);return}
 if(!b.deck?.length){
 let deck=[0,1,2,3];
 if(b.sequence){for(let j=3;j>0;j--){let k=Math.floor(Math.random()*(j+1));[deck[j],deck[k]]=[deck[k],deck[j]]}
 if(deck[0]===b.pattern)deck.reverse()}
 b.deck=deck
 }
 b.pattern=b.deck.shift();b.sequence++;b.wind=1.07;fx('warn');attack(b)
 }
}
function fire(g,p){
 const spread=p.spread,angle=spread?.155:0;
 p.shootCD=spread?.49:.13;p.recoil=.14;g.fired++;
 const x=p.x+p.face*52,y=p.y-(p.duck?32:62);
 for(let j=spread?-2:0;j<=(spread?2:0);j++){
 let speed=spread?820:920;
 g.shots.push({x,y,vx:speed*p.face*Math.cos(j*angle),vy:speed*Math.sin(j*angle),life:spread?.35:1.55,r:spread?10:8,spread,damage:spread?3.05:2.1})
 }
 if(spread){tone(135,.23,sfxVol*.18,'sawtooth',32);tone(300,.09,sfxVol*.09,'square',60);burst(x,y,'#ffb44d',12,170);g.shake=.07}
 else fx('shot')
}
function update(dt){
 let g=game,p=g.p,b=g.boss;
 if(g.intro>0){g.intro-=dt;return}
 if(g.over>0){g.over-=dt;if(g.over<=0){if(g.mini)endMini();else finish(g.won);return}}
 else{
 g.elapsed+=dt;
 for(let k of ['inv','dashCD','shootCD','dash','recoil'])p[k]=Math.max(0,(p[k]||0)-dt);
 const move=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'));
 p.duck=down('KeyS','ArrowDown')&&p.y>=GROUND-1&&!p.dash;
 if(!p.dash)p.face=move||1;
 if(g.mini||down('KeyU'))p.face=1;
 if(p.y>=GROUND-.1)p.coyote=.105;else p.coyote-=dt;
 if(tap('Space','ArrowUp','KeyW'))p.buffer=.12;else p.buffer-=dt;
 if(p.buffer>0&&p.coyote>0&&!p.duck&&!p.dash){
 p.vy=-735;p.buffer=p.coyote=0;fx('jump');burst(p.x,p.y,'#fff6dc',7,75)
 }
 if(tap('KeyK','ShiftLeft','ShiftRight')&&!p.dashCD){
 p.dash=.155;p.dashCD=.86;p.dir=move||p.face;p.duck=false;fx('dash');burst(p.x,p.y-35,'#f9d79c',12)
 }
 p.vx=p.dash?p.dir*930:move*(p.duck?145:364);
 p.x=clamp(p.x+p.vx*dt,46,g.mini?1025:805);
 p.vy+=1750*dt;p.y+=p.vy*dt;if(p.y>=GROUND){p.y=GROUND;p.vy=0}
 if(tap('KeyI')&&unlocked&&!g.mini){p.spread=!p.spread;fx('click')}
 if((down('KeyJ')||tap('KeyJ'))&&!p.shootCD)fire(g,p);
 if(!g.mini&&tap('KeyL')&&p.charge>=100){
 g.wave=.55;p.charge=0;b.hp=Math.max(0,b.hp-30*g.d.damage);b.flash=.2;g.shake=.26;
 g.hazards=[];g.score+=150;fx('special');burst(b.x,b.y-150,'#ffdf84',55,370)
 }
 g.wave=Math.max(0,g.wave-dt);
 if(g.mini)workshop(dt,g,p);else combat(dt,g,b);
 for(let m of g.marks)m.t-=dt;
 for(let e of g.events){e.delay-=dt;if(e.delay<=0)e.run()}
 g.events=g.events.filter(e=>e.delay>0);g.marks=g.marks.filter(m=>m.t>0);
 for(const s of g.shots){
 s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
 if(s.life<=0||s.y>GROUND){s.life=0;continue}
 if(g.mini){hitLock(g,s);continue}
 if(s.x>b.x-118&&s.x<b.x+120&&s.y>GROUND-300&&s.y<GROUND-10){
 s.life=0;b.hp=Math.max(0,b.hp-s.damage*g.d.damage);p.charge=Math.min(100,p.charge+s.damage*.56);
 g.score+=Math.round(s.damage*4);g.damage++;b.flash=.045;burst(s.x,s.y,'#ffe2a1',3,90)
 }}
 for(const h of g.hazards){
 h.tail??=[];h.tail.unshift([h.x,h.y]);if(h.tail.length>8)h.tail.pop();
 h.x+=h.vx*dt;h.y+=h.vy*dt;h.vy+=h.g*dt;h.rot+=dt*3;h.life-=dt;h.age+=dt;
 if(h.rebound&&h.y+h.r>GROUND){h.y=GROUND-h.r;h.vy=-530;h.g=1150;h.rebound=false;burst(h.x,h.y,'#ffecb4',6)}
 if(h.y< -110||h.y>GROUND+45||h.x<-120||h.x>W+100)h.life=0;
 // La colisión se comprueba también durante el dash.
 const dx=Math.max(0,Math.abs(h.x-p.x)-19),dy=Math.max(0,p.y-(p.duck?43:80)-h.y,h.y-p.y+5);
 if(h.life>0&&dx*dx+dy*dy<h.r*h.r){hurt();h.life=0;burst(h.x,h.y,'#ffdbb0',9)}
 }
 for(const bell of g.bells){bell.life-=dt;if(Math.hypot(bell.x-p.x,bell.y-(p.y-40))<55){bell.life=0;p.charge=Math.min(100,p.charge+26);g.score+=100;fx('bell');burst(bell.x,bell.y,'#ff92ca',14)}}
 if(!g.mini&&b.hp<=0&&!g.over){g.won=true;g.over=1.6;b.dead=true;g.hazards=[];g.shots=[];g.marks=[];g.shake=.4;burst(b.x,b.y-140,'#ffdf89',110,500);fx('special')}
 }
b.flash=Math.max(0,b.flash-dt);g.shake=Math.max(0,g.shake-dt);g.toastTime=Math.max(0,g.toastTime-dt);for(const q of g.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=350*dt;}
g.particles=g.particles.filter(q=>q.life>0).slice(-450);g.shots=g.shots.filter(q=>q.life>0&&q.x<W+50&&q.x>-50);g.hazards=g.hazards.filter(q=>q.life>0);g.bells=g.bells.filter(q=>q.life>0);}
const flakes=Array.from({length:105},()=>({x:rnd(0,W),y:rnd(0,H),r:rnd(1,3.8),s:rnd(10,55),o:rnd(.2,.8)}));
function bg(i,t){let im=images[levels[i].bg];if(ready(im)){c.save();c.drawImage(im,0,0,W,H);c.restore()}else{let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,['#193b50','#57372c','#211f46'][i]);g.addColorStop(1,'#768b97');c.fillStyle=g;c.fillRect(0,0,W,H);}c.fillStyle='rgba(12,28,34,.10)';c.fillRect(0,0,W,H);if(!reduce)for(const f of flakes){c.globalAlpha=f.o;c.fillStyle=i===2?'#ffd18d':'#fff';c.beginPath();c.arc((f.x+Math.sin(t*.4+f.y)*35+W)%W,(f.y+t*f.s)%H,f.r,0,Math.PI*2);c.fill();}c.globalAlpha=1;}
function ellipse(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();}
function label(t,x,y,size=24,color='#fff0c8',align='center'){c.font='bold '+size+'px Georgia';c.textAlign=align;c.lineWidth=5;c.strokeStyle='#182a2d';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y);}
function drawSprite(key,x,y,w,h,flip=false,rot=0,squash=1,alpha=1){let im=images[key];c.save();c.translate(x,y);c.rotate(rot);c.scale(flip?-1:1,squash);c.globalAlpha=alpha;if(ready(im)){let ratio=im.width/im.height;let actualW=Math.min(w,h*ratio),actualH=actualW/ratio;c.drawImage(im,-actualW/2,-actualH,actualW,actualH);}else{ellipse(0,-h/2,w/2,h/2,'#c68b51');}c.restore();}
function star(x,y,r,col){c.fillStyle=col;c.strokeStyle='#583b35';c.lineWidth=2;c.beginPath();for(let j=0;j<10;j++){let a=j*Math.PI/5-Math.PI/2,rr=j%2?r*.42:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();c.stroke();}
function drawHazard(h){c.save();c.translate(h.x,h.y);c.rotate(['train','ice'].includes(h.kind)?0:h.rot);c.lineWidth=3;c.strokeStyle='#292d31';let r=h.r;
if(['leaf','confetti','root'].includes(h.kind)){star(0,0,r,h.kind==='confetti'?'#ff82b4':'#63efaf');ellipse(0,0,6,6,'#fff6b8')}
else if(h.kind==='gift'){c.fillStyle='#be3c40';c.fillRect(-r,-r,r*2,r*2);c.strokeRect(-r,-r,r*2,r*2);c.fillStyle='#f8ca6c';c.fillRect(-4,-r,8,r*2);c.fillRect(-r,-4,r*2,8);
 c.strokeStyle='#ffdc81';c.lineWidth=4;
 for(const side of [-1,1]){c.beginPath();c.ellipse(side*r*.33,-r-4,r*.34,r*.19,side*-.5,0,7);c.stroke()}
 }
else if(h.kind==='ice'){c.fillStyle='#b9eafa';c.beginPath();c.moveTo(-r*.7,-r);c.lineTo(r*.7,-r);c.lineTo(0,r*1.6);c.closePath();c.fill();c.stroke();}
else if(h.kind==='train'){c.fillStyle='#b44136';c.fillRect(-r,-r*.7,2*r,1.3*r);c.strokeRect(-r,-r*.7,2*r,1.3*r);c.fillStyle='#e7c376';c.fillRect(-r*.6,-r*.95,r*.6,r*.35);ellipse(-r*.55,r*.7,r*.33,r*.33,'#292d31');ellipse(r*.55,r*.7,r*.33,r*.33,'#292d31');
 c.fillStyle='#f9c973';c.fillRect(-r,-2,r*2,4);
 for(let side of [-1,1])ellipse(side*r*.55,r*.7,r*.16,r*.16,'#f6ba50');
 c.fillStyle='#a5d6e0';c.fillRect(1,-r*.55,r*.65,r*.38);}
else if(h.kind==='gear'){star(0,0,r,'#e6b56c');ellipse(0,0,r*.35,r*.35,'#3b2928');}
else{let gr=c.createRadialGradient(-r*.25,-r*.3,2,0,0,r);gr.addColorStop(0,'#fff6df');gr.addColorStop(1,h.kind==='orb'?'#9b4ac6':'#91c7d9');c.fillStyle=gr;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.stroke();if(h.kind==='orb'){c.fillStyle='#712a93';c.beginPath();c.arc(0,0,r*.38,0,7);c.fill();}}c.restore();}
function draw(){const g=game;bg(screen==='story'?story[page][0]:g?level:1,sceneTime);if(screen==='story')storyArt();if(!g||!['play','paused','result'].includes(screen))return;let p=g.p,b=g.boss,t=sceneTime; c.save();if(g.shake>0&&!reduce)c.translate(rnd(-5,5)*g.shake*3,rnd(-4,4)*g.shake*3);
ellipse(p.x,GROUND+2,43,9,'#12263266');if(!g.mini)ellipse(b.x,GROUND+4,130,15,'#14252c77');
if(!g.mini&&b.phase>1&&!reduce){
 let light=c.createRadialGradient(b.x,450,50,b.x,450,278);
 light.addColorStop(0,levels[level].color+(b.phase===3?'ab':'55'));light.addColorStop(1,'#ffb56100');c.fillStyle=light;c.fillRect(720,165,560,455);
 for(let j=0;j<b.phase*5;j++){let a=t*1.6+j*2.4;star(b.x+Math.cos(a)*173,b.y-174+Math.sin(a)*165,5+Math.cos(a)*3,levels[level].color)}
}
warnings(g);actors(g,p,b,t);
for(const s of g.shots){c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(s.vy,s.vx));c.fillStyle=s.spread?'#ffb64d':'#fff0cc';c.strokeStyle='#6b302d';c.lineWidth=2;c.beginPath();c.ellipse(0,0,13,7,0,0,7);c.fill();c.stroke();c.fillStyle='#c6423c';c.fillRect(-4,-6,5,12);c.restore();}
drawMagic(g,p,b,t);for(const h of g.hazards)drawHazard(h);
for(const bell of g.bells){let y=bell.y+Math.sin(t*6)*5;ellipse(bell.x,y,17,17,'#f8acd6');star(bell.x,y,13,'#fff0a8');}
for(const q of g.particles){c.globalAlpha=clamp(q.life/q.max,0,1);ellipse(q.x,q.y,q.r,q.r,q.color);}c.globalAlpha=1;c.restore();
c.fillStyle='#152a30df';c.beginPath();c.roundRect(25,24,325,91,12);c.fill();label('VIDAS',46,50,16,'#e0c58f','left');for(let i=0;i<p.maxhp;i++){let x=55+i*40,y=77;c.fillStyle=i<p.hp?'#ee6559':'#395254';c.strokeStyle='#f5cb92';c.lineWidth=2;c.beginPath();c.moveTo(x,y+15);c.bezierCurveTo(x-25,y-1,x-10,y-19,x,y-7);c.bezierCurveTo(x+10,y-19,x+25,y-1,x,y+15);c.fill();c.stroke();}label(g.mini?'TALLER':Math.floor(g.score)+' pts',320,100,17,'#ffdc9b','right');
if(g.mini){
 c.fillStyle='#142a30e8';c.beginPath();c.roundRect(383,24,515,80,10);c.fill();
 label('ESTRELLAS  '+g.stars+' / 7      •      JAULAS  '+g.sent+' / 10',640,55,21);
 for(let j=0;j<7;j++)star(505+j*45,80,14,j<g.stars?'#ffd55c':'#657779');
 label('J   Rompe las jaulas     ✦     Toca las estrellas para recogerlas',640,672,23);
 if(g.intro>0){c.fillStyle='#0a1e2bbd';c.fillRect(0,0,W,H);label('La fábrica de canela',640,305,56);label('Rompe las jaulas y atrapa 7 estrellas',640,371,30,'#ffde87');label('Dispara con J   •   Salta con Espacio   •   Agáchate con S',640,425,22)}
 if(g.over>0)label(g.won?'¡ESCOPETA DE CANELA!':'¡SE ACABÓ EL TURNO!',640,350,48,'#ffda79');
 return
}
c.fillStyle='#142a30e8';c.beginPath();c.roundRect(390,24,500,78,10);c.fill();label(levels[level].boss,640,49,23);c.fillStyle='#34494c';c.fillRect(412,61,456,16);c.fillStyle=levels[level].color;c.fillRect(412,61,456*clamp(b.hp/b.max,0,1),16);c.strokeStyle='#f5d8a0';c.strokeRect(412,61,456,16);for(const at of [.32,.65]){c.fillStyle='#243332';c.fillRect(412+456*at,61,3,16);}label('FASE '+b.phase+'/3',640,94,13,'#efd4a7');
c.fillStyle='#152a30df';c.beginPath();c.roundRect(25,635,320,58,8);c.fill();label('ESPECIAL  L',40,655,14,'#f2d89e','left');c.fillStyle='#425254';c.fillRect(40,664,288,13);c.fillStyle=p.charge>=100?'#ffed9a':'#d99acd';c.fillRect(40,664,288*p.charge/100,13);if(p.charge>=100)label('¡LISTO!',290,655,13,'#fff09f','right');label((unlocked?'I  ⇄  ':'J  •  ')+(p.spread?'ESCOPETA DE CANELA':'PISTOLA DE MENTA'),530,665,18,p.spread?'#ffbd73':'#afffe9');
 c.fillStyle='#192e36';c.fillRect(409,677,242,6);c.fillStyle='#ffe199';c.fillRect(409,677,242*(1-clamp(p.shootCD/(p.spread?.49:.13),0,1)),6);
 label('K   •   DASH',804,665,17,p.dashCD?'#d4c3b0':'#b9ffef');
 c.fillStyle='#192e36';c.fillRect(740,677,128,6);c.fillStyle='#b9ffef';c.fillRect(740,677,128*(1-p.dashCD/.86),6);
label(g.elapsed.toFixed(1)+' s',1225,680,20,'#fff1c8','right');
if(b.wind>0&&!b.dead&&g.intro<=0&&g.over===0){label('¡'+levels[level].attacks[b.pattern]+'!',b.x-15,182,24,'#ffe49d');}
if(g.toastTime>0)label(g.toast,505,164,29,'#ffdf85');
if(g.intro>0){c.fillStyle='#11262fa0';c.fillRect(0,0,W,H);label(levels[level].name,640,300,52);label('vs. '+levels[level].boss,640,352,30,'#ffd484');label(g.intro>.8?'¡PREPÁRATE!':'¡A LUCHAR!',640,430,45,'#f6b660');}
if(g.over>0)label(g.won?'¡VICTORIA!':'¡FIN DE PARTIDA!',640,350,55,'#ffde8d');}
function frame(ts){let dt=Math.min(.075,(ts-last)/1000||.016);last=ts;sceneTime+=dt;pollPad();if(screen==='story'){pageTime+=dt;$('progress').style.width=100*pageTime/7+'%';if(pageTime>=7)advanceStory()}
if(screen==='play'&&game){
 const steps=Math.max(1,Math.ceil(dt*120));
 for(let j=0;j<steps&&screen==='play';j++){update(dt/steps);pressed.clear()}
}
music(dt);draw();pressed.clear();requestAnimationFrame(frame);}

const story=[
 [0,'La última luz','Cada Nochebuena, una estrella guiaba el trineo de Noel hasta la última casa del valle.','ginger'],
 [4,'El robo de medianoche','Krampus agarró la estrella para guardársela en su castillo. Al arrancarla del cielo, se rompió en cinco pedazos.','krampus'],
 [1,'Cinco destellos','Cuatro fragmentos despertaron a los guardianes del valle. Krampus se quedó con el último. Sin su luz, Noel había perdido el rumbo.','pine'],
 [1,'Una galleta al rescate','Ginger salió de la pastelería con su bastón de caramelo. Quedaba una sola noche para reunir los cinco fragmentos.','ginger']
];
let page=0,pageTime=0,unlocked=readStorage('chaosCinnamon',false);
function refreshHome(){
 const save=readStorage('chaosCampaign2',null);
 $('continue').hidden=!save;
 if(save)$('continue').textContent='Continuar · '+levels[save.i].boss;
 $('mini').textContent=unlocked?'Fábrica de canela ✓':'Fábrica de canela';
}
$('continue').onclick=()=>{let a=readStorage('chaosCampaign2',null);if(a){$('difficulty').value=a.dif;start(a.i,true,a.carry)}};
$('new').onclick=()=>{audio();show('select');$('choices').hidden=true;$('campaign').textContent='Empezar aventura';};
function chapter(){
 pageTime=0;$('act').textContent='PRÓLOGO   •   '+(page+1)+' / 4';
 $('storyTitle').textContent=story[page][1];$('storyLine').textContent=story[page][2];
 $('forward').textContent=page===3?'Ir al menú':'Siguiente';
 $('progress').style.width='0%';
}
function advanceStory(){if(page===3)show('home');else{page++;chapter();fx('bell')}}
$('forward').onclick=()=>{audio();advanceStory()};$('skip').onclick=()=>{audio();show('home')};
$('repeat').onclick=()=>{page=0;chapter();show('story')};
function storyArt(){
 let tt=reduce?0:pageTime;
 c.save();c.translate(965,612);c.scale(1+tt*.01,1+tt*.01);
 drawSprite(story[page][3],0,0,490,450,page===0||page===3);
 c.restore();
 for(let j=0;j<5;j++){let a=j*1.257+tt*.17,r=page===0?0:Math.min(140,tt*70+15);let x=860+Math.cos(a)*r,y=180+Math.sin(a)*r*.77;c.save();c.shadowColor='#ffe28e';c.shadowBlur=22;star(x,y,page===0?48:19,'#ffde78');c.restore()}
}
function beginMini(){
 start(2);let g=game;
 Object.assign(g,{mini:true,intro:2.6,locks:[],stars:0,sent:0,nextLock:.3,d:difficulties.normal});
 g.p.hp=g.p.maxhp=3;
 $('ice').hidden=true;$('special').hidden=true;
}
$('mini').onclick=()=>{$('round').textContent='Rompe las jaulas con J y atrapa 7 de las 10 estrellas. Salta para disparar a las altas. Esquiva los trenes y agáchate bajo los engranajes.';$('strike').textContent='Entrar en la fábrica';show('workshop')};
$('strike').onclick=beginMini;
function endMini(){
 finished=true;
 if(game.won){
 unlocked=true;
 $('round').textContent='¡Escopeta de canela desbloqueada! Pulsa I para cambiar de arma y J para disparar. Los cinco perdigones se deshacen a corta distancia.'+(writeStorage('chaosCinnamon',true)?'':' Disponible solo durante esta sesión.');
 fx('win')
 }else $('round').textContent='Has recogido '+game.stars+' de 7 estrellas. Dispara desde la izquierda y corre hacia las estrellas al abrir las jaulas.';
 $('strike').textContent='Repetir reto';show('workshop')
}
function hitLock(g,s){
 for(let a of g.locks){
 if(a.hp>0&&Math.abs(a.x-s.x)<44&&Math.abs(a.y-s.y)<45){
 s.life=0;a.hp--;burst(a.x,a.y,'#ffcb71',7,130);fx('click');
 if(!a.hp){a.vy=-110;fx('bell')}
 break
 }}
}
function workshop(dt,g,p){
 g.nextLock-=dt;
 if(g.nextLock<=0&&g.sent<10){
 const j=g.sent++,high=[0,1,0,1,1,0,0,1,0,1][j];
 g.locks.push({x:1230,y:high?418:545,vx:-206-j*7,vy:0,hp:j<3?2:3});
 g.nextLock=3.1-j*.07;
 if(j>0){
 const low=[1,3,4,7,9].includes(j),speed=360+j*13;
 later(.36,()=>cue(.78,{x:1250,y:low?GROUND-26:GROUND-77,dir:-1,lane:true,high:!low},()=>spawn(1250,low?584:533,-speed,0,low?24:18,low?'train':'gear')))
 }
 }
 for(const a of g.locks){
 a.x+=a.vx*dt;
 if(a.hp)continue;
 a.vy+=580*dt;a.y+=a.vy*dt;
 if(a.y>568){a.y=568;a.vy=-230}
 if(Math.hypot(p.x-a.x,p.y-45-a.y)<62){
 g.stars++;a.taken=true;burst(a.x,a.y,'#ffdb68',22);fx('bell')
 }
 }
 g.locks=g.locks.filter(a=>a.x>-55&&!a.taken);
 if(g.stars>=7||g.sent===10&&!g.locks.length){
 g.over=1.1;g.won=g.stars>=7;g.hazards=[];g.events=[];g.marks=[];if(g.won)burst(p.x,p.y-80,'#ffd344',65,325)
 }
}
function drawLocks(g){
 for(let a of g.locks){
 c.save();c.translate(a.x,a.y);
 if(a.hp){
 c.strokeStyle='#241e29';c.lineWidth=7;c.fillStyle='#15394b';
 c.beginPath();c.roundRect(-39,-39,78,78,15);c.fill();c.stroke();
 c.strokeStyle='#f8b25c';c.lineWidth=4;c.stroke();
 for(let j=0;j<a.hp;j++)ellipse((j-(a.hp-1)/2)*17,-50,6,6,'#ffe49a')
 }
 c.shadowBlur=14;c.shadowColor='#ffad25';star(0,0,a.hp?24:32,'#ffdf55');c.shadowBlur=0;
 if(a.hp)for(let x of [-15,15]){c.fillStyle='#ccd2c4';c.fillRect(x-3,-38,6,76)}
 c.restore()
 }
}
function pose(key,index,x,y,scale,flip=false,sy=1,opacity=1){
 let im=images[key];if(!ready(im))return false;
 c.save();c.translate(x,y);c.scale(flip?-scale:scale,scale*sy);c.globalAlpha=opacity;
 c.drawImage(im,index%4*512,Math.floor(index/4)*512,512,512,-256,-460,512,512);c.restore();return true
}
function actors(g,p,b,t){
 const air=p.y<GROUND-1,walk=Math.abs(p.vx)>30,flip=p.face<0;
 let frame=air?clamp(Math.floor((p.vy+740)/188),0,7):walk?Math.floor(g.elapsed*14)%8:Math.floor(g.elapsed*13)%8;
 const action=air?'jump':walk?'run':'shoot',alpha=p.hp<=0?.35:p.inv>0&&(reduce||Math.floor(t*13)%2)?.48:1;
 if(p.dash&&!reduce)for(let j=1;j<=4;j++)pose('ginger_run',2,p.x-p.dir*j*22,p.y,.3,flip,.76,.15);
 if(!((air||walk||p.shootCD>0)&&pose('ginger_'+action,frame,p.x-p.face*p.recoil*25,p.y,.298,flip,p.duck?.54:p.dash?.76:1,alpha)))
 drawSprite('ginger',p.x,p.y,139,112,flip,0,p.duck?.54:1+.015*Math.sin(t*5),alpha);
 if(p.spread){
 c.save();c.translate(p.x,p.y-(p.duck?32:62));c.scale(p.face,1);
 for(let y of [-7,1]){c.fillStyle='#392329';c.fillRect(30,y-2,39,11);c.fillStyle='#e49a42';c.fillRect(32,y,34,6);c.fillStyle='#fff0a7';c.fillRect(61,y,4,6)}
 c.restore()
 }
 if(g.mini){drawLocks(g);return}
 let key=levels[level].sprite;
 const index=b.wind>0?clamp(Math.floor((1.07-b.wind)*7.47),0,7):0;
 const scale=[.89,.88,.84,.9,1.04][level]*(1+.035*(b.phase-1));
 if(b.dead){pose(key+'_attack',0,b.x,b.y,scale,false,.55+g.over*.26,clamp(g.over,0,1));return}
 if(!pose(key+'_attack',index,b.x,b.y,scale,false,1+(reduce?0:Math.sin(t*3)*.016),b.flash>0&&!reduce?.78:1))drawSprite(key,b.x,b.y,410,345)
}
function warnings(g){
 c.save();
 for(let m of g.marks){
 const a=clamp(1-m.t/m.duration,0,1);
 c.save();c.strokeStyle='#ffcb74';c.lineWidth=3;c.setLineDash([12,9]);c.lineDashOffset=-a*45;
 if(m.lane){
 const x=m.dir>0?38:m.x-42;
 c.fillStyle='#fb524942';c.fillRect(0,m.y-18,m.x<0?925:m.x,36);
 c.beginPath();c.moveTo(0,m.y);c.lineTo(m.x<0?925:m.x,m.y);c.stroke();
 label(m.dir>0?'▶':'◀',x,m.y+10,29,'#ffb25a');
 label(m.high?'AGÁCHATE':'SALTA',m.dir>0?116:Math.min(m.x-110,1155),335,24,'#ffdf89')
 }else if(m.aim){
 c.beginPath();c.moveTo(m.x,m.y);c.lineTo(m.tx,m.ty);c.stroke();
 c.setLineDash([]);c.strokeStyle='#ff7354';c.beginPath();c.arc(m.tx,m.ty,42-16*a,0,7);c.stroke();
 label('✛',m.tx,m.ty+10,28,'#ff815e')
 }else{
 const y=m.up?GROUND:111;
 if(!m.bounce){
 c.fillStyle='rgba(245,60,55,'+(.13+a*.18)+')';c.fillRect(m.x-26,100,52,510);
 c.beginPath();c.moveTo(m.x,y);c.lineTo(m.x,m.up?GROUND-200:310);c.stroke();
 label(m.up?'▲':'▼',m.x,m.up?530:150,27,'#ffd882')
 }
 ellipse(m.x,GROUND,47,10,'#4e1526');ellipse(m.x,GROUND,46*a,8,'#ff9840');label('!',m.x,GROUND-23,26,'#ffcc7b')
 }
 c.restore()
 }
 c.restore()
}
function drawMagic(g,p,b,t){
 c.save();
 for(const h of g.hazards){
  const color=['#a2edff','#76ffc2','#ffb253','#ff70b3','#e688ff'][level];
  if(!reduce)(h.tail||[]).forEach(([x,y],j)=>{c.globalAlpha=.35-j*.035;ellipse(x,y,h.r*(1-j/12),h.r*(1-j/12),color)});
  c.globalAlpha=1;ellipse(h.x,h.y,h.r+3,h.r+3,'#fff7d9')
 }
 for(const s of g.shots){c.fillStyle='#ffdb8d88';c.fillRect(s.x,s.y-3,-Math.sign(s.vx)*34,6)}
 if(g.wave>0){let a=1-g.wave/.55;c.globalAlpha=1-a;for(let j=0;j<14;j++){let angle=j*.449+a;star(p.x+Math.cos(angle)*a*940,p.y-55+Math.sin(angle)*a*450,27,'#ffe085')}c.beginPath();c.arc(p.x,p.y-50,a*1030,0,7);c.strokeStyle='#ffea8b';c.lineWidth=14;c.stroke()}
 c.restore()
}
chapter();show('story');requestAnimationFrame(frame);
