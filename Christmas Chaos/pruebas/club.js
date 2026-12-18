// Cada prueba usa almacenamiento en memoria, aislado de los datos del jugador.
function check(ok,msg){if(!ok)throw Error(msg);}
function step(t){
  for(let i=0;i<Math.round(120*t)&&screen==='play';i++){
    update(1/120);
    pressed.clear();
  }
  if(game)draw();
}
for(const id of ['club','arcade','book','store','settings','credits','home'])show(id);
$('difficulty').value='hard';
$('arcDifficulty').value='normal';
start(3,true);
const save=JSON.stringify(readStorage('chaosCampaign4',null));
$('boxes').checked=true;
for(let i=0;i<5;i++) for(let n=0;n<7;n++){
  $('pattern').value=String(n);
  $('actPractice').value='3';
  launch('train',i);
  step(13);
  check(game.boss.sequence>1 && game.p.hp===3 && game.boss.hp===game.boss.max && game.boxes,'Ensayo '+i+' '+n);
}
check(profile.coins===0,'Premios de práctica');
console.log('OK 35 ensayos repetibles');
launch('rush');
for(let i=0;i<5;i++){
  check(level===i && game.p.hp===(i?2:3),'Relevo de vidas');
  game.p.hp=2;
  game.elapsed=12;
  game.won=true;
  finish(true);
}
check(screen==='result' && game.priorTime===48 && profile.coins===10,'Tiempo y dinero');
finish(true);
check(profile.coins===10,'Doble premio');
check(JSON.stringify(readStorage('chaosCampaign4',null))===save,'Campaña intacta');
storeFront();
$('shelves').children[0].children[1].onclick();
check(profile.coins===6 && profile.charm==='heart','Tienda');
start(0);
check(game.p.hp===3 && game.d.damage<.8,'Amuleto');
launch('challenge',0);
check(game.p.hp===1 && game.charm==='','Un corazón');
launch('mirror',4);step(2);
check(game.dark>0,'Noche polar');
launch('timed',0);game.elapsed=74.99;game.intro=0;step(1.3);
check(game.timeout && !game.won && screen==='result','Tiempo agotado');
launch('duo',0);game.intro=0;
keys.add('KeyH');keys.add('KeyV');pressed.add('KeyT');step(.2);
check(game.partner.x>373 && game.partner.y<610 && game.shots.length,'Jugador dos');
check(partnerHit(game,{x:game.partner.x,y:game.partner.y-40,r:20}),'Colisión de compañero');
togglePause();replay();
check(game.event==='duo' && game.partner.x===373,'Reinicio');
profile.charm='';
for(let i=0;i<5;i++){start(i);game.won=true;finish(true);}
check(profile.masks.length===5,'Llaves');
for(const dif of ['easy','normal','hard']){
 $('arcDifficulty').value=dif;
 launch('secret');
 keys.add('KeyJ');
 for(let k=0;k<700 && screen==='play';k++){
   const h=game.hazards.find(h=>h.life>0 && (game.p.x-h.x)/h.clock>(h.y===534?-.2:0) && (game.p.x-h.x)/h.clock<.31);
   keys.delete('KeyS');
   if(h?.y===534)keys.add('KeyS');else if(h)pressed.add('Space');
   step(.075);
 }
 check(game.won,'Reloj '+dif);
 console.log('OK Don Tic Tac',dif,game.elapsed.toFixed(1),game.hits);
}
console.log('OK retos, perfiles, tienda, cooperativo y reloj');
