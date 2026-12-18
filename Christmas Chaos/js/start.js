const files = ["parry.webp","atrezzo0.webp","atrezzo1.webp","atrezzo2.webp","atrezzo3.webp","atrezzo4.webp","atrezzo5.webp","atrezzo6.webp","atrezzo7.webp","atrezzo8.webp","atrezzo9.webp","atrezzo10.webp","atrezzo11.webp","reloj0.webp","reloj1.webp","reloj2.webp","reloj3.webp","reloj4.webp","reloj5.webp","cartel.webp","papel.webp","airshot.webp", "b0-2.webp", "b0-3.webp", "b1-2.webp", "b1-3.webp", "b2-2.webp", "b2-3.webp", "b3-2.webp", "b3-3.webp", "b4-2.webp", "b4-3.webp", "cage.webp", "castle.webp", "crawl.webp", "crouch.webp", "dash.webp", "diagonal.webp", "factory.webp", "fall.webp", "ginger.webp", "hurt.webp", "idle.webp", "imp.webp", "jack.webp", "jack_attack.webp", "jump.webp", "kneel.webp", "krampus.webp", "krampus_attack.webp", "land.webp", "log.webp", "lose.webp", "lowshot.webp", "map.webp", "nutcracker.webp", "nutcracker_attack.webp", "p0.webp", "p1.webp", "p10.webp", "p11.webp", "p12.webp", "p13.webp", "p14.webp", "p15.webp", "p16.webp", "p17.webp", "p18.webp", "p19.webp", "p2.webp", "p20.webp", "p21.webp", "p22.webp", "p23.webp", "p24.webp", "p3.webp", "p4.webp", "p5.webp", "p6.webp", "p7.webp", "p8.webp", "p9.webp", "pine.webp", "pine_attack.webp", "pink.webp", "rise.webp", "run.webp", "shoot.webp", "sky.webp", "sleigh.webp", "snowman.webp", "snowman_attack.webp", "special.webp", "start.webp", "theatre.webp", "turn.webp", "up.webp", "village.webp", "win.webp"];
let loaded = 0;
Promise.all(files.map(src => new Promise(resolve => {
  const image = new Image();
  image.onload = image.onerror = () => {
    $('load').value = ++loaded / files.length;
    resolve();
  };
  image.src = 'assets/' + src;
}))).then(() => {
  $('loading').hidden = true;
  chapter();
  show('story');
  requestAnimationFrame(frame);
});

