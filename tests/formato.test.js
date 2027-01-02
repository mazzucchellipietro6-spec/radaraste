// Date degli avvisi (js/formato.js): ora italiana e offerte già chiuse. Aste inventate per le prove.
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/formato.js');

test('adessoRoma: data e ora italiane, d\'inverno e d\'estate, anche a cavallo della mezzanotte', () => {
  assert.deepEqual(F.adessoRoma(new Date('2027-01-02T09:05:00Z')), { data: '2027-01-02', ora: '10:05' });
  assert.deepEqual(F.adessoRoma(new Date('2027-07-02T22:30:00Z')), { data: '2027-07-03', ora: '00:30' });
  assert.deepEqual(F.adessoRoma(new Date('2026-12-31T23:00:00Z')), { data: '2027-01-01', ora: '00:00' });
});

test('offerteChiuse: vero solo quando il termine letto dall\'avviso è passato', () => {
  const adesso = { data: '2027-01-04', ora: '12:00' };
  const a = (termineOfferte, o) => ({ id: 'x', fonte: 'Portale Vendite Pubbliche', dataAsta: '2027-01-08', ora: '10:00', termineOfferte, ...o });
  assert.equal(F.offerteChiuse(a('2027-01-03T12:00'), adesso), true);
  assert.equal(F.offerteChiuse(a('2027-01-04T11:59'), adesso), true);
  assert.equal(F.offerteChiuse(a('2027-01-04T12:00'), adesso), true, 'allo scoccare del termine le offerte sono chiuse');
  assert.equal(F.offerteChiuse(a('2027-01-04T12:01'), adesso), false);
  assert.equal(F.offerteChiuse(a('2027-01-05'), adesso), false);
  // un termine senza ora vale tutto il giorno
  assert.equal(F.offerteChiuse(a('2027-01-04'), adesso), false);
  assert.equal(F.offerteChiuse(a('2027-01-04T00:30'), { data: '2027-01-04', ora: '' }), false, 'senza l\'ora di adesso il giorno del termine resta aperto');
  // termine non letto dall'avviso: non si sa, e non si dice che è chiusa
  assert.equal(F.offerteChiuse(a(undefined), adesso), false);
  assert.equal(F.offerteChiuse({}, adesso), false);
  assert.equal(F.offerteChiuse(null, adesso), false);
  // Demanio senza il giorno dell'asta: la data è il termine per le offerte
  assert.equal(F.offerteChiuse({ fonte: 'Agenzia del Demanio', dataAsta: '2027-01-04', ora: '9:00' }, adesso), true);
  assert.equal(F.offerteChiuse({ fonte: 'Agenzia del Demanio', dataAsta: '2027-01-04', ora: '16:00' }, adesso), false);
  // senza il secondo argomento si usa l'ora di adesso
  assert.equal(F.offerteChiuse(a('2020-01-01T12:00')), true);
  assert.equal(F.offerteChiuse(a('2999-01-01T12:00')), false);
});
