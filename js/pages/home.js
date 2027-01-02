/* Home "Migliori affari di oggi": legge solo il riepilogo (data/riepilogo.js), leggero e veloce. */
(function () {
  'use strict';
  var U = window.UI, S = window.Store, $ = U.$;
  var NON_DISPONIBILE = 'non ancora disponibile';

  // contatore che sale fino al valore (niente animazione con "riduci movimento"); il valore finale è subito leggibile dagli screen reader
  function conta(el, valore, formato) {
    var finale = formato(valore);
    el.innerHTML = '<span aria-hidden="true"></span><span class="sr-only"></span>';
    var vis = el.firstChild; el.lastChild.textContent = finale;
    if (U.menoMovimento() || !(valore > 0) || !window.requestAnimationFrame) { vis.textContent = finale; return; }
    var t0 = null, durata = 900;
    function passo(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / durata), e = 1 - Math.pow(1 - k, 3);
      vis.textContent = k < 1 ? formato(valore * e) : finale;
      if (k < 1) requestAnimationFrame(passo);
    }
    vis.textContent = formato(0);
    requestAnimationFrame(passo);
  }
  function intero(n) { return Math.round(n).toLocaleString('it-IT'); }
  function euroBreve(n) {
    try { return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 }).format(n); }
    catch (e) { return U.eur(n); }
  }
  // percentuale intera; un valore che arrotonda a zero (-0,4%) si scrive «0%», non «-0%»
  function percento(f) { return U.pct(Math.round(f * 100) === 0 ? 0 : f, 0); }

  /* Riquadro "Sconto medio sul valore". Lo sconto è quello reale: valore di mercato contro costo totale, cioè prezzo base più imposte
   * e spese (js/punteggio.js, config/tariffe.js). Nei lotti piccoli imposte e spese superano il valore (pvp-4679198, un fondino:
   * stima e prezzo base 2.100 €, costo totale 7.700 € con la liberazione ipotizzata perché occupato) e alla prima asta il prezzo
   * base è di solito la stima (27/12: uguale in 116 prime aste su 136, con meno dell'1% di differenza in altre 6): la media può
   * essere negativa. Il 27/12 era -4% su 257 aste, -26% alla prima asta e +25% dal 2° tentativo in poi (96 aste). Per questo il
   * numero è verde solo se è positivo dopo l'arrotondamento, la nota dice che le spese sono comprese e, se ci sono almeno 3 aste
   * (come per la mappa, js/calore.js), aggiunge la media dal 2° tentativo. «Valore affidabile» (non «con il valore di mercato»):
   * il valore c'è nella maggior parte delle aste (27/12: 18.834 su 22.180), ma nella media entrano solo quelle con affidabilità
   * media o alta. */
  var MINIMO_DAL_SECONDO = 3;
  function positivo(f) { return Math.round(f * 100) > 0; }
  function notaSconto(R) {
    if (!R.sconto) return NON_DISPONIBILE + ': serve il valore di mercato (stima del perito)';
    var d2 = R.scontoDalSecondo;
    // spazi non divisibili: «2° tentativo: +25%» non si spezza su due righe
    return 'spese comprese, su ' + R.sconto.campione.toLocaleString('it-IT') + ' aste con valore affidabile' +
      (d2 && d2.campione >= MINIMO_DAL_SECONDO ? ' · dal 2°\u00a0tentativo:\u00a0' + (positivo(d2.medio) ? '+' : '') + percento(d2.medio) : '');
  }

  function tile(etichetta, nota, tono) {
    var t = document.createElement('div');
    t.className = 'tile' + (tono ? ' t-' + tono : '');
    t.innerHTML = '<div class="t-et">' + etichetta + '</div><div class="t-val"></div>' + (nota ? '<div class="t-nota">' + nota + '</div>' : '');
    return t;
  }

  function schede(lista, dove, vuoto) {
    var seg = S.idSeguite();
    $(dove).innerHTML = lista.length
      ? lista.map(function (a) { a.origine = 'raccolta'; return window.Schede.card(a, { compatta: true, seguita: !!seg[a.id], confronto: true, selezionata: window.Confronto.ha(a.id) }); }).join('')
      : '<div class="panel empty" style="grid-column:1/-1">' + vuoto + '</div>';
  }

  // "Tutte le N →" solo se ci sono altre aste da vedere: un link vuoto resterebbe raggiungibile con Tab, senza nome
  function linkTutte(sel, totale, mostrate) {
    var a = $(sel), altre = totale > mostrate;
    a.textContent = altre ? 'Tutte le ' + totale.toLocaleString('it-IT') + ' →' : '';
    a.hidden = !altre;
  }

  function kpi(R) {
    var box = $('#kpi'); box.innerHTML = '';
    var cat = R.perCategoria || {};
    var t1 = tile('Aste attive', [['immobile', 'immobili'], ['auto', 'auto'], ['moto', 'moto'], ['beni', 'beni']].filter(function (c) { return cat[c[0]]; })
      .map(function (c) { return cat[c[0]].toLocaleString('it-IT') + ' ' + c[1]; }).join(' · '));
    var t2 = tile('Nuove nelle ultime 24 ore', 'pubblicate dal ' + U.dataIt(R.nuove.dal), R.nuove.totale ? 'good' : '');
    // somma dei prezzi base delle aste attive: R.valoreTotale (js/riepilogo.js); manca nei riepiloghi generati prima di quel campo
    var tot = R.valoreTotale > 0 ? R.valoreTotale : R.prezziBase && R.prezziBase.totale > 0 ? R.prezziBase.totale : null;
    var pb = tot ? { totale: tot } : null;
    var t3 = tile('Valore totale dei prezzi base', pb ? 'somma dei prezzi base delle aste attive (dove indicato)' : NON_DISPONIBILE + ': arriva con il prossimo aggiornamento dei dati');
    // riepiloghi generati prima del 2/1/2027: senza il conteggio dei buoni affari resta lo sconto medio
    var b = R.buoni, t4 = b ? tile('Buoni affari, voto da 55 in su', b.totale ? (b.ottimi ? b.ottimi.toLocaleString('it-IT') + (b.ottimi === 1 ? ' ottimo' : ' ottimi') + ' (da 75 in su) · ' : '') +
        '<a href="aste.html?vista=tabella&amp;filtri=' + encodeURIComponent('{"voto":"55","ordina":"punteggio"}') + '">vedili in tabella</a>' : 'Oggi nessuna asta ha un valore abbastanza affidabile', b.totale ? 'good' : '')
      : tile('Sconto medio sul valore', notaSconto(R), R.sconto && positivo(R.sconto.medio) ? 'good' : '');
    [t1, t2, t3, t4].forEach(function (t) { box.appendChild(t); });
    conta(t1.querySelector('.t-val'), R.attive, intero);
    conta(t2.querySelector('.t-val'), R.nuove.totale, intero);
    if (pb) conta(t3.querySelector('.t-val'), pb.totale, euroBreve); else t3.querySelector('.t-val').innerHTML = '<span aria-hidden="true">—</span><span class="sr-only">' + NON_DISPONIBILE + '</span>';
    if (b) conta(t4.querySelector('.t-val'), b.totale, intero); else if (R.sconto) conta(t4.querySelector('.t-val'), R.sconto.medio, percento); else t4.querySelector('.t-val').innerHTML = '<span aria-hidden="true">—</span><span class="sr-only">' + NON_DISPONIBILE + '</span>';
  }

  // testo d'esempio della domanda: il più lungo che entra intero nel campo (su telefono il più corto), mai tagliato a metà parola
  var ESEMPI_DOMANDA = ['Chiedi: appartamenti liberi a Bari sotto 120 mila', 'Es.: case libere a Bari sotto 120 mila', 'Es.: case libere a Bari'];

  /* Fonti che l'ultima raccolta non ha aggiornato (errore o blocco): le loro aste sono dell'ultima raccolta riuscita.
   * Nel riepilogo il giorno dell'ultima raccolta riuscita di ogni fonte è in R.agenti.fonti (scripts/lib/derivati.mjs). */
  function noteFerme(R) {
    var ultime = {};
    ((R.agenti && R.agenti.fonti) || []).forEach(function (f) { ultime[f.nome] = f.ultimaRaccolta; });
    (R.fonti || []).forEach(function (f) { if (!f.ultimaRaccolta && ultime[f.nome]) f.ultimaRaccolta = ultime[f.nome]; });
    var giro = U.oggi(new Date(R.aggiornato)), quando = giro === U.oggi() ? 'oggi' : 'il ' + U.dataIt(giro);
    return U.fontiFerme(R).map(function (f) { return f.nome + ': ' + quando + ' nessun aggiornamento, restano le aste dell\'ultima raccolta riuscita (' + U.dataIt(f.data) + ')'; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var R = window.RIEPILOGO;
    U.esempioAdattivo($('#chiedi'), ESEMPI_DOMANDA);
    // affari di oggi (Cacciatore) e stato degli assistenti: file piccoli, si disegnano subito
    if (window.Affari) window.Affari.disegna('#affari', { compatto: true, massimo: 3 });
    if (window.Agenti) $('#assistenti').innerHTML = window.Agenti.schede();
    $('#dataOggi').textContent = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (!R) {
      $('#kpi').innerHTML = '';
      $('#migliori').innerHTML = '<div class="panel empty"><h2>Nessuna asta da mostrare</h2><p>La raccolta dalle fonti ufficiali non è ancora stata eseguita su questa copia del sito. Qui non compaiono mai dati di esempio. <a href="fonti.html">Stato delle fonti</a></p></div>';
      ['#nuove', '#scadenza'].forEach(function (d) { $(d).innerHTML = ''; });
      linkTutte('#linkNuove', 0, 0); linkTutte('#linkScadenza', 0, 0);
      return;
    }
    var attive = R.fonti.filter(function (f) { return f.stato === 'attiva'; }).map(function (f) { return f.nome; });
    $('#aggiornamento').innerHTML = 'Immobili, auto, moto e beni mobili dalle fonti ufficiali, con valore di mercato, costi e rischi spiegati. Aggiornato ' + U.dataIt(R.aggiornato.slice(0, 10)) + ' alle ' + new Date(R.aggiornato).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) +
      ' da ' + U.esc(attive.join(', ') || 'nessuna fonte') + noteFerme(R).map(function (t) { return '. ' + U.esc(t); }).join('') + ' · <a href="fonti.html">fonti</a>';
    kpi(R);

    // la raccolta è di qualche ora fa: via anche le aste con il termine per le offerte passato nel frattempo
    var adesso = window.Formato.adessoRoma();
    function aperta(a) { return !(a.dataAsta && a.dataAsta < adesso.data) && !window.Formato.offerteChiuse(a, adesso); }
    // classifica solo con aste che hanno davvero un punteggio (calcolato dalla raccolta con js/punteggio.js)
    var migliori = (R.migliori && R.migliori.lista || []).filter(function (a) { return a.punteggio != null && isFinite(a.punteggio) && aperta(a); }).slice(0, 10);
    if (migliori.length) {
      var seguite = S.idSeguite();
      $('#migliori').innerHTML = '<ol class="classifica">' + migliori.map(function (a, i) { a.origine = 'raccolta'; return window.Schede.riga(a, { posto: i + 1, seguita: !!seguite[a.id] }); }).join('') + '</ol>';
      if (migliori.length > 1) $('#h-migliori').textContent = 'Le ' + migliori.length + ' aste migliori';
      $('#notaMigliori').textContent = 'Per punteggio affare (0–100) tra ' + R.migliori.totale.toLocaleString('it-IT') + ' aste con il punteggio completo e un valore di mercato affidabile. Al massimo una per procedura e due per comune.';
      var f = JSON.stringify({ ordina: 'punteggio' });
      $('#linkMigliori').href = 'aste.html?vista=tabella&filtri=' + encodeURIComponent(f);
      $('#linkMigliori').firstChild.nodeValue = 'Vedi tutto in tabella ';
      $('#linkMigliori').setAttribute('data-passa', 'filtri:' + f);
    } else {
      $('#migliori').className = '';
      $('#migliori').innerHTML = '<div class="panel empty"><p style="margin:0">La classifica usa il <b>punteggio affare</b>, che richiede la stima del valore di mercato. Finché la stima non è disponibile non mostriamo una classifica: sarebbe inventata.</p><p class="note" style="margin:8px auto 0">Nel frattempo trovi qui sotto le aste nuove e quelle in scadenza.</p></div>';
    }

    schede(R.nuove.lista.slice(0, 8), '#nuove', 'Nessuna asta nuova nelle ultime 24 ore.');
    linkTutte('#linkNuove', R.nuove.totale, Math.min(8, R.nuove.lista.length));
    var vicine = R.inScadenza.lista.filter(aperta).slice(0, 8);
    schede(vicine, '#scadenza', R.inScadenza.totale ? 'Le aste più vicine hanno le offerte già chiuse: le altre sono nell\'elenco completo.' : 'Nessuna asta nei prossimi 7 giorni.');
    linkTutte('#linkScadenza', R.inScadenza.totale, vicine.length);

    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-segui]'); if (!b) return;
      var id = b.dataset.segui;
      var tutte = migliori.concat(R.nuove.lista, R.inScadenza.lista), a = tutte.filter(function (x) { return x.id === id; })[0];
      var on = !S.seguita(id);
      if (on) S.segui(id, a ? { copia: a } : null); else S.smetti(id);
      // la stessa asta può comparire in più sezioni: si aggiornano tutte le stelle
      U.$$('[data-segui]').forEach(function (x) { if (x.dataset.segui === id) window.Schede.aggiornaSegui(x, on); });
      U.toast(on ? 'Aggiunta a "Le mie aste"' : 'Rimossa da "Le mie aste"');
    });
  });
})();
