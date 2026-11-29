#!/usr/bin/env node
// Test di carico del sito: N utenti simultanei per T secondi su pagine pubbliche, API di stato e catalogo.
//   node scripts/load-test.mjs --url http://localhost:4321 --users 50 --seconds 30
// Riporta richieste al secondo, tempi di risposta (mediana, 95° e 99° percentile) ed errori, per percorso.
// Usalo SOLO su ambienti tuoi (locale o staging): non lanciarlo contro siti di terzi.
// Esce con codice 1 se gli errori superano l'1% o se il 95° percentile supera --p95 millisecondi (predefinito 1500).
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const base = arg('url', 'http://localhost:4321').replace(/\/$/, '');
const users = Number(arg('users', 30));
const seconds = Number(arg('seconds', 20));
const p95Limit = Number(arg('p95', 1500));
const paths = (arg('paths', '') || '/it/,/it/marmi/,/en/,/it/esperienze-carrara/,/it/tour-italia/,/api/health,/it/catalogue.json').split(',');

const stats = new Map(paths.map((p) => [p, { ok: 0, err: 0, times: [] }]));
const until = Date.now() + seconds * 1000;
let codes = {};

async function user(id) {
  let i = id;
  while (Date.now() < until) {
    const p = paths[i++ % paths.length];
    const s = stats.get(p);
    const t0 = performance.now();
    try {
      const r = await fetch(base + p, { headers: { 'user-agent': 'wc-load-test', 'accept-language': 'it' }, redirect: 'manual' });
      await r.arrayBuffer();
      codes[r.status] = (codes[r.status] ?? 0) + 1;
      if (r.status >= 500 || r.status === 429) s.err++;
      else s.ok++;
    } catch {
      s.err++;
      codes.network = (codes.network ?? 0) + 1;
    }
    s.times.push(performance.now() - t0);
  }
}

const pct = (arr, q) => {
  if (!arr.length) return 0;
  const a = [...arr].sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(q * a.length))];
};
console.log(`load-test: ${users} utenti simultanei per ${seconds}s su ${base}`);
const t0 = Date.now();
await Promise.all(Array.from({ length: users }, (_, i) => user(i)));
const dur = (Date.now() - t0) / 1000;
let total = 0;
let errors = 0;
const all = [];
console.log('\npercorso'.padEnd(34) + 'richieste  errori  mediana   p95     p99');
for (const [p, s] of stats) {
  total += s.ok + s.err;
  errors += s.err;
  all.push(...s.times);
  console.log(`${p.padEnd(33)}${String(s.ok + s.err).padStart(9)}${String(s.err).padStart(8)}${pct(s.times, 0.5).toFixed(0).padStart(8)}ms${pct(s.times, 0.95).toFixed(0).padStart(6)}ms${pct(s.times, 0.99).toFixed(0).padStart(6)}ms`);
}
const p95 = pct(all, 0.95);
const errRate = total ? errors / total : 1;
console.log(`\ntotale ${total} richieste in ${dur.toFixed(1)}s = ${(total / dur).toFixed(1)} richieste/s · errori ${(errRate * 100).toFixed(2)}% · p95 ${p95.toFixed(0)}ms`);
console.log(`codici HTTP: ${JSON.stringify(codes)}`);
if (errRate > 0.01 || p95 > p95Limit) {
  console.error(`load-test: NON superato (soglie: errori ≤ 1%, p95 ≤ ${p95Limit}ms)`);
  process.exit(1);
}
console.log('load-test: superato');
