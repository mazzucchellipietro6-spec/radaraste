/* Filtri comuni ad assistente, elenco e mappa (js/filtri.js). Aste inventate. */
const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../js/filtri.js');

const casa = (x = {}) => ({ id: 'a', categoria: 'immobile', regione: 'Lombardia', provincia: 'CO', comune: 'Como', prezzoBase: 50000, superficieMq: 100, tentativo: 3, sconto: 0.42, affidabilita: 'media',
  punteggio: 70, punteggioCompleto: true, rischi: [], lat: 45.81, lng: 9.09, ...x });
const prova = (f, a, tutte) => X.prepara(f, tutte || [a])(a);

test('ogni filtro tiene solo le aste con il dato giusto; senza il dato non passano', () => {
  for (const [f, no] of [[{ euroMqMax: 500 }, { prezzoBase: 51000 }], [{ mqMin: 100 }, { superficieMq: 99 }], [{ mqMax: 100 }, { superficieMq: null }], [{ tentativo: 3 }, { tentativo: 2 }],
    [{ scontoMin: 40 }, { affidabilita: 'bassa' }], [{ voto: 55 }, { punteggioCompleto: false }], [{ pulite: '1' }, { rischi: ['abusi'] }], [{ pulite: '1' }, { rischi: undefined }], [{ senza: 'abusi' }, { rischi: ['abusi'] }],
    [{ euroMqMax: 500 }, { superficieMq: null }], [{ luoghi: 'c:Como:CO,p:LC' }, { comune: 'Erba' }]]) {
    assert.equal(prova(f, casa()), true, JSON.stringify(f));
    assert.equal(prova(f, casa(no)), false, JSON.stringify([f, no]));
  }
  assert.equal(prova({ senza: 'abusi' }, casa({ rischi: ['quota'] })), true);
  assert.equal(prova({ luoghi: 'c:Como:CO,p:LC' }, casa({ provincia: 'LC', comune: 'Lecco' })), true);
  assert.equal(prova({}, {}), true);
});

test('distanza: in linea d\'aria; senza posizione vale il centro del comune, altrimenti non passa', () => {
  const vicino = '45.81,9.09,30,Como', lecco = casa({ id: 'b', provincia: 'LC', comune: 'Lecco', lat: 45.86, lng: 9.4 });
  assert.equal(prova({ vicino }, lecco), true);
  assert.equal(prova({ vicino: '45.81,9.09,10,Como' }, lecco), false);
  const senza = casa({ id: 'c', provincia: 'LC', comune: 'Lecco', lat: null, lng: null });
  assert.equal(prova({ vicino }, senza, [lecco, senza]), true);
  assert.equal(prova({ vicino }, senza, [senza]), false);
  assert.deepEqual(X.posizione({ comune: 'Como', provincia: 'CO' }, []), [45.81, 9.09]);
});

test('valori strani scartati, etichette con il filtro da togliere', () => {
  const p = X.pulisci({ mqMin: 'abc', scontoMin: '250', voto: '<b>', senza: 'abusi,xx', luoghi: 'c:Como:CO', vicino: '1,2,3', pulite: false });
  assert.deepEqual(Object.entries(p).filter(([, v]) => v), [['senza', 'abusi']]);
  assert.deepEqual(X.nomi({ euroMqMax: 500, mqMin: 80, tentativo: 3, luoghi: 'c:Como:CO,p:LC', vicino: '45.8,9.1,30,Como' }),
    [['Almeno 80 m²', 'mqMin,mqMax'], ['Fino a 500 €/m²', 'euroMqMax'], ['Dalla 3ª asta in poi', 'tentativo'], ['Como o prov. di Lecco', 'luoghi'], ['Entro 30 km da Como', 'vicino']]);
});
