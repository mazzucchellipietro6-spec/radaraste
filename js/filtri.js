/* Filtri in più, uguali in tutto il sito: li usano l'assistente (js/consulente.js), l'elenco (js/pages/aste.js) e la mappa
 * (js/pages/mappa.js). Valori sempre come testo, così passano da un indirizzo all'altro:
 *   mqMin, mqMax          metri quadri
 *   euroMqMax             prezzo base al metro quadro (solo immobili)
 *   tentativo             numero di tentativo minimo ("3" = dalla terza asta in poi)
 *   scontoMin             sconto minimo in percentuale, solo con un valore di mercato di affidabilità media o alta
 *   voto                  punteggio minimo; dal "Buon affare" (55) in su solo punteggi completi
 *   pulite                "1" = nessun rischio trovato nel testo; senza = rischi da evitare ("abusi,quota")
 *   luoghi                più luoghi insieme: "c:Como:CO,p:LC,r:Lazio" (comune, provincia, regione)
 *   vicino                "lat,lng,km,nome": entro tot km da un posto
 * Un'asta senza il dato richiesto non passa il filtro. Test in tests/filtri.test.js. */
(function (root) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports;
  var CHIAVI = ['mqMin', 'mqMax', 'euroMqMax', 'tentativo', 'scontoMin', 'voto', 'pulite', 'senza', 'luoghi', 'vicino'];
  var RISCHI = { abusi: 'abusi edilizi', quota: 'quote parziali', superficie: 'diritto di superficie', condominio: 'debiti di condominio', vincoli: 'vincoli', degrado: 'immobili da finire o degradati',
    occupazione: 'locazioni in corso', agricolo: 'vincoli agricoli' };

  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }
  function numero(x, min, max) { var n = Number(x); return x !== '' && x != null && isFinite(n) && n >= min && n <= max ? String(n) : ''; }
  function geo() { return NODE ? require('../data/geo.js') : root.GEO; }

  function leggiLuoghi(s) {
    return String(s || '').split(',').map(function (x) {
      var p = x.trim().split(':');
      if (p[0] === 'c' && p[1]) return { comune: p[1], provincia: p[2] || '' };
      if (p[0] === 'p' && /^[A-Z]{2}$/.test(p[1] || '')) return { provincia: p[1] };
      if (p[0] === 'r' && p[1]) return { regione: p[1] };
      return null;
    }).filter(Boolean);
  }
  function scriviLuoghi(l) {
    return (l || []).map(function (x) { return x.comune ? 'c:' + x.comune + (x.provincia ? ':' + x.provincia : '') : x.provincia ? 'p:' + x.provincia : x.regione ? 'r:' + x.regione : ''; }).filter(Boolean).join(',');
  }
  function leggiVicino(s) {
    var p = String(s || '').split(','), lat = Number(p[0]), lng = Number(p[1]), km = Number(p[2]);
    if (p.length < 3 || !(lat > 35 && lat < 48) || !(lng > 6 && lng < 19) || !(km > 0 && km <= 500)) return null;
    return { lat: lat, lng: lng, km: km, nome: p.slice(3).join(',').trim() };
  }

  /* Solo le chiavi note, con valori sensati ('' = filtro spento). */
  function pulisci(f) {
    f = f || {};
    var luoghi = leggiLuoghi(f.luoghi), v = leggiVicino(f.vicino);
    return { mqMin: numero(f.mqMin, 1, 1e6), mqMax: numero(f.mqMax, 1, 1e6), euroMqMax: numero(f.euroMqMax, 1, 1e5), tentativo: numero(f.tentativo, 2, 99), scontoMin: numero(f.scontoMin, 1, 99),
      voto: numero(f.voto, 1, 100), pulite: f.pulite === true || f.pulite === '1' || f.pulite === 'true' ? '1' : '',
      senza: String(f.senza || '').split(',').filter(function (k) { return RISCHI[k]; }).join(','), luoghi: luoghi.length > 1 ? scriviLuoghi(luoghi) : '', vicino: v ? String(f.vicino) : '' };
  }

  function distanza(la, lo, lb, lp) {
    var r = Math.PI / 180, x = Math.sin((lb - la) * r / 2), y = Math.sin((lp - lo) * r / 2);
    return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(la * r) * Math.cos(lb * r) * y * y));
  }
  function mediana(v) { v.sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }
  /* Centro di ogni comune: la mediana delle posizioni delle sue aste ("Como|CO" → [lat, lng]); serve alle aste senza posizione. */
  var memo = { aste: null, n: -1, centri: null };
  function centri(aste) {
    if (memo.aste === aste && memo.n === aste.length) return memo.centri;
    var g = {}, out = {};
    aste.forEach(function (a) { if (a && a.comune && a.lat != null && a.lng != null) { var k = a.comune + '|' + (a.provincia || ''); (g[k] = g[k] || [[], []])[0].push(+a.lat); g[k][1].push(+a.lng); } });
    for (var k in g) out[k] = [mediana(g[k][0]), mediana(g[k][1])];
    memo = { aste: aste, n: aste.length, centri: out };
    return out;
  }
  /* Posizione di un luogo { comune, provincia }: capoluogo da data/geo.js, altrimenti il centro calcolato dalle aste. */
  function posizione(l, aste) {
    var G = geo(), p = G && G.province[l.provincia];
    if (p && p.lat && (!l.comune || l.comune === p.nome)) return [p.lat, p.lng];
    return l.comune ? centri(aste || [])[l.comune + '|' + (l.provincia || '')] || null : null;
  }

  function euroMq(a) { return a.categoria === 'immobile' && num(a.superficieMq) > 0 && num(a.prezzoBase) > 0 ? a.prezzoBase / a.superficieMq : null; }
  function affidabile(a) { return a.sconto != null && isFinite(a.sconto) && (a.affidabilita === 'media' || a.affidabilita === 'alta'); }

  /* Filtro pronto all'uso: prepara(f, aste) → function (a) → vero/falso. */
  function prepara(f, aste) {
    f = pulisci(f);
    if (!CHIAVI.some(function (k) { return f[k]; })) return function () { return true; };
    var luoghi = leggiLuoghi(f.luoghi), v = leggiVicino(f.vicino), c = v ? centri(aste || []) : null, senza = f.senza ? f.senza.split(',') : [];
    return function (a) {
      if (f.mqMin && !(a.superficieMq >= +f.mqMin)) return false;
      if (f.mqMax && !(a.superficieMq > 0 && a.superficieMq <= +f.mqMax)) return false;
      if (f.euroMqMax) { var e = euroMq(a); if (e === null || e > +f.euroMqMax) return false; }
      if (f.tentativo && !(a.tentativo >= +f.tentativo)) return false;
      if (f.scontoMin && !(affidabile(a) && a.sconto * 100 >= +f.scontoMin)) return false;
      if (f.voto && !(a.punteggio >= +f.voto && (+f.voto < 55 || a.punteggioCompleto !== false))) return false;
      if (f.pulite && !(Array.isArray(a.rischi) && !a.rischi.length)) return false;
      if (senza.length && !(Array.isArray(a.rischi) && !senza.some(function (k) { return a.rischi.indexOf(k) >= 0; }))) return false;
      if (luoghi.length && !luoghi.some(function (l) { return l.comune ? a.comune === l.comune && (!l.provincia || a.provincia === l.provincia) : l.provincia ? a.provincia === l.provincia : a.regione === l.regione; })) return false;
      if (v) {
        var la = a.lat, lo = a.lng;
        if (la == null || lo == null) { var p = c[a.comune + '|' + (a.provincia || '')]; if (!p) return false; la = p[0]; lo = p[1]; }
        if (distanza(v.lat, v.lng, +la, +lo) > v.km) return false;
      }
      return true;
    };
  }

  /* Etichette dei filtri accesi: [[testo, chiavi da togliere]]. */
  function nomi(f) {
    f = pulisci(f);
    var out = [], G = geo();
    function it(x) { return Number(x).toLocaleString('it-IT'); }
    if (f.mqMin || f.mqMax) out.push([(f.mqMin && f.mqMax ? 'Da ' + it(f.mqMin) + ' a ' + it(f.mqMax) : f.mqMin ? 'Almeno ' + it(f.mqMin) : 'Fino a ' + it(f.mqMax)) + ' m²', 'mqMin,mqMax']);
    if (f.euroMqMax) out.push(['Fino a ' + it(f.euroMqMax) + ' €/m²', 'euroMqMax']);
    if (f.tentativo) out.push(['Dalla ' + f.tentativo + 'ª asta in poi', 'tentativo']);
    if (f.scontoMin) out.push(['Sconto almeno ' + f.scontoMin + '%', 'scontoMin']);
    if (f.voto) out.push(['Voto almeno ' + f.voto, 'voto']);
    if (f.pulite) out.push(['Senza rischi nel testo', 'pulite']);
    if (f.senza) out.push(['Senza ' + f.senza.split(',').map(function (k) { return RISCHI[k]; }).join(', '), 'senza']);
    if (f.luoghi) out.push([leggiLuoghi(f.luoghi).map(function (l) { return l.comune || (l.provincia ? 'prov. di ' + (G && G.province[l.provincia] ? G.province[l.provincia].nome : l.provincia) : l.regione); }).join(' o '), 'luoghi']);
    var v = leggiVicino(f.vicino);
    if (v) out.push(['Entro ' + it(v.km) + ' km da ' + (v.nome || 'qui'), 'vicino']);
    return out;
  }

  var Filtri = { CHIAVI: CHIAVI, RISCHI: RISCHI, pulisci: pulisci, prepara: prepara, nomi: nomi, scriviLuoghi: scriviLuoghi, posizione: posizione, distanza: distanza, euroMq: euroMq, affidabile: affidabile };
  if (NODE) module.exports = Filtri;
  else root.Filtri = Filtri;
})(typeof window !== 'undefined' ? window : globalThis);
