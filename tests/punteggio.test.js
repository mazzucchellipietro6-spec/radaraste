const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../config/tariffe.js');
const P = require('../js/punteggio.js');

const base = { categoria: 'immobile', tipo: 'Immobile residenziale', comune: 'Genova', provincia: 'GE', stato: 'libero', rischi: [] };

test('senza stima né storico non c\'è valore né punteggio', () => {
  const r = P.valuta({ ...base, prezzoBase: 90000 }, { T });
  assert.equal(r.valore, null);
  assert.equal(r.punteggio, null);
  assert.match(r.mancanti.join(), /valore di mercato/);
});

test('prezzo base mancante o zero: nessun calcolo', () => {
  const r = P.valuta({ ...base, prezzoBase: 0, stima: 100000 }, { T });
  assert.equal(r.punteggio, null);
});

test('stima del perito, terza asta, libero e senza rischi: punteggio alto e forchetta ±10%', () => {
  const r = P.valuta({ ...base, prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: 3 }, { T });
  assert.equal(r.valore.fonte, 'perizia');
  assert.equal(r.valore.min, 180000);
  assert.equal(r.valore.max, 220000);
  // costo = 90.000 + 9% registro + 50 + 50 + 1.500 spese = 99.700
  assert.equal(r.costoTotale, 99700);
  assert.ok(Math.abs(r.sconto - 0.5015) < 0.001);
  assert.equal(r.parti.sconto, 40);
  assert.equal(r.parti.tentativo, 12);
  assert.equal(r.parti.occupazione, 13);
  assert.equal(r.parti.rischi, 20);
  // 92 sulla carta, ma il valore ha una sola fonte: 55 + 37 × 19/45 = 71, "Buon affare" e non "Ottimo"
  assert.equal(r.ridottoDa, 92);
  assert.equal(r.punteggio, 71);
  // offerta massima: costo totale entro l'80% del valore minimo (180.000 × 0,8 = 144.000)
  assert.ok(r.offertaMax > 120000 && r.offertaMax < 132000, String(r.offertaMax));
});

test('metri quadri assenti abbassano l\'affidabilità', () => {
  const r = P.valuta({ ...base, prezzoBase: 90000, stima: 200000, tentativo: 2 }, { T });
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.match(r.valore.controlli.join(), /Metri quadri/);
  assert.equal(r.completo, false);
});

test('prezzo base più alto della stima: dato incoerente, affidabilità bassa', () => {
  const r = P.valuta({ ...base, prezzoBase: 150000, stima: 100000, superficieMq: 80, tentativo: 1 }, { T });
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.match(r.valore.controlli.join(), /incoerente/);
});

test('prima asta: il valore è il prezzo base e lo sconto è negativo (nessun affare)', () => {
  const r = P.valuta({ ...base, prezzoBase: 100000, superficieMq: 90, tentativo: 1 }, { T });
  assert.equal(r.valore.fonte, 'prima-asta');
  assert.ok(r.sconto < 0);
  assert.equal(r.parti.sconto, 0);
});

test('secondo tentativo senza stima: valore dal primo prezzo', () => {
  const r = P.valuta({ ...base, prezzoBase: 75000, primoPrezzo: 100000, superficieMq: 90, tentativo: 2 }, { T });
  assert.equal(r.valore.fonte, 'primo-prezzo');
  assert.equal(r.valore.centrale, 100000);
  assert.equal(r.valore.affidabilita, 'bassa');
});

test('rischi gravi tolgono punti, occupato vale zero', () => {
  const sano = P.valuta({ ...base, prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: 3 }, { T });
  const quota = P.valuta({ ...base, prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: 3, rischi: ['quota', 'abusi'] }, { T });
  assert.equal(quota.parti.rischi, 0);
  const occ = P.valuta({ ...base, stato: 'occupato', prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: 3, rischi: ['occupazione'] }, { T });
  assert.equal(occ.parti.occupazione, 0);
  assert.equal(occ.parti.rischi, 20); // l'occupazione non si conta due volte
  assert.ok(quota.punteggio < sano.punteggio && occ.punteggio < sano.punteggio, [sano, quota, occ].map((x) => x.punteggio).join());
});

test('rischi non controllati: punti neutri e segnalati come mancanti', () => {
  const a = { ...base, prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: 3 };
  delete a.rischi;
  const r = P.valuta(a, { T });
  assert.equal(r.parti.rischi, 10);
  assert.match(r.mancanti.join(), /rischi/);
});

test('confronto con la zona: stima fuori scala → affidabilità bassa; coerente con molte perizie → alta', () => {
  const zona = [];
  for (let i = 0; i < 12; i++) zona.push({ ...base, stima: 200000 + i * 1000, superficieMq: 100 });
  const zone = P.indiceZone(zona);
  assert.equal(zone.comune['Genova|GE'].n, 12);
  const fuori = P.valuta({ ...base, prezzoBase: 300000, stima: 900000, superficieMq: 60, tentativo: 2 }, { T, zone });
  assert.equal(fuori.valore.affidabilita, 'bassa');
  assert.match(fuori.valore.controlli.join(), /fuori scala/);
  const ok = P.valuta({ ...base, prezzoBase: 120000, stima: 200000, superficieMq: 95, tentativo: 2 }, { T, zone });
  assert.equal(ok.valore.affidabilita, 'alta');
});

