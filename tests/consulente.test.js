const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../config/tariffe.js');
const C = require('../js/calcoli.js');
const M = require('../js/mutuo.js');
const K = require('../js/consulente.js');

// aste di prova (dati finti, solo per il test)
const base = { categoria: 'immobile', tipo: 'Immobile residenziale', fonte: 'Portale Vendite Pubbliche', linkAvviso: 'https://pvp.giustizia.it/x', tribunale: 'Bari' };
const ASTE = [
  { ...base, id: 'pvp-4600001', titolo: 'Appartamento al piano primo', comune: 'Bari', provincia: 'BA', regione: 'Puglia', prezzoBase: 90000, dataAsta: '2026-11-20', stato: 'libero', valore: 150000, valoreMin: 130000, valoreMax: 170000, fonteValore: 'omi', affidabilita: 'media', sconto: 0.35, costoTotale: 99000, offertaMax: 98000, punteggio: 80, punteggioCompleto: true },
  { ...base, id: 'pvp-4600002', titolo: 'Appartamento con cantina', comune: 'Bari', provincia: 'BA', regione: 'Puglia', prezzoBase: 120000, dataAsta: '2026-11-25', stato: 'libero', valore: 300000, fonteValore: 'prima-asta', affidabilita: 'bassa', sconto: 0.5, costoTotale: 130000, punteggio: 54, punteggioCompleto: false },
  { ...base, id: 'pvp-4600003', titolo: 'Appartamento al piano terra', comune: 'Bari', provincia: 'BA', regione: 'Puglia', prezzoBase: 80000, dataAsta: '2026-10-01', stato: 'libero', punteggio: 90 },
  { ...base, id: 'pvp-4600004', titolo: 'Box auto', comune: 'Lecce', provincia: 'LE', regione: 'Puglia', prezzoBase: 15000, dataAsta: '2026-12-01', stato: 'nd' },
  { ...base, id: 'pvp-4600005', titolo: 'Villa con giardino', comune: 'Milano', provincia: 'MI', regione: 'Lombardia', prezzoBase: 400000, dataAsta: '2026-11-10', stato: 'occupato', punteggio: 60, affidabilita: 'alta', valore: 600000, sconto: 0.3 }
];
const ctx = { aste: ASTE, T, oggi: '2026-10-13', affari: null };
const testi = (r) => r.blocchi.filter((b) => b.tipo === 'testo').map((b) => b.testo).join(' ');
const blocco = (r, tipo) => r.blocchi.find((b) => b.tipo === tipo);

test('importi in italiano: 150 mila, 150.000, 150k, 1,2 milioni, tra 50 e 80 mila', () => {
  const n = K._interni.numeri;
  assert.deepEqual(n('150 mila').map((x) => x.v), [150000]);
  assert.deepEqual(n('150.000 euro').map((x) => x.v), [150000]);
  assert.deepEqual(n('150k').map((x) => x.v), [150000]);
  assert.deepEqual(n('1,2 milioni').map((x) => x.v), [1200000]);
  const c = K.capisci('ville tra 50 e 80 mila', ctx);
  assert.equal(c.parametri.prezzoMin, 50000);
  assert.equal(c.parametri.prezzoMax, 80000);
});

test('ricerca: luogo, tipo, prezzo e "solo liberi" capiti; aste passate escluse; affidabilità bassa dopo media/alta', () => {
  const r = K.rispondi('Appartamenti a Bari sotto 150.000 €, solo liberi', ctx);
  assert.equal(r.intento, 'cerca');
  assert.match(testi(r), /Ho capito: appartamenti a Bari \(BA\), sotto 150\.000 €, solo liberi/);
  const a = blocco(r, 'aste');
  assert.deepEqual(a.ids, ['pvp-4600001', 'pvp-4600002']);   // pvp-3 è passata; pvp-2 (bassa) dopo pvp-1 anche se ha più sconto
  assert.equal(a.totale, 2);
  assert.equal(a.filtri.comune, 'Bari');
  assert.ok(blocco(r, 'fonti'), 'ogni risposta con numeri ha le fonti');
});

test('seguiti: "e a Lecce?" cambia solo il luogo; una domanda completa riparte da zero', () => {
  const r1 = K.rispondi('Appartamenti a Bari sotto 150.000 €, solo liberi', ctx);
  const r2 = K.rispondi('e a Lecce?', ctx, r1.memoria);
  assert.equal(r2.parametri ? r2.parametri.comune : K.capisci('e a Lecce?', ctx, r1.memoria).parametri.comune, 'Lecce');
  const c2 = K.capisci('e a Lecce?', ctx, r1.memoria);
  assert.equal(c2.seguito, true);
  assert.equal(c2.parametri.prezzoMax, 150000);
  const c3 = K.capisci('Buoni affari in Lombardia entro novembre', ctx, r1.memoria);
  assert.equal(c3.parametri.regione, 'Lombardia');
  assert.equal(c3.parametri.prezzoMax, undefined, 'niente filtri ereditati da un\'altra domanda');
  assert.equal(c3.parametri.soloLibere, undefined);
});

