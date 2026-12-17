'use strict';
const $=id=>document.getElementById(id);
const canvas=$('canvas'), c=canvas.getContext('2d'), W=1280,H=720,GROUND=610;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=(a,b)=>a+Math.random()*(b-a);
const levels=[
 {name:'La aldea helada',boss:'Barón Escarcha',bg:'village',sprite:'snowman',hp:380,color:'#94dbe8',attacks:['Alud de hielo','Tormenta glacial','Carámbanos']},
 {name:'El lago de cristal',boss:'Don Abeto',bg:'sky',sprite:'pine',hp:420,color:'#66edb3',attacks:['Guirnalda rasante','Abanico de bolas','Raíces de hielo']},
 {name:'La fábrica rebelde',boss:'General Cascabel',bg:'factory',sprite:'nutcracker',hp:460,color:'#f7bf62',attacks:['Tren de juguete','Ráfaga de resortes','Cajas sorpresa']},
 {name:'El teatro encantado',boss:'Bufón Resorte',bg:'factory',sprite:'jack',hp:500,color:'#ff8db7',attacks:['Caja saltarina','Espiral de confeti','Bromas del techo']},
 {name:'La noche eterna',boss:'Krampus',bg:'castle',sprite:'krampus',hp:540,color:'#dca6f5',attacks:['Orbes malditos','Lluvia de regalos','Onda espectral']}
];
const images={};for(const key of ['sky','pine','jack','village','factory','castle','ginger','snowman','nutcracker','krampus']){const i=new Image();i.src='assets/'+key+(['sky','village','factory','castle'].includes(key)?'.webp':'.png');images[key]=i;}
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
function music(dt){if(!ac||muted||paused)return;musicTimer-=dt;if(musicTimer>0)return;const combat=active, step=combat?.19:.25;musicTimer=step*(beat%2===0?1.18:.82);const seq=[0,7,10,9,7,3,5,7,0,3,7,12,10,7,5,3],bass=[130.81,130.81,155.56,174.61];const root=bass[Math.floor(beat/16)%4],note=seq[beat%16];if(beat%2===0)tone(root*(beat%4===0?1:1.5),step*1.6,musicVol*.055,'triangle',root*.995);tone(root*2*Math.pow(2,note/12),step*.82,musicVol*.035,'triangle');if(beat%4===2){tone(root*2*1.189,.13,musicVol*.019,'triangle');tone(root*3,.13,musicVol*.018,'triangle');}if(beat%2)tone(2100,.035,musicVol*.009,'square',1200);beat++;}
function show(id){if(id==='select'){$('choices').hidden=false;$('campaign').textContent='Aventura completa ✦'}if(id==='home')refreshHome();screen=id;document.querySelectorAll('.screen').forEach(el=>el.hidden=el.id!==id);active=id==='play'||id==='paused';paused=id==='paused';$('pause').hidden=!active;$('game').classList.toggle('playing',active);$('touch').hidden=id!=='play'||!matchMedia('(pointer:coarse)').matches;if(document.activeElement?.blur)document.activeElement.blur();if(id==='ranking')renderScores();if(id==='home'){game=null;finished=false;}keys.clear();pressed.clear();}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{audio();fx('click');show(b.dataset.open);});
$('sound').onclick=()=>{audio();muted=!muted;settings();};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen();}catch{}};
$('music').oninput=e=>{musicVol=+e.target.value;settings();};$('sfx').oninput=e=>{sfxVol=+e.target.value;settings();};$('reduce').onchange=e=>{reduce=e.target.checked;settings();};
const controlCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyS','KeyJ','KeyK','KeyL','Space','ShiftLeft','ShiftRight','Escape','KeyW','KeyP'];
window.addEventListener('keydown',e=>{if(screen==='story'&&['Space','Enter','Escape'].includes(e.code)){e.preventDefault();if(!e.repeat){audio();if(e.code==='Escape')show('home');else advanceStory()}return}
if(screen==='workshop'&&e.code==='Space'){e.preventDefault();if(!e.repeat)strike();return}
if(['INPUT','SELECT'].includes(document.activeElement?.tagName))return;if(controlCodes.includes(e.code)&&(active||e.code==='Escape'))e.preventDefault();if(!keys.has(e.code))pressed.add(e.code);keys.add(e.code);if(e.code==='Escape'&&!e.repeat&&active)togglePause();});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();pressed.clear();if(active&&!paused)togglePause();});
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);pressed.add(k);audio()};const release=()=>keys.delete(k);b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;});
let padOld=new Set();function pollPad(){const p=navigator.getGamepads?.()[0];let now=new Set();if(p){if(p.axes[0]<-.35||p.buttons[14]?.pressed)now.add('ArrowLeft');if(p.axes[0]>.35||p.buttons[15]?.pressed)now.add('ArrowRight');if(p.axes[1]>.5||p.buttons[13]?.pressed)now.add('ArrowDown');for(const [n,k] of [[0,'Space'],[2,'KeyJ'],[1,'KeyK'],[3,'KeyL'],[5,'KeyI']])if(p.buttons[n]?.pressed)now.add(k);if(p.buttons[9]?.pressed)now.add('Escape');}for(const k of padOld)if(!now.has(k))keys.delete(k);for(const k of now)if(!padOld.has(k)){pressed.add(k);keys.add(k);if(k==='Escape'&&active)togglePause();}padOld=now;}
const down=(...ks)=>ks.some(k=>keys.has(k)), tap=(...ks)=>ks.some(k=>pressed.has(k));
function start(i,all=false,carry=null){audio();level=i;campaign=all;finished=false;scoreSaved=false;$('ice').hidden=!unlocked;let dif=$('difficulty').value, d=difficulties[dif], l=levels[i];game={dif,d,elapsed:0,intro:1.8,p:{x:220,y:GROUND,vx:0,vy:0,w:54,h:89,hp:d.health,maxhp:d.health,face:1,inv:0,dash:0,dashCD:0,shootCD:0,charge:0,coyote:0,buffer:0,duck:false},boss:{x:1015,y:GROUND,hp:l.hp,max:l.hp,phase:1,attackTimer:2,wind:0,pattern:0,sequence:0,flash:0,dead:false},shots:[],hazards:[],particles:[],bells:[],score:carry?.score??0,priorTime:carry?.time??0,priorHits:carry?.hits??0,hits:0,damage:0,fired:0,shake:0,toast:'',toastTime:0,over:0,won:false,chapterCarry:carry,ray:unlocked,beam:0,wave:0,marks:[],trails:[]};if(all)writeStorage('chaosCampaign2',{i,carry,dif});show('play');}
levels.forEach((l,i)=>{const a=document.createElement('button');a.className='level';a.innerHTML='<img src="assets/'+l.sprite+'.png" alt=""><div><small>ACTO '+(i+1)+'</small><h3>'+l.boss+'</h3><span>'+l.name+'</span></div>';a.onclick=()=>start(i);$('choices').append(a)});
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>start(+b.dataset.level));$('campaign').onclick=()=>start(0,true);
function togglePause(){if(!game||finished)return;if(paused)show('play');else show('paused');}
$('pause').onclick=togglePause;$('resume').onclick=togglePause;$('restart').onclick=()=>start(level,campaign,game?.chapterCarry);$('retry').onclick=()=>start(level,campaign,game?.chapterCarry);
$('next').onclick=()=>{if(level<4)start(level+1,true,{score:game.score,time:game.priorTime+game.elapsed,hits:game.priorHits+game.hits});};
function burst(x,y,color,n=12,speed=180){for(let i=0;i<n;i++){let a=rnd(0,Math.PI*2),v=rnd(35,speed);game.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.25,.65),max:.65,color,r:rnd(2,7)});}}
function hazard(x,y,vx,vy,r,kind='ball',g=0){game.hazards.push({x,y,vx,vy,r,kind,g,life:8,rot:0});}
function aimed(x,y,speed,count=1,spread=.25,kind='ball'){let p=game.p,a=Math.atan2(p.y-45-y,p.x-x);for(let i=0;i<count;i++){let t=a+(i-(count-1)/2)*spread;hazard(x,y,Math.cos(t)*speed,Math.sin(t)*speed,kind==='bolt'?13:18,kind);}}
function attack(b){let f=game.d.speed,phase=b.phase,x=b.x-120,y=GROUND-175,n=b.pattern;
if(level===0){if(n===0){for(let i=0;i<phase+1;i++)hazard(x-i*62,GROUND-28,-(275+phase*38)*f,0,26,'snow');}else if(n===1){aimed(x,y,330*f,phase+2,.28,'snow');}else{for(let i=0;i<phase+3;i++)hazard(120+i*175+rnd(-35,35),-35,0,(170+phase*35)*f,18,'ice',85);}}
if(level===2){if(n===0){hazard(x,GROUND-32,-(350+phase*37)*f,0,32,'train');if(phase>1)hazard(x+130,GROUND-105,-315*f,0,20,'gear');}else if(n===1){aimed(x,y,310*f,phase+3,.22,'gear');}else{for(let i=0;i<phase+2;i++)hazard(x-i*60,GROUND-55,-rnd(180,340)*f,-rnd(400,560),23,'gift',590);}}
if(level===4){if(n===0){aimed(x,y,340*f,phase+3,.29,'orb');}else if(n===1){for(let i=0;i<phase+3;i++)hazard(90+i*190+rnd(-30,30),-35,rnd(-30,30),200*f,24,'gift',100);}else{hazard(x,GROUND-30,-450*f,0,28,'orb');hazard(x+65,GROUND-145,-340*f,0,24,'orb');if(phase===3)aimed(x,y-50,290*f,3,.3,'orb');}}
if(level===1){
 if(n===0)for(let j=0;j<phase+1;j++)hazard(x+j*98,GROUND-28,-325*f,0,20,'leaf');
 if(n===1)aimed(x,y,295*f,4+phase,.23,'leaf');
 if(n===2)markFloor(phase+2,'root');
}
if(level===3){
 if(n===0)for(let j=0;j<phase+1;j++)hazard(x+80*j,GROUND-80,-285*f,-300-j*65,23,'gift',720);
 if(n===1)for(let j=-3;j<=3;j++)hazard(x,y,-330*f,85*j,15,'confetti');
 if(n===2)markFloor(phase+2,'gift');
}
if(phase===3&&n===1)markFloor(2,level===4?'orb':'ice');
if(b.sequence%2===0)game.bells.push({x:rnd(125,730),y:GROUND-rnd(90,180),life:8});
burst(x,y,levels[level].color,10,100);
}
function hurt(){const p=game.p;if(p.inv>0||p.dash>0||game.over)return;p.hp--;p.inv=1.35;game.hits++;game.shake=.22;fx('hit');burst(p.x,p.y-48,'#ffb396',22);if(p.hp<=0){game.over=1.1;game.won=false;}}
function finish(won){if(finished)return;finished=true;if(won&&campaign&&level===4)writeStorage("chaosCampaign2",null);let g=game,p=g.p;const total=Math.floor((g.priorTime+g.elapsed)*10)/10,totalHits=g.priorHits+g.hits;const rank=won?(totalHits===0?'S':totalHits<=1?'A':totalHits<=3?'B':'C'):'—';if(won){g.score+=Math.round((1200+p.hp*350+Math.max(0,600-g.elapsed*8))*g.d.mult);fx('win');}const advance=won&&campaign&&level<4;if(advance)writeStorage('chaosCampaign2',{i:level+1,dif:g.dif,carry:{score:g.score,time:g.priorTime+g.elapsed,hits:totalHits}});$('medal').textContent=rank==='—'?'✧':rank;$('resultTitle').textContent=won?(advance?'¡Estrella recuperada!':campaign?'¡Navidad salvada!':'¡Jefe derrotado!'):'¡Vaya, migas!';$('resultText').textContent=won?(advance?'Una pieza más. La aventura continúa.':campaign?'La estrella vuelve a brillar gracias a Ginger.':'Has vencido a '+levels[level].boss+'.'):'Los monstruos aún no han ganado. ¡Inténtalo de nuevo!';$('stats').innerHTML='';for(const [v,k] of [[g.score,'Puntos'],[total.toFixed(1)+' s','Tiempo'],[totalHits,'Golpes']]){let el=document.createElement('div'), strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=v;small.textContent=k;el.append(strong,small);$('stats').append(el);} $('next').hidden=!advance;$('savebox').hidden=advance||!won;$('saveScore').disabled=false;$('saveScore').textContent='Guardar récord';$('retry').textContent='Reintentar combate';show('result');}
$('saveScore').onclick=()=>{if(scoreSaved||!game||!game.won)return;const g=game,items=readStorage('chaosScores',[]);items.push({name:$('nickname').value.trim().slice(0,20)||'Ginger',score:g.score,time:g.priorTime+g.elapsed,mode:campaign?'Aventura':levels[level].name,difficulty:g.dif});items.sort((a,b)=>b.score-a.score||a.time-b.time);if(writeStorage('chaosScores',items.slice(0,20))){scoreSaved=true;$('saveScore').disabled=true;$('saveScore').textContent='¡Guardado!';}else $('saveScore').textContent='No se pudo guardar';};
function renderScores(){const box=$('scores');box.replaceChildren();let items=readStorage('chaosScores',[]);if(!items.length){let p=document.createElement('div');p.className='empty';p.textContent='Todavía no hay récords. ¡Sé el primero!';box.append(p);}items.slice(0,8).forEach((a,i)=>{let r=document.createElement('div');r.className='score-row';let n=document.createElement('strong');n.textContent='#'+(i+1);let who=document.createElement('div');who.textContent=a.name;let small=document.createElement('small');small.textContent=a.mode+' · '+({easy:'Tranquila',normal:'Clásica',hard:'Caótica'}[a.difficulty]||'Clásica')+' · '+a.time.toFixed(1)+' s';who.append(small);let pts=document.createElement('strong');pts.textContent=a.score;r.append(n,who,pts);box.append(r);});}
function update(dt){let g=game,p=g.p,b=g.boss;if(g.intro>0){g.intro-=dt;return;}if(g.over>0){g.over-=dt;if(g.over<=0){finish(g.won);return;}}else{g.elapsed+=dt;p.inv=Math.max(0,p.inv-dt);p.dashCD=Math.max(0,p.dashCD-dt);p.shootCD=Math.max(0,p.shootCD-dt);p.dash=Math.max(0,p.dash-dt);
const move=(down('KeyD','ArrowRight')?1:0)-(down('KeyA','ArrowLeft')?1:0);p.duck=down('KeyS','ArrowDown')&&p.y>=GROUND-1&&!p.dash;
if(move)p.face=move;if(p.y>=GROUND-.1)p.coyote=.105;else p.coyote-=dt;if(tap('Space','ArrowUp','KeyW'))p.buffer=.12;else p.buffer-=dt;
if(p.buffer>0&&p.coyote>0&&!p.duck){p.vy=-710;p.buffer=0;p.coyote=0;fx('jump');burst(p.x,p.y,'#e1e9e9',7,75);}
if(tap('KeyK','ShiftLeft','ShiftRight')&&p.dashCD===0){p.dash=.19;p.dashCD=.9;p.vy=0;fx('dash');burst(p.x,p.y-35,'#f9d79c',16);}
p.vx=p.dash?p.face*930:move*(p.duck?115:335);p.x=clamp(p.x+p.vx*dt,46,805);if(!p.dash)p.vy+=1750*dt;p.y+=p.vy*dt;if(p.y>=GROUND){p.y=GROUND;p.vy=0;}p.y=Math.max(105,p.y);
if(down('KeyJ')&&p.shootCD===0){p.shootCD=.125;g.fired++;g.shots.push({x:p.x+p.face*60,y:p.y-(p.duck?35:67),vx:870*p.face,life:1.5,r:9});fx('shot');}
if(tap('KeyI')&&g.ray){g.ray=false;g.beam=.65;p.inv=Math.max(p.inv,.7);b.hp=Math.max(0,b.hp-72);b.flash=.35;g.hazards=[];g.marks=[];burst(b.x,b.y-160,'#72ffff',70,380);fx('special')}
if(tap('KeyL')&&p.charge>=100){g.wave=.55;g.marks=[];p.charge=0;b.hp=Math.max(0,b.hp-48*g.d.damage);b.flash=.3;g.shake=.42;g.hazards=[];g.score+=150;fx('special');burst(b.x,b.y-150,'#ffdf84',88,450);g.toast='¡ESTALLIDO DE AZÚCAR!';g.toastTime=1.1;}
b.phase=b.hp/b.max> .65?1:b.hp/b.max>.32?2:3;
if(b.phase!==b.oldPhase){if(b.oldPhase){g.toast='¡FASE '+b.phase+'!';g.toastTime=1.6;b.attackTimer=1;burst(b.x,b.y-150,levels[level].color,45,300);g.shake=.3;}b.oldPhase=b.phase;}
g.beam=Math.max(0,g.beam-dt);g.wave=Math.max(0,g.wave-dt);
for(const m of g.marks){m.t-=dt;if(m.t<=0)hazard(m.x,m.kind==='root'?GROUND:0,0,m.kind==='root'?-540:560,24,m.kind)}
g.marks=g.marks.filter(m=>m.t>0);
if(b.wind>0){b.wind-=dt;if(b.wind<=0){attack(b);b.attackTimer=(2.0-(b.phase-1)*.32)*g.d.delay;}}
else {b.attackTimer-=dt;if(b.attackTimer<=0){b.pattern=b.sequence++%3;b.wind=.65;fx('warn');}}
for(const s of g.shots){s.x+=s.vx*dt;s.life-=dt;if(s.x>b.x-118&&s.x<b.x+120&&s.y>GROUND-300&&s.y<GROUND-12&&s.life>0){s.life=0;b.hp=Math.max(0,b.hp-2.2*g.d.damage);p.charge=Math.min(100,p.charge+2.25);g.score+=10;g.damage++;b.flash=.07;burst(s.x,s.y,'#ffe2a1',3,90);}}
for(const h of g.hazards){h.tail??=[];h.tail.unshift([h.x,h.y]);if(h.tail.length>9)h.tail.pop();h.x+=h.vx*dt;h.y+=h.vy*dt;h.vy+=h.g*dt;h.rot+=dt*3;h.life-=dt;if(h.g&&h.kind==='gift'&&h.y+h.r>GROUND){h.y=GROUND-h.r;h.vy=-Math.abs(h.vy)*.55;if(Math.abs(h.vy)<80){h.g=0;h.vy=0;}}if(h.y< -110||h.y>GROUND+50||h.x<-100||h.x>W+100)h.life=0;if(h.life>0&&Math.abs(h.x-p.x)<h.r+22&&h.y+h.r>p.y-(p.duck?43:80)&&h.y-h.r<p.y-6){hurt();h.life=0;burst(h.x,h.y,'#ffdbb0',9);}}
for(const bell of g.bells){bell.life-=dt;if(Math.hypot(bell.x-p.x,bell.y-(p.y-40))<55){bell.life=0;p.charge=Math.min(100,p.charge+32);g.score+=100;fx('bell');burst(bell.x,bell.y,'#ff92ca',14);}}
if(b.hp<=0&&g.over===0){g.won=true;g.over=1.6;b.dead=true;g.hazards=[];g.shots=[];g.shake=.4;burst(b.x,b.y-140,'#ffdf89',110,500);}}
b.flash=Math.max(0,b.flash-dt);g.shake=Math.max(0,g.shake-dt);g.toastTime=Math.max(0,g.toastTime-dt);for(const q of g.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=350*dt;}
g.particles=g.particles.filter(q=>q.life>0).slice(-450);g.shots=g.shots.filter(q=>q.life>0&&q.x<W+50&&q.x>-50);g.hazards=g.hazards.filter(q=>q.life>0);g.bells=g.bells.filter(q=>q.life>0);}
const flakes=Array.from({length:105},()=>({x:rnd(0,W),y:rnd(0,H),r:rnd(1,3.8),s:rnd(10,55),o:rnd(.2,.8)}));
function bg(i,t){let im=images[levels[i].bg];if(ready(im)){c.save();if(i===3)c.filter='hue-rotate(292deg) brightness(.62)';c.drawImage(im,0,0,W,H);c.restore()}else{let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,['#193b50','#57372c','#211f46'][i]);g.addColorStop(1,'#768b97');c.fillStyle=g;c.fillRect(0,0,W,H);}c.fillStyle='rgba(12,28,34,.10)';c.fillRect(0,0,W,H);if(!reduce)for(const f of flakes){c.globalAlpha=f.o;c.fillStyle=i===2?'#ffd18d':'#fff';c.beginPath();c.arc((f.x+Math.sin(t*.4+f.y)*35+W)%W,(f.y+t*f.s)%H,f.r,0,Math.PI*2);c.fill();}c.globalAlpha=1;}
function ellipse(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();}
function label(t,x,y,size=24,color='#fff0c8',align='center'){c.font='bold '+size+'px Georgia';c.textAlign=align;c.lineWidth=5;c.strokeStyle='#182a2d';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y);}
function drawSprite(key,x,y,w,h,flip=false,rot=0,squash=1,alpha=1){let im=images[key];c.save();c.translate(x,y);c.rotate(rot);c.scale(flip?-1:1,squash);c.globalAlpha=alpha;if(ready(im)){let ratio=im.width/im.height;let actualW=Math.min(w,h*ratio),actualH=actualW/ratio;c.drawImage(im,-actualW/2,-actualH,actualW,actualH);}else{ellipse(0,-h/2,w/2,h/2,'#c68b51');}c.restore();}
function star(x,y,r,col){c.fillStyle=col;c.strokeStyle='#583b35';c.lineWidth=2;c.beginPath();for(let j=0;j<10;j++){let a=j*Math.PI/5-Math.PI/2,rr=j%2?r*.42:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();c.stroke();}
function drawHazard(h){c.save();c.translate(h.x,h.y);c.rotate(h.kind==='train'?0:h.rot);c.lineWidth=3;c.strokeStyle='#292d31';let r=h.r;
if(['leaf','confetti','root'].includes(h.kind)){star(0,0,r,h.kind==='confetti'?'#ff82b4':'#63efaf');ellipse(0,0,6,6,'#fff6b8')}
else if(h.kind==='gift'){c.fillStyle='#be3c40';c.fillRect(-r,-r,r*2,r*2);c.strokeRect(-r,-r,r*2,r*2);c.fillStyle='#f8ca6c';c.fillRect(-4,-r,8,r*2);c.fillRect(-r,-4,r*2,8);}
else if(h.kind==='ice'){c.fillStyle='#b9eafa';c.beginPath();c.moveTo(-r*.7,-r);c.lineTo(r*.7,-r);c.lineTo(0,r*1.6);c.closePath();c.fill();c.stroke();}
else if(h.kind==='train'){c.fillStyle='#b44136';c.fillRect(-r,-r*.7,2*r,1.3*r);c.strokeRect(-r,-r*.7,2*r,1.3*r);c.fillStyle='#e7c376';c.fillRect(-r*.6,-r*.95,r*.6,r*.35);ellipse(-r*.55,r*.7,r*.33,r*.33,'#292d31');ellipse(r*.55,r*.7,r*.33,r*.33,'#292d31');}
else if(h.kind==='gear'){star(0,0,r,'#e6b56c');ellipse(0,0,r*.35,r*.35,'#3b2928');}
else{let gr=c.createRadialGradient(-r*.25,-r*.3,2,0,0,r);gr.addColorStop(0,'#fff6df');gr.addColorStop(1,h.kind==='orb'?'#9b4ac6':'#91c7d9');c.fillStyle=gr;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.stroke();if(h.kind==='orb'){c.fillStyle='#712a93';c.beginPath();c.arc(0,0,r*.38,0,7);c.fill();}}c.restore();}
function draw(){const g=game;bg(screen==='story'?story[page][0]:g?level:1,sceneTime);if(screen==='story')storyArt();if(!g||!['play','paused','result'].includes(screen))return;let p=g.p,b=g.boss,t=sceneTime; c.save();if(g.shake>0&&!reduce)c.translate(rnd(-5,5)*g.shake*3,rnd(-4,4)*g.shake*3);
ellipse(p.x,GROUND+2,43,9,'#12263266');ellipse(b.x,GROUND+4,130,15,'#14252c77');
let walk=Math.abs(p.vx)>30&&p.y>=GROUND-1&&!p.dash, bob=reduce?0:Math.sin(t*(walk?20:5))* (walk?4:1.8), squash=p.duck?.64:p.dash?.77:1+bob*.007, alpha=p.hp<=0?.35:(p.inv>0&&Math.floor(t*13)%2?.35:1);if(p.dash){for(let j=1;j<=4;j++)drawSprite('ginger',p.x-p.face*j*21,p.y,110,125,p.face<0,0,.8,.10);}drawSprite('ginger',p.x,p.y+bob,130,136,p.face<0,p.dash?p.face*.25:walk?p.face*.08:0,squash,alpha);
if(!b.dead){let h=345+(b.phase-1)*18,w=420+(b.phase-1)*18;let pulse=reduce?0:Math.sin(t*3)*.016; if(b.wind>0){c.save();c.globalAlpha=.18+Math.sin(t*20)*.1;c.fillStyle='#ffd55d';c.beginPath();c.ellipse(b.x,b.y-150,180,185,0,0,7);c.fill();c.restore();}drawSprite(levels[level].sprite,b.x,b.y,w,h,level===2,b.wind>0?Math.sin(t*20)*.025:0,1+pulse,b.flash>0&&!reduce?.55:1);}
else{drawSprite(levels[level].sprite,b.x,b.y+30,420,345,level===2,.16,.7,clamp(g.over,0,1));}
for(const s of g.shots){c.save();c.translate(s.x,s.y);c.rotate(s.vx<0?Math.PI:0);c.fillStyle='#fff0cc';c.strokeStyle='#6b302d';c.lineWidth=2;c.beginPath();c.ellipse(0,0,13,7,0,0,7);c.fill();c.stroke();c.fillStyle='#c6423c';c.fillRect(-4,-6,5,12);c.restore();}
drawMagic(g,p,b,t);for(const h of g.hazards)drawHazard(h);
for(const bell of g.bells){let y=bell.y+Math.sin(t*6)*5;ellipse(bell.x,y,17,17,'#f8acd6');star(bell.x,y,13,'#fff0a8');}
for(const q of g.particles){c.globalAlpha=clamp(q.life/q.max,0,1);ellipse(q.x,q.y,q.r,q.r,q.color);}c.globalAlpha=1;c.restore();
c.fillStyle='#152a30df';c.beginPath();c.roundRect(25,24,325,91,12);c.fill();label('VIDAS',46,50,16,'#e0c58f','left');for(let i=0;i<p.maxhp;i++){let x=55+i*40,y=77;c.fillStyle=i<p.hp?'#ee6559':'#395254';c.strokeStyle='#f5cb92';c.lineWidth=2;c.beginPath();c.moveTo(x,y+15);c.bezierCurveTo(x-25,y-1,x-10,y-19,x,y-7);c.bezierCurveTo(x+10,y-19,x+25,y-1,x,y+15);c.fill();c.stroke();}label(Math.floor(g.score)+' pts',320,100,17,'#ffdc9b','right');
c.fillStyle='#142a30e8';c.beginPath();c.roundRect(390,24,500,78,10);c.fill();label(levels[level].boss,640,49,23);c.fillStyle='#34494c';c.fillRect(412,61,456,16);c.fillStyle=levels[level].color;c.fillRect(412,61,456*clamp(b.hp/b.max,0,1),16);c.strokeStyle='#f5d8a0';c.strokeRect(412,61,456,16);for(const at of [.35,.68]){c.fillStyle='#243332';c.fillRect(412+456*at,61,3,16);}label('FASE '+b.phase+'/3',640,94,13,'#efd4a7');
c.fillStyle='#152a30df';c.beginPath();c.roundRect(25,635,320,58,8);c.fill();label('ESPECIAL  L',40,655,14,'#f2d89e','left');c.fillStyle='#425254';c.fillRect(40,664,288,13);c.fillStyle=p.charge>=100?'#ffed9a':'#d99acd';c.fillRect(40,664,288*p.charge/100,13);if(p.charge>=100)label('¡LISTO!',290,655,13,'#fff09f','right');if(unlocked)label(g.ray?'I  ·  RAYO POLAR':'RAYO USADO',480,673,19,g.ray?'#96ffff':'#cccccc');
label(g.elapsed.toFixed(1)+' s',1225,680,20,'#fff1c8','right');
if(b.wind>0&&!b.dead&&g.intro<=0&&g.over===0){label('¡'+levels[level].attacks[b.pattern]+'!',b.x-30,240,23,'#ffe49d');}
if(g.toastTime>0)label(g.toast,640,185,34,'#ffdf85');
if(g.intro>0){c.fillStyle='#11262fa0';c.fillRect(0,0,W,H);label(levels[level].name,640,300,52);label('vs. '+levels[level].boss,640,352,30,'#ffd484');label(g.intro>.8?'¡PREPÁRATE!':'¡A LUCHAR!',640,430,45,'#f6b660');}
if(g.over>0)label(g.won?'¡VICTORIA!':'¡FIN DE PARTIDA!',640,350,55,'#ffde8d');}
function frame(ts){let dt=Math.min(.035,(ts-last)/1000||.016);last=ts;sceneTime+=dt;pollPad();if(screen==='story'){pageTime+=dt;$('progress').style.width=100*pageTime/7+'%';if(pageTime>=7)advanceStory()}
if(screen==='workshop'&&!ended){clock+=dt;pos=50+46*Math.sin(clock*(2.5+tries*.25));$('needle').style.left=pos+'%'}
if(screen==='play'&&game)update(dt);music(dt);draw();pressed.clear();requestAnimationFrame(frame);}

const story=[
 [0,'La última luz','Cada Nochebuena, una estrella guiaba el trineo de Noel hasta la última casa del valle.','ginger'],
 [4,'El robo de medianoche','Krampus agarró la estrella para guardársela en su castillo. Al arrancarla del cielo, se rompió en cinco pedazos.','krampus'],
 [1,'Cinco destellos','Cuatro fragmentos despertaron a los guardianes del valle. Krampus se quedó con el último. Sin su luz, Noel había perdido el rumbo.','pine'],
 [1,'Una galleta al rescate','Ginger salió de la pastelería con su bastón de caramelo. Quedaba una sola noche para reunir los cinco fragmentos.','ginger']
];
let page=0,pageTime=0,unlocked=readStorage('chaosPolar',false),clock=0,tries=0,wins=0,pos=50,target=50,ended=false;
function refreshHome(){
 const save=readStorage('chaosCampaign2',null);
 $('continue').hidden=!save;
 if(save)$('continue').textContent='Continuar · '+levels[save.i].boss;
 $('mini').textContent=unlocked?'Taller de estrellas ✓':'Taller de estrellas';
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
function aim(){target=20+Math.random()*60;$('target').style.left=target+'%'}
function beginMini(){audio();show('workshop');tries=wins=clock=0;pos=50;ended=false;aim();$('goHome').hidden=true;$('round').textContent='0 de 3 aciertos · 5 intentos';$('strike').textContent='Atrapar · Espacio'}
$('mini').onclick=beginMini;
function strike(){
 if(ended){beginMini();return}
 tries++;let ok=Math.abs(pos-target)<=12;
 if(ok)wins++;fx(ok?'bell':'hit');ended=wins>=3||tries===5;
 $('round').textContent=(ok?'¡Bien! ':'¡Casi! ')+wins+' de 3 aciertos · '+(5-tries)+' intentos';
 if(!ended){aim();return}
 if(wins>=3){unlocked=true;const saved=writeStorage('chaosPolar',true);$('round').textContent='¡Rayo polar desbloqueado! Pulsa I una vez por combate.'+(saved?'':' Solo en esta sesión.');fx('win')}
 else $('round').textContent='Has acertado '+wins+' de 5. ¡Otra ronda!';
 $('strike').textContent='Repetir reto';$('goHome').hidden=false
}
$('strike').onclick=strike;
function markFloor(n,kind){
 for(let j=0;j<n;j++)game.marks.push({x:clamp(game.p.x+(j-Math.floor(n/2))*135,65,805),kind,t:.95+j*.09})
}
function drawMagic(g,p,b,t){
 c.save();
 for(const m of g.marks){
  c.fillStyle='#ff534944';c.fillRect(m.x-25,0,50,GROUND);ellipse(m.x,GROUND,34,8,'#ffad52');label('!',m.x,GROUND-115,36,'#ffbb57')
 }
 for(const h of g.hazards){
  const color=['#a2edff','#76ffc2','#ffb253','#ff70b3','#e688ff'][level];
  if(!reduce)(h.tail||[]).forEach(([x,y],j)=>{c.globalAlpha=.35-j*.035;ellipse(x,y,h.r*(1-j/12),h.r*(1-j/12),color)});
  c.globalAlpha=1;ellipse(h.x,h.y,h.r+3,h.r+3,'#fff7d9')
 }
 for(const s of g.shots){c.fillStyle='#ffdb8d88';c.fillRect(s.x,s.y-3,-Math.sign(s.vx)*34,6)}
 if(g.beam>0){c.lineCap='round';for(const [size,col] of [[85,'#44e3ff55'],[45,'#65eaff'],[18,'#fff']]){c.beginPath();c.moveTo(p.x,p.y-60);c.lineTo(b.x,b.y-170);c.strokeStyle=col;c.lineWidth=size*Math.min(1,g.beam*5);c.stroke()}}
 if(g.wave>0){let a=1-g.wave/.55;c.globalAlpha=1-a;for(let j=0;j<14;j++){let angle=j*.449+a;star(p.x+Math.cos(angle)*a*940,p.y-55+Math.sin(angle)*a*450,27,'#ffe085')}c.beginPath();c.arc(p.x,p.y-50,a*1030,0,7);c.strokeStyle='#ffea8b';c.lineWidth=14;c.stroke()}
 c.restore()
}
if(location.protocol==='file:')$('download').hidden=true;
chapter();show('story');requestAnimationFrame(frame);
