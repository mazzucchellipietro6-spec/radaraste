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
  const f = js.slice(js.indexOf('function fotoVoce(a)'), js.indexOf('function tonoSconto(s)'));
  assert.match(f, /F\.copertina\(a\.copertina\)/, 'solo indirizzi validati da js/formato.js');
  assert.match(f, /alt=""/);
  assert.match(f, /referrerpolicy="no-referrer"/);
  assert.match(f, /data-copertina/, 'js/ui.js toglie le foto che non si aprono');
  assert.match(f, /: '';/, 'senza foto, niente riquadro: nessuna foto inventata');
  // tutto in un solo pulsante, senza link annidati: la foto è il primo elemento della scheda
  assert.match(js, /'<li><button type="button" class="m-voce" data-id="' \+ esc\(a\.id\) \+ '">' \+ fotoVoce\(a\) \+/);
  const v = js.slice(js.indexOf('function voce(a)'), js.indexOf('var ORDINI_ZONA'));
  assert.doesNotMatch(v, /<a /, 'niente link dentro il pulsante');
  // provata davvero: titolo e luogo con escape; del Demanio con il solo termine per le offerte la data non passa per il
  // giorno dell'asta (js/formato.js), come nell'anteprima e nelle card dell'elenco
  const voce = funzione('voce', {
    punti: () => null, fascia: () => ({ chiave: 'nd' }), tagVoce: () => '', fotoVoce: () => '', raggio: null, distanze: {}, km: String,
    luogoBreve: (a) => a.comune, esc, U: { quando: () => 'domani', dataIt: (d) => d, eur: (x) => x + ' €' }, window: { Formato: require('../js/formato.js') }
  });
  const pvp = voce({ id: 'pvp-1', titolo: 'Box <auto>', comune: 'Pisa', prezzoBase: 9000, dataAsta: '2026-12-10', fonte: 'Portale Vendite Pubbliche' });
  assert.match(pvp, /<b>Box &lt;auto&gt;<\/b>/);
  assert.match(pvp, /<strong>9000 €<\/strong><span class="sr-only">, <\/span><span class="m-sep" aria-hidden="true">·<\/span><span>2026-12-10 \(domani\)<\/span>/);
  const dem = voce({ id: 'dem-1', titolo: 'Terreno', comune: 'Roma', dataAsta: '2026-11-30', ora: '12:00', termineOfferte: '2026-11-30T12:00', fonte: 'Agenzia del Demanio' });
  assert.match(dem, /<span>Offerte entro il 2026-11-30 \(domani\)<\/span>/);
  // foto che non si apre: il riquadro sparisce (js/ui.js aggiunge senza-foto)
  const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'css', 'mappa.css'), 'utf8');
  assert.match(css, /\.m-card-foto\.senza-foto \{ display: none; \}/);
});