test('auto: costo con diritti d\'asta e passaggio, punteggio calcolato', () => {
  const r = P.valuta({ categoria: 'auto', provincia: 'MI', prezzoBase: 5000, stima: 9000, tentativo: 2, rischi: [] }, { T });
  assert.ok(r.costoTotale > 5000);
  assert.ok(r.punteggio > 0);
  assert.equal(r.parti.occupazione, 8);
});

test('compatto e fasce', () => {
  const r = P.valuta({ ...base, prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: 3 }, { T });
  const c = P.compatto(r);
  assert.deepEqual(Object.keys(c).sort(), ['affidabilita', 'costoTotale', 'fonteValore', 'offertaMax', 'punteggio', 'punteggioCompleto', 'sconto', 'valore', 'valoreMax', 'valoreMin']);
  assert.deepEqual(P.compatto({ valore: null }), {});
  assert.equal(P.fascia(89).chiave, 'ottimo');
  assert.equal(P.fascia(null).chiave, 'nd');
});

test('OMI: zona riconosciuta → valore dalla quotazione, forchetta min–max, affitto e rendimento nella zona', () => {
  const a = { ...base, prezzoBase: 90000, superficieMq: 100, tentativo: 2, omiMin: 150000, omiMax: 210000, omiAffMin: 600, omiAffMax: 800, omiMetodo: 'indirizzo' };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.fonte, 'omi');
  assert.equal(r.valore.min, 150000);
  assert.equal(r.valore.max, 210000);
  assert.equal(r.valore.affidabilita, 'media');
  assert.ok(r.rendimento > 0.08 && r.rendimento < 0.09, String(r.rendimento)); // 700 € × 12 / 99.700 € di costo = 8,4%
  assert.equal(r.parti.zona, 15);
  assert.ok(!r.mancanti.some((m) => /affitto della zona/.test(m)));
});

test('OMI e perizia concordano → affidabilità alta; molto diversi → bassa con spiegazione', () => {
  const ok = P.valuta({ ...base, prezzoBase: 90000, superficieMq: 100, tentativo: 2, stima: 175000, omiMin: 150000, omiMax: 210000, omiMetodo: 'unica' }, { T });
  assert.equal(ok.valore.affidabilita, 'alta');
  const ko = P.valuta({ ...base, prezzoBase: 90000, superficieMq: 100, tentativo: 2, stima: 400000, omiMin: 150000, omiMax: 210000, omiMetodo: 'indirizzo' }, { T });
  assert.equal(ko.valore.affidabilita, 'bassa');
  assert.match(ko.valore.controlli.join(), /molto diversi/);
});

test('OMI del solo comune: la stima del perito ha la precedenza; senza perizia valore OMI con affidabilità bassa', () => {
  const p = P.valuta({ ...base, prezzoBase: 90000, superficieMq: 100, tentativo: 2, stima: 170000, omiMin: 150000, omiMax: 210000, omiMetodo: 'comune' }, { T });
  assert.equal(p.valore.fonte, 'perizia');
  const c = P.valuta({ ...base, prezzoBase: 90000, superficieMq: 100, tentativo: 2, omiMin: 150000, omiMax: 210000, omiMetodo: 'comune' }, { T });
  assert.equal(c.valore.fonte, 'omi-comune');
  assert.equal(c.valore.affidabilita, 'bassa');
});

test('OMI molto più alto del prezzo della prima asta (caso reale Bonea): si usa il valore più basso, affidabilità bassa', () => {
  // fabbricato antico di 167 mq: OMI 100.200–133.600 €, prima asta 51.770 €, oggi terzo tentativo a 21.840 €
  const a = { ...base, prezzoBase: 21840, superficieMq: 167, tentativo: 3, primoPrezzo: 51770, omiMin: 100200, omiMax: 133600, omiMetodo: 'indirizzo' };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.fonte, 'primo-prezzo');
  assert.equal(r.valore.centrale, 51770);
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.match(r.valore.controlli.join(), /molto diversi: uso il più basso/);
});

test('perizia più bassa dell\'OMI ma vicina (entro il 50%): vale la perizia, affidabilità media', () => {
  const a = { ...base, prezzoBase: 40000, superficieMq: 100, tentativo: 2, stima: 105000, omiMin: 150000, omiMax: 210000, omiMetodo: 'indirizzo' };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.fonte, 'perizia');
  assert.equal(r.valore.affidabilita, 'media');
  assert.match(r.valore.controlli.join(), /sono diversi: uso il più basso/);
});

test('OMI e prezzo della prima asta concordano: valore OMI con affidabilità alta', () => {
  const a = { ...base, prezzoBase: 60000, superficieMq: 100, tentativo: 3, primoPrezzo: 160000, omiMin: 150000, omiMax: 210000, omiMetodo: 'indirizzo' };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.fonte, 'omi');
  assert.equal(r.valore.affidabilita, 'alta');
});

test('valore poco affidabile: il punteggio si ferma alla fascia "Da valutare" (mai "Ottimo affare" su dati incerti)', () => {
  const a = { ...base, prezzoBase: 21840, superficieMq: 167, tentativo: 3, primoPrezzo: 51770, omiMin: 100200, omiMax: 133600, omiMetodo: 'indirizzo', stato: 'libero', rischi: [] };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.ok(r.punteggio <= P.TETTO_INCERTO);
  assert.equal(r.limitato, true);
  assert.equal(P.fascia(r.punteggio).chiave, 'medio');
});

