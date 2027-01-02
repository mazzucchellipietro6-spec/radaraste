/* Service worker (sw.js): dopo una pubblicazione si vede subito la versione nuova; la copia salvata serve senza rete o con rete lenta. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

function avvia({ rete, salvati = {} }) {
  const copie = new Map(Object.entries(salvati)), ascolta = {}, richieste = [];
  const risposta = (testo) => ({ ok: true, testo, clone() { return risposta(testo); } });
  const cache = { put: async (k, r) => { copie.set(k, r.testo); }, add: async () => {} };
  const ctx = { URL, Promise, clearTimeout, setTimeout: (f) => setTimeout(f, 5), location: { origin: 'https://x.test' }, console,
    caches: { open: async () => cache, keys: async () => [], match: async (k) => (copie.has(k) ? risposta(copie.get(k)) : undefined) },
    fetch: async (r, o) => { richieste.push([r.url || r, o && o.cache]); const t = await rete(r.url || r); return risposta(t); } };
  ctx.self = { addEventListener: (n, f) => { ascolta[n] = f; }, skipWaiting() {}, clients: { claim() {} } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'), ctx);
  return { copie, richieste, chiedi: (u) => { let p; ascolta.fetch({ request: { method: 'GET', mode: /\.html/.test(u) ? 'navigate' : 'no-cors', url: 'https://x.test' + u }, respondWith: (x) => { p = x; } }); return p; } };
}

test('pagine e script: la versione nuova vince sulla copia, e la copia si aggiorna senza i parametri', async () => {
  const s = avvia({ rete: async () => 'nuova', salvati: { 'https://x.test/scheda.html': 'vecchia' } });
  assert.equal((await s.chiedi('/scheda.html?id=pvp-1')).testo, 'nuova');
  await new Promise((r) => setTimeout(r, 1));
  assert.deepEqual([...s.copie], [['https://x.test/scheda.html', 'nuova']]);
  assert.equal(s.richieste[0][1], 'no-cache');
});

test('senza rete, o con rete lenta, si usa la copia; i dati del giorno aspettano la rete', async () => {
  const giu = avvia({ rete: async () => { throw new Error('offline'); }, salvati: { 'https://x.test/aste.html': 'copia', 'https://x.test/data/aste.js': 'dati' } });
  assert.equal((await giu.chiedi('/aste.html')).testo, 'copia');
  assert.equal((await giu.chiedi('/data/aste.js')).testo, 'dati');
  await assert.rejects(giu.chiedi('/mai-vista.html'));
  const lenta = avvia({ rete: () => new Promise((r) => setTimeout(() => r('nuova'), 40)), salvati: { 'https://x.test/aste.html': 'copia', 'https://x.test/data/aste.js': 'dati' } });
  assert.equal((await lenta.chiedi('/aste.html')).testo, 'copia');
  assert.equal((await lenta.chiedi('/data/aste.js')).testo, 'nuova');
  assert.equal((await lenta.chiedi('/mai-vista.html')).testo, 'nuova');
});

test('caratteri e immagini: dalla copia, senza chiedere alla rete', async () => {
  const s = avvia({ rete: async () => 'nuova', salvati: { 'https://x.test/assets/fonts/inter.woff2': 'copia' } });
  assert.equal((await s.chiedi('/assets/fonts/inter.woff2')).testo, 'copia');
  assert.equal(s.richieste.length, 0);
});