test('costi: stesso totale del calcolatore (js/calcoli.js), prima e seconda casa, con fonti delle aliquote', () => {
  const r = K.rispondi('Quanto costa in totale un\'asta da 100.000 € come prima casa?', ctx);
  assert.equal(r.intento, 'costi');
  const c = blocco(r, 'conti');
  const atteso = C.costoImmobile({ prezzoBase: 100000, offerta: 100000, regime: 'prima-privato', speseProcedura: 1500 }, T).totale;
  assert.equal(c.totale[1], Math.round(atteso));
  const f = blocco(r, 'fonti');
  assert.ok(f.voci.some((v) => /Agenzia delle Entrate/.test(v.nome) && /^https:/.test(v.url || '')));
  const r2 = K.rispondi('e se fosse seconda casa?', ctx, r.memoria);
  const atteso2 = C.costoImmobile({ prezzoBase: 100000, offerta: 100000, regime: 'seconda-privato', speseProcedura: 1500 }, T).totale;
  assert.equal(blocco(r2, 'conti').totale[1], Math.round(atteso2));
});

test('mutuo: rata calcolata con js/mutuo.js; senza tasso o durata la chiede invece di inventarla', () => {
  const r = K.rispondi('Rata per 120.000 € in 25 anni al 3,5%', ctx);
  assert.equal(r.intento, 'mutuo');
  assert.equal(Math.round(blocco(r, 'conti').totale[1]), Math.round(M.rata(120000, 0.035, 25)));
  const s = K.rispondi('rata per 100 mila', ctx);
  assert.match(testi(s), /mi servono il tasso annuo e la durata/);
  assert.equal(blocco(s, 'conti'), undefined, 'nessun numero inventato');
  const s2 = K.rispondi('al 3% in 20 anni', ctx, s.memoria);
  assert.equal(Math.round(blocco(s2, 'conti').totale[1]), Math.round(M.rata(100000, 0.03, 20)));
});

test('rendimento lordo dell\'affitto', () => {
  const r = K.rispondi('affitto 600 € al mese su 100.000 €', ctx);
  assert.equal(r.intento, 'rendimento');
  assert.match(testi(r), /7,2%/);
});

test('spiega un\'asta: numeri con fonte; senza valore lo dice', () => {
  const r = K.rispondi('spiegami l\'asta pvp-4600001', ctx);
  assert.equal(r.intento, 'spiega');
  assert.ok(blocco(r, 'conti'));
  assert.ok(blocco(r, 'fonti'));
  const v = K.rispondi('spiegami l\'asta pvp-4600004', ctx);
  assert.match(JSON.stringify(v.blocchi), /non (è )?(ancora )?(disponibile|stimat)/i);
});