test('OMI oltre 3 volte il prezzo base senza perizia né prima asta: affidabilità bassa (caso reale Agrigento)', () => {
  const a = { ...base, prezzoBase: 50090, superficieMq: 400, omiMin: 260000, omiMax: 327000, omiMetodo: 'indirizzo' };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.fonte, 'omi');
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.match(r.valore.controlli.join(), /più di 3 volte il prezzo base/);
  // con la prima asta che conferma il valore resta affidabile
  const b = P.valuta({ ...a, tentativo: 5, primoPrezzo: 280000 }, { T });
  assert.notEqual(b.valore.affidabilita, 'bassa');
});

test('OMI molto più alto del prezzo della prima asta (+50%) non "concorda": si usa il valore più basso (caso reale pvp-4623595, box a Lerici)', () => {
  // box di 22 mq, prima asta 33.000 € andata deserta, oggi 24.750 €; OMI della zona 39.600–59.400 €
  const a = { ...base, tipo: 'Immobile commerciale', prezzoBase: 24750, superficieMq: 22, tentativo: 2, primoPrezzo: 33000,
    omiMin: 39600, omiMax: 59400, omiMetodo: 'indirizzo', stato: 'libero', rischi: ['vincoli'] };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.fonte, 'primo-prezzo');
  assert.equal(r.valore.centrale, 33000);
  assert.notEqual(r.valore.affidabilita, 'alta');
  assert.match(r.valore.controlli.join(), /sono diversi: uso il più basso/);
  assert.ok(r.punteggio <= P.TETTO_INCERTO, String(r.punteggio));   // prima: 80, "Ottimo affare"
  // entro il 35% nei due sensi resta "alta"
  const vicino = P.valuta({ ...a, primoPrezzo: 40000 }, { T });     // 49.500 / 40.000 = 1,24
  assert.equal(vicino.valore.fonte, 'omi');
  assert.equal(vicino.valore.affidabilita, 'alta');
});

test('beni mobili: la sola stima del perito dà affidabilità bassa e il punteggio si ferma al tetto (casi reali di Nuoro del 13/10)', () => {
  // pvp-4595365 "Merci in giacenza" e pvp-4594979 "Mobili da ufficio" (Tribunale di Nuoro, R.G.E. 19/2017, secondo tentativo):
  // prima del controllo punteggio 77 ("Ottimo affare") con affidabilità media
  const merci = { id: 'pvp-4595365', titolo: 'Merci in giacenza', categoria: 'beni', tipo: 'Altra categoria m', provincia: 'NU', comune: 'Nuoro',
    prezzoBase: 114393.6, offertaMinima: 114393.6, stato: 'nd', rischi: [], tentativo: 2, deserte: 1, primoPrezzo: 142992, stima: 238320.07 };
  const mobili = { id: 'pvp-4594979', titolo: 'Mobili da ufficio', categoria: 'beni', tipo: 'Altra categoria m', provincia: 'NU', comune: 'Nuoro',
    prezzoBase: 3060, offertaMinima: 3060, stato: 'nd', rischi: [], tentativo: 2, deserte: 1, primoPrezzo: 3825, stima: 6375 };
  for (const a of [merci, mobili]) {
    const r = P.valuta(a, { T });
    assert.equal(r.valore.fonte, 'perizia', a.id);
    assert.equal(r.valore.affidabilita, 'bassa', a.id);
    assert.ok(r.punteggio <= P.TETTO_INCERTO && r.ridottoDa > r.punteggio, a.id);
    assert.equal(r.limitato, true, a.id);
    assert.notEqual(P.fascia(r.punteggio).chiave, 'ottimo', a.id);
    assert.equal(r.completo, false, a.id);
    assert.match(r.valore.controlli.join(' '), /^Bene mobile: il valore viene solo dalla stima del perito, senza una seconda fonte che lo confermi/, a.id);
    assert.match(r.valore.controlli.join(' '), /al massimo 54 \("Da valutare"\)/, a.id);
  }
  // veicoli e immobili non cambiano: un'auto con la stima del perito resta ad affidabilità media
  assert.equal(P.valuta({ categoria: 'auto', provincia: 'MI', prezzoBase: 5000, stima: 9000, tentativo: 2, rischi: [] }, { T }).valore.affidabilita, 'media');
});

test('caso del 29/10/2026, lotto uno di Sant\'Elpidio a Mare (pvp-4566904): valore OMI confermato dal perito, non gonfiato', () => {
  // campi pubblicati in data/aste.js (raccolta del 29/10/2026): laboratorio C/3 di 828 mq, zona OMI E1 "Casette d'Ete -
  // Cascinare" dall'indirizzo, Laboratori 510–660 €/mq (semestre 2025/2) → 422.280–546.480 €; prima asta 534.800 € (06/11/2024)
  const a = { categoria: 'immobile', tipo: 'Immobile industriale', comune: 'Sant\'Elpidio a Mare', provincia: 'FM', stato: 'nd', rischi: [],
    prezzoBase: 169214.06, superficieMq: 828, tentativo: 3, primoPrezzo: 534800,
    omiMin: 422280, omiMax: 546480, omiAffMin: 2153, omiAffMax: 2732, omiMetodo: 'indirizzo' };
  const r = P.valuta(a, { T });
  // OMI e prima asta concordano (534.800 / 484.380 = 1,10): valore OMI con affidabilità alta
  assert.equal(r.valore.fonte, 'omi');
  assert.equal(r.valore.centrale, 484380);
  assert.equal(r.valore.affidabilita, 'alta');
  assert.equal(r.sconto, 0.616);
  assert.equal(r.offertaMax, 308400);
  assert.equal(r.punteggio, 93);
  assert.equal(r.ridottoDa, undefined);   // due fonti concordi: nessuna riduzione
  // lo sconto viene dai ribassi, non dal valore: il prezzo base è la prima asta con quattro ribassi del 25%
  // (534.800 × 0,75⁴ = 169.214,06), anche se l'indice del portale ha solo due tentativi precedenti (tentativo 3)
  assert.equal(Math.round(534800 * Math.pow(0.75, 4) * 100) / 100, a.prezzoBase);
  // i lotti due e tre nello stesso punto (pvp-4620343 e pvp-4620348) sono altre unità di 124 mq al secondo tentativo:
  // costo oltre il valore, sconto -8%
  const lotto3 = P.valuta({ ...a, tipo: 'Immobile residenziale', prezzoBase: 131100, superficieMq: 124, tentativo: 2, primoPrezzo: 174800,
    omiMin: 111600, omiMax: 155000, omiAffMin: 446, omiAffMax: 632 }, { T });
  assert.equal(lotto3.sconto, -0.084);
});

