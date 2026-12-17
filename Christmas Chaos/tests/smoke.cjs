const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const els=new Map(),storage=new Map();const make=()=>({value:'normal',hidden:false,style:{},classList:{toggle(){}},addEventListener(){},replaceChildren(){},append(){},blur(){},setPointerCapture(){},getContext(){return {}}});
const document={getElementById(id){if(!els.has(id))els.set(id,make());return els.get(id)},querySelectorAll(){return []},createElement:make};
const ctx={location:{protocol:'file:'},document,window:{addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Image:class{},navigator:{},matchMedia:()=>({matches:false}),requestAnimationFrame(){},console};vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/game.js','utf8'),ctx);
function run(code){return vm.runInContext(code,ctx)}
for(let n=0;n<5;n++){
 run('start('+n+',false);game.intro=0;game.p.inv=1000;keys.add("KeyJ");for(let j=0;j<3200&&!finished;j++){update(1/60);if(game.p.charge>=100){pressed.add("KeyL");update(1/60);pressed.clear()}}');
 assert.equal(run('finished'),true,'level '+n+' ends');assert.equal(run('game.won'),true,'level '+n+' can be defeated');assert.ok(run('game.score')>1000);
}
run('document.getElementById("nickname").value="Test"; document.getElementById("saveScore").onclick()');assert.equal(JSON.parse(storage.get('chaosScores'))[0].name,'Test');
run('start(0,true);game.intro=0;game.p.hp=1;hurt();for(let j=0;j<90;j++)update(1/60)');assert.equal(run('finished'),true);assert.equal(run('game.won'),false);
run('start(0,true);game.intro=0;pressed.add("Space");update(1/60)');assert.ok(run('game.p.y')<610);run('pressed.clear();pressed.add("KeyK");update(1/60)');assert.ok(run('game.p.dash')>0);
console.log('PASS: 5 boss victories, ranking persistence, defeat, jump and dash state.');
run('beginMini();for(let j=0;j<3;j++){pos=target;strike()}');
assert.equal(run('unlocked'),true);
run('start(1,true);game.intro=0;pressed.add("KeyI");update(.016);update(.016)');
assert.equal(run('game.boss.hp'),348);
run('show("home");document.getElementById("continue").onclick()');
assert.equal(run('level'),1);assert.equal(run('game.ray'),true);
console.log("PASS: unlock, one use and checkpoint");