test('schede della zona: lo sconto compare solo con un valore affidabile e con l\'affidabilità accanto; solo dati che ci sono', () => {
  // colore dello sconto preso davvero da js/calcoli.js con le soglie di config/tariffe.js, come nelle card dell'elenco
  const tonoSconto = funzione('tonoSconto', { window: { Calcoli: require('../js/calcoli.js'), TARIFFE: require('../config/tariffe.js') } });
  assert.equal(tonoSconto(0.31), 'p-good');
  assert.equal(tonoSconto(0.08), 'p-warn');
  assert.equal(tonoSconto(0.03), 'p-bad');
  assert.equal(funzione('tonoSconto', { window: {} })(0.31), 'p-neutral', 'senza js/calcoli.js nessun giudizio a colori');
  const tagVoce = funzione('tagVoce', {
    scontoAffidabile: (a) => (a.sconto != null && { media: 1, alta: 1 }[a.affidabilita] ? a.sconto : null), tonoSconto,
    U: { pct: (x) => Math.round(x * 100) + '%' }, esc, num: (x) => String(x)
  });
  const t = tagVoce({ sconto: 0.31, affidabilita: 'media', stato: 'occupato', superficieMq: 84.6, tentativo: 3, rischi: ['abusi', 'quota'] });
  assert.match(t, /p-good">Sconto 31% <small>affidabilità media<\/small>/);
  // uno sconto piccolo non è verde: nell'elenco la stessa asta è "Non conviene", in rosso
  assert.match(tagVoce({ sconto: 0.03, affidabilita: 'alta' }), /class="pill p-bad">Sconto 3% /);
  assert.match(t, /p-warn">Occupato/);
  // la superficie no: l'elenco non dice da dove viene (quasi sempre letta dal testo), e ogni numero va con la sua fonte
  assert.doesNotMatch(t, /m²/);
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
  // descrizione tutta in maiuscolo e titolo no (succede spesso sul Portale): il titolo non si ripete lo stesso
  assert.equal(testo({ titolo: 'Lavatrice da incasso - lotto 3' }, 'LAVATRICE DA INCASSO - LOTTO 3. FUNZIONANTE, CON TUBI.'), 'FUNZIONANTE, CON TUBI.');
  assert.equal(testo({ titolo: 'Lavatrice da incasso - lotto 3' }, 'LAVATRICE DA INCASSO - LOTTO 3.'), '');
  // il titolo deve finire dove finisce una parola: la descrizione non comincia mai a metà parola
  assert.equal(testo({ titolo: 'Appartamento' }, 'Appartamentino in centro, al piano primo.'), 'Appartamentino in centro, al piano primo.');
  // descrizione che non comincia con il titolo: resta intera
  assert.equal(testo({ titolo: 'Box auto a Lucca' }, 'Autorimessa al piano interrato.'), 'Autorimessa al piano interrato.');
  // provata davvero, con un finto DOM: "Testo accorciato" si decide sul testo intero della fonte (titolo compreso), come
  // nella scheda; "Leggi tutto" compare solo se il testo non entra nelle righe; una risposta in ritardo non scrive nulla
  const bottone = { hidden: true }, classi = [];
  const box = { classList: { remove() {} }, innerHTML: '', querySelector: () => bottone };
  const par = { scrollHeight: 300, clientHeight: 120, classList: { add: (c) => classi.push(c) } };
  const $ = (s) => (s === '#mDescr' ? box : s === '#mDescrT' ? par : null);
  const scriviDescrizione = funzione('scriviDescrizione', { $, scelta: 'x', esc, testoDescrizione: testo });
  const titolo = 'Villetta a schiera con giardino e due posti auto coperti, in una zona residenziale tranquilla e ben servita';
  const coda = 'Al piano terra soggiorno, cucina abitabile e bagno; al piano primo tre camere, due bagni e un ripostiglio con fin';
  scriviDescrizione({ id: 'x', titolo }, { descrizione: titolo + '. ' + coda });
  assert.ok(coda.length < 200 && (titolo + '. ' + coda).length > 200);
  assert.match(box.innerHTML, /^<p class="m-descr-t" id="mDescrT">Al piano terra soggiorno.*con fin…<\/p><p class="m-nota-breve">Testo accorciato/);
  assert.equal(bottone.hidden, false, 'il testo non entra: "Leggi tutto" si vede');
  par.scrollHeight = 120; bottone.hidden = true;
  scriviDescrizione({ id: 'x', titolo: 'Garage' }, { descrizione: 'Garage. Con <b>porta</b> basculante.' });
  assert.match(box.innerHTML, /Con &lt;b&gt;porta&lt;\/b&gt; basculante\.<\/p><button/, 'testo della fonte con escape');
  assert.doesNotMatch(box.innerHTML, /Testo accorciato/);
  assert.equal(bottone.hidden, true); assert.deepEqual(classi, ['intera']);
  box.innerHTML = '';
  funzione('scriviDescrizione', { $, scelta: 'altra', esc, testoDescrizione: testo })({ id: 'x', titolo: 'Garage' }, { descrizione: 'Garage. Ampio.' });
  assert.equal(box.innerHTML, '', 'anteprima cambiata o chiusa: la risposta in ritardo non scrive');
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
  // superficie solo quando si sa da dove viene (dalla scheda a pezzi); dalla scheda del Portale senza nota
  assert.equal(inBreve({ superficieMq: 620 }), '', 'dati dell\'elenco: la fonte della superficie non c\'è ancora');
  assert.match(inBreve({ superficieMq: 85, superficieDa: 'scheda' }), /p-neutral">85 m²<span class="sr-only">/);
  assert.match(inBreve({ piano: 'piano terra' }), />piano terra</, 'non scrive "Piano piano"');
  // valori strani dalla fonte: vani come testo, piano vuoto o di soli spazi, piano 0, tentativo 0, deserte senza tentativo
  assert.match(inBreve({ vani: '4.5' }), />4,5 vani</);
  assert.equal(inBreve({ piano: '' }) + inBreve({ piano: '   ' }) + inBreve({ vani: 'tanti' }), '');
  assert.match(inBreve({ piano: 0 }), />Piano 0</);
  assert.match(inBreve({ piano: '<b>T</b>' }), /Piano &lt;b&gt;T&lt;\/b&gt;/);
  assert.equal(inBreve({ tentativo: 0, deserte: 2 }), '', 'senza il numero del tentativo niente aste deserte (come nella scheda)');
  // fonte del valore provata davvero: il valore con la sua fonte e l'affidabilità; lo sconto è sul costo totale, non sul valore
  const el = { innerHTML: '', hidden: true };
  const fonte = funzione('scriviFonteValore', { $: () => el, scelta: 'x', esc, sconto: (a) => a.sconto, U: { eur: (x) => x + ' €' } });
  fonte({ id: 'x', sconto: 0.2 }, { valore: 181000, valoreEtichetta: 'È la prima asta: il prezzo base di norma coincide con la stima del perito', affidabilita: 'bassa' });
  assert.equal(el.innerHTML, '<b>Valore usato per lo sconto:</b> 181000 € – è la prima asta: il prezzo base di norma coincide con la stima del perito; ' +
    'affidabilità bassa. Lo sconto confronta questo valore con il costo totale al prezzo base, costi d\'asta compresi.');
  assert.equal(el.hidden, false);
  el.innerHTML = ''; el.hidden = true;
  fonte({ id: 'x', sconto: null }, { valore: 181000, valoreEtichetta: 'Stima del perito' });
  assert.equal(el.hidden, true, 'senza sconto nessuna fonte del valore');
  fonte({ id: 'x', sconto: 0.1 }, { valore: 9000, valoreEtichetta: '<img src=x>' });
  assert.match(el.innerHTML, / – &lt;img src=x&gt;\. Lo sconto/, 'etichetta della fonte con escape');
  // etichetta con le sue parentesi: niente parentesi annidate
  fonte({ id: 'x', sconto: 0.14 }, { valore: 40000, valoreEtichetta: 'Stima del perito indicata nell\'avviso (PVP)', affidabilita: 'media' });
  assert.match(el.innerHTML, /40000 € – stima del perito indicata nell&#39;avviso \(PVP\); affidabilità media\. /);
  const fv = js.slice(js.indexOf('function scriviFonteValore('), js.indexOf('function scriviControlli('));
  assert.match(fv, /d\.valoreEtichetta/);
  assert.match(fv, /affidabilità ' \+ esc\(d\.affidabilita\)/);
  const c = js.slice(js.indexOf('function scriviControlli('), js.indexOf('function caricaDettaglio('));
  assert.match(c, /a\.categoria === 'immobile' && per && \/\^https:\\\/\\\/resource-pvp\\\.giustizia\\\.it\\\/\/\.test\(per\)/);
  assert.match(c, /href="scheda\.html\?id=' \+ encodeURIComponent\(a\.id\) \+ '#sez-perizia"/);
  // nome del link con un separatore: "Punti critici della perizia. Nella scheda la leggo per te: …"
  assert.match(c, /<b>Punti critici della perizia<\/b><span class="sr-only">\. <\/span><small>/);
  // la scheda va alla sezione indicata dopo averla disegnata, con un salto immediato (non animato su tutta la pagina)
  const scheda = fs.readFileSync(path.join(__dirname, '..', 'js', 'pages', 'scheda.js'), 'utf8');
  assert.match(scheda, /\/\^#sez-\[a-z\]\+\$\/\.test\(location\.hash\)/);
  assert.match(scheda, /radice\.style\.scrollBehavior = 'auto';\n\s+sez\.scrollIntoView\(\);\n\s+radice\.style\.scrollBehavior = prima;/);
});

test('telefono e iPad: le righe del foglio sono alte quanto il contenuto (la foto non copre più titolo e luogo)', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'css', 'mappa.css'), 'utf8');
  const tel = css.slice(css.indexOf('/* ---------- telefono ---------- */'));
  assert.match(tel, /\.m-foglio-corpo \{[^}]*overflow: auto;[^}]*grid-auto-rows: max-content;/);
  // foto delle schede al massimo 220 px: sul foglio largo dell'iPad in verticale arrivava a 340 px
  assert.match(css, /\.m-card-foto \{[^}]*aspect-ratio: 16 \/ 9; max-height: 220px;/);
});

test('contrasto delle etichette: "affidabilità media" e "letta dal testo" hanno la misura e il colore dell\'etichetta', () => {
  // revisione del 29/11 nel browser: con small (9,6 px) e opacity .85 nel tema chiaro il testo scendeva a 3,7:1 (serve 4,5:1);
  // con il colore pieno delle etichette (p-good, p-warn, p-bad, p-info, p-neutral) è almeno 5:1 in tutti e due i temi
  const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'css', 'mappa.css'), 'utf8');
  const r = css.match(/\.m-tags small, \.m-pills small \{[^}]*\}/)[0];
  assert.match(r, /font-size: inherit;/);
  assert.doesNotMatch(r, /opacity/);
});