test('tentativo minimo dai prezzi quando nell\'indice del Portale mancano aste intermedie (stima dichiarata, 30/10/2026)', () => {
  // pvp-4566904, Sant'Elpidio a Mare: indice con 534.800 € (06/11/2024) e 225.618,75 € (29/07/2026), oggi 169.214,06 €:
  // 534.800 × 0,75⁴ = 169.214,06 → almeno il 5° tentativo, il sito diceva 3°
  const base = { categoria: 'immobile', tentativo: 3, primoPrezzo: 534800, prezzoBase: 169214.06 };
  assert.deepEqual(P.tentativoMinimo(base), { tentativo: 5, ribassi: 4 });
  // pvp-4381614, Melilli: 78.000 → 58.500 → 43.875 → 24.679,69 (l'ultimo salto è di due ribassi): almeno il 5°, l'indice dice 4°
  assert.deepEqual(P.tentativoMinimo({ categoria: 'immobile', tentativo: 4, primoPrezzo: 78000, prezzoBase: 24679.69 }), { tentativo: 5, ribassi: 4 });
  // nessuna stima quando l'indice è già completo (Treia, pvp-4636073: 107.239 → 80.430 → 60.323, 3° tentativo)...
  assert.equal(P.tentativoMinimo({ categoria: 'immobile', tentativo: 3, primoPrezzo: 107239, prezzoBase: 60323 }), null);
  // ...quando un ribasso non è del 25% (pvp-4622646, Montegranaro: 267.200 × 0,75⁴ = 84.543,75 ma il prezzo è 83.543,75)...
  assert.equal(P.tentativoMinimo({ categoria: 'immobile', tentativo: 3, primoPrezzo: 267200, prezzoBase: 83543.75 }), null);
  // ...quando i ribassi sono del 20% (pvp-4647168, Roma: 590.000 → 472.000 → 377.600) e per i beni mobili
  assert.equal(P.tentativoMinimo({ categoria: 'immobile', tentativo: 3, primoPrezzo: 590000, prezzoBase: 377600 }), null);
  assert.equal(P.tentativoMinimo({ ...base, categoria: 'beni' }), null);
  // dopo il quarto tentativo deserto il ribasso può arrivare alla metà (art. 591 c.p.c.): cinque quarti possono essere quattro
  // ribassi (revisione del 30/10/2026). pvp-4480064, Augusta: 62.850 → 47.137,50 → 35.353,13 → 14.914,61, indice 4°: almeno il
  // 5° (prima diceva 6°); pvp-4650858: 398.872,12 × 0,75⁶ = 70.990,66 al 6° tentativo dell'indice: nessuna stima (prima 7°)
  assert.deepEqual(P.tentativoMinimo({ categoria: 'immobile', tentativo: 4, primoPrezzo: 62850, prezzoBase: 14914.61 }), { tentativo: 5, ribassi: 5 });
  assert.equal(P.tentativoMinimo({ categoria: 'immobile', tentativo: 6, primoPrezzo: 398872.12, prezzoBase: 70990.66 }), null);
  // il punteggio non cambia: la stima si dice, non entra nei calcoli
  const a = { provincia: 'FM', tipo: 'Immobile industriale', stato: 'nd', rischi: [], superficieMq: 828, omiMin: 422280, omiMax: 546480, omiMetodo: 'indirizzo', ...base };
  assert.equal(P.valuta(a, { T }).parti.tentativo, 12);
});

