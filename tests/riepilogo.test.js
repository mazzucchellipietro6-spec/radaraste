const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/riepilogo.js');
const Formato = require('../js/formato.js');

const OGGI = '2026-10-13';
const a = (id, o) => ({ id, titolo: 'Asta ' + id, categoria: 'immobile', regione: 'Liguria', dataAsta: '2026-11-20', prezzoBase: 100000, pubblicata: '2026-09-01', vista: '2026-09-01', ...o });

const aste = [
  a('p1', { punteggio: 80, punteggioCompleto: true, sconto: 0.45, affidabilita: 'alta', valore: 200000, lat: 44.4, lng: 8.9, superficieMq: 90, tentativo: 3, rischi: [], nFoto: 5,
    copertina: 'https://resource-pvp.giustizia.it/immagini-beni/1/2/foto.jpg?versionId=a' }),
  a('p2', { punteggio: 90, punteggioCompleto: false, sconto: 0.6, affidabilita: 'bassa' }),              // non completo: fuori dai migliori e dalla media
  a('p3', { punteggio: 70, punteggioCompleto: true, sconto: 0.25, affidabilita: 'media', regione: 'Lazio', tentativo: 2, pubblicata: '2026-10-12' }),
  a('p4', { punteggio: 95, punteggioCompleto: true, sconto: 0.5, affidabilita: 'alta', dataAsta: '2026-10-01' }), // passata
  a('p5', { prezzoBase: null, dataRibasso: '2026-10-12', prezzoPrecedente: 120000, sconto: 0.1, affidabilita: 'media', regione: 'Lazio' }),
  a('p6', { tentativo: 4, pubblicata: '2026-09-01' })                                                      // ribasso vecchio: no
];

test('migliori: solo aste future con punteggio completo, ordinate per punteggio, con i campi per le schede', () => {
  const r = R.calcola(aste, OGGI);
  assert.deepEqual(r.migliori.lista.map((x) => x.id), ['p1', 'p3']);
  assert.equal(r.migliori.totale, 2);
  const m = r.migliori.lista[0];
  for (const c of ['valore', 'affidabilita', 'sconto', 'punteggio', 'superficieMq', 'tentativo', 'nFoto', 'lat', 'lng', 'regione', 'copertina']) assert.ok(c in m, c);
  // la foto di copertina va nelle card della home; senza foto il campo non c'è
  assert.equal(m.copertina, 'https://resource-pvp.giustizia.it/immagini-beni/1/2/foto.jpg?versionId=a');
  assert.equal('copertina' in r.migliori.lista[1], false);
  assert.deepEqual(m.rischi, []);
});

test('sconto medio solo su affidabilità media o alta, con il campione', () => {
  const r = R.calcola(aste, OGGI);
  assert.equal(r.sconto.campione, 3); // p1, p3, p5 (p2 bassa, p4 passata)
  assert.equal(r.sconto.medio, Math.round((0.45 + 0.25 + 0.1) / 3 * 1000) / 1000);
  assert.equal(R.calcola([a('x', {})], OGGI).sconto, null);
});

test('sconto medio dal 2° tentativo: stesse aste affidabili, solo con tentativo 2 o più', () => {
  const r = R.calcola(aste, OGGI);
  // p1 (3° tentativo, 45%) e p3 (2°, 25%); p5 è affidabile ma senza tentativo, p2 ha affidabilità bassa, p4 è passata, p6 non ha sconto
  assert.deepEqual(r.scontoDalSecondo, { medio: 0.35, campione: 2 });
  // fuori dalla media dal 2° tentativo anche con il tentativo giusto: affidabilità bassa, asta passata, sconto non numerico, tentativo 0
  const filtri = R.calcola([
    a('z1', { sconto: 0.2, affidabilita: 'media', tentativo: 2 }),
    a('z2', { sconto: 0.4, affidabilita: 'media', tentativo: '3' }),            // tentativo scritto come testo: conta
    a('z3', { sconto: 0.9, affidabilita: 'bassa', tentativo: 3 }),
    a('z4', { sconto: 0.9, affidabilita: 'alta', tentativo: 2, dataAsta: '2026-10-01' }),
    a('z5', { sconto: NaN, affidabilita: 'media', tentativo: 2 }),
    a('z6', { sconto: 0.9, affidabilita: 'media', tentativo: 0 })
  ], OGGI);
  assert.deepEqual(filtri.scontoDalSecondo, { medio: 0.3, campione: 2 });
  assert.deepEqual(filtri.sconto, { medio: Math.round((0.2 + 0.4 + 0.9) / 3 * 1000) / 1000, campione: 3 }); // z1, z2, z6
  // solo prime aste (o tentativo sconosciuto): nessuna media dal 2° tentativo, la media generale resta
  const prime = R.calcola([a('y1', { sconto: -0.3, affidabilita: 'media', tentativo: 1 }), a('y2', { sconto: 0.1, affidabilita: 'alta' })], OGGI);
  assert.equal(prime.scontoDalSecondo, null);
  assert.deepEqual(prime.sconto, { medio: -0.1, campione: 2 });
});

