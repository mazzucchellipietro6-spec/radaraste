/* Valore di mercato, costo totale, sconto e punteggio affare (0–100) di un'asta.
 * Usa solo dati reali dell'avviso: se il valore non si può stimare, niente punteggio
 * (il sito lo dice). Ogni numero porta con sé la fonte e l'affidabilità.
 * Usato dalla raccolta (Node, per calcolarlo una volta al giorno) e dal sito. */
(function (root) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports;
  var C = NODE ? require('./calcoli.js') : root.Calcoli;

  // Pesi del punteggio (somma 100). Zona: affitto OMI rispetto al costo se c'è, altrimenti costo al metro quadro rispetto alla zona.
  var PESI = { sconto: 40, tentativo: 12, occupazione: 13, rischi: 20, zona: 15 };
  var NEUTRO = { occupazione: 6, rischi: 10, zona: 7, nonImmobile: 8 };
  // punti tolti per ogni rischio trovato nel testo dell'avviso (chiavi di js/estrai.js)
  var PENALITA = { quota: 20, superficie: 14, abusi: 10, chiavi: 10, documenti: 10, marcia: 7, degrado: 6, condominio: 6, vincoli: 4, occupazione: 4, agricolo: 2 };
  var IPOTESI = { regime: 'seconda-privato', speseProcedura: 1500, liberazioneOccupato: 3000, kw: 70 };
  var FORCHETTA = { perizia: 0.10, 'primo-prezzo': 0.15, 'prima-asta': 0.15 };  // per l'OMI la forchetta è quella della quotazione (min–max)
  var ETICHETTE = {
    perizia: 'Stima del perito indicata nell\'avviso (PVP)',
    'primo-prezzo': 'Prezzo base della prima asta, che di norma coincide con la stima del perito',
    'prima-asta': 'È la prima asta: il prezzo base di norma coincide con la stima del perito',
    omi: 'Quotazioni OMI della zona (Agenzia delle Entrate – OMI) per la superficie indicata',
    // anche una zona riconosciuta con dati incerti (lotto con più unità, box insolito, solo stato "ottimo"): vedi applicaOmi
    'omi-comune': 'Quotazioni OMI usate con cautela (zona non riconosciuta dall\'indirizzo, o dati della zona incerti: vedi «La zona») per la superficie indicata'
  };
  var CONFERMATO = {
    'primo-prezzo': 'Prezzo base della prima asta, in linea con i prezzi al metro quadro della zona',
    'prima-asta': 'Prezzo base della prima asta (questa), in linea con i prezzi al metro quadro della zona'
  };
  var LIVELLI = ['bassa', 'media', 'alta'];
  var TETTO_INCERTO = 54;   // punteggio massimo quando il valore di mercato ha affidabilità bassa (fascia "Da valutare")
  // "Ottimo affare" (da 75 in su) solo se una seconda fonte conferma il valore: le quotazioni OMI o i prezzi di almeno 8 case dello
  // stesso comune. Con la sola stima del perito (o con i soli prezzi della provincia, molto più sparsi) il massimo è 74. Dati del
  // 2/1/2027: senza questa regola tra i primi 10 c'erano un convento di 13.110 mq, un terreno e dei box, con la sola perizia.
  var TETTO_SENZA_CONFERMA = 74;
  // I due tetti non tagliano: sopra la soglia il punteggio si riduce in proporzione (100 diventa il tetto), così tra due aste con lo
  // stesso limite resta davanti la migliore. Prima della regola 3.943 aste erano tutte ferme a 54 (2/1/2027).
  var SOGLIA_INCERTO = 35, SOGLIA_SENZA_CONFERMA = 55;
  function riduci(p, soglia, tetto) { return p <= soglia ? p : Math.round(soglia + (p - soglia) * (tetto - soglia) / (100 - soglia)); }
  // Tentativi: il punteggio sale fino al 3° e poi scende. Esiti del Portale dal 20/11 al 17/12/2026, immobili residenziali: venduto
  // il 34% alla prima asta, il 31% alla seconda, il 24% alla terza (sul totale degli esiti pubblicati); dalla quarta gli esiti sono
  // troppo pochi. Tre o più aste deserte vogliono dire che nessuno l'ha voluto nemmeno a un prezzo più basso: c'è spesso un motivo.
  var PUNTI_TENTATIVO = { 1: 0, 2: 8, 3: 12, 4: 8 }, PUNTI_TENTATIVO_OLTRE = 4;
  var CONCORDANZA = 1.35;   // due valori concordano se il più alto supera il più basso al massimo del 35%

  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }
  function abbassa(liv) { return LIVELLI[Math.max(0, LIVELLI.indexOf(liv) - 1)]; }
  function residenziale(a) { return a.categoria === 'immobile' && /residenzial/i.test(a.tipo || ''); }
  function mediana(v) { var s = v.slice().sort(function (x, y) { return x - y; }); var m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  // quota della proprietà o solo diritto di superficie: il prezzo non è quello dell'intero, quindi niente confronti al metro quadro
  function parziale(a) { return Array.isArray(a.rischi) && (a.rischi.indexOf('quota') >= 0 || a.rischi.indexOf('superficie') >= 0); }
  // box, cantine, terreni, uffici, negozi e simili hanno un prezzo al metro quadro diverso dalle abitazioni, anche quando il Portale li chiama «residenziali»
  var NON_ABITAZIONE = /^\W*(?:lotto\s*\S*\W+)?(?:piena\s+propriet\S*\s+(?:di|del|su)\s+)?(?:un[ao]?\s+)?(?:box|garage|autorimess\w*|post[oi]\s+auto|cantin\w*|soffitt\w*|magazzin\w*|deposit\w*|terren\w*|appezzament\w*|area\b|lastric\w*|uffici\w*|negozi\w*|capannon\w*|laboratori\w*|opifici\w*|(?:local[ei]|fabbricat[oi]|immobil[ei]|unit[\u00e0a])\s+(?:commercial|artigian|industrial|direzional)\w*)/i;
  /* Prezzo al metro quadro che il perito ha dato, o quasi: la stima dell'avviso oppure il prezzo base della prima asta. Nei dati
   * del 2/1/2027, su 484 immobili con tutti e due, il prezzo della prima asta supera la stima di oltre il 10% in 4 casi: quasi
   * sempre è uguale o più basso (nello storico possono mancare le aste più vecchie), quindi non gonfia il confronto. */
  function alMetro(a) {
    var mq = num(a.superficieMq), t = num(a.tentativo);
    if (!residenziale(a) || !(mq >= 30) || parziale(a) || NON_ABITAZIONE.test(a.titolo || '')) return null;
    var v = (num(a.stima) > 0 ? num(a.stima) : t >= 2 ? num(a.primoPrezzo) : t === 1 ? num(a.prezzoBase) : 0) / mq;
    return v >= 50 && v <= 30000 ? v : null;   // valori impossibili: non entrano nel confronto
  }

  /* Valori €/mq delle perizie (o delle prime aste) per comune e provincia, solo abitazioni: servono a capire se un valore è in
   * linea con la zona o fuori scala. Ogni procedura conta una volta sola, con la sua mediana: i lotti della stessa procedura li ha
   * stimati lo stesso perito e non si confermano a vicenda. Caso reale del 2/1/2027, Roccella Ionica: 16 appartamenti della stessa
   * procedura a circa 270 €/mq, con la regola di prima 8 diventavano "Ottimo affare" confermandosi tra loro. */
  var senzaProcedura = 0;
  function procedura(a) { return a.rge ? (a.tribunale || '') + '|' + a.rge : a.id != null ? 'id|' + a.id : 'n|' + (++senzaProcedura); }
  function indiceZone(aste) {
    var com = {}, prov = {};
    function metti(o, k, p, v) { var z = o[k] = o[k] || {}; (z[p] = z[p] || []).push(v); }
    aste.forEach(function (a) {
      var v = alMetro(a);
      if (v == null) return;
      var p = procedura(a);
      if (a.comune) metti(com, a.comune + '|' + (a.provincia || ''), p, v);
      if (a.provincia) metti(prov, a.provincia, p, v);
    });
    function perZona(o) {
      var r = {};
      for (var k in o) {
        var per = {}, v = [];
        for (var p in o[k]) { per[p] = mediana(o[k][p]); v.push(per[p]); }
        r[k] = { mediana: Math.round(mediana(v)), n: v.length, procedure: per };
      }
      return r;
    }
    return { comune: perZona(com), provincia: perZona(prov) };
  }

  // confronto con le altre procedure della zona: quella dell'asta stessa non conta (non può confermare sé stessa)
  function altri(z, a) {
    if (!z) return null;
    var mia = procedura(a);
    if (!z.procedure || !(mia in z.procedure)) return { mediana: z.mediana, n: z.n };
    var resto = [];
    for (var p in z.procedure) if (p !== mia) resto.push(z.procedure[p]);
    return { mediana: resto.length ? Math.round(mediana(resto)) : 0, n: resto.length };
  }
  function zonaDi(a, zone) {
    if (!zone) return null;
    var c = altri(zone.comune[a.comune + '|' + (a.provincia || '')], a);
    if (c && c.n >= 5) return { livello: 'comune', nome: a.comune, mediana: c.mediana, n: c.n };
    var p = altri(zone.provincia[a.provincia], a);
    if (p && p.n >= 5) return { livello: 'provincia', nome: a.provincia, mediana: p.mediana, n: p.n };
    return null;
  }
  // una seconda fonte conferma il valore: affidabilità alta, oppure prezzi dello stesso comune (mai troppo sotto il valore)
  function confermato(a, v) {
    return v.affidabilita === 'alta' || (alMetro(a) != null && !!v.zona && v.zona.livello === 'comune' && zonaSolida(v.zona) && v.zona.rapporto >= 0.4 && v.zona.rapporto <= 1.3);
  }
  // abbastanza immobili per fidarsi della mediana: nella provincia i prezzi sono più sparsi, quindi ne servono di più
  function zonaSolida(z) { return !!z && z.mediana > 0 && z.n >= (z.livello === 'comune' ? 8 : 12); }

  /* Valore di mercato con forchetta, fonte e affidabilità. null se non stimabile. */
  function valoreOmi(a) {
    if (!(num(a.omiMin) > 0 && num(a.omiMax) >= num(a.omiMin))) return null;
    return { min: num(a.omiMin), max: num(a.omiMax), centrale: (num(a.omiMin) + num(a.omiMax)) / 2, zonaOk: a.omiMetodo === 'indirizzo' || a.omiMetodo === 'unica' };
  }

  function eu(n) { return Math.round(n).toLocaleString('it-IT') + ' €'; }
  var NOME_PERITO = { perizia: 'la stima del perito', 'primo-prezzo': 'il prezzo della prima asta', 'prima-asta': 'il prezzo base della prima asta' };

  /* Offerta minima più di 5 volte il prezzo base: uno dei due importi della fonte è sbagliato. Controllo dei dati del 18/12/2026
   * (13 aste, offerta minima da 7,5 volte il prezzo base in su; le vendite "prezzo base + rilancio" di Vicenza arrivano a +31%):
   * - 'simbolico': prezzo base simbolico più un rilancio, per esempio 1 € + 50 € = 51 €: il prezzo si forma con le offerte e uno
   *   sconto calcolato su 1 € non vuol dire niente. Niente valore;
   * - 'minima': l'offerta minima è esattamente 75 o 100 volte il prezzo base (il 75% o il 100% del prezzo base senza la virgola
   *   dei centesimi), oppure il prezzo base torna con il prezzo della prima asta. È l'offerta minima a essere sbagliata: il valore
   *   resta, con un controllo (costo e sconto si calcolano sul prezzo base). Caso reale pvp-4610780: prima asta 136.420 €, oggi
   *   102.315 € (× 0,75), offerta minima 7.673.625 € = 100 × 76.736,25 €. Revisione del 18/12/2026;
   * - 'incerto': non si sa quale dei due importi sia sbagliato (immobile con prezzo base 912 € e offerta minima 684.000 €; 0,15 € e
   *   131.103,79 €). Niente valore né sconto: la scheda mostrava "valore 0 €" e "costo totale 614% sopra il valore". */
  function importiIncoerenti(a) {
    var b = num(a.prezzoBase), m = num(a.offertaMinima), r = num(a.rialzo), p = num(a.primoPrezzo), t = num(a.tentativo);
    if (!(b > 0 && m > b * 5)) return null;
    if (r > 0 && Math.abs(b + r - m) < 0.5) return 'simbolico';
    var k = m / b;
    if (Math.abs(k / 75 - 1) < 0.001 || Math.abs(k / 100 - 1) < 0.001) return 'minima';
    // prezzo base coerente con il prezzo della prima asta: solo per scarti piccoli (sotto 50 volte). Con 750 volte potrebbe essere
    // un errore delle migliaia ripetuto sia nel prezzo base sia nello storico (revisione del 18/12/2026)
    if (k < 50 && t >= 2 && p > 0 && b <= p && b >= p * Math.pow(0.75, t - 1) * 0.99) return 'minima';
    return 'incerto';
  }
  // immobile con il prezzo base della prima asta (oggi, se è la prima; altrimenti quello dello storico) alla metà della stima del
  // perito o meno: vedi il commento in valore(). Serve anche al consulente per dire il motivo dell'affidabilità bassa.
  function scartoPrimaAsta(a) {
    var t = num(a.tentativo), prima = t === 1 ? num(a.prezzoBase) : t >= 2 ? num(a.primoPrezzo) : 0, s = num(a.stima);
    return a.categoria === 'immobile' && s > 0 && prima > 0 && s >= prima * 2;
  }
  // veicolo (auto o moto) con la stima dell'avviso e almeno 3 aste andate deserte nello storico: numero delle aste deserte,
  // altrimenti 0. Solo il campo deserte: il tentativo conta anche le aste aggiudicate (revisione del 20/12/2026).
  // Vedi il commento in valore(); serve anche al consulente per dire il motivo dell'affidabilità bassa.
  function asteDeserteVeicolo(a) {
    if (!(a.categoria === 'auto' || a.categoria === 'moto') || !(num(a.stima) > 0)) return 0;
    var d = num(a.deserte);
    return d >= 3 ? d : 0;
  }
  // per auto e moto la «stima» dell'avviso non sempre è di un perito (per esempio una ricerca su un sito di annunci)
  var STIMA_VEICOLO = 'Stima indicata nell\'avviso (PVP)';
  function etichettaValore(fonte, categoria) {
    return fonte === 'perizia' && (categoria === 'auto' || categoria === 'moto') ? STIMA_VEICOLO : ETICHETTE[fonte];
  }
  var SENZA_VALORE = {
    simbolico: 'valore di mercato (prezzo base simbolico: l\'offerta minima è il prezzo base più un rilancio, il prezzo si forma con le offerte e uno sconto non si può calcolare)',
    incerto: 'valore di mercato (nella fonte l\'offerta minima è più di 5 volte il prezzo base: uno dei due importi è sbagliato, controllali nell\'avviso)'
  };

  function valore(a, zone) {
    var incoerenti = importiIncoerenti(a);
    if (SENZA_VALORE[incoerenti]) return null;
    var base = num(a.prezzoBase), omi = valoreOmi(a), stima = num(a.stima), primo = num(a.tentativo) >= 2 ? num(a.primoPrezzo) : 0;
    // riferimento del perito: la stima indicata nell'avviso, oppure il prezzo della prima asta (che di norma coincide con la
    // stima), oppure il prezzo base se questa è la prima asta
    var perito = stima > 0 ? { v: stima, fonte: 'perizia' } : primo > 0 ? { v: primo, fonte: 'primo-prezzo' } : num(a.tentativo) === 1 && base > 0 ? { v: base, fonte: 'prima-asta' } : null;
    var controlli = [];
    var fOmi = omi ? { fonte: omi.zonaOk ? 'omi' : 'omi-comune', v: omi.centrale, min: omi.min, max: omi.max, aff: omi.zonaOk ? 'media' : 'bassa' } : null;
    var fPer = perito ? { fonte: perito.fonte, v: perito.v, aff: perito.fonte === 'perizia' ? 'media' : 'bassa' } : null;
    // fonte principale: 1. OMI della zona riconosciuta; 2. stima del perito; 3. OMI tipico del comune; 4. prezzo della prima asta.
    // L'altra fonte, se c'è, serve da controllo.
    var prim = null, sec = null;
    if (fOmi && omi.zonaOk) { prim = fOmi; sec = fPer; }
    else if (stima > 0) { prim = fPer; sec = fOmi; }
    else if (fOmi) { prim = fOmi; sec = fPer; }
    else prim = fPer;
    if (!prim) return null;
    var scelto = prim, aff = prim.aff;
    if (sec) {
      var r = sec.v / prim.v;
      // due fonti indipendenti concordano se il valore più alto supera il più basso al massimo del 35%, nei due sensi:
      // prima un OMI fino al 54% sopra il perito contava come "concorde" e il valore scelto era l'OMI (caso reale
      // pvp-4623595, box a Lerici: prima asta 33.000 €, OMI 49.500 €, sconto gonfiato al 42%)
      if (r >= 1 / CONCORDANZA && r <= CONCORDANZA) { if (prim.fonte === 'omi') aff = 'alta'; }
      else {
        // non concordano: per prudenza si usa il valore più basso (lo sconto non si gonfia mai)
        var forte = r < 0.5 || r > 1.6, fo = prim.fonte.indexOf('omi') === 0 ? prim : sec, fp = fo === prim ? sec : prim;
        scelto = sec.v < prim.v ? sec : prim;
        aff = forte ? 'bassa' : scelto.aff;
        controlli.push('Il valore OMI (' + eu(fo.v) + ') e ' + NOME_PERITO[fp.fonte] + ' (' + eu(fp.v) + ') sono ' + (forte ? 'molto ' : '') +
          'diversi: uso il più basso, per prudenza. Verifica nella perizia stato dell\'immobile, superficie e lotti compresi.');
      }
    }
    var fonte = scelto.fonte, centrale = scelto.v, min = scelto.min != null ? scelto.min : null, max = scelto.max != null ? scelto.max : null;
    // OMI molto sopra il prezzo base senza nessun riferimento del perito che lo confermi: dato da verificare
    if (!perito && fonte.indexOf('omi') === 0 && base > 0 && centrale > base * 3) {
      aff = 'bassa';
      controlli.push('Il valore OMI (' + eu(centrale) + ') è più di 3 volte il prezzo base e non c\'è una stima del perito o il prezzo della prima asta che lo confermi: può riguardare una superficie diversa o un immobile in cattivo stato.');
    }
    if (!fonte) return null;
    var f = FORCHETTA[fonte] || 0;
    if (base > 0 && centrale < base * 0.95) { aff = 'bassa'; controlli.push('Il prezzo base è più alto del valore: dato incoerente, da verificare sull\'avviso.'); }
    if (base > 0 && centrale > base * 8) { aff = 'bassa'; controlli.push('Il valore è più di 8 volte il prezzo base: forse si riferisce a più lotti.'); }
    // Immobile con il prezzo base della prima asta alla metà della stima del perito o meno: di norma alla prima asta il prezzo base
    // è la stima (dati del 18/12/2026: immobili alla prima asta con stima tra 0,24 e 0,27 oppure da 0,61 in su, 27 su 30 tra il 90%
    // e il 100%). Uno scarto così grande ha quasi sempre un motivo scritto nell'avviso o nell'ordinanza, che lo sconto non vede.
    // Caso reale pvp-4663558 (capannone, Lodi): stima 354.000 €, prezzo base 95.000 € fissato dal giudice tenendo conto di circa
    // 290.000 € di bonifica a carico di chi compra; era tra gli "affari" del 17/12 con sconto 70% e punteggio 80. Altri casi: un
    // fallimento del 2015 con la stima di allora e aste precedenti più vecchie dello storico; una quota della metà con la stima
    // dell'intero. Vale anche alle aste successive, confrontando la stima con il prezzo della prima asta: lo stesso capannone a un
    // 2° tentativo (71.250 €) sarebbe risultato "Ottimo affare" (revisione del 18/12/2026). Caso reale al 2° tentativo: pvp-4673781,
    // terreno di una procedura del 2015, stima 1.679.205 €, prima asta 351.307 €, sconto 83%.
    if (scartoPrimaAsta(a)) {
      aff = 'bassa';
      // tentativo e prezzo della prima asta vengono dallo storico del Portale degli ultimi 3 anni (scripts/lib/storico.mjs): il
      // testo dice questo, non "è la prima asta" (revisione del 18/12/2026)
      controlli.push((num(a.tentativo) === 1 ? 'Nello storico del Portale degli ultimi 3 anni non ci sono aste precedenti, ma il prezzo base è' :
        'La prima asta che risulta nello storico del Portale degli ultimi 3 anni aveva un prezzo base di ' + eu(num(a.primoPrezzo)) + ':') +
        ' la metà della stima del perito (' + eu(stima) + ') o meno. Di solito l\'avviso o l\'ordinanza del giudice spiegano perché: per esempio ' +
        'costi di bonifica o di demolizione a carico di chi compra, solo una quota della proprietà (per esempio la metà), oppure una ' +
        'procedura vecchia, con aste prima di quelle dello storico. Leggili prima di fidarti dello sconto.');
    }
    if (incoerenti === 'minima') {
      controlli.push('L\'offerta minima indicata nella fonte (' + eu(num(a.offertaMinima)) + ') è più di 5 volte il prezzo base: è quasi certamente ' +
        'l\'offerta minima a essere sbagliata (di solito manca la virgola dei centesimi). Costo e sconto sono calcolati sul prezzo base; verifica l\'offerta minima nell\'avviso.');
    }
    if (!(Math.round(centrale) >= 1)) return null;   // prezzo base di pochi centesimi: nessun valore sensato (mai "valore 0 €")
    // il solo motivo dell'affidabilità bassa è la fonte indiretta (prezzo della prima asta): la zona può confermarlo
    var confermabile = (fonte === 'primo-prezzo' || fonte === 'prima-asta') && aff === 'bassa' && !controlli.length, conferma = null;
    var zona = null;
    if (a.categoria === 'immobile') {
      var mq = num(a.superficieMq);
      if (!(mq > 0)) { aff = abbassa(aff); controlli.push('Metri quadri non indicati: impossibile confrontare il valore con la zona.'); }
      else if (residenziale(a)) {
        zona = zonaDi(a, zone);
        if (zona) {
          var r = (centrale / mq) / zona.mediana;
          zona.rapporto = Math.round(r * 100) / 100;
          if (r < 0.4 || r > 2.5) {
            aff = 'bassa';
            controlli.push('Il valore al metro quadro (' + Math.round(centrale / mq) + ' €/mq) è fuori scala rispetto alle perizie della zona (mediana ' + zona.mediana + ' €/mq su ' + zona.n + ').');
          } else if (fonte === 'perizia' && aff === 'media' && !omi && zona.livello === 'comune' && zona.n >= 10 && Math.abs(r - 1) < 0.35) aff = 'alta';
          // prezzo della prima asta in linea con la zona: affidabilità media. Il rischio è solo un valore troppo alto (sconto
          // gonfiato), quindi il limite che conta è quello sopra: +30% sulla mediana del comune, +15% su quella della provincia
          else if (confermabile && zonaSolida(zona) && Array.isArray(a.rischi) && alMetro(a) != null && r <= (zona.livello === 'comune' ? 1.3 : 1.15)) {
            aff = 'media'; conferma = zona.livello; zona.conferma = true;
          }
        }
      }
    }
    // beni mobili (merci, mobili, attrezzature): nessuna seconda fonte conferma il perito, che da solo non basta per
    // un "Ottimo affare" (casi reali pvp-4595365 "Merci in giacenza" e pvp-4594979 "Mobili da ufficio", Nuoro)
    if (a.categoria === 'beni' && NOME_PERITO[fonte]) {
      aff = 'bassa';
      controlli.push('Bene mobile: il valore viene solo ' + { perizia: 'dalla stima del perito', 'primo-prezzo': 'dal prezzo della prima asta', 'prima-asta': 'dal prezzo base della prima asta' }[fonte] +
        ', senza una seconda fonte che lo confermi, e rivendendo merci, arredi o attrezzature ' +
        'si ricava spesso molto meno. Per prudenza il punteggio resta al massimo ' + TETTO_INCERTO + ' ("Da valutare").');
    }
    // Veicoli con almeno 3 aste andate deserte: il mercato non ha confermato la stima dell'avviso, che per i veicoli non sempre
    // è una perizia (per esempio una ricerca su un sito di annunci) e invecchia in fretta. Dopo 3 ribassi del 25% il prezzo è
    // circa il 42% del primo. Dati locali del 20/12/2026: dei 49 veicoli con la sola stima ad affidabilità media, 48 avevano uno
    // sconto fino al 14%; l'unico con 5 aste deserte era al 77%. Nessun veicolo con la stima aveva 3 o 4 aste deserte, quindi
    // una soglia da 3 a 5 dava lo stesso risultato: 3 è la scelta prudente. Caso reale pvp-4677790 (Olbia): tre veicoli del
    // 1997 e del 2005 in lotti separati, stima di 8.700 € da una ricerca di mercato del 2024, n. 5 tra gli affari pubblicati
    // il 19/12 con punteggio 87.
    var vuote = fonte === 'perizia' ? asteDeserteVeicolo(a) : 0;
    if (vuote) {
      aff = 'bassa';
      controlli.push(vuote + ' aste andate deserte: il mercato non ha confermato la stima indicata nell\'avviso (' + eu(stima) +
        '), che per auto e moto non sempre è una perizia (per esempio una ricerca su un sito di annunci) e invecchia in fretta. Per prudenza il punteggio resta al massimo ' +
        TETTO_INCERTO + ' ("Da valutare").');
    }
    return { conferma: conferma || undefined, centrale: Math.round(centrale), min: Math.round(min != null ? min : centrale * (1 - f)), max: Math.round(max != null ? max : centrale * (1 + f)),
      fonte: fonte, etichetta: conferma ? CONFERMATO[fonte] : etichettaValore(fonte, a.categoria), affidabilita: aff, controlli: controlli, zona: zona };
  }

  /* Tentativo minimo dedotto dai prezzi, come stima dichiarata: quando nell'indice del Portale mancano aste intermedie il
   * tentativo è sottostimato. Se il prezzo base di oggi è esattamente il prezzo della prima asta ridotto k volte del 25% (al
   * centesimo, o all'euro se il prezzo è arrotondato all'euro), prima di questa ci sono state almeno k aste. Solo immobili:
   * nelle esecuzioni il ribasso massimo è di un quarto fino al quarto tentativo deserto (art. 591 c.p.c.). Caso reale
   * pvp-4566904, Sant'Elpidio a Mare: 534.800 € × 0,75⁴ = 169.214,06 €, almeno il 5° tentativo, l'indice ne mostra 3.
   * Dopo il quarto tentativo deserto il ribasso può arrivare alla metà: due quarti (0,5625) possono essere un solo ribasso
   * del 43,75%, quindi oltre il quarto ribasso il tentativo minimo è quello dei ribassi massimi di legge, non k + 1
   * (revisione del 30/10/2026: pvp-4480064, Augusta, 62.850 € × 0,75⁵ = 14.914,61 €, si diceva "almeno il 6°" ma con un
   * ribasso della metà dopo il quarto tentativo può essere il 5°).
   * Con lo storico delle vendite (a.storico della scheda: [data, prezzo, esito] dal più vecchio) conta anche il prezzo dei
   * tentativi precedenti: se un tentativo dello storico era già almeno il M°, questa asta, che viene dopo quello e dopo gli
   * altri D tentativi dello storico, è almeno la (M + D + 1)ª. Le vendite sospese non contano come tentativi. Revisione del
   * 2/11/2026, pvp-4635605 Porto Recanati: 400.000 → 168.750 (× 0,75³: almeno il 4°) → 126.562,50 → oggi 94.921,88, almeno
   * il 6° (dal solo prezzo di oggi almeno il 5°).
   * → { tentativo, ribassi, storico?: { data, prezzo, tentativo, dopo } } se è più alto del tentativo dell'indice, altrimenti
   *   null (nessuna stima); "storico" c'è quando la stima viene da un tentativo precedente (ribassi = i suoi). */
  function daiPrezzi(primo, prezzo) {
    if (!(prezzo > 0) || !(primo > prezzo)) return null;
    for (var k = 1; k <= 10; k++) {
      var atteso = primo * Math.pow(0.75, k);
      if (Math.abs(Math.round(atteso * 100) / 100 - prezzo) <= 0.011 || (prezzo === Math.round(prezzo) && Math.abs(atteso - prezzo) < 1)) {
        // primo tentativo a cui si arriva a questo prezzo con i ribassi massimi: un quarto per volta fino al 4° tentativo,
        // poi fino alla metà
        var n = 1, f = 1, quota = Math.pow(0.75, k) * 1.0001;
        while (f > quota) { n++; f *= n <= 4 ? 0.75 : 0.5; }
        return { tentativo: n, ribassi: k };
      }
      if (atteso < prezzo - 1) return null;
    }
    return null;
  }
  function tentativoMinimo(a) {
    var t = num(a.tentativo), primo = num(a.primoPrezzo), base = num(a.prezzoBase);
    if (a.categoria !== 'immobile' || t < 2 || !(base > 0) || !(primo > base)) return null;
    var out = daiPrezzi(primo, base);
    var prec = Array.isArray(a.storico) ? a.storico.filter(function (s) { return Array.isArray(s) && s[2] !== 'sospesa'; }) : [];
    prec.forEach(function (s, i) {
      var q = daiPrezzi(primo, num(s[1])), dopo = prec.length - 1 - i;
      if (q && q.tentativo + dopo + 1 > (out ? out.tentativo : 0)) {
        out = { tentativo: q.tentativo + dopo + 1, ribassi: q.ribassi, storico: { data: s[0] || null, prezzo: num(s[1]), tentativo: q.tentativo, dopo: dopo } };
      }
    });
    return out && out.tentativo > t ? out : null;
  }

  function inputCosto(a, valoreMercato) {
    if (a.categoria === 'immobile') {
      return { fn: C.costoImmobile, input: { prezzoBase: a.prezzoBase, offerta: a.prezzoBase, valoreMercato: valoreMercato, regime: IPOTESI.regime,
        speseProcedura: IPOTESI.speseProcedura, liberazione: a.stato === 'occupato' ? IPOTESI.liberazioneOccupato : 0 } };
    }
    return { fn: C.costoVeicolo, input: { tipo: a.categoria === 'beni' ? 'beni' : a.categoria, offerta: a.prezzoBase, valoreMercato: valoreMercato, kw: IPOTESI.kw, provincia: a.provincia } };
  }

  /* Valutazione completa. opz: { T (tariffe), zone (da indiceZone) } */
  function valuta(a, opz) {
    var T = opz.T, out = { valore: null, punteggio: null, mancanti: [] };
    if (!(num(a.prezzoBase) > 0)) { out.mancanti.push('prezzo base'); return out; }
    var incoerenti = SENZA_VALORE[importiIncoerenti(a)];
    if (incoerenti) { out.mancanti.push(incoerenti); return out; }
    var v = valore(a, opz.zone);
    if (!v) { out.mancanti.push('valore di mercato (manca la stima del perito)'); return out; }
    out.valore = v;
    var ic = inputCosto(a, v.centrale);
    var c = ic.fn(ic.input, T);
    out.costoTotale = Math.round(c.totale);
    out.sconto = Math.round(c.sconto * 1000) / 1000;
    var icMin = inputCosto(a, v.min);
    out.offertaMax = C.offertaMassima(icMin.fn, icMin.input, T, T.giudizio.scontoObiettivo);

    var parti = {};
    parti.sconto = Math.max(0, Math.min(1, out.sconto / 0.5)) * PESI.sconto;
    var t = num(a.tentativo);
    if (!t) out.mancanti.push('numero del tentativo');
    parti.tentativo = t > 4 ? PUNTI_TENTATIVO_OLTRE : PUNTI_TENTATIVO[t] || 0;
    if (a.categoria === 'immobile') {
      parti.occupazione = a.stato === 'libero' ? PESI.occupazione : a.stato === 'occupato' ? 0 : NEUTRO.occupazione;
      if (a.stato !== 'libero' && a.stato !== 'occupato') out.mancanti.push('stato di occupazione');
    } else parti.occupazione = NEUTRO.nonImmobile;
    if (Array.isArray(a.rischi)) {
      var tolti = 0, visti = {};
      a.rischi.forEach(function (k) { if (visti[k]) return; visti[k] = 1; if (k === 'occupazione' && a.stato === 'occupato') return; tolti += PENALITA[k] || 0; });
      parti.rischi = Math.max(0, PESI.rischi - tolti);
    } else { parti.rischi = NEUTRO.rischi; out.mancanti.push('controllo dei rischi nel testo'); }
    if (num(a.omiAffMin) > 0 && num(a.omiAffMax) >= num(a.omiAffMin) && out.costoTotale > 0) {
      out.affitto = { min: num(a.omiAffMin), max: num(a.omiAffMax) };
      out.rendimento = Math.round(((num(a.omiAffMin) + num(a.omiAffMax)) / 2) * 12 / out.costoTotale * 1000) / 1000;
      parti.zona = out.rendimento >= 0.08 ? 15 : out.rendimento >= 0.06 ? 12 : out.rendimento >= 0.045 ? 9 : out.rendimento >= 0.03 ? 5 : 2;
    } else if (zonaSolida(v.zona) && num(a.superficieMq) > 0 && !parziale(a) && v.zona.rapporto >= 0.4 && v.zona.rapporto <= 2.5) {
      // senza l'affitto: quanto costa in tutto al metro quadro rispetto alla mediana della zona. Con la sola provincia la scala è più
      // stretta, perché i prezzi cambiano molto da un comune all'altro
      v.zona.costoMq = Math.round(out.costoTotale / num(a.superficieMq));
      var q = v.zona.costoMq / v.zona.mediana;
      parti.zona = (v.zona.livello === 'comune' ? [15, 12, 9, 5, 2] : [11, 9, 7, 6, 4])[q <= 0.5 ? 0 : q <= 0.65 ? 1 : q <= 0.8 ? 2 : q <= 1 ? 3 : 4];
    } else { parti.zona = NEUTRO.zona; out.mancanti.push('affitto della zona (quotazione OMI di locazione non disponibile)'); }
    for (var k in parti) parti[k] = Math.round(parti[k] * 10) / 10;
    out.parti = parti;
    out.punteggio = Math.round(parti.sconto + parti.tentativo + parti.occupazione + parti.rischi + parti.zona);
    // con un valore di mercato poco affidabile non si può dire "buon affare": il punteggio resta nella fascia "Da valutare"
    // e senza una seconda fonte non si dice "ottimo affare": resta nella fascia "Buon affare"
    var pieno = out.punteggio;
    if (v.affidabilita === 'bassa') { out.punteggio = riduci(pieno, SOGLIA_INCERTO, TETTO_INCERTO); if (pieno > SOGLIA_INCERTO) out.limitato = true; }
    else if (!confermato(a, v)) out.punteggio = riduci(pieno, SOGLIA_SENZA_CONFERMA, TETTO_SENZA_CONFERMA);
    if (out.punteggio < pieno) out.ridottoDa = pieno;
    out.completo = v.affidabilita !== 'bassa' && Array.isArray(a.rischi) && !!t;
    return out;
  }

  // Campi corti da salvare in data/aste.js
  function compatto(r) {
    if (!r || !r.valore) return {};
    var o = { valore: r.valore.centrale, valoreMin: r.valore.min, valoreMax: r.valore.max, fonteValore: r.valore.fonte, affidabilita: r.valore.affidabilita,
      costoTotale: r.costoTotale, sconto: r.sconto, offertaMax: r.offertaMax, punteggio: r.punteggio, punteggioCompleto: r.completo };
    if (r.rendimento != null) o.rendimento = r.rendimento;
    return o;
  }

  function fascia(p) {
    if (p == null) return { chiave: 'nd', etichetta: 'Senza punteggio' };
    if (p >= 75) return { chiave: 'ottimo', etichetta: 'Ottimo affare' };
    if (p >= 55) return { chiave: 'buono', etichetta: 'Buon affare' };
    if (p >= 35) return { chiave: 'medio', etichetta: 'Da valutare' };
    return { chiave: 'basso', etichetta: 'Poco interessante' };
  }

  var Punteggio = { PESI: PESI, PENALITA: PENALITA, IPOTESI: IPOTESI, TETTO_INCERTO: TETTO_INCERTO, TETTO_SENZA_CONFERMA: TETTO_SENZA_CONFERMA, indiceZone: indiceZone, valore: valore, valuta: valuta, compatto: compatto, fascia: fascia,
    tentativoMinimo: tentativoMinimo, importiIncoerenti: importiIncoerenti, scartoPrimaAsta: scartoPrimaAsta, asteDeserteVeicolo: asteDeserteVeicolo, etichettaValore: etichettaValore, SENZA_VALORE: SENZA_VALORE };
  if (NODE) module.exports = Punteggio;
  else root.Punteggio = Punteggio;
})(typeof window !== 'undefined' ? window : globalThis);
