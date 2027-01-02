/* Service worker di Radar Aste Italia: il sito si apre subito e funziona anche offline.
 * - pagine, stili, script e dati del giorno: prima la rete, la copia salvata solo se manca la connessione o se la rete ci mette
 *   troppo. Fino al 2/1/2027 le pagine uscivano subito dalla copia e si aggiornavano in sottofondo: a ogni pubblicazione la prima
 *   apertura mostrava il sito vecchio;
 * - caratteri, icone e librerie (assets/fonts, assets/vendor, immagini): dalla copia, non cambiano mai. */
var VERSIONE = 'radaraste2-__VERSIONE__';   // radaraste2: copie fatte con la regola «prima la rete» (dal 2/1/2027)
var STRUTTURA = [
  './', 'index.html', 'aste.html', 'scheda.html', 'mappa.html', 'radar3d.html',
  'assistenti.html', 'affari.html', 'consulente.html', 'stratega.html', 'combinazioni.html', 'arricchimento.html',
  'strumenti.html', 'calcolatore.html', 'mutuo.html', 'confronta.html', 'perizia.html', 'guida.html', 'tariffe.html', 'fonti.html', 'mie-aste.html',
  'prezzi.html', 'accedi.html', 'account.html', 'termini.html', 'privacy.html', 'cookie.html', 'recesso.html', 'avvertenze.html',
  'manifest.webmanifest', 'assets/css/style.css', 'assets/css/pagine.css', 'assets/css/mappa.css', 'assets/css/radar3d.css', 'assets/css/assistenti.css', 'assets/css/affari.css', 'assets/css/abbonamenti.css', 'assets/css/account.css',
  'assets/icon.svg', 'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png',
  'assets/fonts/source-serif-4.woff2', 'assets/fonts/source-serif-4-italic.woff2', 'assets/fonts/inter.woff2',
  'assets/vendor/leaflet/leaflet.js', 'assets/vendor/leaflet/leaflet.css', 'assets/vendor/supercluster/supercluster.min.js',
  'config/tariffe.js', 'config/fonti.js', 'config/consulente.js', 'config/abbonamenti.js', 'data/geo.js', 'data/italia.js',
  'js/ui.js', 'js/store.js', 'js/formato.js', 'js/filtri.js', 'js/calcoli.js', 'js/parser.js', 'js/estrai.js', 'js/punteggio.js', 'js/dettagli.js',
  'js/icone.js', 'js/schede.js', 'js/tabella.js', 'js/confronto.js', 'js/asta.js', 'js/ricerche.js', 'js/riepilogo.js', 'js/cerca.js',
  'js/agenti.js', 'js/cacciatore.js', 'js/affari.js', 'js/combinazioni.js', 'js/consulente.js', 'js/stratega.js', 'js/mutuo.js', 'js/calendario.js',
  'js/omi.js', 'js/scheda-dati.js', 'js/calore.js', 'js/radar3d-dati.js', 'js/piani.js', 'js/account.js',
  'js/perizia.js', 'js/lettore-perizia.js', 'js/pdfjs-carica.mjs',
  'js/pages/home.js', 'js/pages/aste.js', 'js/pages/scheda.js', 'js/pages/mappa.js', 'js/pages/radar3d.js',
  'js/pages/assistenti.js', 'js/pages/affari.js', 'js/pages/consulente.js', 'js/pages/stratega.js', 'js/pages/combinazioni.js', 'js/pages/arricchimento.js',
  'js/pages/strumenti.js', 'js/pages/calcolatore.js', 'js/pages/mutuo.js', 'js/pages/confronta.js', 'js/pages/perizia.js', 'js/pages/guida.js', 'js/pages/tariffe.js', 'js/pages/fonti.js', 'js/pages/mie-aste.js',
  'js/pages/prezzi.js', 'js/pages/accedi.js', 'js/pages/account.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) {
    // una pagina mancante non deve bloccare l'installazione
    return Promise.all(STRUTTURA.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    var vecchia = nomi.some(function (n) { return n.indexOf('radaraste-') === 0; });
    return Promise.all(nomi.filter(function (n) { return n !== VERSIONE; }).map(function (n) { return caches.delete(n); }))
      .then(function () { return self.clients.claim(); })
      .then(function () { return vecchia ? self.clients.matchAll({ type: 'window' }) : []; })
      // una volta sola, passando dalla regola di prima: la pagina aperta è quella vecchia, si ricarica
      .then(function (finestre) { finestre.forEach(function (f) { if (f.navigate) f.navigate(f.url).catch(function () {}); }); });
  }));
});

var ATTESA = 4000;   // ms: poi, se c'è, si mostra la copia salvata
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // una sola copia per pagina, senza i parametri (scheda.html?id=…): altrimenti ogni asta aperta ne lascia una, e invecchia
  var chiave = url.origin + url.pathname;
  function salva(r) { if (r.ok) { var copia = r.clone(); caches.open(VERSIONE).then(function (c) { c.put(chiave, copia); }); } return r; }
  function salvata() { return caches.match(chiave); }
  if (/\/assets\/(fonts|vendor)\/|\.(png|svg|woff2|webp|jpg)$/.test(url.pathname)) {
    e.respondWith(salvata().then(function (c) { return c || fetch(req).then(salva); }));
    return;
  }
  // i dati del giorno pesano: si aspettano quanto serve, la copia solo senza connessione
  var dati = /\/data\/(aste|riepilogo|affari|combinazioni|statistiche|dettagli\/[0-9a-f]{2})\.js$/.test(url.pathname);
  // no-cache: chiede al sito se il file è cambiato, non lo riscarica se è uguale. Per le pagine si passa l'indirizzo: alcuni
  // browser non accettano opzioni su una richiesta di navigazione
  var rete = (req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }) : fetch(req, { cache: 'no-cache' })).then(salva);
  e.respondWith(new Promise(function (ok, no) {
    var t = dati ? null : setTimeout(function () { salvata().then(function (c) { if (c) ok(c); }); }, ATTESA);
    rete.then(function (r) { clearTimeout(t); ok(r); }, function (err) { clearTimeout(t); salvata().then(function (c) { if (c) ok(c); else no(err); }); });
  }));
});
