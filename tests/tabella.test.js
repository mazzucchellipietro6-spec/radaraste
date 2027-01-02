/* Elenco in tabella e riepilogo a colpo d'occhio (js/tabella.js). Aste inventate. */
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../js/tabella.js');

const u = { esc: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), eur: (n) => Math.round(n) + ' €', pct: (f) => Math.round(f * 100) + '%',
  dataIt: (d) => d.slice(8) + '/' + d.slice(5, 7) + ' ' + d.slice(0, 4), quando: () => 'tra 5 giorni', giorniA: () => 5 };
const adesso = { data: '2027-01-02', ora: '12:00' };
const casa = (x = {}) => ({ id: 'a1', titolo: 'Appartamento', categoria: 'immobile', tipo: 'Immobile residenziale', prezzoBase: 50000, superficieMq: 100, valore: 90000, sconto: 0.38,
  affidabilita: 'media', punteggio: 72, punteggioCompleto: true, tentativo: 2, stato: 'libero', rischi: [], dataAsta: '2027-01-07', ...x });

test('riga: tutti i dati dell\'asta, con il link alla scheda e il testo protetto', () => {
  const h = T.riga(casa({ titolo: 'Casa <b>x</b>', rischi: ['abusi', 'quota'] }), u, { luogo: 'Genova (GE)', adesso });
  assert.match(h, /href="scheda\.html\?id=a1"/);
  assert.doesNotMatch(h, /<b>x<\/b>/);
  for (const r of [/class="t-voto buono">72</, /50000 €/, /90000 €/, />38%</, /500 €/, />2ª</, />Libero</, /Abusi <b>\+1<\/b>/, /Genova \(GE\)/]) assert.match(h, r);
});

test('riga: i dati che mancano si dicono, lo sconto con valore incerto è da verificare, le offerte chiuse si vedono', () => {
  const h = T.riga({ id: 'b', titolo: 'Lotto', categoria: 'immobile', dataAsta: '2027-01-05' }, u, { adesso });
  for (const r of [/Senza punteggio/, /Prezzo non indicato/, /Valore di mercato non disponibile/, /Metri quadri non indicati/, /non dice se è libero o occupato/, /non ancora letto/]) assert.match(h, r);
  assert.match(T.riga(casa({ affidabilita: 'bassa', punteggioCompleto: false }), u, { adesso }), /sconto da verificare/);
  assert.match(T.riga(casa({ termineOfferte: '2027-01-01T12:00', dataAsta: '2027-01-03' }), u, { adesso }), /offerte chiuse/);
});

test('ordinamento: dato mancante = null, verso giusto per ogni colonna', () => {
  assert.equal(T.chiave(casa(), 'euromq'), 500);
  assert.equal(T.chiave(casa({ superficieMq: null }), 'euromq'), null);
  assert.equal(T.chiave({ categoria: 'auto', superficieMq: 5 }, 'mq'), null);
  assert.equal(T.chiave(casa({ rischi: undefined }), 'rischi'), null);
  assert.equal(T.chiave(casa(), 'rischi'), 0);
  assert.equal(T.verso('euromq'), 1);
  assert.equal(T.verso('mq'), -1);
  const t = T.testata('prezzo-asc');
  assert.match(t, /aria-sort="ascending"><button type="button" data-ordina="prezzo-desc"/);   // toccando di nuovo si inverte
  assert.match(T.testata('prezzo-desc'), /aria-sort="descending"><button type="button" data-ordina="prezzo-asc"/);
});

test('a colpo d\'occhio: conteggi e mediane solo su chi ha il dato', () => {
  const l = [casa(), casa({ prezzoBase: 30000, stato: 'occupato', punteggio: 40 }), casa({ prezzoBase: 70000, punteggioCompleto: false, tentativo: 1 }),
    casa({ dataAsta: '2027-02-20' }), casa({ termineOfferte: '2027-01-01', dataAsta: '2027-01-04' }), { id: 'z', categoria: 'auto', dataAsta: '2027-01-08' }];
  const r = T.riassunto(l, '2027-01-02', '2027-01-09', adesso);
  assert.deepEqual([r.n, r.immobili, r.liberi, r.buoni, r.ribassate], [6, 5, 4, 2, 4]);
  assert.equal(r.settimana, 4);   // fuori quella di febbraio e quella con le offerte già chiuse
  assert.equal(r.prezzo, 50000);
  assert.equal(r.nEuroMq, 5);
  assert.equal(r.euroMq, 500);
});

test('titolo breve: via le formule legali e il comune, mai una quota parziale o un diritto diverso', () => {
  const t = require('../js/formato.js').titoloBreve;
  for (const [da, a, comune] of [
    ['Piena proprietà di appartamento sito in Genova (GE) alla via Prova n. 5', 'Appartamento alla via Prova n. 5', 'Genova'],
    ['Diritto di piena proprietà per la quota di 1/1 su box auto', 'Box auto'],
    ['Proprietà per la quota di 1000/1000 relativamente a: box auto al piano interrato', 'Box auto al piano interrato'],
    ['Villa ubicata a Roma Capitale, via Prova', 'Villa, via Prova', 'Roma'],
    ['Piena proprietà superficiaria di appartamento', 'Piena proprietà superficiaria di appartamento'],
    ['Quota di 1/2 di piena proprietà di appartamento', 'Quota di 1/2 di piena proprietà di appartamento'],
    ['Quota di piena proprietà di terreno', 'Quota di piena proprietà di terreno'],
    ['Nuda proprietà di appartamento', 'Nuda proprietà di appartamento'],
    ['Autovettura Prova 1.2', 'Autovettura Prova 1.2']]) assert.equal(t({ titolo: da, comune }), a);
  assert.equal(t({}), '');
});
