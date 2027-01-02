/* Elenco delle aste in tabella: una riga per asta con tutti i dati che servono per scegliere, ordinabile dalle colonne, e il
 * riepilogo "a colpo d'occhio" dei risultati filtrati. Funzioni pure (testi e numeri), usate da js/pages/aste.js; i test sono in
 * tests/tabella.test.js. Se un dato manca la casella lo dice con un trattino spiegato: niente viene inventato. */
(function (root) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports;
  var F = NODE ? require('./formato.js') : root.Formato;

  // rischi trovati nel testo (chiavi di js/estrai.js), in una parola
  var RISCHI = { abusi: 'Abusi', quota: 'Quota', superficie: 'Dir. superficie', condominio: 'Condominio', vincoli: 'Vincoli', degrado: 'Da finire o degradato',
    occupazione: 'Locazione', agricolo: 'Agricolo', chiavi: 'Senza chiavi', documenti: 'Senza documenti', marcia: 'Non marciante' };
  var AFFIDABILITA = { alta: 'due fonti concordano', media: 'affidabilità media', bassa: 'affidabilità bassa: stima da verificare' };

  // colonne: [classe, titolo, ordinamento, verso ('ascending'|'descending'), secondo ordinamento toccando di nuovo]
  var COLONNE = [
    ['voto', 'Voto', 'punteggio', 'descending'],
    ['asta', 'Asta'],
    ['prezzo', 'Prezzo base', 'prezzo-asc', 'ascending', 'prezzo-desc'],
    ['valore', 'Valore stimato', 'valore', 'descending'],
    ['sconto', 'Sconto', 'sconto', 'descending'],
    ['euromq', '€/m²', 'euromq', 'ascending'],
    ['mq', 'm²', 'mq', 'descending'],
    ['tentativo', 'Asta n.', 'tentativo', 'descending'],
    ['stato', 'Stato'],
    ['rischi', 'Rischi', 'rischi', 'ascending'],
    ['data', 'Data', 'data', 'ascending'],
    ['segui', '']
  ];

  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }
  function mediana(v) {
    if (!v.length) return null;
    var s = v.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  // prezzo base al metro quadro, solo immobili (per i terreni è il prezzo del terreno: il confronto lo fa chi legge)
  function euroMq(a) { return a.categoria === 'immobile' && num(a.superficieMq) > 0 && num(a.prezzoBase) > 0 ? a.prezzoBase / a.superficieMq : null; }
  // lo sconto si conta (e si colora) solo con un valore di mercato di affidabilità media o alta, come nel resto del sito
  function affidabile(a) { return a.sconto != null && isFinite(a.sconto) && (a.affidabilita === 'media' || a.affidabilita === 'alta'); }
  function buono(a) { return a.punteggio >= 55 && a.punteggioCompleto !== false; }

  /* Valore usato per ordinare: null = dato mancante (va in fondo). */
  function chiave(a, ordine) {
    switch (ordine) {
      case 'prezzo-asc': case 'prezzo-desc': return num(a.prezzoBase) > 0 ? a.prezzoBase : null;
      case 'punteggio': return a.punteggio != null && isFinite(a.punteggio) ? a.punteggio : null;
      case 'valore': return num(a.valore) > 0 ? a.valore : null;
      case 'euromq': return euroMq(a);
      case 'mq': return a.categoria === 'immobile' && num(a.superficieMq) > 0 ? a.superficieMq : null;
      case 'tentativo': return num(a.tentativo) > 0 ? a.tentativo : null;
      case 'rischi': return Array.isArray(a.rischi) ? a.rischi.length : null;
    }
    return null;
  }
  var CRESCENTI = { 'prezzo-asc': 1, euromq: 1, rischi: 1 };
  function verso(ordine) { return CRESCENTI[ordine] ? 1 : -1; }

  /* Riepilogo dei risultati: numeri contati sulle aste passate, mediane solo su chi ha il dato.
   * oggi e fra7: date AAAA-MM-GG; adesso: { data, ora } per le offerte già chiuse. */
  function riassunto(lista, oggi, fra7, adesso) {
    var r = { n: lista.length, immobili: 0, liberi: 0, buoni: 0, settimana: 0, ribassate: 0 }, prezzi = [], mq = [];
    lista.forEach(function (a) {
      if (num(a.prezzoBase) > 0) prezzi.push(a.prezzoBase);
      if (num(a.tentativo) >= 2) r.ribassate++;
      if (a.categoria === 'immobile') { r.immobili++; if (a.stato === 'libero') r.liberi++; }
      if (/residenzial/i.test(a.tipo || '') && euroMq(a)) mq.push(euroMq(a));
      var aperta = !F.offerteChiuse(a, adesso);
      if (buono(a) && aperta) r.buoni++;   // come nella home: dove non si può più partecipare non è un affare
      if (a.dataAsta >= oggi && a.dataAsta <= fra7 && aperta) r.settimana++;
    });
    r.prezzo = mediana(prezzi); r.nPrezzi = prezzi.length;
    r.euroMq = mediana(mq); r.nEuroMq = mq.length;
    return r;
  }

  function manca(perche) { return '<span class="t-nd" title="' + perche + '"><span aria-hidden="true">–</span><span class="sr-only">' + perche + '</span></span>'; }
  function intero(n) { return Math.round(n).toLocaleString('it-IT'); }

  function cellaRischi(a) {
    if (!Array.isArray(a.rischi)) return manca('Testo dell\'avviso non ancora letto');
    var r = a.rischi.filter(function (k) { return RISCHI[k]; });
    if (!r.length) return '<span class="t-ok" title="Nessun rischio trovato nel testo dell\'avviso: la perizia può dirne altri">Nessuno</span>';
    var tutti = r.map(function (k) { return RISCHI[k]; });
    return '<span class="t-rischio" title="' + tutti.join(', ') + '">' + tutti[0] + (r.length > 1 ? ' <b>+' + (r.length - 1) + '</b><span class="sr-only"> ' + tutti.slice(1).join(', ') + '</span>' : '') + '</span>';
  }
  function cellaStato(a) {
    if (a.categoria !== 'immobile') return manca('Non si applica');
    return a.stato === 'libero' ? '<span class="t-ok">Libero</span>' : a.stato === 'occupato' ? '<span class="t-rischio">Occupato</span>' : manca('L\'avviso non dice se è libero o occupato');
  }
  function fasciaVoto(a) { return a.punteggio == null ? 'nd' : a.punteggio >= 75 ? 'ottimo' : a.punteggio >= 55 ? 'buono' : a.punteggio >= 35 ? 'medio' : 'basso'; }

  /* Riga della tabella. u: { esc, eur, pct, dataIt, quando, giorniA } (js/ui.js); opz: { seguita, nuova, luogo, stella, adesso } */
  function riga(a, u, opz) {
    opz = opz || {};
    var id = u.esc(a.id), fa = fasciaVoto(a), D = F.date(a), g = D.asta || D.termine, chiuse = F.offerteChiuse(a, opz.adesso), mq = euroMq(a);
    var voto = a.punteggio == null ? '<span class="t-voto nd" title="Senza punteggio: manca il valore di mercato"><span aria-hidden="true">–</span><span class="sr-only">Senza punteggio</span></span>'
      : '<span class="t-voto ' + fa + (a.punteggioCompleto === false ? ' parziale' : '') + '"' + (a.punteggioCompleto === false ? ' title="Punteggio parziale: alcuni dati sono incerti o mancano"' : '') + '>' + Math.round(a.punteggio) + '</span>';
    // su schermi stretti le colonne nascoste si leggono qui, in una riga sola sotto il titolo
    var breve = [a.categoria === 'immobile' && num(a.superficieMq) > 0 ? intero(a.superficieMq) + ' m²' : '', mq ? u.eur(mq) + '/m²' : '', a.stato === 'libero' ? 'libero' : a.stato === 'occupato' ? 'occupato' : '',
      num(a.tentativo) > 0 ? a.tentativo + 'ª asta' : '', Array.isArray(a.rischi) && a.rischi.length ? a.rischi.length + (a.rischi.length === 1 ? ' rischio' : ' rischi') : ''].filter(Boolean).join(' · ');
    var sconto = a.sconto != null && isFinite(a.sconto);
    var giorni = g ? u.giorniA(g.data) : null;
    return '<tr' + (chiuse ? ' class="chiusa"' : '') + '><td class="c-voto">' + voto + '</td>' +
      '<th scope="row" class="c-asta"><a href="scheda.html?id=' + encodeURIComponent(a.id) + '" data-passa="id:' + id + '">' + u.esc(F.titoloBreve(a) || 'Asta senza titolo') + '</a>' +
        '<small>' + (opz.nuova ? '<b class="t-nuova">Nuova</b> ' : '') + u.esc(opz.luogo || 'Luogo non indicato') + '</small>' + (breve ? '<small class="t-breve t-dati">' + u.esc(breve) + '</small>' : '') + '</th>' +
      '<td class="c-prezzo">' + (num(a.prezzoBase) > 0 ? u.eur(a.prezzoBase) : manca('Prezzo non indicato: vedi l\'avviso')) + (affidabile(a) && a.sconto >= 0.05 ? '<small class="t-breve">sconto ' + u.pct(a.sconto, 0) + '</small>' : '') + '</td>' +
      '<td class="c-valore' + (a.affidabilita === 'bassa' ? ' incerto' : '') + '">' + (num(a.valore) > 0 ? '<span title="' + (AFFIDABILITA[a.affidabilita] || 'affidabilità non indicata') + '">' + u.eur(a.valore) + '</span>' : manca('Valore di mercato non disponibile')) + '</td>' +
      '<td class="c-sconto">' + (!sconto ? manca('Senza valore di mercato lo sconto non si calcola') : affidabile(a) ? '<span class="t-sconto ' + (a.sconto >= 0.25 ? 'forte' : a.sconto >= 0.1 ? 'medio' : 'poco') + '">' + u.pct(a.sconto, 0) + '</span>'
        : '<span class="incerto" title="Valore di mercato con affidabilità bassa: sconto da verificare">' + u.pct(a.sconto, 0) + '<span aria-hidden="true">?</span><span class="sr-only"> da verificare</span></span>') + '</td>' +
      '<td class="c-euromq">' + (mq ? u.eur(mq) : manca('Metri quadri non indicati')) + '</td>' +
      '<td class="c-mq">' + (a.categoria === 'immobile' && num(a.superficieMq) > 0 ? intero(a.superficieMq) : manca('Metri quadri non indicati')) + '</td>' +
      '<td class="c-tentativo">' + (num(a.tentativo) > 0 ? a.tentativo + 'ª' : manca('Numero del tentativo non noto')) + '</td>' +
      '<td class="c-stato">' + cellaStato(a) + '</td>' +
      '<td class="c-rischi">' + cellaRischi(a) + '</td>' +
      '<td class="c-data">' + (g ? '<span>' + u.dataIt(g.data) + '</span><small' + (!chiuse && giorni !== null && giorni >= 0 && giorni <= 7 ? ' class="presto"' : '') + '>' +
        (chiuse ? 'offerte chiuse' : D.asta && D.termine && D.termine.data !== D.asta.data ? 'offerte entro ' + u.dataIt(D.termine.data).replace(/\s+\d{4}$/, '') : u.quando(g.data) || '') + '</small>' : manca('Data non indicata')) + '</td>' +
      '<td class="c-segui">' + (opz.stella || '') + '</td></tr>';
  }

  function testata(ordine) {
    return '<thead><tr>' + COLONNE.map(function (c) {
      var attiva = c[2] && (ordine === c[2] || ordine === c[4]), v = ordine === c[4] ? 'descending' : c[3];
      if (!c[2]) return '<th scope="col" class="c-' + c[0] + '">' + (c[1] || '<span class="sr-only">Segui</span>') + '</th>';
      return '<th scope="col" class="c-' + c[0] + '"' + (attiva ? ' aria-sort="' + v + '"' : '') + '><button type="button" data-ordina="' + (attiva && c[4] && ordine === c[2] ? c[4] : c[2]) + '">' + c[1] +
        '<span class="t-freccia" aria-hidden="true">' + (attiva ? (v === 'ascending' ? '↑' : '↓') : '') + '</span></button></th>';
    }).join('') + '</tr></thead>';
  }

  var Tabella = { COLONNE: COLONNE, RISCHI: RISCHI, chiave: chiave, verso: verso, riassunto: riassunto, riga: riga, testata: testata, buono: buono, affidabile: affidabile, euroMq: euroMq };
  if (NODE) module.exports = Tabella;
  else root.Tabella = Tabella;
})(typeof window !== 'undefined' ? window : globalThis);