test('tentativo minimo: conta anche i prezzi dei tentativi precedenti dello storico, mai oltre quello che dimostrano (revisione del 2/11/2026)', () => {
  // casi reali delle schede del 2/11/2026 (data/dettagli/), solo i campi che servono; storico: [data, prezzo, esito]
  // pvp-4635605, Porto Recanati: 400.000 → 168.750 (× 0,75³: almeno il 4°) → 126.562,50 → 94.921,88. Dal solo prezzo di oggi
  // almeno il 5°; con lo storico il tentativo di 168.750 € era almeno il 4°, poi un altro, poi questa asta: almeno il 6°
  const pr = { categoria: 'immobile', tentativo: 4, primoPrezzo: 400000, prezzoBase: 94921.88,
    storico: [['2024-04-18', 400000, 'deserta'], ['2026-01-15', 168750, 'deserta'], ['2026-07-15', 126562.5, 'deserta']] };
  assert.deepEqual(P.tentativoMinimo({ ...pr, storico: undefined }), { tentativo: 5, ribassi: 5 });
  assert.deepEqual(P.tentativoMinimo(pr), { tentativo: 6, ribassi: 3, storico: { data: '2026-01-15', prezzo: 168750, tentativo: 4, dopo: 1 } });
  // pvp-4638660, Quarto: 16.559,67 → 6.986,10 (× 0,75³, almeno il 4°, deserta) → di nuovo 6.986,10: almeno il 5° (prima 4°)
  assert.equal(P.tentativoMinimo({ categoria: 'immobile', tentativo: 3, primoPrezzo: 16559.67, prezzoBase: 6986.1,
    storico: [['2024-09-30', 16559.67, null], ['2026-07-07', 6986.1, 'deserta']] }).tentativo, 5);
  // pvp-4638654, Quarto, stesso schema: 16.824,33 → 7.097,76 → 7.097,76
  assert.equal(P.tentativoMinimo({ categoria: 'immobile', tentativo: 3, primoPrezzo: 16824.33, prezzoBase: 7097.76,
    storico: [['2024-09-30', 16824.33, null], ['2026-07-07', 7097.76, 'deserta']] }).tentativo, 5);
  // pvp-4644721, Gela: 109.000 → 81.750 → 34.489 (× 0,75⁴ all'euro: almeno il 5°) → 25.867: almeno il 6° (prima 5°)
  assert.deepEqual(P.tentativoMinimo({ categoria: 'immobile', tentativo: 4, primoPrezzo: 109000, prezzoBase: 25867,
    storico: [['2024-06-11', 109000, null], ['2024-12-19', 81750, null], ['2026-07-14', 34489, null]] }),
  { tentativo: 6, ribassi: 4, storico: { data: '2026-07-14', prezzo: 34489, tentativo: 5, dopo: 0 } });
  // pvp-4622646, Montegranaro: il prezzo di oggi (83.543,75) non è un quarto del precedente, ma 112.725 = 267.200 × 0,75³
  // dice che quel tentativo era almeno il 4°: questa asta almeno il 5° (l'indice dice 3°)
  const mg = { categoria: 'immobile', tentativo: 3, primoPrezzo: 267200, prezzoBase: 83543.75, storico: [['2024-12-18', 267200, 'deserta'], ['2026-07-27', 112725, 'deserta']] };
  assert.deepEqual(P.tentativoMinimo(mg), { tentativo: 5, ribassi: 3, storico: { data: '2026-07-27', prezzo: 112725, tentativo: 4, dopo: 0 } });
  // una vendita sospesa non conta come tentativo
  assert.equal(P.tentativoMinimo({ ...mg, storico: [['2024-12-18', 267200, 'deserta'], ['2026-03-01', 112725, 'sospesa']] }), null);
  // pvp-4625340, Lentini: lo storico (5.679,50 = 13.462,50 × 0,75³, almeno il 4°) dice quanto il prezzo di oggi (almeno il 5°):
  // resta la spiegazione con il prezzo di oggi
  assert.deepEqual(P.tentativoMinimo({ categoria: 'immobile', tentativo: 3, primoPrezzo: 13462.5, prezzoBase: 4260,
    storico: [['2024-02-16', 13462.5, null], ['2026-05-20', 5679.5, 'deserta']] }), { tentativo: 5, ribassi: 4 });
  // indice già coerente con i prezzi (Treia, pvp-4636073: 107.239 → 80.430 → 60.323): nessuna stima
  assert.equal(P.tentativoMinimo({ categoria: 'immobile', tentativo: 3, primoPrezzo: 107239, prezzoBase: 60323,
    storico: [['2025-01-01', 107239, 'deserta'], ['2025-06-01', 80430, 'deserta']] }), null);
  // il punteggio non cambia: la stima si dice, non entra nei calcoli
  const a = { provincia: 'MC', tipo: 'Immobile residenziale', stato: 'nd', rischi: [], superficieMq: 100, omiMin: 150000, omiMax: 200000, omiMetodo: 'indirizzo' };
  assert.deepEqual(P.valuta({ ...a, ...pr }, { T }).parti, P.valuta({ ...a, ...pr, storico: undefined }, { T }).parti);
  assert.equal(P.valuta({ ...a, ...pr }, { T }).parti.tentativo, 8);
});

// Controllo dei dati del 18/12/2026: valori e sconti che non dicono la verità (dati inventati, sullo schema dei casi reali)
test('prima asta con prezzo base alla metà della stima o meno: affidabilità bassa, punteggio limitato, avviso e ordinanza da leggere', () => {
  // come il capannone di Lodi: stima 354.000 €, prezzo base 95.000 € per una bonifica a carico di chi compra scritta solo
  // nell'avviso; prima era tra gli affari del giorno con sconto 70% e punteggio 80
  const a = { ...base, tipo: 'Immobile industriale', prezzoBase: 95000, offertaMinima: 71250, stima: 354000, superficieMq: 1080, tentativo: 1 };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.fonte, 'perizia');
  assert.equal(r.valore.affidabilita, 'bassa');
  // tentativo e prima asta vengono dallo storico degli ultimi 3 anni: il testo dice questo, non "è la prima asta"
  assert.match(r.valore.controlli.join(), /Nello storico del Portale degli ultimi 3 anni non ci sono aste precedenti, ma il prezzo base è la metà della stima del perito \(354.000 €\) o meno/);
  assert.match(r.valore.controlli.join(), /avviso o l'ordinanza del giudice/);
  assert.ok(r.punteggio <= P.TETTO_INCERTO, String(r.punteggio));
  // prima asta normale (prezzo base vicino alla stima): nessun avviso, affidabilità di sempre
  const n = P.valuta({ ...a, prezzoBase: 340000, offertaMinima: 255000 }, { T });
  assert.doesNotMatch(n.valore.controlli.join(), /metà della stima/);
  assert.equal(n.valore.affidabilita, 'media');
  // esattamente la metà conta; un euro sopra la metà no
  const casa = { ...base, prezzoBase: 100000, offertaMinima: 75000, stima: 200000, superficieMq: 100, tentativo: 1 };
  assert.equal(P.valuta(casa, { T }).valore.affidabilita, 'bassa');
  assert.equal(P.scartoPrimaAsta(casa), true);
  assert.equal(P.scartoPrimaAsta({ ...casa, prezzoBase: 100001 }), false);
});

