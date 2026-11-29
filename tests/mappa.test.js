// Mappa interattiva (27/11/2026): ricerca dei luoghi accessibile, distanza senza far uscire la posizione dal browser,
// colori e filtri nuovi collegati ai controlli. Prove nel browser: telefono e computer, tema chiaro e scuro.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'mappa.html'), 'utf8');
const js = fs.readFileSync(path.join(__dirname, '..', 'js', 'pages', 'mappa.js'), 'utf8');

test('cerca un luogo: campo combobox con etichetta e elenco di opzioni collegato', () => {
  assert.match(html, /<label class="sr-only" for="mCercaInput">[^<]+<\/label>/);
  const input = html.match(/<input id="mCercaInput"[^>]*>/)[0];
  for (const a of ['role="combobox"', 'aria-autocomplete="list"', 'aria-expanded="false"', 'aria-controls="mCercaLista"']) assert.ok(input.includes(a), a);
  assert.match(html, /<ul class="m-cerca-lista" id="mCercaLista" role="listbox"/);
  // frecce, Invio ed Esc dalla tastiera; l'opzione attiva è annunciata
  for (const k of ['ArrowDown', 'ArrowUp', 'Enter', 'Escape']) assert.ok(js.includes("e.key === '" + k + "'"), k);
  assert.match(js, /setAttribute\('aria-activedescendant'/);
});

test('distanza: la posizione resta nel browser e non entra nei link condivisi', () => {
  assert.match(html, /La tua posizione resta in questo browser: non viene inviata a nessuno e non entra nei link condivisi\./);
  // il raggio si salva solo in sessionStorage (la scheda del browser), con il resto dei filtri
  assert.match(js, /function salvaFiltri\(\) \{ scriviSessione\(K_FILTRI, \{ filtri: filtri, extra: extra, raggio: raggio \}\); \}/);
  assert.match(js, /function scriviSessione\(k, v\) \{ try \{ sessionStorage\.setItem/);
  assert.doesNotMatch(js, /localStorage\.setItem\([^)]*raggio/);
  // link della vista: mai il raggio; con "Vicino a me" nemmeno la vista, che è centrata sulla persona
  const link = js.slice(js.indexOf('function linkVista()'), js.indexOf('function condividiVista()'));
  assert.ok(link.length > 100);
  assert.doesNotMatch(link, /raggio\.lat|raggio\.lng/);
  assert.match(link, /if \(!vistaSuDiTe\(c\)\) parti\.push\('vista='/);
  // ... anche dopo "Togli": la vista resta centrata lì finché non si sposta di 25 km (revisione del 28/11)
  assert.match(js, /function vistaSuDiTe\(c\) \{\n\s+return !!\(raggio && raggio\.te\) \|\| !!\(posizioneTe && distanzaKm\(c\.lat, c\.lng, posizioneTe\[0\], posizioneTe\[1\]\) < 25\);/);
  assert.match(js, /posizioneTe = \[c\.latitude, c\.longitude\];\n\s+impostaRaggio\(c\.latitude, c\.longitude, true\);/);
  assert.doesNotMatch(js, /Storage\.setItem\([^)]*posizioneTe/, 'la posizione in memoria non si salva');
  // i filtri che arrivano da un link o dall'elenco cancellano il raggio
  assert.match(js, /function daElenco\(f\) \{\n\s+filtri = copia\(VUOTI\); extra = \{\}; raggio = null;/);
  // la posizione si chiede solo con il pulsante, non all'apertura della pagina
  assert.equal((js.match(/navigator\.geolocation\.getCurrentPosition\(/g) || []).length, 1);
  assert.match(js.slice(js.indexOf('function vicinoAMe()'), js.indexOf('function vicinoAMe()') + 600), /navigator\.geolocation\.getCurrentPosition/);
});

test('filtri nuovi e "Colora per": controlli nella pagina e valori ammessi nel codice', () => {
  for (const id of ['mGiorni', 'mSconto', 'mKm', 'mColora', 'mPrezzi', 'mVicino', 'mScegliPunto', 'mTogliRaggio', 'mCondividi', 'mOrdina']) assert.ok(html.includes('id="' + id + '"'), id);
  assert.match(js, /var GIORNI = \[7, 14, 30, 60, 90\], SCONTI = \[0\.1, 0\.2, 0\.3, 0\.4\], KM = \[5, 10, 25, 50, 100\];/);
  for (const v of ['7', '14', '30', '60', '90']) assert.ok(html.includes('<option value="' + v + '">'), 'giorni ' + v);
  for (const v of ['5', '10', '25', '50', '100']) assert.ok(new RegExp('<option value="' + v + '">' + v + ' km</option>').test(html), 'km ' + v);
  // sconto per colori e filtri: solo valori di affidabilità media o alta, come la mappa di calore
  assert.match(js, /function scontoAffidabile\(a\) \{ var s = sconto\(a\); return s != null && AFFIDABILE\[a\.affidabilita\] \? s : null; \}/);
  assert.match(html, /<option value="punteggio">Punteggio affare<\/option>\s*<option value="sconto">Sconto sul valore<\/option>\s*<option value="data">Data dell'asta<\/option>/);
});

test('"Azzera i filtri" toglie anche la distanza, che conta tra i filtri attivi', () => {
  assert.match(js, /if \(filtri\.giorni\) n\+\+; if \(filtri\.smin\) n\+\+; if \(raggio\) n\+\+;/);
  assert.match(js, /\$\('#mAzzera'\)\.addEventListener\('click', function \(\) \{ filtri = copia\(VUOTI\); extra = \{\}; togliRaggio\(\);/);
  const togli = js.slice(js.indexOf('function togliRaggio()'), js.indexOf('function armaPunto('));
  assert.match(togli, /raggio = null;/);
  assert.match(togli, /disegnaCerchio\(\);/);
  assert.match(togli, /cambiaFiltri\(\);/);
});

test('link verso l\'elenco: vicino alla persona la zona non va nell\'indirizzo ed è allargata a circa 10 km', () => {
  const link = js.slice(js.indexOf('function linkElenco('), js.indexOf('function bboxVista()'));
  assert.match(link, /var privato = !!f\.bbox && vicinoATe\(\);/);
  assert.match(link, /if \(privato\) \{ f = copia\(f\); f\.bbox = bboxLargo\(f\.bbox\); \}/);
  assert.match(link, /el\.href = vuoto \|\| privato \? 'aste\.html' : 'aste\.html\?filtri=' \+ encodeURIComponent\(j\);/);
  assert.match(js, /function vicinoATe\(\) \{ return !!mappa && \(!!\(raggio && raggio\.te\) \|\| vistaSuDiTe\(mappa\.getCenter\(\)\)\); \}/);
  // allargata verso l'esterno a 0,1°
  const largo = js.slice(js.indexOf('function bboxLargo('), js.indexOf('function bboxLargo(') + 260);
  assert.match(largo, /Math\.floor\(x \* 10\) \/ 10/);
  assert.match(largo, /Math\.ceil\(x \* 10\) \/ 10/);
  assert.match(html, /la zona passa dentro il browser, allargata a circa 10 km/);
});

// funzione della pagina presa dal sorgente e provata davvero (la pagina intera ha bisogno del browser)
function funzione(nome, dipendenze) {
  const inizio = js.indexOf('  function ' + nome + '(');
  assert.ok(inizio >= 0, nome);
  const corpo = js.slice(inizio, js.indexOf('\n  }\n', inizio) + 4);
  return new Function(...Object.keys(dipendenze), corpo + '\nreturn ' + nome + ';')(...Object.values(dipendenze));
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

test('schede della zona (28/11): la foto in alto solo se il Portale ce l\'ha, poi titolo, luogo, prezzo, data ed etichette', () => {
  const f = js.slice(js.indexOf('function fotoVoce(a)'), js.indexOf('function tagVoce(a)'));
  assert.match(f, /F\.copertina\(a\.copertina\)/, 'solo indirizzi validati da js/formato.js');
  assert.match(f, /alt=""/);
  assert.match(f, /referrerpolicy="no-referrer"/);
  assert.match(f, /data-copertina/, 'js/ui.js toglie le foto che non si aprono');
  assert.match(f, /: '';/, 'senza foto, niente riquadro: nessuna foto inventata');
  // tutto in un solo pulsante, senza link annidati: la foto è il primo elemento della scheda
  assert.match(js, /'<li><button type="button" class="m-voce" data-id="' \+ esc\(a\.id\) \+ '">' \+ fotoVoce\(a\) \+/);
  const v = js.slice(js.indexOf('function voce(a)'), js.indexOf('var ORDINI_ZONA'));
  assert.doesNotMatch(v, /<a /, 'niente link dentro il pulsante');
  // foto che non si apre: il riquadro sparisce (js/ui.js aggiunge senza-foto)
  const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'css', 'mappa.css'), 'utf8');
  assert.match(css, /\.m-card-foto\.senza-foto \{ display: none; \}/);
});

test('schede della zona: lo sconto compare solo con un valore affidabile e con l\'affidabilità accanto; solo dati che ci sono', () => {
  const tagVoce = funzione('tagVoce', {
    scontoAffidabile: (a) => (a.sconto != null && { media: 1, alta: 1 }[a.affidabilita] ? a.sconto : null),
    U: { pct: (x) => Math.round(x * 100) + '%' }, esc, num: (x) => String(x)
  });
  const t = tagVoce({ sconto: 0.31, affidabilita: 'media', stato: 'occupato', superficieMq: 84.6, tentativo: 3, rischi: ['abusi', 'quota'] });
  assert.match(t, /Sconto 31% <small>affidabilità media<\/small>/);
  assert.match(t, /p-warn">Occupato/);
  assert.match(t, />85 m²/);
  assert.match(t, />3° tentativo/);
  assert.match(t, />2 punti da controllare/);
  // valore poco affidabile, sopra il valore, prima asta, nessun dato: niente etichette inventate
  assert.doesNotMatch(tagVoce({ sconto: 0.4, affidabilita: 'bassa' }), /Sconto/);
  assert.doesNotMatch(tagVoce({ sconto: -0.1, affidabilita: 'alta' }), /Sconto/);
  assert.doesNotMatch(tagVoce({ tentativo: 1 }), /tentativo/);
  assert.equal(tagVoce({ stato: 'nd' }), '');
  // ogni etichetta finisce con un punto nascosto, così i lettori di schermo non le leggono attaccate
  assert.match(t, /<span class="sr-only">\.<\/span><\/span>/);
});

test('anteprima: la descrizione completa arriva dalla scheda a pezzi, con "Leggi tutto" e senza ripetere il titolo intero', () => {
  // si carica all'apertura dell'anteprima, un solo file per asta (js/dettagli.js)
  assert.match(js, /caricaFoto\(a\);\n\s+caricaDettaglio\(a\);/);
  assert.match(js.slice(js.indexOf('function caricaDettaglio(a)'), js.indexOf('function apriAsta(')), /D\.carica\(a\.id\)/);
  const testo = funzione('testoDescrizione', {});
  const tit = 'Appartamento con cantina a Pisa - LOTTO 1';
  assert.equal(testo({ titolo: tit }, tit + '. Al piano secondo, con ascensore.'), 'Al piano secondo, con ascensore.');
  // titolo accorciato con "…": la descrizione resta intera (il titolo mostrato è tagliato)
  assert.equal(testo({ titolo: 'Trattasi di fabbricato ad uso…' }, 'Trattasi di fabbricato ad uso agricolo.'), 'Trattasi di fabbricato ad uso agricolo.');
  // descrizione uguale al titolo: non c'è altro da mostrare
  assert.equal(testo({ titolo: tit }, tit), '');
  const scrivi = js.slice(js.indexOf('function scriviDescrizione('), js.indexOf('function scriviFonteValore('));
  assert.match(scrivi, /esc\(t\)/, 'testo della fonte sempre con escape');
  assert.match(scrivi, /data-leggi aria-expanded="false" aria-controls="mDescrT" hidden>Leggi tutto/);
  assert.match(scrivi, /if \(!box \|\| scelta !== a\.id\) return;/, 'una risposta in ritardo non scrive sull\'asta sbagliata');
  // il pulsante apre e chiude, e lo dice ai lettori di schermo
  assert.match(js, /lg\.setAttribute\('aria-expanded', String\(apri\)\); lg\.textContent = apri \? 'Riduci' : 'Leggi tutto';/);
});

test('anteprima: dati in breve, fonte del valore e affidabilità, punti da controllare e link alla perizia solo se è sul Portale', () => {
  const inBreve = funzione('inBreve', { esc, num: (x) => String(x) });
  const b = inBreve({ stato: 'libero', superficieMq: 620, superficieDa: 'testo', vani: 4.5, piano: 'T', tentativo: 3, deserte: 2 });
  for (const s of ['p-good">Libero', '620 m² <small>letta dal testo</small>', '4,5 vani', 'Piano T', '3° tentativo · 2 aste deserte']) assert.ok(b.includes(s), s);
  assert.equal(inBreve({ stato: 'nd' }), '', 'niente dati, niente etichette');
  assert.match(inBreve({ piano: 'piano terra' }), />piano terra</, 'non scrive "Piano piano"');
  const fv = js.slice(js.indexOf('function scriviFonteValore('), js.indexOf('function scriviControlli('));
  assert.match(fv, /d\.valoreEtichetta/);
  assert.match(fv, /affidabilità ' \+ esc\(d\.affidabilita\)/);
  const c = js.slice(js.indexOf('function scriviControlli('), js.indexOf('function caricaDettaglio('));
  assert.match(c, /a\.categoria === 'immobile' && per && \/\^https:\\\/\\\/resource-pvp\\\.giustizia\\\.it\\\/\/\.test\(per\)/);
  assert.match(c, /href="scheda\.html\?id=' \+ encodeURIComponent\(a\.id\) \+ '#sez-perizia"/);
  // la scheda va alla sezione indicata dopo averla disegnata
  const scheda = fs.readFileSync(path.join(__dirname, '..', 'js', 'pages', 'scheda.js'), 'utf8');
  assert.match(scheda, /\/\^#sez-\[a-z\]\+\$\/\.test\(location\.hash\)/);
});

test('telefono e iPad: le righe del foglio sono alte quanto il contenuto (la foto non copre più titolo e luogo)', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'css', 'mappa.css'), 'utf8');
  const tel = css.slice(css.indexOf('/* ---------- telefono ---------- */'));
  assert.match(tel, /\.m-foglio-corpo \{[^}]*overflow: auto;[^}]*grid-auto-rows: max-content;/);
});