test('guida: ogni voce ha testo e almeno una fonte https; la cauzione cita l\'art. 571 c.p.c.', () => {
  assert.ok(K.GUIDA.length >= 10);
  for (const g of K.GUIDA) {
    assert.ok(g.id && g.titolo && g.testo.length > 40, g.id);
    assert.ok(g.fonti.length && g.fonti.every((f) => /^https:\/\//.test(f.url)), g.id + ': fonti');
  }
  const r = K.rispondi('Come funziona la cauzione?', ctx);
  assert.equal(r.intento, 'guida');
  assert.ok(blocco(r, 'fonti').voci.some((v) => /571/.test(v.nome)));
});

test('saluto, aiuto e domande non capite: suggerimenti che funzionano', () => {
  for (const q of ['ciao', 'aiuto', 'qual è il senso della vita']) {
    const r = K.rispondi(q, ctx);
    assert.ok(blocco(r, 'suggerimenti'), q);
  }
  for (const q of K.ESEMPI) assert.notEqual(K.rispondi(q, ctx).intento, 'non-capito', q);
});

test('fonti: una fonte ferma dice il giorno dell\'ultima raccolta riuscita, non quello del file (raccolta del 22/10, Portale in errore)', () => {
  // stato delle fonti scritto in data/aste.js dalla raccolta del 22/10/2026: il Portale non rispondeva, restano le aste del 13/10
  const raccolta = { aggiornato: '2026-10-22T06:20:24.194Z', fonti: [
    { nome: 'Portale Vendite Pubbliche', stato: 'errore', aste: 20215, ultimaRaccolta: '2026-10-13T14:45:37.203Z', controllo: '2026-10-22' },
    { nome: 'Agenzia del Demanio', stato: 'attiva', aste: 3, ultimaRaccolta: '2026-10-22T06:20:04.369Z', controllo: '2026-10-22' }] };
  const dem = { ...base, id: 'dem-x', fonte: 'Agenzia del Demanio', titolo: 'Appartamento del Demanio', comune: 'Bari', provincia: 'BA', regione: 'Puglia', dataAsta: '2026-11-30' };
  const voce = (r, re) => blocco(r, 'fonti').voci.find((v) => re.test(v.nome));
  const r = K.rispondi('appartamenti a Bari', { ...ctx, aste: ASTE.concat([dem]), oggi: '2026-10-22', raccolta });
  const pvp = voce(r, /Portale delle Vendite Pubbliche/);
  assert.equal(pvp.data, '2026-10-13');
  assert.match(pvp.nome, /oggi nessun aggiornamento, aste dell'ultima raccolta riuscita/);
  assert.deepEqual(voce(r, /Demanio/), { nome: 'Agenzia del Demanio – Gare e aste', url: 'https://www.agenziademanio.it/it/gare-aste/', data: '2026-10-22' });
  // letto giorni dopo: si dice il giorno della raccolta, non "oggi"
  const dopo = voce(K.rispondi('appartamenti a Bari', { ...ctx, oggi: '2026-10-26', raccolta }), /Portale/);
  assert.match(dopo.nome, /il 22\/10\/2026 nessun aggiornamento/);
  // fonte aggiornata: la data della raccolta, come prima
  const ok = { ...raccolta, fonti: [{ ...raccolta.fonti[0], stato: 'attiva', ultimaRaccolta: '2026-10-22T06:19:00.000Z' }] };
  assert.deepEqual(voce(K.rispondi('appartamenti a Bari', { ...ctx, oggi: '2026-10-22', raccolta: ok }), /Portale/),
    { nome: 'Portale delle Vendite Pubbliche (Ministero della Giustizia)', url: 'https://pvp.giustizia.it/pvp/', data: '2026-10-22' });
});

test('ricerca con un solo risultato: "Ne ho trovata una. Eccola." (non "Ne ho trovate 1")', () => {
  const r = K.rispondi('box a Lecce', ctx);
  assert.equal(blocco(r, 'aste').totale, 1);
  assert.match(testi(r), /Ne ho trovata una\. Eccola\./);
  assert.doesNotMatch(testi(r), /trovate 1\b/);
  assert.match(testi(K.rispondi('appartamenti a Bari', ctx)), /Ne ho trovate 2\. Eccole: prima quelle/);
});

test('spiega un bene mobile con la sola stima del perito: affidabilità bassa spiegata (pvp-4595365, valori ricalcolati con js/punteggio.js)', () => {
  const P = require('../js/punteggio.js');
  const merci = { ...base, categoria: 'beni', tipo: 'Altra categoria m', id: 'pvp-4595365', titolo: 'Merci in giacenza', comune: 'Nuoro', provincia: 'NU', regione: 'Sardegna',
    tribunale: 'Nuoro', rge: '19', prezzoBase: 114393.6, offertaMinima: 114393.6, dataAsta: '2026-12-03', stato: 'nd', rischi: [], tentativo: 2, primoPrezzo: 142992, stima: 238320.07 };
  const r = P.valuta(merci, { T });
  Object.assign(merci, P.compatto(r));
  const c = blocco(K.rispondi('spiegami l\'asta pvp-4595365', { ...ctx, aste: [merci] }), 'conti');
  assert.equal(c.affidabilita, 'bassa');
  assert.match(c.perche, /per un bene mobile c'è solo la stima del perito, senza una seconda fonte che la confermi, per prudenza il punteggio resta al massimo 54/);
  // senza stima: il valore viene dal prezzo della prima asta, e lo si dice
  const senzaStima = { ...merci, stima: undefined };
  Object.assign(senzaStima, P.compatto(P.valuta(senzaStima, { T })));
  assert.equal(senzaStima.fonteValore, 'primo-prezzo');
  assert.match(blocco(K.rispondi('spiegami l\'asta pvp-4595365', { ...ctx, aste: [senzaStima] }), 'conti').perche, /c'è solo il prezzo della prima asta, senza una seconda fonte che lo confermi/);
});

test('spiega un veicolo con 5 aste andate deserte: affidabilità bassa con il motivo vero (come pvp-4677790, importi di prova)', () => {
  const P = require('../js/punteggio.js');
  const auto = { ...base, categoria: 'auto', tipo: 'Autoveicoli e cicli', id: 'pvp-4600090', titolo: 'Autovettura', comune: 'Olbia', provincia: 'SS', regione: 'Sardegna',
    tribunale: 'Tempio Pausania', rge: '7', prezzoBase: 1500, offertaMinima: 1125, dataAsta: '2026-12-30', stato: 'nd', rischi: [], tentativo: 6, deserte: 5, primoPrezzo: 5000, stima: 9000 };
  Object.assign(auto, P.compatto(P.valuta(auto, { T })));
  const c = blocco(K.rispondi('spiegami l\'asta pvp-4600090', { ...ctx, aste: [auto] }), 'conti');
  assert.equal(c.affidabilita, 'bassa');
  assert.match(c.perche, /^Stima indicata nell'avviso \(PVP\)\. Affidabilità bassa: ci sono state 5 aste andate deserte, quindi il mercato non ha confermato la stima indicata nell'avviso, che per auto e moto non sempre è una perizia e invecchia in fretta, per prudenza il punteggio resta al massimo 54/);
  assert.doesNotMatch(c.perche, /fonte indiretta|perito|spesso/);
  // stessa etichetta della scheda (js/punteggio.js)
  assert.match(c.perche, new RegExp('^' + P.etichettaValore('perizia', 'auto').replace(/[()]/g, '\\$&')));
  // anche le fonti in fondo alla risposta
  assert.doesNotMatch(JSON.stringify(K.rispondi('spiegami l\'asta pvp-4600090', { ...ctx, aste: [auto] })), /Stima del perito/);
});

test('affari di oggi: frasi al singolare con un\'asta analizzata e nessuna scelta (data/affari.js del 22/10/2026)', () => {
  const affari = { aggiornato: '2026-10-22T06:20:28.041Z', oggi: '2026-10-22', analizzate: 1, scartate: { 'prezzo base non indicato': 1 },
    criteri: { scontoMinimo: 0.15, punteggioMinimo: 50, minimi: 5 }, nota: 'Oggi solo 0 aste superano tutti i criteri: non ne aggiungiamo altre per arrivare a 5.', migliori: [] };
  const t = testi(K.rispondi('quali sono gli affari di oggi?', { ...ctx, affari }));
  assert.match(t, /ha analizzato 1 asta nuova o ribassata nelle ultime 24 ore; nessuna supera tutti i criteri/);
  assert.doesNotMatch(t, /1 aste|0 superano|solo 0/);
});

/* ---------- assistente che capisce di più (30/11/2026) ---------- */
// aste di prova in più: caratteristiche lette dall'avviso e un comune di più parole
const ASTE2 = ASTE.map((a) => (a.id === 'pvp-4600001' ? { ...a, caratteristiche: ['box', 'cantina'] } : a)).concat([
  { ...base, id: 'pvp-4600006', titolo: 'Appartamento con terrazzo', comune: 'Montecchio Maggiore', provincia: 'VI', regione: 'Veneto', prezzoBase: 70000, dataAsta: '2026-11-28', stato: 'libero', caratteristiche: ['terrazzo'] }
]);
const ctx2 = { ...ctx, aste: ASTE2 };

test('errori di battitura: luoghi e parole chiave corretti, e la risposta lo dice', () => {
  const I = K._interni;
  assert.equal(I.distanza('milano', 'milnao', 2), 1, 'due lettere scambiate contano una');
  const c = K.capisci('apartamento a milanno sotto i 500 mila', ctx2);
  assert.deepEqual(c.correzioni, [['apartamento', 'appartamento'], ['milanno', 'Milano (MI)']]);
  assert.equal(c.parametri.comune, 'Milano');
  assert.deepEqual(c.parametri.parole, ['appartamento']);
  assert.match(testi(K.rispondi('apartamento a milanno', ctx2)), /^Ho letto «apartamento» come «appartamento», «milanno» come «Milano \(MI\)»\./);
  assert.equal(K.capisci('case in provincia di leccce', ctx2).parametri.provincia, 'LE');
  assert.equal(K.capisci('case libbere a Bari', ctx2).parametri.soloLibere, true);
  // parole giuste o comuni: nessuna correzione (affare/affari, cerco, voglio...)
  for (const q of ['è un buon affare?', 'cerco casa a Bari', 'voglio un appartamento libero a Bari', 'Appartamenti a Bari sotto 150.000 €, solo liberi']) {
    assert.deepEqual(K.capisci(q, ctx2).correzioni, [], q);
  }
});

test('luogo scritto a metà: propone i comuni con quel nome', () => {
  const r = K.rispondi('case a montecchio', ctx2);
  assert.match(testi(r), /Non trovo aste in corso a «montecchio»\. Forse intendevi Montecchio Maggiore \(VI\)\?/);
  assert.ok(blocco(r, 'suggerimenti').voci.includes('Aste a Montecchio Maggiore'));
});

test('caratteristiche: "con box" accompagna un immobile, "box" da solo è il tipo; dal campo della raccolta o dal titolo', () => {
  const c = K.capisci('appartamenti con box a Bari', ctx2);
  assert.deepEqual(c.parametri.parole, ['appartamento']);
  assert.deepEqual(c.parametri.caratteristiche, ['box']);
  const r = K.rispondi('appartamenti con box a Bari', ctx2);
  assert.deepEqual(blocco(r, 'aste').ids, ['pvp-4600001']);
  assert.match(testi(r), /Ho capito: appartamenti a Bari \(BA\), con box o posto auto;/);
  assert.match(blocco(r, 'aste').filtri.testo, /appartament box/);
  assert.equal(K.capisci('box a Lecce', ctx2).parametri.caratteristiche, undefined);
  // dal titolo ("Villa con giardino"), anche senza il campo della raccolta
  assert.deepEqual(blocco(K.rispondi('ville con giardino a Milano', ctx2), 'aste').ids, ['pvp-4600005']);
  // negazione nella domanda: nessun filtro
  assert.equal(K.capisci('case non da ristrutturare a Bari', ctx2).parametri.caratteristiche, undefined);
  assert.deepEqual(K._interni.caratteristicheDa('villa con giardino e piscina vicino al mare'), ['giardino', 'piscina', 'mare']);
});

test('quante aste e prezzi medi: numeri contati sulle aste future, con fonte', () => {
  const r = K.rispondi('quante aste ci sono a Bari?', ctx2);
  assert.equal(r.intento, 'statistiche');
  const c = blocco(r, 'conti');
  const riga = (re) => c.righe.find((x) => re.test(x[0]));
  assert.equal(riga(/Aste in corso/)[1], '2');   // pvp-4600003 è già passata
  assert.equal(riga(/mediana/)[1], 105000);
  assert.equal(riga(/medio/)[1], 105000);
  assert.equal(riga(/più basso/)[1], 90000);
  assert.equal(riga(/più alto/)[1], 120000);
  // libere, occupate e senza indicazione (non "2 su 2": le altre di solito non sono occupate, l'avviso non lo dice)
  assert.equal(riga(/Stato secondo l'avviso/)[1], '2 libere, 0 occupate, 0 non indicato');
  assert.equal(c.affidabilita, 'alta');
  assert.ok(blocco(r, 'fonti'));
  assert.equal(K.rispondi('quanto costano in media gli appartamenti a Bari?', ctx2).intento, 'statistiche');
  // con un importo è il calcolo dei costi, non la statistica
  assert.equal(K.capisci('quanto costa un appartamento da 100 mila come prima casa?', ctx2).intento, 'costi');
  // seguito: "e a Milano?" resta una statistica
  const s2 = K.capisci('e a Milano?', ctx2, r.memoria);
  assert.equal(s2.intento, 'statistiche');
  assert.equal(s2.parametri.comune, 'Milano');
});

test('consiglio guidato: una domanda alla volta, poi le aste con i criteri spiegati', () => {
  let r = K.rispondi('cosa mi consigli?', ctx2);
  assert.equal(r.intento, 'consiglio');
  assert.match(testi(r), /quanto vuoi spendere/);
  r = K.rispondi('100 mila', ctx2, r.memoria);
  assert.match(testi(r), /Ho capito: fino a 100\.000 €\. In che zona\?/);
  r = K.rispondi('a Bari', ctx2, r.memoria);
  assert.match(testi(r), /per viverci, per affittarlo o per rivenderlo\?/);
  r = K.rispondi('per viverci', ctx2, r.memoria);
  assert.match(testi(r), /^Ecco cosa ti propongo con quello che mi hai detto \(fino a 100\.000 €, a Bari \(BA\), per viverci\): abitazioni; solo libere/);
  assert.deepEqual(blocco(r, 'aste').ids, ['pvp-4600001']);   // pvp-4600002 costa 120.000 €
  assert.match(testi(r), /Il budget l'ho usato come tetto del prezzo base/);
  // tutto in una frase
  const t = K.rispondi('ho 150.000 €, voglio una rendita a Bari', ctx2);
  assert.match(testi(t), /fino a 150\.000 €, a Bari \(BA\), per affittarlo/);
  assert.equal(K.capisci('ho 50000 euro', ctx2).intento, 'consiglio');
  // "investire" non dice lo scopo: lo chiede
  assert.equal(K.capisci('voglio investire 50000 euro', ctx2).parametri.scopo, undefined);
});

test('domande generali con la norma accanto; non rubano le ricerche', () => {
  const v = (q) => { const c = K.capisci(q, ctx2); return c.intento === 'guida' ? c.parametri.voce : c.intento; };
  assert.equal(v('conviene comprare all\'asta?'), 'conviene');
  assert.equal(v('che cos\'è un\'asta giudiziaria'), 'cosa-e');
  assert.equal(v('quali sono i rischi di comprare all\'asta'), 'rischi');
  assert.equal(v('cosa vuol dire asta deserta?'), 'deserta');
  assert.equal(v('chi è il delegato?'), 'delegato');
  assert.equal(v('cos\'è il punteggio?'), 'punteggio');
  assert.equal(v('come faccio a partecipare'), 'offerta');
  // "punteggio" dentro una ricerca resta una ricerca
  assert.equal(v('buoni affari con punteggio almeno 70 a Bari'), 'cerca');
  const r = K.rispondi('conviene comprare all\'asta?', ctx2);
  assert.match(testi(r), /^Conviene comprare all'asta\? Può convenire, ma non sempre/);
  assert.ok(blocco(r, 'fonti').voci.some((f) => /art\. 2922/.test(f.nome) && /~art2922$/.test(f.url)));
  // il testo sul punteggio usa i pesi veri di js/punteggio.js
  const P = require('../js/punteggio.js');
  assert.match(testi(K.rispondi('come funziona il punteggio?', ctx2)), new RegExp('fino a ' + P.PESI.sconto + ' punti per lo sconto'));
});

test('cortesia, confusione, affitto, mappa, camere: risposte oneste', () => {
  assert.equal(K.rispondi('grazie mille', ctx2).intento, 'grazie');
  assert.equal(K.rispondi('non ho capito', ctx2).intento, 'confuso');
  const vuota = K.rispondi('appartamenti a Lecce', ctx2);
  assert.equal(K.rispondi('spiegami la prima', ctx2, vuota.memoria).intento, 'nessuna-asta');
  assert.match(testi(K.rispondi('case in affitto a Bari', ctx2)), /^Qui ci sono solo vendite all'asta, non case in affitto/);
  const m = K.rispondi('mostrami sulla mappa le case a Bari', ctx2);
  assert.equal(blocco(m, 'aste').mappa, true);
  assert.equal(blocco(m, 'aste').mappaPrima, true);
  assert.match(testi(K.rispondi('trilocale a Bari', ctx2)), /Il numero di camere, locali o bagni non è nei dati dell'elenco/);
  // non capita: dice cosa ha riconosciuto e propone domande vicine
  const n = K.rispondi('zxcvb qwerty', ctx2);
  assert.equal(n.intento, 'non-capito');
  assert.match(testi(n), /non con un'intelligenza artificiale/);
});

/* ---------- revisione del 30/11/2026: correzioni sbagliate, statistiche troppo larghe, seguiti del consiglio ---------- */
// dati finti: dieci aste a "Itala" (un comune che somiglia a "Italia") e una a "Terrazzo" (un comune che è anche una caratteristica)
const ASTE3 = ASTE2.concat(Array.from({ length: 10 }, (_, i) => ({ ...base, id: 'pvp-47000' + i, titolo: 'Appartamento', comune: 'Itala', provincia: 'ME', regione: 'Sicilia', prezzoBase: 50000 + i, dataAsta: '2026-11-30', stato: 'nd' })))
  .concat([{ ...base, id: 'pvp-4700100', titolo: 'Fabbricato', comune: 'Terrazzo', provincia: 'VR', regione: 'Veneto', prezzoBase: 60000, dataAsta: '2026-11-30', stato: 'nd' }]);
const ctx3 = { ...ctx, aste: ASTE3 };

test('correzioni: nomi propri, parole vere e forme della stessa parola non si correggono (frasi riscritte)', () => {
  const corr = (q) => K.capisci(q, ctx3).correzioni;
  // nomi di persona (prima diventavano «marzo», con il rischio di un filtro sulle date)
  assert.deepEqual(corr('sono Mario, cerco casa a Bari'), []);
  assert.deepEqual(corr('mi chiamo Marco e vorrei un appartamento a Bari'), []);
  assert.deepEqual(corr('sono mario e cerco casa a Bari'), [], 'i mesi non sono più parole chiave');
  // parole vere: "ristrutturato" non è "da ristrutturare" (sarebbe il filtro opposto), "affittata" non è "affittare"
  const r = K.capisci('appartamento ristrutturato a Bari', ctx3);
  assert.deepEqual(r.correzioni, []);
  assert.equal(r.parametri.caratteristiche, undefined);
  assert.equal(K.capisci('quanto costa una casa da 90 mila già affittata?', ctx3).intento, 'costi');
  for (const q of ['sono un medico e cerco casa a Bari', 'sono un commerciante, cerco un negozio a Bari', 'ho già investito in un appartamento a Lecce',
    'appartamento mansardato a Bari', 'ci sono occupanti?', 'cosa contiene la perizia?', 'appartamento con posteggio a Bari', 'come prendo appuntamento per la visita?',
    'casa nel borgo antico di Bari', 'spiegati meglio']) {
    assert.deepEqual(corr(q), [], q);
  }
  assert.equal(K.capisci('spiegati meglio', ctx3).intento, 'confuso');
  // luoghi: "in Italia" non è Itala (ME), "Valle d'Aosta" resta la regione, "Marina di Ragusa" non diventa Marino
  const it = K.capisci('qual è l\'asta più economica in Italia?', ctx3);
  assert.deepEqual(it.correzioni, []);
  assert.equal(it.parametri.comune, undefined);
  assert.deepEqual(corr('cerco una casa con caminetto in Valle d\'Aosta'), []);
  // gli errori veri si correggono ancora
  assert.deepEqual(corr('apartamento a milanno'), [['apartamento', 'appartamento'], ['milanno', 'Milano (MI)']]);
  assert.deepEqual(corr('case libbere a Bari'), [['libbere', 'libere']]);
});

test('"con terrazzo" e "in campagna" non sono i comuni di Terrazzo e Campagna', () => {
  const c = K.capisci('appartamento con terrazzo a Milano', ctx3);
  assert.equal(c.parametri.comune, 'Milano');
  assert.deepEqual(c.parametri.caratteristiche, ['terrazzo']);
  assert.equal(K.capisci('appartamenti a Terrazzo', ctx3).parametri.comune, 'Terrazzo');
});

test('statistiche solo con un soggetto o dopo una ricerca, mai sulle spese', () => {
  assert.notEqual(K.capisci('quanto costano le spese di un\'asta?', ctx3).intento, 'statistiche');
  assert.notEqual(K.capisci('quanti sono i giorni per pagare?', ctx3).intento, 'statistiche');
  assert.equal(K.capisci('quanto costano le ville a Milano?', ctx3).intento, 'statistiche');
  const r = K.rispondi('appartamenti a Bari', ctx3);
  const s = K.capisci('quante ce ne sono?', ctx3, r.memoria);
  assert.equal(s.intento, 'statistiche');
  assert.equal(s.parametri.comune, 'Bari');
  // dopo una statistica "quali sono le più economiche?" chiede le aste
  const st = K.rispondi('quante case ci sono a Bari?', ctx3);
  assert.equal(K.capisci('quali sono le più economiche?', ctx3, st.memoria).intento, 'cerca');
});

test('consiglio: dopo le aste proposte "e per affittarlo?" e "e con 150 mila?" cambiano scopo e budget; "e solo liberi?" resta una ricerca', () => {
  const r = K.rispondi('ho 100 mila, cosa mi consigli per viverci a Bari?', ctx3);
  assert.match(testi(r), /fino a 100\.000 €, a Bari \(BA\), per viverci/);
  const a = K.rispondi('e per affittarlo?', ctx3, r.memoria);
  assert.equal(a.intento, 'consiglio');
  assert.match(testi(a), /fino a 100\.000 €, a Bari \(BA\), per affittarlo/);
  const b = K.rispondi('e con 150 mila?', ctx3, a.memoria);
  assert.equal(b.intento, 'consiglio');
  assert.match(testi(b), /fino a 150\.000 €/);
  assert.equal(K.capisci('e solo liberi?', ctx3, b.memoria).intento, 'cerca');
  // una domanda di altro tipo non è una risposta al consiglio
  const q = K.rispondi('cosa mi consigli?', ctx3);
  assert.equal(K.capisci('quanto costa in totale un\'asta da 100.000 €?', ctx3, q.memoria).intento, 'costi');
});

test('nessuna asta con una caratteristica: si propone di toglierla, e "e senza le caratteristiche?" la toglie', () => {
  const r = K.rispondi('ville con piscina a Milano', ctx3);
  assert.match(testi(r), /Senza il filtro «con piscina»: 1 asta/);
  assert.ok(blocco(r, 'suggerimenti').voci.includes('E senza le caratteristiche?'));
  const s = K.capisci('e senza le caratteristiche?', ctx3, r.memoria);
  assert.equal(s.parametri.caratteristiche, undefined);
  assert.equal(s.parametri.comune, 'Milano');
  // "e senza box?" toglie la caratteristica, non cerca i box
  const b = K.rispondi('appartamenti con box e cantina a Bari', ctx3);
  const c = K.capisci('e senza box?', ctx3, b.memoria);
  assert.deepEqual(c.parametri.parole, ['appartamento']);
  assert.deepEqual(c.parametri.caratteristiche, ['cantina']);
});

test('domande generali: un filtro da ricerca vince sul "?", "dove conviene" è un consiglio, "mi conviene il mutuo?" è il mutuo', () => {
  assert.equal(K.capisci('aste con il punteggio più alto a Bari?', ctx3).intento, 'cerca');
  assert.equal(K.capisci('dove conviene comprare?', ctx3).intento, 'consiglio');
  assert.equal(K.capisci('mi conviene il mutuo a tasso fisso?', ctx3).intento, 'mutuo');
  assert.equal(K.capisci('quali sono i rischi di comprare casa a Bari?', ctx3).parametri.voce, 'rischi');
});

test('"serve un avvocato?": risponde chi può partecipare (di persona o tramite avvocato)', () => {
  const r = K.rispondi('serve un avvocato?', ctx);
  assert.equal(r.intento, 'guida');
  assert.match(testi(r), /tramite un avvocato/);
  for (const q of ['è necessario un avvocato?', 'ho bisogno di un avvocato?', 'posso partecipare senza l\'avvocato?']) assert.match(testi(K.rispondi(q, ctx)), /^Chi può partecipare\./, q);
});

test('revisione del 2/12: "avvocato" da sola non porta più a "Chi può partecipare" (l\'avvocato delegato, chi paga l\'avvocato, la liberazione)', () => {
  // con "avvocato" tra le frasi pareggiava con "delegato" e vinceva lei (stessa lunghezza, la guida viene prima)
  for (const q of ['chi è l\'avvocato delegato?', 'cosa fa l\'avvocato delegato?', 'come contatto l\'avvocato delegato?']) assert.match(testi(K.rispondi(q, ctx)), /^Delegato e custode\./, q);
  assert.match(testi(K.rispondi('serve un avvocato per la liberazione dell\'immobile?', ctx)), /^Se l'immobile è occupato\./);
  assert.match(testi(K.rispondi('il custode è un avvocato?', ctx)), /^Se l'immobile è occupato\./);
  for (const q of ['chi paga l\'avvocato?', 'onorario dell\'avvocato']) assert.doesNotMatch(testi(K.rispondi(q, ctx)), /^Chi può partecipare/, q);
});

test('spiega un\'asta con importi incoerenti o con la prima asta a metà della stima: dice il motivo vero (controllo del 18/12/2026)', () => {
  const P = require('../js/punteggio.js');
  const prova = { ...base, id: 'pvp-4600011', titolo: 'Appartamento', comune: 'Bari', provincia: 'BA', regione: 'Puglia', dataAsta: '2026-12-01', stato: 'nd', rischi: [], superficieMq: 90, tentativo: 1 };
  const spiega = (a) => { Object.assign(a, P.compatto(P.valuta(a, { T }))); return K.rispondi('spiegami l\'asta pvp-4600011', { ...ctx, aste: [a] }); };
  // non si sa quale importo sia sbagliato: lo dice, invece di "manca la stima del perito"
  const t = testi(spiega({ ...prova, prezzoBase: 912, offertaMinima: 684000 }));
  assert.match(t, /Valore di mercato non disponibile: nella fonte l'offerta minima è più di 5 volte il prezzo base, quindi uno dei due importi è sbagliato/);
  assert.doesNotMatch(t, /non c'è la stima del perito/);
  // prezzo base simbolico più un rilancio
  assert.match(testi(spiega({ ...prova, prezzoBase: 1, offertaMinima: 51, rialzo: 50, stima: 80000 })), /il prezzo base è simbolico/);
  // capannone alla prima asta con il prezzo base a poco più di un quarto della stima: il motivo dell'affidabilità bassa
  const c = blocco(spiega({ ...prova, tipo: 'Immobile industriale', titolo: 'Capannone', prezzoBase: 95000, offertaMinima: 71250, stima: 354000, superficieMq: 1080 }), 'conti');
  assert.equal(c.affidabilita, 'bassa');
  assert.match(c.perche, /nello storico del Portale degli ultimi 3 anni non ci sono aste precedenti, ma il prezzo base è la metà della stima del perito o meno/);
  assert.doesNotMatch(c.perche, /fonti in disaccordo/);
  // al 2° tentativo: la prima asta dello storico
  const c2 = blocco(spiega({ ...prova, tipo: 'Immobile industriale', titolo: 'Capannone', prezzoBase: 71250, offertaMinima: 53437.5, stima: 354000, primoPrezzo: 95000, superficieMq: 1080, tentativo: 2 }), 'conti');
  assert.match(c2.perche, /la prima asta che risulta nello storico del Portale degli ultimi 3 anni aveva un prezzo base pari alla metà della stima del perito o meno/);
  // offerta minima della fonte 75 volte il prezzo base: si mostra il 75% del prezzo base e si dice perché
  const m = blocco(spiega({ ...prova, prezzoBase: 80000, offertaMinima: 6000000, stima: 110000, primoPrezzo: 106000, tentativo: 2 }), 'conti');
  const riga = m.righe.find((x) => /^Offerta minima/.test(x[0]));
  assert.match(riga[0], /Offerta minima \(75% del prezzo base: la fonte indica 6\.000\.000 €, quasi certamente sbagliato\)/);
  assert.equal(riga[1], 60000);
});

/* ---------- 2/1/2027: domande più naturali (prezzo al metro, sconto, ribassi, rischi, distanza, classifiche, confronti) ---------- */
test('filtri detti a parole: prezzo al metro quadro, sconto, tentativi, rischi, novità', () => {
  const p = (q) => K.capisci(q, ctx).parametri;
  assert.deepEqual([p('case a meno di 500 euro al metro quadro a Bari').euroMqMax, p('case a meno di 500 euro al metro quadro a Bari').prezzoMax], [500, undefined]);
  assert.equal(p('case con prezzo al mq sotto 400 euro').euroMqMax, 400);
  assert.equal(p('immobili a meno di 300 €/mq').euroMqMax, 300);
  assert.equal(p('immobili con sconto oltre il 40%').scontoMin, 40);
  assert.equal(p('case al terzo tentativo a Bari').tentativoMin, 3);
  assert.equal(p('case già ribassate a Bari').tentativoMin, 2);
  assert.equal(p('case senza problemi a Bari').pulite, true);
  assert.deepEqual(p('appartamenti senza abusi a Bari').senza, ['abusi']);
  assert.equal(p('case libere a Bari con voto alto').punteggioMin, 55);
  const n = p('quali sono le novità di oggi');
  assert.deepEqual([n.nuove, n.dal], [true, undefined]);
  assert.equal(K.capisci('cosa succede se l\'asta va deserta?', ctx).intento, 'guida');
  assert.equal(K.capisci('cosa rischio se la casa è occupata?', ctx).parametri.voce, 'liberazione');
});

test('luoghi: più d\'uno insieme, o una distanza; "e a Lecce?" li sostituisce', () => {
  const r = K.rispondi('case a Bari o Lecce', ctx);
  assert.deepEqual(r.parametri.luoghi.map((l) => l.comune), ['Bari', 'Lecce']);
  assert.match(blocco(r, 'aste').filtri.luoghi, /^c:Bari:BA,c:Lecce:LE$/);
  const s = K.capisci('e a Lecce?', ctx, r.memoria).parametri;
  assert.deepEqual([s.comune, s.luoghi], ['Lecce', undefined]);
  const d = K.capisci('case entro 30 km da Bari', ctx).parametri;
  assert.deepEqual([d.vicino.km, d.comune], [30, undefined]);
});

test('consiglio con importo e scopo nella stessa frase: il budget non si perde', () => {
  assert.equal(K.capisci('voglio investire 100 mila euro per affittare a Bari', ctx).parametri.budget, 100000);
});

test('classifica delle province e confronto di due aste', () => {
  const c = K.rispondi('dove ci sono più aste?', ctx);
  assert.equal(c.intento, 'classifica');
  assert.match(testi(c), /al primo posto la provincia di/);
  const ids = ctx.aste.filter((a) => /^pvp-\d{6,8}$/.test(a.id)).slice(0, 2).map((a) => a.id);
  const f = K.rispondi('confronta ' + ids[0] + ' e ' + ids[1], ctx);
  assert.equal(f.intento, 'confronto');
  assert.deepEqual(blocco(f, 'aste').ids, ids);
  assert.match(JSON.stringify(blocco(f, 'conti').righe), /Prezzo base.*A .*B /);
});