test('per regione: numero di aste, sconto medio, campione e migliore', () => {
  const r = R.calcola(aste, OGGI);
  assert.deepEqual(r.perRegione.Liguria, { n: 3, scontoMedio: 0.45, campione: 1, migliore: { id: 'p1', titolo: 'Asta p1', punteggio: 80 } });
  assert.deepEqual(r.perRegione.Lazio, { n: 2, scontoMedio: 0.175, campione: 2, migliore: { id: 'p3', titolo: 'Asta p3', punteggio: 70 } });
});

test('valore totale e ribassi recenti (48 ore), i più scontati prima', () => {
  const r = R.calcola(aste, OGGI);
  assert.equal(r.attive, 5);
  assert.equal(r.valoreTotale, 400000); // p5 senza prezzo base
  assert.deepEqual(r.ribassi.lista.map((x) => x.id), ['p3', 'p5']);
  assert.equal(r.ribassi.dal, '2026-10-11');
  assert.equal(r.ribassi.lista[1].prezzoPrecedente, 120000);
});

test('offerte già chiuse: fuori da migliori e in scadenza, ma ancora contate tra le aste attive', () => {
  const buona = { punteggio: 90, punteggioCompleto: true, sconto: 0.5, affidabilita: 'alta', dataAsta: '2026-10-15', ora: '10:00' };
  const l = [a('chiusa', { ...buona, termineOfferte: '2026-10-13T12:00' }), a('aperta', { ...buona, punteggio: 60, termineOfferte: '2026-10-13T12:01' }), a('ignota', { ...buona, punteggio: 50 })];
  const r = R.calcola(l, OGGI, { adesso: { data: OGGI, ora: '12:00' } });
  assert.deepEqual(r.migliori.lista.map((x) => x.id), ['aperta', 'ignota']);
  assert.deepEqual(r.inScadenza.lista.map((x) => x.id).sort(), ['aperta', 'ignota']);
  assert.equal(r.attive, 3);
  assert.equal(r.sconto.campione, 3);
  assert.equal(r.perRegione.Liguria.n, 3);
  // senza l'ora si tolgono solo i termini dei giorni prima
  assert.equal(R.calcola(l, OGGI).migliori.totale, 3);
  assert.equal(R.calcola(l, '2026-10-14').migliori.totale, 1);
});

test('migliori: 14 in lista, così la home ne ha ancora 10 quando qualche termine scade dopo la raccolta', () => {
  const l = Array.from({ length: 20 }, (_, i) => a('m' + i, { punteggio: 90 - i, punteggioCompleto: true }));
  const r = R.calcola(l, OGGI);
  assert.equal(r.migliori.totale, 20);
  assert.deepEqual(r.migliori.lista.map((x) => x.id), l.slice(0, 14).map((x) => x.id));
});

test('in scadenza: la lista non si svuota durante il giorno, anche se i termini delle prime passano', () => {
  // venti aste domani con il termine oggi a mezzogiorno, poi dieci tra cinque giorni con il termine il giorno prima
  const l = Array.from({ length: 20 }, (_, i) => a('p' + i, { dataAsta: '2026-10-14', ora: '10:00', termineOfferte: '2026-10-13T12:00' }))
    .concat(Array.from({ length: 10 }, (_, i) => a('d' + i, { dataAsta: '2026-10-18', ora: '10:00', termineOfferte: '2026-10-17T12:00' })));
  const r = R.calcola(l, OGGI, { adesso: { data: OGGI, ora: '08:00' } });
  assert.equal(r.inScadenza.totale, 30);
  const restano = r.inScadenza.lista.filter((x) => !Formato.offerteChiuse(x, { data: OGGI, ora: '13:30' }));
  assert.equal(r.inScadenza.lista.length, 20, 'le prime 12 e altre 8 che durano');
  assert.equal(restano.length, 8);
  // in ordine di data, senza doppioni
  assert.deepEqual(r.inScadenza.lista.map((x) => x.dataAsta), r.inScadenza.lista.map((x) => x.dataAsta).sort());
  assert.equal(new Set(r.inScadenza.lista.map((x) => x.id)).size, 20);
});

test('migliori: al massimo un lotto per procedura e due per comune, ma il totale e i buoni affari contano tutto', () => {
  const a = (id, punteggio, rge, comune) => ({ id, punteggio, punteggioCompleto: true, rge, tribunale: 'Prova', comune, provincia: 'GE', categoria: 'immobile', prezzoBase: 1000, dataAsta: '2027-02-01', sconto: 0.3, affidabilita: 'media' });
  const r = R.calcola([a('1', 80, '1/20', 'Genova'), a('2', 79, '1/20', 'Genova'), a('3', 78, '2/20', 'Genova'), a('4', 77, '3/20', 'Genova'), a('5', 40, '4/20', 'Savona')], '2027-01-02');
  assert.deepEqual(r.migliori.lista.map((x) => x.id), ['1', '3', '5']);
  assert.equal(r.migliori.totale, 5);
  assert.deepEqual(r.buoni, { totale: 4, ottimi: 4 });
});
