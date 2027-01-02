const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../config/tariffe.js');
const K = require('../js/cacciatore.js');

const OGGI = '2026-10-13';
function asta(x) {
  return { id: 'pvp-' + Math.random().toString(36).slice(2), titolo: 'Appartamento – Genova', categoria: 'immobile', tipo: 'Immobile residenziale',
    regione: 'Liguria', provincia: 'GE', comune: 'Genova', tribunale: 'Genova', rge: '100', prezzoBase: 90000, offertaMinima: 67500,
    dataAsta: '2026-12-01', ora: '10:00', pubblicata: '2026-10-12', stato: 'libero', stima: 200000, superficieMq: 100, tentativo: 3, deserte: 2,
    primoPrezzo: 160000, rischi: [], linkAvviso: 'https://pvp.giustizia.it/pvp/it/detail_annuncio.page?idAnnuncio=1', ...x };
}

test('candidati: solo future, nuove da ieri o ribassate da ieri', () => {
  const l = [asta({}), asta({ pubblicata: '2026-09-01' }), asta({ pubblicata: '2026-09-01', dataRibasso: '2026-10-13', prezzoPrecedente: 100000 }),
    asta({ dataAsta: '2026-10-01' }), asta({ pubblicata: '2026-09-01', tentativo: 2 })];
  const c = K.candidati(l, OGGI);
  assert.equal(c.length, 2);
  assert.deepEqual(c.map((x) => x.motivo).sort(), ['nuovo-tentativo', 'ribasso']);
});