test('aste successive: conta il prezzo della prima asta, non quello di oggi', () => {
  // lo stesso capannone al 2° tentativo (95.000 × 0,75 = 71.250 €): prima della revisione risultava "Ottimo affare"
  const a = { ...base, tipo: 'Immobile industriale', prezzoBase: 71250, offertaMinima: 53437.5, stima: 354000, primoPrezzo: 95000, superficieMq: 1080, tentativo: 2 };
  const r = P.valuta(a, { T });
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.match(r.valore.controlli.join(), /La prima asta che risulta nello storico del Portale degli ultimi 3 anni aveva un prezzo base di 95.000 €: la metà della stima del perito \(354.000 €\) o meno/);
  assert.ok(r.punteggio <= P.TETTO_INCERTO, String(r.punteggio));
  // terzo tentativo dopo due ribassi del 25% da una prima asta pari alla stima (200.000 × 0,75² = 112.500 €): tutto normale
  const t = P.valuta({ ...base, prezzoBase: 112500, primoPrezzo: 200000, stima: 200000, superficieMq: 100, tentativo: 3 }, { T });
  assert.doesNotMatch(t.valore.controlli.join(), /metà della stima/);
  // prezzo della prima asta o tentativo sconosciuti: niente avviso (non si può sapere)
  assert.doesNotMatch(P.valuta({ ...a, primoPrezzo: undefined }, { T }).valore.controlli.join(), /metà della stima/);
  assert.doesNotMatch(P.valuta({ ...base, prezzoBase: 60000, stima: 200000, superficieMq: 100 }, { T }).valore.controlli.join(), /metà della stima/);
  // vale solo per gli immobili: per veicoli e beni mobili il prezzo base sotto la stima è normale
  const bene = P.valuta({ ...base, categoria: 'beni', tipo: 'Altra categoria', prezzoBase: 1000, offertaMinima: 750, stima: 5000, tentativo: 1 }, { T });
  assert.doesNotMatch(bene.valore.controlli.join(), /metà della stima/);
});

