// Simula solo las interfaces necesarias del navegador para ejecutar la lógica.
// No evalúa el dibujo CSS, latencia, sonido ni la frecuencia de refresco.
process.chdir(require('path').join(__dirname, '..'));
for (const test of ['ronda1', 'mecanicas', 'patrones', 'duelos', 'retos', 'club']) {
  const fs = require('fs'),
    vm = require('vm'),
    html = fs.readFileSync('index.html', 'utf8');
  let dom = {},
    data = test === 'ronda1' ? {
      chaosCampaign2: JSON.stringify({i: 2, dif: 'hard'}),
      chaosScores: JSON.stringify(['easy', 'normal', 'hard'].map(difficulty => ({difficulty, score: 350})))
    } : {};
  const mock = () => ({
    dataset: {},
    children: [],
    classList: {
      toggle() {},
      add() {},
      remove() {}
    },
    style: {
      setProperty() {}
    },
    value: 'normal',
    append(...a) {
      this.children.push(...a);
      this.firstChild = this.children[0];
    },
    remove() {},
    replaceChildren() {
      this.children = [];
    },
    addEventListener() {},
    setAttribute() {}
  });
  const document = {
    body: mock(),
    getElementById(id) {
      if (!html.includes('id="' + id + '"')) throw Error(id);
      return dom[id] ??= mock();
    },
    querySelectorAll() {
      return [];
    },
    createElement: mock
  };
  const ctx = vm.createContext({
    console,
    document,
    innerWidth: 1280,
    innerHeight: 720,
    Image: class {},
    window: {
      addEventListener() {}
    },
    localStorage: {
      getItem: k => data[k],
      setItem: (k, v) => data[k] = v
    },
    navigator: {},
    matchMedia: () => ({
      matches: false
    }),
    requestAnimationFrame() {},
    snap: () => {},
    setTimeout() {},
    clearTimeout() {}
  });
  const run = s => vm.runInContext(s, ctx);
  for (let f of html.matchAll(/script src="([^"]+)"/g)) if (!f[1].includes('start')) run(fs.readFileSync('' + f[1], 'utf8'));
  run('chapter();show("story");muted=true;');
  run(fs.readFileSync('pruebas/' + test + '.js', 'utf8'));
}