test('candidati: fuori le aste con il termine per le offerte già passato, anche se l\'asta è più avanti', () => {
  const giorno = (n) => new Date(Date.parse(OGGI + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  // prezzo ribassato ieri, avviso di due mesi fa
  const x = (termineOfferte, o) => ({ id: 'pvp-9', dataAsta: giorno(3), pubblicata: giorno(-60), dataRibasso: giorno(-1), termineOfferte, ...o });
  assert.equal(K.candidati([x(giorno(-1) + 'T12:00')], OGGI).length, 0);
  assert.equal(K.candidati([x(OGGI + 'T12:00'), x(giorno(2) + 'T12:00'), x(undefined)], OGGI).length, 3);
  // un termine prima della pubblicazione non può essere giusto: l'asta resta
  assert.equal(K.candidati([x(giorno(-300) + 'T12:00')], OGGI).length, 1);
});

test('analizza: affare con segnali e riassunto a regole, scadenza dichiarata se manca', () => {
  const x = K.analizza({ asta: asta({}), motivo: 'nuovo-tentativo' }, { T });
  assert.equal(x.scarto, null);
  assert.ok(x.punteggio >= 65 && x.punteggio < 75, String(x.punteggio));   // una sola fonte per il valore: mai "Ottimo affare"
  assert.match(x.segnaliAffare.join(' | '), /Sconto reale del 50%/);
  assert.match(x.segnaliAffare.join(' | '), /3° tentativo \(2 aste andate deserte\): prezzo sceso del 44% dal primo/);
  assert.match(x.segnaliAffare.join(' | '), /Immobile libero/);
  const r = K.riassunto(x);
  assert.match(r.scadenza.testo, /non letto dall'avviso/);
  assert.match(r.offertaMassima.testo, /Offerta massima consigliata/);
  assert.ok(r.nonSappiamo.some((s) => /OMI/.test(s)));
  assert.ok(r.nonSappiamo.some((s) => /perizia/.test(s)));
});

test('analizza: scarti motivati, mai inventati', () => {
  assert.equal(K.analizza({ asta: asta({ stima: null, primoPrezzo: null, tentativo: null }) }, { T }).scarto, 'valore di mercato non stimabile');
  assert.equal(K.analizza({ asta: asta({ prezzoBase: null }) }, { T }).scarto, 'prezzo base non indicato');
  assert.match(K.analizza({ asta: asta({ superficieMq: null }) }, { T }).scarto, /poco affidabile/);
  assert.match(K.analizza({ asta: asta({ prezzoBase: 185000, offertaMinima: 138750 }) }, { T }).scarto, /sconto reale sotto/);
});

test('pericoli: occupato, quota, diritto di superficie, condominio', () => {
  const x = K.analizza({ asta: asta({ stato: 'occupato', rischi: ['quota', 'superficie', 'condominio'] }) }, { T });
  const p = x.pericoli.join(' | ');
  assert.match(p, /Occupato/); assert.match(p, /quota/); assert.match(p, /superficie/); assert.match(p, /condominiali/);
});

test('seleziona: un lotto per procedura, due per comune, al massimo dieci', () => {
  const l = [];
  for (let i = 0; i < 4; i++) l.push(K.analizza({ asta: asta({ rge: '7', comune: 'Genova' }) }, { T }));
  for (let i = 0; i < 4; i++) l.push(K.analizza({ asta: asta({ rge: String(20 + i), comune: 'Savona', provincia: 'SV' }) }, { T }));
  for (let i = 0; i < 12; i++) l.push(K.analizza({ asta: asta({ rge: String(50 + i), comune: 'Comune' + i }) }, { T }));
  const s = K.seleziona(l);
  assert.equal(s.length, 10);
  assert.equal(s.filter((x) => x.asta.rge === '7').length, 1);
  assert.equal(s.find((x) => x.asta.rge === '7').altriLotti, 3);
  assert.ok(s.filter((x) => x.asta.comune === 'Savona').length <= 2);
});

test('esegui: meno di 5 affari → lo dice, non riempie', () => {
  const r = K.esegui({ aste: [asta({}), asta({ stima: null, primoPrezzo: null, tentativo: null })], oggi: OGGI, T });
  assert.equal(r.analizzate, 2);
  assert.equal(r.migliori.length, 1);
  assert.match(r.nota, /solo 1/);
  assert.equal(r.scartate['valore di mercato non stimabile'], 1);
  assert.match(r.telegram, /Affari di oggi/);
});

test('personale: zona, budget e strategia', () => {
  const pis = [K.analizza({ asta: asta({}) }, { T }), K.analizza({ asta: asta({ regione: 'Lombardia', provincia: 'MI', comune: 'Milano' }) }, { T }),
    K.analizza({ asta: asta({ stato: 'occupato', prezzoBase: 60000, rge: '9' }) }, { T })];
  assert.equal(K.personale(pis, { regioni: ['Liguria'] }).length, 2);
  assert.equal(K.personale(pis, { budget: 80000 }).length, 1);
  assert.equal(K.personale(pis, { regioni: ['Liguria'], strategia: 'vivo' })[0].asta.stato, 'libero');
});

test('storico: aggiunge le segnalate e legge gli esiti; misure prudenti', () => {
  const r = K.esegui({ aste: [asta({ id: 'pvp-1', dataAsta: '2026-10-20' })], oggi: OGGI, T });
  let s = K.aggiornaStorico(null, r, {}, OGGI);
  assert.equal(s.segnalate.length, 1);
  s = K.aggiornaStorico(s, { migliori: [] }, { 'pvp-1': { esito: 'AGGIU', aggiudicazione: 95000 } }, '2026-10-21');
  assert.equal(s.segnalate[0].esito, 'aggiudicata');
  assert.equal(s.segnalate[0].prezzoFinale, 95000);
  assert.equal(s.misure.aggiudicate, 1);
  assert.match(s.misure.nota, /almeno 30 esiti/);
});

test('scadenza con data e ora dal dettaglio (AAAA-MM-GGTHH:MM) e senza termine', () => {
  const K = require('../js/cacciatore.js');
  const x = { asta: { id: 'pvp-1', titolo: 't', dataAsta: '2026-12-04', termineOfferte: '2026-12-03T12:00', prezzoBase: 1000 }, valore: null, segnaliAffare: [], pericoli: [], nonSappiamo: [] };
  const r = K.riassunto(x);
  assert.equal(r.scadenza.data, '2026-12-03');
  assert.equal(r.scadenza.ora, '12:00');
  assert.equal(r.scadenza.testo, 'Offerte entro il 03/12/2026 alle 12:00 (dall\'avviso)');
  const senza = K.riassunto({ ...x, asta: { ...x.asta, termineOfferte: null } });
  assert.match(senza.scadenza.testo, /asta il 04\/12\/2026/);
});

test('riassunto: senza testo dell\'avviso non dice "nessun rischio" (caso reale pvp-4637293, raccolta del 12/10)', () => {
  // asta reale del PVP senza testo letto: il campo rischi manca del tutto
  const reale = { id: 'pvp-4637293', titolo: 'Autoveicoli e cicli', categoria: 'auto', tipo: 'Autoveicoli e cicli', regione: 'Toscana', provincia: 'PT',
    tribunale: 'Pistoia', rge: '597', fonte: 'Portale Vendite Pubbliche', prezzoBase: 3000, offertaMinima: 3000, dataAsta: '2026-10-22', ora: '10:00',
    stato: 'nd', linkAvviso: 'https://pvp.giustizia.it/pvp/it/detail_annuncio.page?idAnnuncio=4637293', pubblicata: '2026-09-28', vista: '2026-10-12', numeroLotto: 'Unico' };
  const x = K.analizza({ asta: reale }, { T });
  assert.deepEqual(K.riassunto(x).rischi, ['Testo dell\'avviso non disponibile: rischi da verificare nella perizia']);
  assert.ok(x.nonSappiamo.some((s) => /testo non disponibile/.test(s)));
  // con altri pericoli la mancanza del testo resta scritta in fondo
  const occ = K.riassunto(K.analizza({ asta: asta({ stato: 'occupato', rischi: undefined }) }, { T }));
  assert.match(occ.rischi[0], /Occupato/);
  assert.equal(occ.rischi[occ.rischi.length - 1], 'Testo dell\'avviso non disponibile: rischi da verificare nella perizia');
  // testo letto e nessun rischio: la frase di prima
  assert.deepEqual(K.riassunto(K.analizza({ asta: asta({}) }, { T })).rischi, ['Nessun rischio trovato nel testo dell\'avviso: leggi comunque la perizia']);
});

test('frasi: con zero affari "nessuna asta", con uno il singolare (data/affari.js del 22/10: 1 analizzata, 0 scelte)', () => {
  assert.equal(K.nota(0), 'Oggi nessuna asta supera tutti i criteri: meglio aspettare che proporre affari incerti.');
  assert.equal(K.nota(1), 'Oggi solo 1 asta supera tutti i criteri: non ne aggiungiamo altre per arrivare a 5.');
  assert.equal(K.nota(3), 'Oggi solo 3 aste superano tutti i criteri: non ne aggiungiamo altre per arrivare a 5.');
  assert.equal(K.nota(5), null);
  // giro reale del 22/10: una sola asta nuova, scartata per il prezzo base mancante
  const r = K.esegui({ aste: [asta({ prezzoBase: null })], oggi: OGGI, T });
  assert.equal(r.nota, 'Oggi nessuna asta supera tutti i criteri: meglio aspettare che proporre affari incerti.');
  assert.match(r.telegram, /^1 asta nuova o ribassata analizzata, nessuna supera i criteri\.$/m);
  const uno = K.esegui({ aste: [asta({})], oggi: OGGI, T });
  assert.match(uno.telegram, /^1 asta nuova o ribassata analizzata, 1 supera i criteri\.$/m);
});

test('tentativo stimato dai prezzi nei segnali d\'affare, dichiarato come stima (caso reale pvp-4566904, Sant\'Elpidio a Mare)', () => {
  const x = K.analizza({ asta: asta({ categoria: 'immobile', tentativo: 3, deserte: 2, primoPrezzo: 534800, prezzoBase: 169214.06, offertaMinima: 126910.54, stima: 484380 }), motivo: 'nuovo-tentativo' }, { T });
  assert.equal(x.tentativoMinimo, 5);
  const s = x.segnaliAffare.find((f) => /tentativo/.test(f));
  assert.match(s, /^È almeno il 5° tentativo \(stima: il prezzo base è quello della prima asta, 534\.800 €, ridotto 4 volte del 25%; l'indice del Portale ne mostra 3\)/);
  assert.equal(K.compatta(x).tentativoMinimo, 5);
  // data/affari.js: la foto di copertina passa alla card degli affari di oggi, solo se l'asta ce l'ha
  assert.equal('copertina' in K.compatta(x), false);
  const conFoto = K.analizza({ asta: asta({ copertina: 'https://resource-pvp.giustizia.it/immagini-beni/1/2/f.jpg' }), motivo: 'nuova' }, { T });
  assert.equal(K.compatta(conFoto).copertina, 'https://resource-pvp.giustizia.it/immagini-beni/1/2/f.jpg');
  // senza aste mancanti la frase resta quella di prima
  const y = K.analizza({ asta: asta({}), motivo: 'nuova' }, { T });
  assert.equal(y.tentativoMinimo, undefined);
  assert.ok(y.segnaliAffare.some((f) => /^È il 3° tentativo \(2 aste andate deserte\)/.test(f)));
});

test('tentativo stimato oltre il quarto ribasso: si dice che dopo il quarto tentativo il ribasso può arrivare alla metà (revisione del 30/10/2026)', () => {
  // pvp-4480064, Augusta: 62.850 € × 0,75⁵ = 14.914,61 €, l'indice ne mostra 4: almeno il 5°, non il 6°
  const x = K.analizza({ asta: asta({ categoria: 'immobile', tentativo: 4, deserte: 3, primoPrezzo: 62850, prezzoBase: 14914.61, offertaMinima: 11185.96, stima: 62850 }), motivo: 'nuovo-tentativo' }, { T });
  assert.equal(x.tentativoMinimo, 5);
  assert.ok(x.segnaliAffare.some((f) => /^È almeno il 5° tentativo \(stima: .*ridotto 5 volte del 25%, e dopo il quarto tentativo deserto un ribasso può arrivare alla metà; l'indice del Portale ne mostra 4\)/.test(f)));
});

test('tentativo stimato dal prezzo di un tentativo precedente dello storico, detto come nella scheda (revisione del 2/11/2026)', () => {
  // pvp-4635605, Porto Recanati: 168.750 € = 400.000 € × 0,75³ (almeno il 4°), poi 126.562,50 €, poi questa asta: almeno il 6°
  const pr = { categoria: 'immobile', tentativo: 4, deserte: 3, primoPrezzo: 400000, prezzoBase: 94921.88, offertaMinima: 71191.41, stima: 400000,
    storico: [['2024-04-18', 400000, 'deserta'], ['2026-01-15', 168750, 'deserta'], ['2026-07-15', 126562.5, 'deserta']] };
  const x = K.analizza({ asta: asta(pr), motivo: 'nuovo-tentativo' }, { T });
  assert.equal(x.tentativoMinimo, 6);
  assert.ok(x.segnaliAffare.includes('È almeno il 6° tentativo (stima: il prezzo base del tentativo del 15/01/2026, 168.750 €, era quello della prima asta, 400.000 €, ' +
    'ridotto 3 volte del 25%, quindi quel tentativo era almeno il 4° e ne è seguito un altro prima di questa asta; l\'indice del Portale ne mostra 4): prezzo sceso del 76% dal primo'));
  assert.equal(K.compatta(x).tentativoMinimo, 6);
  // senza storico (elenco leggero) resta la stima del solo prezzo di oggi
  const y = K.analizza({ asta: asta({ ...pr, storico: undefined }), motivo: 'nuovo-tentativo' }, { T });
  assert.equal(y.tentativoMinimo, 5);
  // lo script del mattino carica lo storico dalle schede a pezzi, così la frase è la stessa della scheda
  const js = require('node:fs').readFileSync(require('node:path').join(__dirname, '../scripts/cacciatore.mjs'), 'utf8');
  assert.match(js, /const schede = await leggiSchede\(fileCollegati\(fileAste\)\.dettagli\);/);
  assert.match(js, /a\.storico = s\.storico/);
});

test('analizza: prima asta a metà della stima o meno, o importi incoerenti → scartata, mai tra gli affari (controllo del 18/12/2026)', () => {
  // come il capannone di Lodi, tra gli affari del 17/12 con sconto 70% e punteggio 80
  const cap = K.analizza({ asta: asta({ tipo: 'Immobile industriale', prezzoBase: 95000, offertaMinima: 71250, stima: 354000, primoPrezzo: null, superficieMq: 1080, tentativo: 1, deserte: 0 }) }, { T });
  assert.match(cap.scarto, /^valore poco affidabile: Nello storico del Portale degli ultimi 3 anni non ci sono aste precedenti/);
  // lo stesso al 2° tentativo
  const sec = K.analizza({ asta: asta({ tipo: 'Immobile industriale', prezzoBase: 71250, offertaMinima: 53437.5, stima: 354000, primoPrezzo: 95000, superficieMq: 1080, tentativo: 2, deserte: 1 }) }, { T });
  assert.match(sec.scarto, /^valore poco affidabile: La prima asta che risulta nello storico del Portale/);
  // veicolo con 5 aste deserte e la sola stima dell'avviso (come pvp-4677790, tra gli affari del 19/12 con punteggio 87): scartato
  const auto = K.analizza({ asta: asta({ categoria: 'auto', tipo: 'Autoveicoli e cicli', prezzoBase: 1500, offertaMinima: 1125, stima: 9000, primoPrezzo: 5000, superficieMq: null, tentativo: 6, deserte: 5 }) }, { T });
  assert.match(auto.scarto, /^valore poco affidabile: 5 aste andate deserte: il mercato non ha confermato la stima/);
  const inc = K.analizza({ asta: asta({ prezzoBase: 912, offertaMinima: 684000, stima: null, primoPrezzo: null, tentativo: 1, deserte: 0 }) }, { T });
  assert.equal(inc.scarto, 'valore di mercato non stimabile');
  assert.match(inc.nonSappiamo.join(), /uno dei due importi è sbagliato/);
});