test('offerta minima più di 5 volte il prezzo base: si capisce quale importo è sbagliato, oppure niente valore', () => {
  // non si sa quale sia sbagliato: immobile con prezzo base 912 € e offerta minima 684.000 € (prima "costo totale 614% sopra il valore")
  const r = P.valuta({ ...base, prezzoBase: 912, offertaMinima: 684000, superficieMq: 90, tentativo: 1 }, { T });
  assert.equal(P.importiIncoerenti({ prezzoBase: 912, offertaMinima: 684000, tentativo: 1 }), 'incerto');
  assert.equal(r.valore, null);
  assert.equal(r.punteggio, null);
  assert.deepEqual(r.mancanti, [P.SENZA_VALORE.incerto]);
  assert.match(r.mancanti[0], /uno dei due importi è sbagliato/);
  assert.equal(P.valore({ ...base, prezzoBase: 0.15, offertaMinima: 131103.79, stima: 175000, tentativo: 1 }), null);
  // offerta minima 75 volte il prezzo base (il 75% senza la virgola dei centesimi): è l'offerta minima a essere sbagliata,
  // il valore resta e costo e sconto si calcolano sul prezzo base
  const m = P.valuta({ ...base, prezzoBase: 80000, offertaMinima: 6000000, stima: 110000, primoPrezzo: 106000, superficieMq: 90, tentativo: 2 }, { T });
  assert.equal(m.valore.centrale, 110000);
  assert.match(m.valore.controlli.join(), /offerta minima indicata nella fonte \(6.000.000 €\) è più di 5 volte il prezzo base: è quasi certamente l'offerta minima a essere sbagliata/);
  assert.ok(m.costoTotale > 80000 && m.costoTotale < 100000, String(m.costoTotale));
  assert.ok(m.punteggio != null);
  // né 75 né 100 volte, ma il prezzo base torna con il prezzo della prima asta (120.000 × 0,75 = 90.000 €): offerta minima sbagliata
  const c = { ...base, prezzoBase: 90000, offertaMinima: 900000, primoPrezzo: 120000, stima: 125000, superficieMq: 100, tentativo: 2 };
  assert.equal(P.importiIncoerenti(c), 'minima');
  assert.equal(P.valuta(c, { T }).valore.centrale, 125000);
  // gli stessi importi senza la prima asta: non si sa quale sia sbagliato
  assert.equal(P.importiIncoerenti({ ...c, tentativo: 1, primoPrezzo: undefined }), 'incerto');
  // 750 volte con il prezzo base coerente con la prima asta: può essere un errore delle migliaia ripetuto anche nello storico
  // (912 € e 1.216 € invece di 912.000 € e 1.216.000 €), quindi non si sa quale importo sia giusto (revisione del 18/12/2026)
  const mille = { ...base, prezzoBase: 912, offertaMinima: 684000, primoPrezzo: 1216, superficieMq: 90, tentativo: 2 };
  assert.equal(P.importiIncoerenti(mille), 'incerto');
  assert.equal(P.valuta(mille, { T }).valore, null);
  // esattamente 5 volte: nessun intervento
  const cinque = P.valuta({ ...base, prezzoBase: 10000, offertaMinima: 50000, stima: 12000, superficieMq: 30, tentativo: 1 }, { T });
  assert.equal(P.importiIncoerenti({ prezzoBase: 10000, offertaMinima: 50000 }), null);
  assert.equal(cinque.valore.centrale, 12000);
  assert.doesNotMatch(cinque.valore.controlli.join(), /offerta minima/);
});

test('prezzo base simbolico più un rilancio: niente sconto; le vendite "prezzo base + rilancio" normali restano', () => {
  // 1 € + 50 € di rilancio = offerta minima 51 €: uno sconto calcolato su 1 € non vuol dire niente
  const s = { ...base, prezzoBase: 1, offertaMinima: 51, rialzo: 50, stima: 80000, superficieMq: 70, tentativo: 1 };
  assert.equal(P.importiIncoerenti(s), 'simbolico');
  const r = P.valuta(s, { T });
  assert.equal(r.valore, null);
  assert.equal(r.punteggio, null);
  assert.match(r.mancanti.join(), /prezzo base simbolico/);
  // vendite "prezzo base + rilancio" (Vicenza): offerta minima poco sopra il prezzo base, valore calcolato come sempre
  const v = P.valuta({ ...base, prezzoBase: 4000, offertaMinima: 4100, rialzo: 100, stima: 6000, superficieMq: 40, tentativo: 2 }, { T });
  assert.equal(v.valore.centrale, 6000);
  assert.ok(v.punteggio != null);
});

test('prezzo base di pochi centesimi alla prima asta: nessun «valore 0 €»', () => {
  assert.equal(P.valore({ ...base, prezzoBase: 0.15, tentativo: 1 }), null);
  const r = P.valuta({ ...base, prezzoBase: 0.15, tentativo: 1 }, { T });
  assert.equal(r.valore, null);
  assert.equal(r.punteggio, null);
});

test('veicoli con almeno 3 aste andate deserte: la stima dell\'avviso non basta, affidabilità bassa e punteggio al tetto (caso del 19/12/2026)', () => {
  // come pvp-4677790 (Olbia): tre veicoli vecchi, stima da una ricerca di mercato di due anni prima, 5 aste deserte (importi di prova)
  const auto = { categoria: 'auto', tipo: 'Autoveicoli e cicli', provincia: 'SS', stato: 'nd', rischi: [], prezzoBase: 1500, offertaMinima: 1125, stima: 9000, tentativo: 6, deserte: 5, primoPrezzo: 5000 };
  assert.equal(P.asteDeserteVeicolo(auto), 5);
  const r = P.valuta(auto, { T });
  assert.equal(r.valore.centrale, 9000);
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.ok(r.punteggio <= P.TETTO_INCERTO);
  assert.match(r.valore.controlli.join(' '), /^5 aste andate deserte: il mercato non ha confermato la stima indicata nell'avviso \(9\.?000 €\), che per auto e moto non sempre è una perizia \(per esempio una ricerca su un sito di annunci\)/);
  assert.doesNotMatch(r.valore.controlli.join(' '), /spesso/);
  // per auto e moto la fonte si chiama «stima indicata nell'avviso», non «stima del perito»
  assert.equal(r.valore.etichetta, 'Stima indicata nell\'avviso (PVP)');
  assert.equal(P.valore({ ...base, prezzoBase: 100000, stima: 150000, superficieMq: 80, tentativo: 2 }).etichetta, 'Stima del perito indicata nell\'avviso (PVP)');
  // conta solo il campo deserte: il tentativo conta anche le aste aggiudicate
  assert.equal(P.asteDeserteVeicolo({ ...auto, deserte: 0, tentativo: 6 }), 0);
  assert.equal(P.asteDeserteVeicolo({ ...auto, deserte: undefined, tentativo: 6 }), 0);
  // vale anche per le moto
  assert.equal(P.valuta({ ...auto, categoria: 'moto', deserte: 3, tentativo: 4 }, { T }).valore.affidabilita, 'bassa');
  // già bassa per un altro motivo (prezzo base sopra la stima): i due controlli restano tutti e due
  const sopra = P.valuta({ ...auto, prezzoBase: 12000, offertaMinima: 9000 }, { T });
  assert.equal(sopra.valore.affidabilita, 'bassa');
  assert.equal(sopra.valore.controlli.length, 2);
  assert.match(sopra.valore.controlli[1], /^5 aste andate deserte/);
  // fino a 2 aste deserte resta tutto com'era (dati locali del 20/12: 48 veicoli su 49 con sconti fino al 14%)
  const due = P.valuta({ ...auto, deserte: 2, tentativo: 3 }, { T });
  assert.equal(P.asteDeserteVeicolo({ ...auto, deserte: 2, tentativo: 3 }), 0);
  assert.notEqual(due.valore.affidabilita, 'bassa');
  assert.doesNotMatch(due.valore.controlli.join(' '), /aste andate deserte/);
  // niente regola per immobili e beni mobili (hanno le loro) né senza stima
  assert.equal(P.asteDeserteVeicolo({ ...auto, categoria: 'immobile' }), 0);
  assert.equal(P.asteDeserteVeicolo({ ...auto, categoria: 'beni' }), 0);
  assert.equal(P.asteDeserteVeicolo({ ...auto, stima: undefined }), 0);
});

/* ---------- regole del 2/1/2027: la zona conferma il valore, tetti in proporzione, tentativi ---------- */
// procedure inventate a Genova, una casa di 100 mq ciascuna, da 1.800 €/mq in su
const procedure = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ ...base, id: 'g' + i, tribunale: 'Genova', rge: String(100 + i),
  prezzoBase: 180000 + i * 2000, superficieMq: 100, tentativo: 1, ...extra }));