// Collaudo del 2/12/2026: da zoom 17 le aste con le stesse coordinate (24 garage a Rivarolo Canavese) sono puntini impilati
// e il tocco apriva solo quello in cima; ora apre l'elenco del punto. Su telefono, chiusa la scheda, il fuoco finiva in cima alla pagina.
function stessoPuntoMappa() {
  const f = js.match(/\n {2}function stessoPunto\(lista, a\) \{[\s\S]*?\n {2}\}\n/)[0];
  return new Function(f + 'return stessoPunto;')();
}

test('mappa: un puntino con altre aste nello stesso punto (stesse coordinate o a meno di 5 m) apre l\'elenco del punto, non solo l\'asta in cima', () => {
  const stessoPunto = stessoPuntoMappa();
  // lotti di prova (dati finti, solo per il test): tre allo stesso indirizzo, uno a 1 m (come il 35° lotto di Concorezzo,
  // che restava sotto gli altri 34 anche allo zoom 19), uno a 20 m, due senza coordinate, un buco nell'elenco
  const l = [{ id: 'a', lat: 45.32861, lng: 7.71682 }, { id: 'b', lat: 45.32861, lng: 7.71682 }, { id: 'c', lat: 45.32862, lng: 7.71682 }, null,
    { id: 'd', lat: 45.32861, lng: 7.71682 }, { id: 'e', lat: 45.32879, lng: 7.71682 }, { id: 'f', lat: null, lng: null }, { id: 'g', lat: null, lng: null }, { id: 'h' }];
  assert.deepEqual(stessoPunto(l, l[0]).map((x) => x.id), ['a', 'b', 'c', 'd']);
  assert.deepEqual(stessoPunto(l, l[2]).map((x) => x.id), ['a', 'b', 'c', 'd']);
  assert.deepEqual(stessoPunto(l, l[5]).map((x) => x.id), ['e'], 'a 20 m si separano avvicinando: si apre l\'asta');
  assert.deepEqual(stessoPunto(l, l[6]), [], 'senza coordinate mai nello stesso punto (null - null darebbe 0 m)');
  assert.deepEqual(stessoPunto(l, l[8]), []);
  assert.deepEqual(stessoPunto(undefined, l[0]), []);
  // il bordo dei 5 m, verso est alla latitudine di Rivarolo
  const est = (m) => ({ id: m + ' m', lat: 45.32861, lng: 7.71682 + m / (111195 * Math.cos(45.32861 * Math.PI / 180)) });
  assert.deepEqual(stessoPunto([l[0], est(4.9), est(5.1)], l[0]).map((x) => x.id), ['a', '4.9 m']);
  // più di 12.000 punti (oggi sulla mappa ce ne sono 12.397): un clic resta istantaneo
  const tante = Array.from({ length: 25000 }, (_, i) => ({ id: 'x' + i, lat: 36 + (i % 1000) * 0.011, lng: 7 + Math.floor(i / 1000) * 0.4 }));
  const t0 = process.hrtime.bigint();
  for (let k = 0; k < 20; k++) assert.equal(stessoPunto(tante, tante[k * 7]).length, 1);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 20;
  assert.ok(ms < 50, ms.toFixed(2) + ' ms per clic');
  const su = js.slice(js.indexOf('function suMarcatore(e)'), js.indexOf('function suMarcatore(e)') + 400);
  assert.match(su, /var qui = stessoPunto\(sulMappa, m\._asta\);\n\s+if \(qui\.length > 1\) mostraPunto\(qui, m\.getLatLng\(\)\); else apriAsta\(m\._asta\);/);
});