const terza = { ...base, id: 'x', tribunale: 'Genova', rge: '900', prezzoBase: 90000, primoPrezzo: 180000, superficieMq: 100, tentativo: 3 };

test('prezzo della prima asta: affidabilità media solo se i prezzi di altre procedure della zona lo confermano', () => {
  const senza = P.valuta(terza, { T });
  assert.equal(senza.valore.affidabilita, 'bassa');
  assert.ok(senza.limitato && senza.punteggio <= P.TETTO_INCERTO);
  const con = P.valuta(terza, { T, zone: P.indiceZone([...procedure(9), terza]) });
  assert.equal(con.valore.affidabilita, 'media');
  assert.equal(con.valore.zona.livello, 'comune');
  assert.equal(con.valore.zona.n, 9);              // la propria procedura non conta
  assert.match(con.valore.etichetta, /in linea con i prezzi al metro quadro della zona/);
  assert.ok(con.punteggio >= 75 && con.ridottoDa === undefined, String(con.punteggio));
  // valore molto sopra la zona (il rischio vero: uno sconto gonfiato), quota o testo non letto: resta bassa
  const zone = P.indiceZone(procedure(9));
  assert.equal(P.valore({ ...terza, primoPrezzo: 260000 }, zone).affidabilita, 'bassa');
  assert.equal(P.valore({ ...terza, rischi: ['quota'] }, zone).affidabilita, 'bassa');
  assert.equal(P.valore({ ...terza, rischi: undefined }, zone).affidabilita, 'bassa');
  assert.equal(P.valore({ ...terza, titolo: 'Box auto al piano interrato' }, zone).affidabilita, 'bassa');
  // troppo poche procedure nel comune e nella provincia
  assert.equal(P.valore(terza, P.indiceZone(procedure(6))).affidabilita, 'bassa');
});

test('i lotti della stessa procedura non si confermano a vicenda (caso di Roccella Ionica del 2/1/2027)', () => {
  const palazzo = procedure(16, { rge: '900' });
  const zone = P.indiceZone([...palazzo, terza]);
  assert.equal(zone.comune['Genova|GE'].n, 1);
  const r = P.valuta(terza, { T, zone });
  assert.equal(r.valore.affidabilita, 'bassa');
  assert.ok(r.punteggio <= P.TETTO_INCERTO);
});

test('solo i prezzi della provincia: affidabilità media ma mai "Ottimo affare"', () => {
  const zone = P.indiceZone(procedure(14, { comune: 'Rapallo' }));
  const r = P.valuta(terza, { T, zone });
  assert.equal(r.valore.zona.livello, 'provincia');
  assert.equal(r.valore.affidabilita, 'media');
  assert.ok(r.ridottoDa > r.punteggio && r.punteggio <= P.TETTO_SENZA_CONFERMA, String(r.punteggio));
  assert.notEqual(P.fascia(r.punteggio).chiave, 'ottimo');
});

test('tetti in proporzione: tra due aste con lo stesso limite resta davanti la migliore', () => {
  const a = P.valuta({ ...base, prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: 3 }, { T });
  const b = P.valuta({ ...base, prezzoBase: 120000, stima: 200000, superficieMq: 100, tentativo: 3 }, { T });
  assert.ok(a.ridottoDa && b.ridottoDa && a.punteggio > b.punteggio, a.punteggio + ' ' + b.punteggio);
  const c = P.valuta({ ...terza, prezzoBase: 90000 }, { T }), d = P.valuta({ ...terza, prezzoBase: 130000 }, { T });
  assert.ok(c.limitato && c.punteggio > d.punteggio, c.punteggio + ' ' + d.punteggio);
});

test('tentativi: il punteggio sale fino al terzo, poi tante aste deserte non sono più un pregio', () => {
  const punti = [1, 2, 3, 4, 5, 8].map((t) => P.valuta({ ...base, prezzoBase: 90000, stima: 200000, superficieMq: 100, tentativo: t }, { T }).parti.tentativo);
  assert.deepEqual(punti, [0, 8, 12, 8, 4, 4]);
});

test('zona senza affitto OMI: conta il costo totale al metro quadro rispetto alla mediana', () => {
  const zone = P.indiceZone(procedure(9));
  const r = P.valuta(terza, { T, zone });
  assert.equal(r.valore.zona.costoMq, Math.round(r.costoTotale / 100));
  assert.equal(r.parti.zona, 12);                  // circa 1.000 €/mq su una mediana di 1.880
  assert.doesNotMatch(r.mancanti.join(), /affitto/);
});