test('mappa (revisione del 2/12): un gruppo dello zoom 16 con aste in punti diversi si avvicina, non dice «Hanno le stesse coordinate»', () => {
  // getClusterExpansionZoom dà 17 per ogni gruppo dello zoom 16, anche con aste a 200 m: l'elenco solo se sono nello stesso punto
  const i = js.indexOf('function suMarcatore(e)'), su = js.slice(i, js.indexOf('\n  }\n', i));
  assert.match(su, /if \(foglie\.length && stessoPunto\(foglie, foglie\[0\]\)\.length === foglie\.length\) mostraPunto\(foglie, m\.getLatLng\(\)\);\n\s+else vai\(m\.getLatLng\(\), MAX_ZOOM_GRUPPI \+ 1\);/);
  // la nota dell'elenco dice il vero: stesse coordinate oppure a pochi metri
  const mp = js.slice(js.indexOf('function mostraPunto(lista, latlng)'), js.indexOf('function mostraPunto(lista, latlng)') + 1200);
  assert.match(mp, /var stesse = lista\.every\(function \(x\) \{ return x\.lat === lista\[0\]\.lat && x\.lng === lista\[0\]\.lng; \}\);/);
  assert.match(mp, /\(stesse \? 'Hanno le stesse coordinate' : 'Sono a pochi metri l\\'una dall\\'altra e sulla mappa si coprono'\)/);
});

test('mappa: chiusa la scheda, se la voce di partenza non prende il fuoco (foglio della zona chiuso su telefono) il fuoco va alla mappa', () => {
  const i = js.indexOf('function chiudiFoglio(nome, silenzioso)');
  const chiudi = js.slice(i, js.indexOf("if (nome === 'regione')", i));
  assert.match(chiudi, /if \(!silenzioso && ritornoFuoco && document\.contains\(ritornoFuoco\) && ritornoFuoco\.getClientRects\(\)\.length\) fuoco\(ritornoFuoco\);/);
  assert.match(chiudi, /if \(!silenzioso && document\.activeElement !== ritornoFuoco\) fuoco\(\$\('#map'\)\);/);
});
