/* Consulente d'asta di Radar Aste Italia: risponde a domande scritte in italiano con regole fisse.
 * Nessuna AI e nessuna rete: usa solo le aste raccolte e i moduli del sito (Calcoli, Mutuo, Punteggio,
 * tariffe di config/tariffe.js). Ogni numero viene da un dato o da un calcolo e ha la sua fonte;
 * se un dato manca, la risposta lo dice.
 *
 *   Consulente.capisci(testo, ctx?, memoria?) → { intento, parametri }
 *   Consulente.rispondi(testo, ctx, memoria?) → { intento, parametri, blocchi, memoria }
 *     ctx = { aste, T, oggi: 'AAAA-MM-GG', affari (window.AFFARI o null),
 *             raccolta? (window.ASTE_RACCOLTE: data dei dati e semestre OMI) }
 *     memoria = il campo "memoria" della risposta precedente (per "e solo liberi?", "e se fosse prima casa?")
 *   Blocchi (solo testo semplice: la pagina fa l'escape):
 *     { tipo: 'testo', testo }
 *     { tipo: 'aste', titolo, totale, ids, filtri (formato della pagina Aste), nota, link? }
 *     { tipo: 'conti', titolo, righe: [[etichetta, importo]], totale: [etichetta, importo], affidabilita, perche, ipotesi }
 *         importo: numero in euro, oppure testo già scritto (es. '7,2%')
 *     { tipo: 'avviso', testo }
 *     { tipo: 'suggerimenti', voci }
 *     { tipo: 'fonti', voci: [{ nome, url?, data? }] }   sempre l'ultimo blocco se la risposta contiene numeri
 *   Consulente.ESEMPI (domande d'esempio), Consulente.GUIDA (guida all'asta passo passo, usata anche da guida.html) */
(function (root) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports;
  var FILE = { Calcoli: './calcoli.js', Mutuo: './mutuo.js', Punteggio: './punteggio.js', GEO: '../data/geo.js', Estrai: './estrai.js', Formato: './formato.js', Filtri: './filtri.js' };
  var moduli = {};
  // nel browser i moduli si leggono al momento dell'uso (gli script possono arrivare dopo questo)
  function modulo(nome) {
    if (moduli[nome]) return moduli[nome];
    var m = null;
    if (NODE) { try { m = require(FILE[nome]); } catch (e) { m = null; } if (m) moduli[nome] = m; }
    else m = root[nome] || null;
    return m;
  }

  /* ---------- Testo ---------- */

  var ACCENTI = { 'à': 'a', 'á': 'a', 'â': 'a', 'ä': 'a', 'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e', 'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i',
    'ò': 'o', 'ó': 'o', 'ô': 'o', 'ö': 'o', 'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u', 'ç': 'c', 'ñ': 'n' };
  function norm(t) {
    var s = String(t == null ? '' : t).toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
    else s = s.replace(/[àáâäèéêëìíîïòóôöùúûüçñ]/g, function (c) { return ACCENTI[c]; });
    return s.replace(/[’‘`´]/g, '\'');
  }
  // solo lettere e cifre, separate da uno spazio (per luoghi e parole chiave)
  function piatto(t) { return norm(t).replace(/[^a-z0-9]+/g, ' ').replace(/^ | $/g, ''); }
  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }
  function tondo2(n) { return Math.round(n * 100) / 100; }
  function copia(o) { var c = {}; if (o) for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) c[k] = o[k]; return c; }
  function unici(l) { return l.filter(function (x, i) { return x != null && x !== '' && l.indexOf(x) === i; }); }

  function migliaia(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function eur(n) {
    n = Number(n);
    if (!isFinite(n)) return 'n.d.';
    var neg = n < 0, a = Math.abs(n), s;
    if (a < 100 && Math.round(a * 100) % 100 !== 0) { var c = Math.round(a * 100); s = String(Math.floor(c / 100)) + ',' + ('0' + (c % 100)).slice(-2); }
    else s = migliaia(String(Math.round(a)));
    return (neg ? '-' : '') + s + ' €';
  }
  function pct(f) { return String(Math.round(f * 1000) / 10).replace('.', ',') + '%'; }
  function dataIt(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso); }
  function due(n) { return (n < 10 ? '0' : '') + n; }
  function piu(data, giorni) { var d = new Date(data + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + giorni); return d.toISOString().slice(0, 10); }
  function fineMese(anno, mese) { return new Date(Date.UTC(anno, mese, 0, 12)).toISOString().slice(0, 10); }   // mese 1-12
  function piuMesi(data, mesi) { var d = new Date(data + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + mesi); return d.toISOString().slice(0, 10); }
  function giorniTra(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000); }
  function oggiLocale() { var d = new Date(); return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate()); }
  function maiuscola(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* ---------- Fonti ---------- */

  var URL_PVP = 'https://pvp.giustizia.it/pvp/';
  var URL_OMI = 'https://www.agenziaentrate.gov.it/portale/web/guest/schede/fabbricatiterreni/omi/banche-dati/quotazioni-immobiliari';
  function cpc(art) { return 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443~art' + art; }
  var F = {
    pvpFaq: { nome: 'Portale delle Vendite Pubbliche – Domande frequenti (Ministero della Giustizia)', url: 'https://pvp.giustizia.it/pvp/it/faq.page' },
    manualeOfferta: { nome: 'Ministero della Giustizia – Manuale utente per l\'invio dell\'offerta telematica (Portale dei Servizi Telematici)', url: 'https://pst.giustizia.it/PST/it/paginadettaglio.page?contentId=ACC567' },
    manualeVisita: { nome: 'Ministero della Giustizia – Manuale utente per la richiesta di visita dell\'immobile', url: 'https://pst.giustizia.it/PST/it/paginadettaglio.page?contentId=ACC565' },
    pagamenti: { nome: 'Ministero della Giustizia – Pagamenti telematici (bollo digitale) sul Portale dei Servizi Telematici', url: 'https://pst.giustizia.it/PST/it/paginadettaglio.page?contentId=ACC569' },
    dm32: { nome: 'D.M. Giustizia 26 febbraio 2015, n. 32 – regole tecniche delle vendite telematiche (Normattiva)', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:ministero.giustizia:decreto:2015-02-26;32' },
    cc2923: { nome: 'Codice civile, art. 2923 – locazioni e pignoramento (Normattiva)', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262~art2923' },
    cc2922: { nome: 'Codice civile, art. 2922 – nella vendita forzata non c\'è garanzia per i vizi (Normattiva)', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262~art2922' },
    dpr380: { nome: 'D.P.R. 6 giugno 2001, n. 380 (Testo unico dell\'edilizia), art. 46, comma 5 – sanatoria per chi compra da una procedura (Normattiva)', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:2001-06-06;380~art46' },
    cci: { nome: 'D.Lgs. 12 gennaio 2019, n. 14 – Codice della crisi d\'impresa e dell\'insolvenza (liquidazione giudiziale) (Normattiva)', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2019-01-12;14' },
    att63: { nome: 'Disposizioni di attuazione del codice civile, art. 63 (condominio)', url: 'https://www.brocardi.it/disposizioni-per-attuazione-del-codice-civile/capo-i/sezione-iii/art63.html' },
    aeImposte: { nome: 'Agenzia delle Entrate – "L\'acquisto di una casa: le imposte"', url: 'https://www.agenziaentrate.gov.it/portale/acquisto-di-una-casa-le-imposte' }
  };
  function fCpc(art, tema) { return { nome: 'Codice di procedura civile, art. ' + art.replace('bis', '-bis') + (tema ? ' – ' + tema : '') + ' (Normattiva)', url: cpc(art) }; }
  function fTariffa(x, nome) { return x ? { nome: nome || x.fonte, url: x.url, data: x.verificato } : null; }

  /* ---------- Guida all'asta: poche voci, solo cose certe; vale sempre l'avviso di vendita ---------- */

  var GUIDA = [
    { id: 'documenti', fase: 'Prima dell\'asta', titolo: 'Avviso, perizia e ordinanza',
      domande: ['Cosa devo leggere prima di partecipare?', 'avviso di vendita', 'perizia', 'ordinanza di vendita', 'documenti dell asta', 'cosa leggere'],
      testo: 'Ogni vendita giudiziaria è pubblicata sul Portale delle Vendite Pubbliche del Ministero della Giustizia (art. 490 c.p.c.) con l\'avviso di vendita e, di solito, l\'ordinanza del giudice e la perizia di stima. ' +
        'L\'avviso indica prezzo base, offerta minima, cauzione, rilancio minimo, termine e modalità per le offerte. ' +
        'La perizia descrive lo stato dell\'immobile, eventuali abusi edilizi, chi lo occupa, vincoli e spese condominiali: leggila tutta prima di offrire.',
      fonti: [fCpc('490', 'pubblicità sul Portale delle Vendite Pubbliche'), { nome: 'Portale delle Vendite Pubbliche (Ministero della Giustizia)', url: URL_PVP }] },
    { id: 'visita', fase: 'Prima dell\'asta', titolo: 'Visitare l\'immobile',
      domande: ['Posso visitare l\'immobile?', 'visita', 'visitare', 'vedere l immobile', 'vedere la casa', 'prenotare la visita', 'sopralluogo'],
      testo: 'Puoi chiedere di vedere l\'immobile gratis con il pulsante di prenotazione della visita nella scheda dell\'asta sul Portale delle Vendite Pubbliche. ' +
        'La richiesta arriva al custode giudiziario (o a chi la procedura ha incaricato delle visite), che ti contatta. ' +
        'La legge prevede che gli interessati possano esaminare il bene entro 15 giorni dalla richiesta fatta tramite il portale (art. 560 c.p.c.).',
      fonti: [fCpc('560', 'custodia e visita dei beni'), F.manualeVisita, F.pvpFaq] },
    { id: 'chi-puo', fase: 'Prima dell\'asta', titolo: 'Chi può partecipare',
      domande: ['Chi può partecipare a un\'asta?', 'chi puo partecipare', 'chi puo comprare', 'chi puo offrire', 'tramite avvocato', 'persona da nominare', 'debitore',
        // niente "avvocato" da sola: pareggiava con "delegato" e vinceva lei, così "chi è l'avvocato delegato?" rispondeva
        // "Chi può partecipare" invece di "Delegato e custode", e anche "chi paga l'avvocato?" (revisione del 2/12/2026)
        'serve un avvocato', 'serve l avvocato', 'ci vuole un avvocato', 'devo avere un avvocato', 'senza avvocato', 'senza l avvocato',
        'bisogno di un avvocato', 'bisogno dell avvocato', 'necessario un avvocato', 'necessario l avvocato', 'obbligatorio l avvocato', 'obbligatorio un avvocato'],
      testo: 'Può offrire chiunque, tranne il debitore (art. 571 c.p.c.). ' +
        'Puoi offrire di persona oppure tramite un avvocato, che può anche fare l\'offerta per persona da nominare (art. 579 c.p.c.). ' +
        'Se volete comprare in più persone, l\'offerta deve indicarle tutte: le modalità sono nell\'avviso di vendita.',
      fonti: [fCpc('571', 'offerte d\'acquisto'), fCpc('579', 'persone ammesse a offrire')] },
    { id: 'costi', fase: 'Prima dell\'asta', titolo: 'Imposte e spese oltre al prezzo',
      domande: ['Quali tasse si pagano all\'asta?', 'quali tasse', 'quali imposte', 'agevolazioni prima casa all asta', 'prezzo valore', 'spese oltre al prezzo'],
      testo: 'Oltre al prezzo paghi le imposte di trasferimento: di solito registro, ipotecaria e catastale come in un acquisto da privato, oppure l\'IVA se vende un\'impresa; le agevolazioni prima casa valgono anche all\'asta se hai i requisiti. ' +
        'Se compri un\'abitazione come persona fisica puoi chiedere che le imposte si calcolino sul valore catastale (prezzo-valore), prima della registrazione del decreto di trasferimento. ' +
        'Si aggiungono le spese per trasferimento e cancellazioni (chi le paga lo dice l\'avviso) e gli eventuali arretrati condominiali. Per un conto preciso chiedimi per esempio "quanto costa in totale un\'asta da 100.000 € prima casa".',
      fonti: [F.aeImposte, { nome: 'Agenzia delle Entrate – Guida "L\'acquisto della casa: le imposte e le agevolazioni fiscali"', url: 'https://www.agenziaentrate.gov.it/portale/documents/d/guest/guida_acquisto_casa_le_imposte_e_le_agevolazioni' }] },
    { id: 'condominio', fase: 'Prima dell\'asta', titolo: 'Spese condominiali arretrate',
      domande: ['Devo pagare le spese condominiali arretrate?', 'spese condominiali', 'condominio arretrato', 'arretrati del condominio', 'debiti condominiali'],
      testo: 'Chi compra risponde, insieme al vecchio proprietario, dei contributi condominiali dell\'anno in corso e di quello precedente (art. 63 disp. att. c.c.). ' +
        'Chiedi all\'amministratore o al custode l\'importo degli arretrati prima di offrire e mettilo nel conto dei costi.',
      fonti: [F.att63] },
    { id: 'mutuo', fase: 'Prima dell\'asta', titolo: 'Comprare con un mutuo',
      domande: ['Posso comprare all\'asta con un mutuo?', 'mutuo per l asta', 'mutuo all asta', 'comprare con il mutuo', 'finanziamento per l asta', 'banca per l asta'],
      testo: 'Si può pagare il saldo con un mutuo: la banca versa la somma direttamente alla procedura e l\'ipoteca viene iscritta insieme alla trascrizione del decreto di trasferimento (art. 585 c.p.c.). ' +
        'Il termine per il saldo è breve (lo fissa l\'avviso, di solito 120 giorni dall\'aggiudicazione), quindi chiedi alla banca la valutazione del mutuo prima di fare l\'offerta.',
      fonti: [fCpc('585', 'versamento del prezzo, anche con mutuo'), fCpc('569', 'termine per il versamento del prezzo')] },
    { id: 'offerta', fase: 'L\'offerta', titolo: 'Come si presenta l\'offerta',
      domande: ['Come si presenta l\'offerta?', 'come si partecipa', 'come partecipare', 'come si fa un offerta', 'come faccio un offerta', 'offerta telematica', 'come funziona un asta', 'come funziona l asta', 'busta chiusa', 'gestore della vendita',
        'partecipare', 'partecipo', 'come faccio a partecipare', 'voglio partecipare', 'partecipare a un asta', 'partecipare all asta', 'come si compra all asta', 'come comprare all asta', 'come faccio a comprare', 'come si fa a comprare', 'fare un offerta', 'fare l offerta'],
      testo: 'Di solito l\'offerta si presenta online: dalla scheda dell\'asta sul Portale delle Vendite Pubbliche si passa al sito del gestore della vendita telematica e da lì al modulo di offerta del Ministero della Giustizia. ' +
        'Il modulo prepara il file dell\'offerta, che va inviato via PEC come spiega il manuale del Ministero, entro il termine indicato nell\'avviso. ' +
        'Alcune vendite ammettono anche l\'offerta cartacea in busta chiusa presso il delegato: quali modalità valgono lo dice l\'avviso di vendita.',
      fonti: [F.pvpFaq, F.manualeOfferta, F.dm32, fCpc('569', 'modalità telematiche della vendita')] },
    { id: 'requisiti', fase: 'L\'offerta', titolo: 'PEC, firma digitale e bollo',
      domande: ['Cosa serve per l\'offerta telematica?', 'firma digitale', 'pec', 'posta certificata', 'marca da bollo', 'bollo digitale', 'cosa serve per offrire'],
      testo: 'Per l\'offerta telematica servono una casella PEC e, di solito, la firma digitale: le regole tecniche prevedono anche l\'invio da una apposita "PEC per la vendita telematica" senza firma (D.M. 32/2015). ' +
        'Con l\'offerta si paga online il bollo digitale di 16 € sul Portale dei Servizi Telematici del Ministero della Giustizia, salvo esenzioni, e si versa la cauzione con bonifico. ' +
        'Tieni pronti un documento d\'identità e il codice fiscale degli offerenti da allegare.',
      fonti: [F.dm32, F.manualeOfferta, F.pagamenti] },
    { id: 'cauzione', fase: 'L\'offerta', titolo: 'La cauzione',
      domande: ['Come funziona la cauzione?', 'cauzione', 'deposito cauzionale', 'quanto devo versare', 'bonifico della cauzione'],
      testo: 'Con l\'offerta versi una cauzione non inferiore al 10% del prezzo che offri (art. 571 c.p.c.): importo esatto e conto per il bonifico sono nell\'avviso. ' +
        'Di solito il bonifico deve risultare accreditato entro il termine per le offerte: verifica l\'avviso e fallo con qualche giorno di anticipo. ' +
        'Se non vinci la cauzione ti viene restituita; se vinci vale come acconto sul prezzo; se poi non paghi il saldo la perdi (art. 587 c.p.c.).',
      fonti: [fCpc('571', 'cauzione non inferiore a un decimo'), fCpc('587', 'decadenza dell\'aggiudicatario')] },
    { id: 'offerta-minima', fase: 'L\'offerta', titolo: 'Prezzo base e offerta minima',
      domande: ['Quanto posso offrire meno del prezzo base?', 'offerta minima', 'prezzo base', 'meno del prezzo base', 'sotto il prezzo base', 'ribasso del 25'],
      testo: 'L\'offerta è valida anche sotto il prezzo base, purché non oltre un quarto in meno: l\'offerta minima è il 75% del prezzo base (art. 571 c.p.c.). ' +
        'Se c\'è una sola offerta pari o superiore al prezzo base viene accolta; se è tra l\'offerta minima e il prezzo base il giudice o il delegato possono non aggiudicare se ritengono probabile un prezzo migliore con una nuova vendita o se ci sono istanze di assegnazione (art. 572 c.p.c.).',
      fonti: [fCpc('571', 'offerta minima'), fCpc('572', 'deliberazione sull\'offerta')] },
    { id: 'irrevocabile', fase: 'L\'offerta', titolo: 'L\'offerta non si può ritirare',
      domande: ['Posso ritirare l\'offerta?', 'ritirare l offerta', 'irrevocabile', 'cambiare idea', 'annullare l offerta'],
      testo: 'Una volta presentata, l\'offerta è irrevocabile (art. 571 c.p.c.), salvo i casi previsti dalla legge, per esempio se non è stata accolta entro 120 giorni dalla presentazione. ' +
        'Se la tua è l\'unica offerta valida, di solito l\'immobile ti viene aggiudicato anche se il giorno dell\'asta non sei collegato o presente: verifica l\'avviso di vendita.',
      fonti: [fCpc('571', 'irrevocabilità dell\'offerta'), fCpc('572', 'unica offerta')] },
    { id: 'gara', fase: 'La gara', titolo: 'La gara tra più offerenti',
      domande: ['Cosa succede se ci sono più offerte?', 'gara', 'piu offerte', 'piu offerenti', 'rilancio', 'rilanci', 'asincrona', 'sincrona', 'altri offerenti', 'altre offerte'],
      testo: 'Se ci sono più offerte valide, il giudice o il delegato apre una gara tra gli offerenti sull\'offerta più alta (art. 573 c.p.c.); ogni rilancio deve essere almeno pari al rilancio minimo indicato nell\'avviso. ' +
        'Nelle vendite telematiche la gara può essere sincrona (tutti collegati nello stesso momento), asincrona (rilanci online in un periodo stabilito) o mista (D.M. 32/2015). ' +
        'Se nessuno rilancia vince la migliore offerta, valutando prezzo, cauzione e tempi di pagamento (art. 573 c.p.c.).',
      fonti: [fCpc('573', 'gara tra gli offerenti'), F.dm32] },
    { id: 'saldo', fase: 'Dopo l\'aggiudicazione', titolo: 'Il saldo del prezzo',
      domande: ['Entro quando devo pagare il saldo?', 'saldo', 'saldo prezzo', 'pagare il resto', 'dopo l aggiudicazione', 'ho vinto l asta', 'se vinco', 'aggiudicazione', 'fondo spese'],
      testo: 'Se vinci devi versare il resto del prezzo, tolta la cauzione, entro il termine fissato nell\'avviso: di solito 120 giorni dall\'aggiudicazione (artt. 569 e 585 c.p.c.). ' +
        'Insieme al saldo il delegato chiede di solito un fondo per le imposte e le spese di trasferimento. ' +
        'Se non paghi in tempo il giudice dichiara la decadenza e perdi la cauzione (art. 587 c.p.c.).',
      fonti: [fCpc('569', 'termine per il versamento'), fCpc('585', 'versamento del prezzo'), fCpc('587', 'decadenza dell\'aggiudicatario')] },
    { id: 'decreto', fase: 'Saldo e decreto', titolo: 'Il decreto di trasferimento',
      domande: ['Quando divento proprietario?', 'decreto di trasferimento', 'quando divento proprietario', 'ipoteche', 'ipoteca', 'pignoramento', 'cancellazione', 'trascrizione'],
      testo: 'Diventi proprietario con il decreto di trasferimento che il giudice emette dopo il saldo, non con l\'aggiudicazione (art. 586 c.p.c.). ' +
        'Il decreto ordina la cancellazione delle ipoteche e dei pignoramenti; non cancella invece servitù, vincoli e gli altri pesi che la perizia indica come non cancellabili. ' +
        'Registrazione, trascrizione e cancellazioni le cura di solito il delegato (art. 591-bis c.p.c.): chi paga le spese di cancellazione lo dice l\'avviso.',
      fonti: [fCpc('586', 'decreto di trasferimento'), fCpc('591bis', 'compiti del delegato')] },
    { id: 'liberazione', fase: 'Liberazione', titolo: 'Se l\'immobile è occupato',
      domande: ['Chi libera l\'immobile se è occupato?', 'liberazione', 'liberare l immobile', 'occupato', 'e occupata', 'se e occupata', 'ci abita qualcuno', 'ci vive qualcuno', 'mandare via', 'occupante', 'inquilino', 'sfratto', 'custode',
        // "liberazione dell immobile" più lunga di "serve un avvocato": "serve un avvocato per la liberazione dell'immobile?" resta qui (revisione del 2/12/2026)
        'liberano', 'liberare la casa', 'restare in casa', 'puo ancora vivere', 'tempi di liberazione', 'liberazione dell immobile'],
      testo: 'Se l\'immobile è occupato dal debitore o da chi non ha un titolo valido, la liberazione la cura il custode giudiziario su ordine del giudice (art. 560 c.p.c.), senza che tu debba avviare una causa: chiedi al custode tempi e modalità. ' +
        'Un contratto d\'affitto con data certa anteriore al pignoramento è invece opponibile: l\'inquilino può restare fino alla scadenza e il canone spetta a te (art. 2923 c.c.). ' +
        'Leggi in perizia e nell\'avviso chi occupa l\'immobile e a che titolo.',
      fonti: [fCpc('560', 'liberazione dell\'immobile'), F.cc2923] }
  ];
  var AVVISO_GUIDA = 'Le regole della singola vendita sono nell\'avviso di vendita e nell\'ordinanza del giudice: se qualcosa è diverso da quanto scritto qui, vale l\'avviso.';

  /* Domande generali sulle aste (solo nel consulente, non nella pagina Guida): stesse regole della GUIDA, solo cose
   * certe con la norma accanto. "testo" può essere una funzione (ctx) per i numeri che vengono dal codice del sito. */
  var SAPERE = [
    { id: 'cosa-e', titolo: 'Cos\'è un\'asta giudiziaria',
      domande: ['Cos\'è un\'asta giudiziaria?', 'cos e un asta', 'cosa e un asta', 'che cos e un asta', 'cos e l asta', 'asta giudiziaria', 'aste giudiziarie', 'vendita giudiziaria', 'vendite giudiziarie',
        'cosa sono le aste', 'come funzionano le aste', 'vendita forzata', 'esecuzione immobiliare', 'perche si vendono all asta', 'cos e il pvp', 'cosa e il pvp',
        'da dove prendete', 'da dove vengono le aste'],
      testo: 'È la vendita di un bene in una procedura del tribunale: di solito un immobile pignorato a chi non ha pagato un debito (espropriazione immobiliare, artt. 555 e seguenti c.p.c.) oppure un bene di un\'impresa in liquidazione giudiziale, il vecchio fallimento, dove le vendite le cura il curatore (Codice della crisi d\'impresa e dell\'insolvenza). ' +
        'Nelle esecuzioni immobiliari le operazioni di vendita le cura quasi sempre un professionista delegato dal giudice: un notaio, un avvocato o un commercialista (art. 591-bis c.p.c.). ' +
        'Le vendite sono pubblicate sul Portale delle Vendite Pubbliche del Ministero della Giustizia con l\'avviso di vendita e, di solito, ordinanza e perizia (art. 490 c.p.c.): da lì Radar Aste raccoglie le aste ogni giorno. ' +
        'Nelle esecuzioni chi vince diventa proprietario con il decreto di trasferimento del giudice, dopo aver pagato il saldo (art. 586 c.p.c.).',
      fonti: [fCpc('555', 'pignoramento immobiliare'), fCpc('591bis', 'delega delle operazioni di vendita'), fCpc('490', 'pubblicità sul Portale delle Vendite Pubbliche'), fCpc('586', 'decreto di trasferimento'), F.cci] },
    { id: 'conviene', titolo: 'Conviene comprare all\'asta?',
      domande: ['Conviene comprare all\'asta?', 'conviene comprare all asta', 'conviene comprare casa all asta', 'conviene l asta', 'conviene un asta', 'conviene partecipare', 'conviene comprare', 'vale la pena', 'e conveniente comprare all asta',
        'pro e contro', 'vantaggi e svantaggi', 'perche comprare all asta', 'meglio l asta', 'conviene', 'meta prezzo', 'si risparmia', 'quanto si risparmia'],
      testo: 'Può convenire, ma non sempre. Dopo ogni asta andata deserta il giudice può abbassare il prezzo base (art. 591 c.p.c.) e l\'offerta può partire dal 75% del prezzo base (art. 571 c.p.c.). ' +
        'In cambio compri il bene com\'è: nella vendita forzata non c\'è la garanzia per i vizi (art. 2922 c.c.), l\'immobile può essere occupato o avere abusi edilizi e spese condominiali arretrate, e il saldo va pagato in tempi brevi. ' +
        'Per questo il sito, quando i dati lo permettono, stima per ogni asta valore di mercato, costo totale con imposte e spese e sconto reale, con l\'affidabilità della stima, e cerca i rischi nel testo dell\'avviso. ' +
        'Conviene quando lo sconto reale resta alto anche dopo aver messo in conto costi e rischi: chiedimi di spiegarti un\'asta o gli affari di oggi.',
      fonti: [fCpc('591', 'nuova vendita a prezzo ribassato'), fCpc('571', 'offerta minima'), F.cc2922] },
    { id: 'rischi', titolo: 'I rischi da controllare',
      domande: ['Quali sono i rischi di un\'asta?', 'rischi dell asta', 'rischi delle aste', 'rischi di comprare all asta', 'rischi di un asta', 'quali rischi', 'cosa puo andare storto', 'fregature', 'fregatura',
        'quali sono i rischi', 'che rischi', 'rischi di comprare', 'rischi ci sono', 'abusi', 'abusi edilizi', 'abuso edilizio', 'difformita',
        'a cosa stare attento', 'a cosa devo stare attento', 'a cosa fare attenzione', 'cosa controllare', 'cosa devo controllare', 'pericoli'],
      testo: 'I rischi principali, da controllare nella perizia prima di offrire: ' +
        '1) occupazione: se ci abita il debitore la liberazione la cura il custode, ma un inquilino con un contratto che ha data certa anteriore al pignoramento di norma può restare fino alla scadenza (art. 560 c.p.c., art. 2923 c.c.); ' +
        '2) abusi edilizi: se l\'abuso è sanabile, chi compra da una procedura può chiedere il permesso in sanatoria entro 120 giorni dalla notifica del decreto di trasferimento (art. 46, comma 5, D.P.R. 380/2001), altrimenti resta un problema suo; ' +
        '3) spese condominiali: chi compra risponde anche degli arretrati dell\'anno in corso e di quello precedente (art. 63 disp. att. c.c.); ' +
        '4) vendita di una sola quota, diritto di superficie, vincoli o servitù; ' +
        '5) stato dell\'immobile: nella vendita forzata non c\'è garanzia per i vizi (art. 2922 c.c.). ' +
        'Il sito cerca questi segnali nel testo dell\'avviso; con il Lettore della perizia ti mostra anche la frase e la pagina della perizia.',
      fonti: [fCpc('560', 'custodia e liberazione'), F.cc2923, F.dpr380, F.att63, F.cc2922] },
    { id: 'deserta', titolo: 'Asta deserta e ribassi',
      domande: ['Cosa succede se l\'asta va deserta?', 'asta deserta', 'aste deserte', 'andata deserta', 'va deserta', 'nessuno offre', 'nessuna offerta', 'ribasso', 'ribassi', 'prossima asta',
        'altro tentativo', 'tentativi di vendita', 'il prezzo scende', 'il prezzo cala', 'perche il prezzo e sceso'],
      testo: 'Se nessuno fa un\'offerta valida l\'asta è deserta e il giudice (o il delegato) fissa una nuova vendita, di solito a un prezzo base più basso: fino a un quarto in meno e, dopo il quarto tentativo andato deserto, fino alla metà (art. 591 c.p.c.). ' +
        'Nella scheda di ogni asta il sito indica, quando lo sa, a quale tentativo è arrivata e di quanto è sceso il prezzo dalla prima asta.',
      fonti: [fCpc('591', 'nuova vendita e ribasso del prezzo base')] },
    { id: 'delegato', titolo: 'Delegato e custode',
      domande: ['Chi sono il delegato e il custode?', 'delegato', 'professionista delegato', 'chi e il delegato', 'cosa fa il delegato', 'custode giudiziario', 'chi e il custode', 'cosa fa il custode',
        'chi devo contattare', 'chi contattare', 'a chi chiedere', 'a chi mi rivolgo'],
      testo: 'Il professionista delegato (notaio, avvocato o commercialista) gestisce la vendita per conto del giudice: cura la pubblicità, riceve ed esamina le offerte, fa la gara e prepara il decreto di trasferimento (art. 591-bis c.p.c.). ' +
        'Il custode giudiziario conserva e amministra l\'immobile pignorato, lo fa visitare a chi lo chiede e ne cura la liberazione (artt. 559 e 560 c.p.c.). ' +
        'Nomi e recapiti sono nell\'avviso di vendita: a loro puoi chiedere chiarimenti prima di offrire.',
      fonti: [fCpc('591bis', 'compiti del delegato'), fCpc('559', 'custode dei beni pignorati'), fCpc('560', 'custodia, visite e liberazione')] },
    { id: 'punteggio', titolo: 'Punteggio, sconto e affidabilità del sito',
      domande: ['Come funziona il punteggio?', 'punteggio', 'cosa e il punteggio', 'cosa significa il punteggio', 'come calcolate il punteggio', 'sconto reale', 'cosa e lo sconto', 'affidabilita',
        'cosa significa affidabilita', 'offerta massima', 'offerta massima consigliata', 'come fate i conti', 'da dove vengono i numeri', 'come calcolate'],
      testo: function (ctx) {
        var P = modulo('Punteggio'), W = P ? P.PESI : null, ob = ctx && ctx.T && ctx.T.giudizio ? ctx.T.giudizio.scontoObiettivo : null;
        return 'Sono stime del sito, fatte con regole fisse sui dati dell\'avviso. Il valore di mercato viene dalla stima del perito, dal prezzo della prima asta o dalle quotazioni OMI dell\'Agenzia delle Entrate; ' +
          'l\'affidabilità dice quanto è solida: alta se due fonti indipendenti concordano (quotazione OMI della zona e stima del perito), media con una sola fonte diretta o con il prezzo della prima asta confermato dai prezzi al metro quadro della zona, bassa con una stima indiretta, con fonti molto diverse o con una sola fonte non confermata. ' +
          'Lo sconto reale confronta il valore di mercato con il costo totale al prezzo base, imposte e spese comprese' +
            (ob != null ? '; l\'offerta massima consigliata è la più alta con cui il costo totale resta almeno il ' + pct(ob) + ' sotto il valore di mercato più prudente. ' : '. ') +
          (W ? 'Il punteggio da 0 a 100 somma fino a ' + W.sconto + ' punti per lo sconto, ' + W.rischi + ' per i rischi trovati nel testo dell\'avviso, ' + W.zona + ' per il prezzo rispetto alla zona (costo al metro quadro o affitto OMI), ' + W.occupazione + ' per lo stato di occupazione e ' + W.tentativo + ' per il numero di tentativi (i punti salgono fino alla terza asta e poi scendono: se nessuno compra, spesso c\'è un motivo); ' +
            'con un valore di mercato poco affidabile resta al massimo ' + P.TETTO_INCERTO + ', e senza una seconda fonte che confermi il valore al massimo ' + P.TETTO_SENZA_CONFERMA + ' (mai «Ottimo affare»). ' : '') +
          'Dalla scheda di ogni asta vedi come è stato calcolato.';
      },
      fonti: [{ nome: 'Metodo di Radar Aste Italia: valore, sconto e punteggio (js/punteggio.js), imposte con fonte e data (pagina Tariffe e tasse)' }] }
  ];

  var ESEMPI = [
    'Appartamenti a Bari sotto 150.000 €, solo liberi',
    'Case con giardino in provincia di Torino sotto 200 mila',
    'Case a meno di 500 € al metro quadro in Toscana',
    'Dove costa meno comprare casa?',
    'Case senza rischi entro 30 km da Torino',
    'Quanto costano in media gli appartamenti a Milano?',
    'Ho 80 mila euro, cosa mi consigli?',
    'Buoni affari in Lombardia entro novembre',
    'Quali sono gli affari di oggi?',
    'Conviene comprare all\'asta?',
    'Quanto costa in totale un\'asta da 100.000 € come prima casa?',
    'Rata per 120.000 € in 25 anni al 3,5%',
    'Quanto posso spendere con 2.000 € di stipendio e 30.000 € di risparmi al 3% in 30 anni?',
    'Affitto 600 € al mese su 100.000 €: che rendimento?',
    'Come funziona la cauzione?'
  ];

  /* ---------- Parole: tipi di immobile, categorie, regole ---------- */

  var CONCETTI = {
    appartamento: { re: /\b(appartament\w*|bilocal\w*|trilocal\w*|quadrilocal\w*|monolocal\w*|attic[oi]|mansard\w*|alloggi\w*)\b/, testo: 'appartament', nomi: ['appartamento', 'appartamenti'] },
    villa: { re: /\b(vill[ae]|villett[ae]|villin[oi])\b/, testo: 'villa', nomi: ['villa', 'ville'], femminile: true },
    casa: { re: /\b(cas[ae]|abitazion[ei]|residenzial[ei])\b/, tipo: /residenzial/i, testo: 'residenziale', nomi: ['casa', 'case'], femminile: true },
    box: { re: /\b(box|garage|autorimess[ae]|post[oi] auto)\b/, testo: 'box', nomi: ['box o garage', 'box e garage'] },
    terreno: { re: /\b(terren[oi]|appezzament[oi])\b/, testo: 'terren', nomi: ['terreno', 'terreni'] },
    negozio: { re: /\b(negoz(?:io|i)|local[ei] commercial[ei]|local[ei] (?:ad |a )?uso commerciale|botteg(?:a|he))\b/, testo: 'negozi', nomi: ['negozio', 'negozi'] },
    capannone: { re: /\bcapannon[ei]\b/, testo: 'capannon', nomi: ['capannone', 'capannoni'] },
    magazzino: { re: /\b(magazzin[oi]|deposit[oi])\b/, testo: 'magazzin', nomi: ['magazzino', 'magazzini'] },
    ufficio: { re: /\buffic(?:io|i)\b/, testo: 'uffic', nomi: ['ufficio', 'uffici'] },
    rustico: { re: /\b(rustic[oi]|casal[ei]|cascin[ae]|masseri[ae]|casolar[ei])\b/, testo: 'rustic', nomi: ['rustico o casale', 'rustici e casali'] },
    commerciale: { re: /\bcommercial[ei]\b/, tipo: /commercial/i, testo: 'commerciale', nomi: ['immobile commerciale', 'immobili commerciali'] },
    industriale: { re: /\bindustrial[ei]\b/, tipo: /industrial/i, testo: 'industriale', nomi: ['immobile industriale', 'immobili industriali'] }
  };
  var ORDINE_CONCETTI = ['appartamento', 'villa', 'box', 'terreno', 'negozio', 'capannone', 'magazzino', 'ufficio', 'rustico', 'commerciale', 'industriale', 'casa'];
  var NON_ABITATIVI = ['box', 'negozio', 'capannone', 'magazzino', 'ufficio', 'commerciale', 'industriale'];
  var CATEGORIE = {
    auto: /\b(auto|automobil[ei]|autovettur[ae]|macchin[ae]|veicol[oi]|furgon[ei]|camion|autocarr[oi]|suv)\b/,
    moto: /\b(moto|motocicl\w*|scooter|motorin[oi]|ciclomotor\w*)\b/,
    beni: /\b(beni mobili|macchinari|attrezzatur\w*|arred\w*|gioiell\w*|orolog\w*|opere d arte|merci|imbarcazion\w*|barc[ah]e?)\b/,
    immobile: /\b(immobil[ei]|immobiliar[ei])\b/
  };
  var NOMI_CATEGORIA = { immobile: 'immobili', auto: 'auto', moto: 'moto', beni: 'beni mobili' };
  var STATI = { libero: 'libero', occupato: 'occupato', nd: 'non indicato' };
  var ETICHETTE_VALORE = {
    perizia: 'Stima del perito indicata nell\'avviso (PVP)',
    'primo-prezzo': 'Prezzo base della prima asta, che di norma coincide con la stima del perito',
    'prima-asta': 'È la prima asta: il prezzo base di norma coincide con la stima del perito',
    omi: 'Quotazioni OMI della zona (Agenzia delle Entrate – OMI) per la superficie indicata',
    'omi-comune': 'Quotazioni OMI usate con cautela (zona non riconosciuta dall\'indirizzo, o dati della zona incerti: vedi la scheda dell\'asta) per la superficie indicata'
  };
  // per auto e moto la «stima» dell'avviso non sempre è di un perito: stessa etichetta di js/punteggio.js (etichettaValore, 20/12/2026)
  function etichettaFonte(chiave, categoria) {
    return chiave === 'perizia' && (categoria === 'auto' || categoria === 'moto') ? 'Stima indicata nell\'avviso (PVP)' : ETICHETTE_VALORE[chiave];
  }
  var RISCHI_RISERVA = { abusi: 'Abusi o difformità edilizie', quota: 'Si vende solo una quota o un diritto parziale', superficie: 'Diritto di superficie',
    condominio: 'Spese condominiali arretrate', vincoli: 'Vincoli, servitù o edilizia convenzionata', degrado: 'Immobile al grezzo, inagibile o degradato',
    occupazione: 'Occupato o locato', agricolo: 'Terreno agricolo o fabbricato rurale', chiavi: 'Veicolo senza chiavi', documenti: 'Veicolo senza documenti',
    marcia: 'Non marciante, incidentato o da rottamare' };
  function etichettaRischio(k) {
    var E = modulo('Estrai');
    var r = E && E.RISCHI ? E.RISCHI.filter(function (x) { return x.chiave === k; })[0] : null;
    return r ? r.etichetta : RISCHI_RISERVA[k] || k;
  }

  /* ---------- Luoghi ---------- */

  // nomi di comuni che sono anche parole comuni: valgono solo con "a", "in", "comune di"... (es. "a Rende", non "quanto rende")
  var PAROLE_COMUNI = ('fondi fonte posta paese opera norma quadri zone viale trovo vinci rende cento trenta quarto terzo nove sale rosa rose rossa lana noci pero erba ' +
    'arco nave cave ala mira toro mori malo dolo rive patti serre segni grado grosso massa fermo prato como noto naso bella dolce bianco bianchi colonna canale ' +
    'camino chiusa chiusi chiari maglie noli taverna cascina vasto calci calco candida cicala mele mango momo pizzo preci rea signa sospiro susa uscio vicoli visco ' +
    'volla tortora ceto dello diso fallo bomba bono grotte limina monta popoli russi riposto spinete stilo urbana lauro marche oggi asta aste ' +
    // caratteristiche e paesaggi che sono anche comuni: "con terrazzo" non è Terrazzo (VR), "con piscina" non è Piscina (TO)
    'terrazzo piscina lago montagna campagna ponte calcio monti sesto').split(' ');
  // "in campagna", "in montagna": il paesaggio, non il comune (che si scrive "a Campagna")
  var PAESAGGI = ['campagna', 'montagna', 'collina', 'pianura'];
  var PREPOSIZIONI = ['a', 'ad', 'in', 'presso', 'zona', 'verso'];
  var ALIAS_COMUNI = { 'reggio emilia': 'Reggio nell\'Emilia', 'reggio nell emilia': 'Reggio nell\'Emilia', 'reggio calabria': 'Reggio di Calabria',
    'laquila': 'L\'Aquila', 'forli': 'Forlì', 'cantu': 'Cantù' };
  var ALIAS_PROVINCE = { 'pesaro urbino': 'PU', 'monza brianza': 'MB', 'massa carrara': 'MS', 'bat': 'BT', 'vco': 'VB', 'alto adige': 'BZ', 'sudtirolo': 'BZ', 'laquila': 'AQ' };
  var ALIAS_REGIONI = { 'emilia': 'Emilia-Romagna', 'romagna': 'Emilia-Romagna', 'friuli': 'Friuli-Venezia Giulia', 'trentino': 'Trentino-Alto Adige',
    'val d aosta': 'Valle d\'Aosta', 'valle aosta': 'Valle d\'Aosta', 'puglie': 'Puglia', 'abruzzi': 'Abruzzo' };

  var cacheLuoghi = { aste: null, n: -1, indice: null };
  function indiceLuoghi(aste) {
    aste = aste || [];
    if (cacheLuoghi.aste === aste && cacheLuoghi.n === aste.length) return cacheLuoghi.indice;
    var G = modulo('GEO') || { regioni: [], province: {} };
    var mappa = {}, maxParole = 1, perNome = {};
    function aggiungi(chiave, voce) {
      chiave = piatto(chiave); if (!chiave) return;
      var l = mappa[chiave] || (mappa[chiave] = []);
      if (l.indexOf(voce) < 0) l.push(voce);
      maxParole = Math.max(maxParole, chiave.split(' ').length);
    }
    var com = {};
    aste.forEach(function (a) {
      if (!a.comune) return;
      var k = a.comune + '|' + (a.provincia || '');
      var c = com[k] || (com[k] = { tipo: 'comune', nome: a.comune, provincia: a.provincia || '', regione: a.regione || '', n: 0 });
      c.n++;
    });
    Object.keys(com).forEach(function (k) { aggiungi(com[k].nome, com[k]); (perNome[com[k].nome] = perNome[com[k].nome] || []).push(com[k]); });
    Object.keys(ALIAS_COMUNI).forEach(function (al) { (perNome[ALIAS_COMUNI[al]] || []).forEach(function (c) { aggiungi(al, c); }); });
    var prov = {};
    Object.keys(G.province).forEach(function (s) {
      var p = G.province[s], v = { tipo: 'provincia', sigla: s, nome: p.nome, regione: p.regione };
      prov[s] = v; aggiungi(p.nome, v);
    });
    Object.keys(ALIAS_PROVINCE).forEach(function (al) { if (prov[ALIAS_PROVINCE[al]]) aggiungi(al, prov[ALIAS_PROVINCE[al]]); });
    var reg = {};
    G.regioni.forEach(function (r) { reg[r] = { tipo: 'regione', nome: r }; aggiungi(r, reg[r]); });
    Object.keys(ALIAS_REGIONI).forEach(function (al) { if (reg[ALIAS_REGIONI[al]]) aggiungi(al, reg[ALIAS_REGIONI[al]]); });
    var ind = { mappa: mappa, maxParole: Math.min(maxParole, 7), province: prov, regioni: reg };
    cacheLuoghi = { aste: aste, n: aste.length, indice: ind };
    return ind;
  }

  /* Luogo nel testo: comune, provincia o regione. "Bari" è sia comune sia provincia: vince il comune se ha aste,
   * "provincia di Bari" o "Bari e provincia" vuol dire la provincia. Restituisce anche le parole usate (da togliere). */
  function trovaLuoghi(testoGrezzo, w, ind) {
    var parole = w.split(' '), trovati = [];
    var siglaTesto = null, ms = String(testoGrezzo).match(/\(([A-Za-z]{2})\)|\bprov(?:incia|\.)?\s+(?:di\s+)?([A-Z]{2})\b/);
    if (ms) { var sg = (ms[1] || ms[2]).toUpperCase(); if (ind.province[sg]) siglaTesto = sg; }
    for (var i = 0; i < parole.length; i++) {
      for (var len = Math.min(ind.maxParole, parole.length - i); len >= 1; len--) {
        var chiave = parole.slice(i, i + len).join(' '), voci = ind.mappa[chiave];
        if (!voci) continue;
        var prima = parole[i - 1] || '', prima2 = parole.slice(Math.max(0, i - 2), i).join(' '), dopo = parole.slice(i + len, i + len + 2).join(' ');
        var conPreposizione = PREPOSIZIONI.indexOf(prima) >= 0 || /\b(comune|provincia|regione|prov) (di|del|della)$/.test(prima2) || prima === 'nelle' || prima === 'nella';
        var comune = len === 1 && (PAROLE_COMUNI.indexOf(chiave) >= 0 || chiave.length <= 3);
        if (comune && !conPreposizione) continue;
        if (len === 1 && PAESAGGI.indexOf(chiave) >= 0 && prima !== 'a' && !/\bcomune di$/.test(prima2)) continue;
        if (chiave === 'marche' && /^(da bollo|di)/.test(dopo)) continue;
        if (/^(mila|anni|giorni|mq|euro|per cento)/.test(dopo) && len === 1) continue;
        var vuoleProvincia = /\b(provincia|prov)( di| del| della)?$/.test(prima2) || /^(e provincia|provincia)\b/.test(dopo);
        var vuoleRegione = /\bregione$/.test(prima) || /\bregione (di|del|della)$/.test(prima2);
        var c = voci.filter(function (v) { return v.tipo === 'comune'; }), p = voci.filter(function (v) { return v.tipo === 'provincia'; }),
          r = voci.filter(function (v) { return v.tipo === 'regione'; });
        var scelta = null;
        if (vuoleRegione && r.length) scelta = r[0];
        else if (vuoleProvincia && p.length) scelta = p[0];
        else if (c.length) {
          var nelProv = siglaTesto ? c.filter(function (x) { return x.provincia === siglaTesto; }) : [];
          scelta = (nelProv.length ? nelProv : c).slice().sort(function (x, y) { return y.n - x.n; })[0];
        } else if (p.length) scelta = p[0];
        else if (r.length) scelta = r[0];
        if (!scelta) continue;
        trovati.push({ voce: scelta, i: i, len: len + (vuoleProvincia && /^(e provincia|provincia)\b/.test(dopo) ? (/^e /.test(dopo) ? 2 : 1) : 0) });
        i += len - 1;
        break;
      }
    }
    if (!trovati.length && siglaTesto) trovati.push({ voce: ind.province[siglaTesto], i: -1, len: 0 });
    return trovati;
  }

  function luogoDa(voce) {
    if (!voce) return {};
    if (voce.tipo === 'comune') return { comune: voce.nome, provincia: voce.provincia, regione: voce.regione };
    if (voce.tipo === 'provincia') return { provincia: voce.sigla, regione: voce.regione };
    return { regione: voce.nome };
  }
  function nomeLuogo(p) {
    var G = modulo('GEO') || { province: {} };
    if (p.comune) return 'a ' + p.comune + (p.provincia ? ' (' + p.provincia + ')' : '');
    if (p.provincia) return 'in provincia di ' + (G.province[p.provincia] ? G.province[p.provincia].nome : p.provincia);
    if (p.regione) return (p.regione === 'Marche' ? 'nelle ' : 'in ') + p.regione;
    return '';
  }

  /* ---------- Errori di battitura ----------
   * Prima di capire la domanda si correggono le parole scritte male, solo verso parole che il consulente conosce:
   * luoghi con aste in corso (dopo "a", "in", "provincia di"...) e parole chiave (tipi di immobile, "libere", "cauzione"...).
   * Mai le parole corte (meno di 5 lettere), mai quelle comuni dell'italiano (NOTE) e solo con la stessa iniziale;
   * la risposta dice sempre cosa è stato corretto. I mesi non sono tra le parole chiave: "Mario" e "Marco" diventavano
   * "marzo" (revisione del 30/11/2026). */
  var CHIAVI = ('appartamento appartamenti bilocale bilocali trilocale trilocali quadrilocale monolocale monolocali attico attici mansarda mansarde ' +
    'villa ville villetta villette villino villini abitazione abitazioni residenziale garage autorimessa terreno terreni negozio negozi capannone capannoni ' +
    'magazzino magazzini ufficio uffici rustico rustici casale casali cascina cascine masseria masserie casolare commerciale commerciali industriale industriali ' +
    'immobile immobili automobile automobili macchina macchine furgone furgoni motocicletta scooter libero libera liberi libere occupato occupata occupati occupate ' +
    'economico economica economici economiche conveniente convenienti affari occasione occasioni cauzione partecipare offerta offerte aggiudicazione perizia ' +
    'delegato custode mutuo finanziamento rendimento affitto affittare condominio condominiali ristrutturare ristrutturazione giardino terrazzo terrazza balcone ' +
    'piscina ascensore cantina provincia regione settimana settimane prossima prossimo ' +
    'sotto massimo minimo almeno prezzo prezzi sconto punteggio migliori quante quanti media medio statistiche investire investimento rendita ' +
    'consiglio consigli consigliami spiegami totale imposte notaio decreto trasferimento liberazione visitare rischi conviene giudiziaria giudiziarie deserta deserte').split(' ');
  // parole giuste che non si correggono mai (né verso una parola chiave né verso un luogo): le più comuni nelle domande, i mesi,
  // e quelle vere che la revisione ha visto diventare altro ("in Italia" → Itala, "Valle d'Aosta" → ville, "medico" → medio,
  // "appuntamento" → appartamento, "rivendita" → rendita, "posteggio" → punteggio, "contiene" → conviene)
  var NOTE = ('gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre ' +
    'italia italiana italiane italiani italiano estero europa nord sud corpo misura piena pieno forma riva marina isola monte monti santa santo sesto ' +
    'valle valli porto piazza lido borgo castello torre ponte colle fiume bosco rocca poggio villaggio frazione localita quartiere pianura stato condizioni ' +
    'proprieta vista spiaggia medico medici spiegati spiegare spiegato ragione antico antica antichi antiche attivo attiva attivi attive posteggio posteggi ' +
    'ponteggio appuntamento appuntamenti rivendita rivendite contiene contengono contenere contenente contenenti offerente offerenti casina casine casetta ' +
    'casette tirreno adriatico liberta appartenenti bancone economia terzi romana romano romani romane carico carichi metano legna stile natale pasqua cortina capri ' +
    'voglio vorrei cerco cerca cercare trovare trova mostra mostrami fammi vedere sono siamo avere abbiamo posso puoi devo dovrei fare dove come quando quale ' +
    'quali quanto quanta perche anche ancora sempre molto tutto tutti tutte altro altri altre questa questo quella quello quelle quelli nella nelle negli dalla dalle ' +
    'dagli sulla sulle sugli della delle degli alla alle agli circa oltre entro senza sopra vicino vicina vicini vicine lontano centro zona mare lago montagna collina ' +
    'campagna citta paese grande grandi piccolo piccola piccoli piccole nuovo nuova nuovi nuove vecchio vecchia bello bella belle belli buono buona buoni buone ottimo ' +
    'ottima migliore peggiore meglio euro mila milioni metri quadri quadrati anni mesi giorni oggi domani grazie ciao salve prego scusa bene sicuro certo forse adesso ' +
    'subito dopo prima casa case asta aste vendita vendite comprare acquistare pezzo pezzi tanto tanti tante pochi poche costa costano costi costo spesa spese soldi ' +
    'budget famiglia figli lavoro stipendio banca vivere viverci abitare affittarla affittarlo rivendere guadagnare guadagno capito chiaro spiega dimmi dammi sapere ' +
    'conosci aiuto aiutami piano terra primo secondo terzo ultimo camera camere letto bagno bagni cucina salone soggiorno stanze stanza locali schiera partire ' +
    'reddito contanti tribunale breve periferia regola costruzione pessimo basso bassi bassa alto alta alti medi mediamente solo soltanto invece allora quindi ' +
    'perfetto benissimo esatto giusto sbagliato capisco intendo significa vuol dire trovato trovate trovati mostrate elenco lista mappa').split(' ');
  var NOTE_SET = {}; CHIAVI.concat(NOTE).forEach(function (p) { NOTE_SET[p] = 1; });

  // distanza di Damerau-Levenshtein (scambio di due lettere = 1); si ferma appena supera max
  function distanza(a, b, max) {
    if (a === b) return 0;
    var la = a.length, lb = b.length, i, j;
    if (Math.abs(la - lb) > max) return max + 1;
    var p2 = null, p1 = [], cur;
    for (j = 0; j <= lb; j++) p1[j] = j;
    for (i = 1; i <= la; i++) {
      cur = [i];
      var minimo = i;
      for (j = 1; j <= lb; j++) {
        var c = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        var v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + c);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
        cur[j] = v;
        if (v < minimo) minimo = v;
      }
      if (minimo > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[lb];
  }
  function tolleranza(n) { return n >= 9 ? 2 : n >= 5 ? 1 : 0; }
  // desinenze dell'italiano: due parole con la stessa radice (almeno 5 lettere) e desinenze diverse sono parole diverse,
  // non un errore ("ristrutturato" non è "ristrutturare", "affittata" non è "affittare", "commerciante" non è "commerciale")
  var DESINENZE = ('- o a i e ta ato ata ati ate ito ita iti ite uto uta uti ute are ere ire ano ono asi ante anti ente enti anza anze enza enze ' +
    'ale ali ari ario aria arie ico ica ici iche ino ina ini ine ola ole etto etta etti ette one oni ore ori mente ista isti').split(' ');
  DESINENZE[0] = '';
  function stessaRadice(a, b) {
    for (var k = Math.min(a.length, b.length); k >= 5; k--) {
      if (a.slice(0, k) === b.slice(0, k) && DESINENZE.indexOf(a.slice(k)) >= 0 && DESINENZE.indexOf(b.slice(k)) >= 0) return true;
    }
    return false;
  }
  // la parola più vicina tra i candidati (stessa iniziale); null se nessuna o se due diverse sono ugualmente vicine.
  // max: tolleranza massima (per i luoghi una lettera sola: i comuni sono migliaia e molte parole vere ne sfiorano uno)
  function piuVicina(w, candidati, desinenze, max) {
    max = Math.min(tolleranza(w.length), max == null ? 2 : max);
    var meglio = null, dMeglio = max + 1, pari = false;
    for (var k = 0; k < candidati.length; k++) {
      var c = candidati[k];
      if (c.charAt(0) !== w.charAt(0) || Math.abs(c.length - w.length) > max) continue;
      var d = distanza(w, c, max);
      if (d < dMeglio) { dMeglio = d; meglio = c; pari = false; }
      else if (d === dMeglio && c !== meglio) pari = true;
    }
    if (!meglio || pari || dMeglio > max) return null;
    // parole chiave: la stessa parola con un'altra desinenza (affare/affari, libero/libera, ufficio/uffici) non è un errore
    var corta = w.length <= meglio.length ? w : meglio, lunga = corta === w ? meglio : w;
    if (desinenze && (w.slice(0, -1) === meglio.slice(0, -1) || (lunga.length - corta.length === 1 && lunga.indexOf(corta) === 0) || stessaRadice(w, meglio))) return null;
    return meglio;
  }
  var cacheChiaviLuoghi = { ind: null, perParole: null };
  function chiaviLuoghi(ind) {
    if (cacheChiaviLuoghi.ind === ind) return cacheChiaviLuoghi.perParole;
    var per = {};
    Object.keys(ind.mappa).forEach(function (k) {
      // i nomi che sono anche parole comuni ("Rende", "Fondi"...) non si raggiungono correggendo
      if (PAROLE_COMUNI.indexOf(k) >= 0 || k.length < 4) return;
      var n = k.split(' ').length;
      // una parola sola si corregge solo verso province, regioni e comuni con almeno 10 aste in corso: i comuni piccoli
      // sono migliaia e molte parole vere ne sfiorano uno ("riscaldamento a metano" → Merano, "a corpo" → Corio).
      // Revisione del 30/11/2026, su 10.220 parole delle descrizioni: da 413 a 89 parole vere corrette, stessi refusi dei capoluoghi
      if (n === 1 && !ind.mappa[k].some(function (v) { return v.tipo !== 'comune' || v.n >= 10; })) return;
      (per[n] = per[n] || []).push(k);
    });
    cacheChiaviLuoghi = { ind: ind, perParole: per };
    return per;
  }
  // dopo il primo pezzo di un nome di luogo, parole che dicono che il nome continua ("Marina di Ragusa", "Sesto San Giovanni",
  // "Isola del Liri"): quel pezzo da solo non si corregge verso un altro comune (Marino, Sestu, Imola)
  var LEGAMI = ['di', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'de', 'd', 'al', 'allo', 'alla', 'sul', 'sulla', 'san', 'santa', 'sant', 'santo', 's'];
  /* → { testo, correzioni: [[scritto, corretto]], forse: [{ scritto, luoghi }] }. Il testo corretto conserva maiuscole e
   * punteggiatura delle parole non toccate (servono per la sigla "(MI)" e i codici delle aste). */
  function correggi(testoGrezzo, ctx) {
    var s = String(testoGrezzo == null ? '' : testoGrezzo), out = { testo: s, correzioni: [], forse: [] };
    var token = [], m, re = /[A-Za-zÀ-ÖØ-öø-ÿ]+/g;
    while ((m = re.exec(s))) token.push({ t: m[0], i: m.index, w: norm(m[0]).replace(/[^a-z]/g, '') });
    if (!token.length) return out;
    var ind = indiceLuoghi(ctx && ctx.aste), luoghi = chiaviLuoghi(ind), nuovi = token.map(function () { return null; });
    function nomeVoce(v) { return v.tipo === 'provincia' ? 'provincia di ' + v.nome : v.nome + (v.tipo === 'comune' && v.provincia ? ' (' + v.provincia + ')' : ''); }
    function pezzo(a, n) { return token.slice(a, a + n).map(function (x) { return x.w; }).join(' '); }
    // i nomi di luogo di più parole scritti giusti ("Valle d'Aosta", "Reggio Emilia") non si toccano
    var noti = token.map(function () { return false; });
    for (var a = 0; a < token.length; a++) {
      for (var n0 = Math.min(ind.maxParole, token.length - a); n0 >= 2; n0--) {
        if (ind.mappa[pezzo(a, n0)]) { for (var b = a; b < a + n0; b++) noti[b] = true; break; }
      }
    }
    // il nome scritto male deve finire lì: fine della frase, punteggiatura o un numero, una parola corta o una parola nota
    function fineNome(j) {
      if (j >= token.length) return true;
      if (/[,.;:!?()\d]/.test(s.slice(token[j - 1].i + token[j - 1].t.length, token[j].i))) return true;
      var x = token[j].w;
      return LEGAMI.indexOf(x) < 0 && (x.length <= 3 || !!NOTE_SET[x]);
    }
    // nome proprio: maiuscola a metà frase ("sono Mario", "mi chiamo Marco"); non dopo un punto e non TUTTO MAIUSCOLO
    function nomeProprio(k) {
      return k > 0 && /^[A-ZÀ-ÖØ-Þ][a-zß-öø-ÿ]/.test(token[k].t) && !/[.!?:;\n]\s*$/.test(s.slice(0, token[k].i));
    }
    for (var i = 0; i < token.length; i++) {
      if (nuovi[i] || noti[i]) continue;
      var w = token[i].w;
      var prima = i > 0 ? token[i - 1].w : '', prima2 = i > 1 ? token[i - 2].w + ' ' + prima : '';
      var dopoLuogo = PREPOSIZIONI.indexOf(prima) >= 0 || /\b(provincia|regione|comune|prov) (di|del|della)$/.test(prima2);
      var fatto = false;
      var usa = function (i0, n, c) {
        var parti = c.split(' ');
        for (var k = 0; k < n; k++) nuovi[i0 + k] = parti[k];
        var voci = ind.mappa[c], vp = /\b(provincia|prov) (di|del|della)$/.test(prima2) ? voci.filter(function (v) { return v.tipo === 'provincia'; })[0] : null;
        out.correzioni.push([token.slice(i0, i0 + n).map(function (x) { return x.t; }).join(' '), nomeVoce(vp || voci[0])]);
        fatto = true;
      };
      if (dopoLuogo && !ind.mappa[w]) {
        // 1. luoghi di più parole scritti male ("reggio emiia", "san benedeto del tronto"): una lettera sbagliata
        for (var n = 4; n >= 2 && !fatto; n--) {
          if (i + n > token.length || !luoghi[n]) continue;
          var pz = pezzo(i, n);
          if (pz.length < 5 || !fineNome(i + n)) continue;
          var c = piuVicina(pz, luoghi[n], false, 1);
          if (c) { usa(i, n, c); i += n - 1; }
        }
        // 2. primo pezzo di un luogo di più parole ("a Montecchio" → Montecchio Maggiore, "a Giugliano" → Giugliano in
        //    Campania): si propone, non si corregge verso un altro comune
        if (!fatto && w.length >= 4 && !NOTE_SET[w]) {
          var simili = [];
          [2, 3, 4].forEach(function (n2) {
            (luoghi[n2] || []).forEach(function (k2) { if (k2.split(' ')[0] === w) ind.mappa[k2].forEach(function (v) { if (v.tipo === 'comune') simili.push(v); }); });
          });
          simili.sort(function (x, y) { return y.n - x.n; });
          if (simili.length) { out.forse.push({ scritto: token[i].t, luoghi: simili.slice(0, 3).map(nomeVoce) }); continue; }
        }
        // 3. un nome scritto con la maiuscola è quasi sempre giusto: è un luogo senza aste in corso ("a Cortina" non è
        //    Cortona, "a Capri" non è Carpi). Si dice, con il nome intero ("Cortina d'Ampezzo"), e non si corregge
        if (!fatto && w.length >= 5 && !NOTE_SET[w] && /^[A-ZÀ-ÖØ-Þ][a-zß-öø-ÿ]/.test(token[i].t)) {
          var j = i + 1;
          while (j < token.length && (LEGAMI.indexOf(token[j].w) >= 0 || /^[A-ZÀ-ÖØ-Þ]/.test(token[j].t)) &&
            !/[,.;:!?()\d]/.test(s.slice(token[j - 1].i + token[j - 1].t.length, token[j].i))) j++;
          out.forse.push({ scritto: s.slice(token[i].i, token[j - 1].i + token[j - 1].t.length), luoghi: [] });
          i = j - 1;
          continue;
        }
        // 4. luogo di una parola con una lettera sbagliata ("milanno"), se il nome finisce lì
        if (!fatto && w.length >= 5 && !NOTE_SET[w] && fineNome(i + 1)) {
          var c1 = piuVicina(w, luoghi[1] || [], false, 1);
          if (c1) usa(i, 1, c1);
        }
      }
      if (fatto || w.length < 5 || NOTE_SET[w] || ind.mappa[w] || nomeProprio(i)) continue;
      var kw = piuVicina(w, CHIAVI, true);
      if (kw) { nuovi[i] = kw; out.correzioni.push([token[i].t, kw]); }
    }
    if (!out.correzioni.length) return out;
    var r = '', pos = 0;
    token.forEach(function (x, k) { if (nuovi[k] == null) return; r += s.slice(pos, x.i) + nuovi[k]; pos = x.i + x.t.length; });
    out.testo = r + s.slice(pos);
    return out;
  }

  /* ---------- Date ---------- */

  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var RE_MESE = '(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)';
  var NUMERI_PAROLA = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, quindici: 15, venti: 20,
    venticinque: 25, trenta: 30, quaranta: 40, sessanta: 60, novanta: 90 };
  var RE_QUANTI = '(\\d+|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici|venti|trenta|sessanta|novanta)';
  function quanti(s) { return /^\d+$/.test(s) ? +s : NUMERI_PAROLA[s] || 0; }

  function annoDelMese(m, anno, oggi) {
    if (anno) return +anno;
    var y = +oggi.slice(0, 4), mm = +oggi.slice(5, 7);
    return m < mm ? y + 1 : y;
  }
  function dataValida(y, m, d) {
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    if (y < 100) y += 2000;
    var s = y + '-' + due(m) + '-' + due(d);
    return fineMese(y, m) >= s ? s : null;
  }

  /* periodo dell'asta: { dal, al, entroGiorni, oggi (solo "oggi"), spazi: [[i, j]] da non leggere come importi } */
  function leggiDate(n, oggi) {
    var out = { dal: null, al: null, entroGiorni: null, oggi: false, spazi: [] }, m;
    function segna(mm) { out.spazi.push([mm.index, mm.index + mm[0].length]); }
    function primoDi(y, mese) { var d = y + '-' + due(mese) + '-01'; return d < oggi ? oggi : d; }
    if ((m = n.match(new RegExp('\\b(?:entro|fino) (?:al |il |l )?(\\d{1,2}) ' + RE_MESE + '(?: (\\d{4}))?')))) {
      var me = MESI.indexOf(m[2]) + 1; out.al = dataValida(annoDelMese(me, m[3], oggi), me, +m[1]); segna(m);
    } else if ((m = n.match(new RegExp('\\b(?:dal|a partire dal) (\\d{1,2}) ' + RE_MESE + '(?: (\\d{4}))?')))) {
      var md = MESI.indexOf(m[2]) + 1; out.dal = dataValida(annoDelMese(md, m[3], oggi), md, +m[1]); segna(m);
    } else if ((m = n.match(new RegExp('\\b(?:il|del|per il) (\\d{1,2}) ' + RE_MESE + '(?: (\\d{4}))?')))) {
      var mg = MESI.indexOf(m[2]) + 1; out.dal = out.al = dataValida(annoDelMese(mg, m[3], oggi), mg, +m[1]); segna(m);
    } else if ((m = n.match(new RegExp('\\bentro (?:la )?(?:fine )?(?:di |del mese di )?' + RE_MESE + '(?: (\\d{4}))?')))) {
      var mf = MESI.indexOf(m[1]) + 1; out.al = fineMese(annoDelMese(mf, m[2], oggi), mf); segna(m);
    } else if ((m = n.match(new RegExp('\\b(?:a|ad|in|di|nel|per|durante|tutto|nel mese di|il mese di) ' + RE_MESE + '(?: (\\d{4}))?')))) {
      var mi = MESI.indexOf(m[1]) + 1, yi = annoDelMese(mi, m[2], oggi);
      out.dal = primoDi(yi, mi); out.al = fineMese(yi, mi); segna(m);
    }
    var y = +oggi.slice(0, 4), mo = +oggi.slice(5, 7);
    if (!out.al) {
      if ((m = n.match(/\b(?:entro (?:la )?fine (?:del )?mese|questo mese|entro il mese|entro fine mese)\b/))) { out.al = fineMese(y, mo); segna(m); }
      else if ((m = n.match(/\b(?:il |a |nel )?(?:mese prossimo|prossimo mese)\b/)) && !/\bnel prossimo mese\b/.test(n)) {
        var ny = mo === 12 ? y + 1 : y, nm = mo === 12 ? 1 : mo + 1; out.dal = ny + '-' + due(nm) + '-01'; out.al = fineMese(ny, nm); segna(m);
      } else if ((m = n.match(new RegExp('\\b(?:nei |nelle |nel )?prossim[ieo] ' + RE_QUANTI + ' (giorni|settimane|mesi)\\b|\\b(?:entro|tra|fra) ' + RE_QUANTI + ' (giorni|giorno|settimane|settimana|mesi|mese)\\b')))) {
        var q = quanti(m[1] || m[3]), u = m[2] || m[4];
        out.al = /^mes/.test(u) ? piuMesi(oggi, q) : piu(oggi, /^settiman/.test(u) ? q * 7 : q); segna(m);
      } else if ((m = n.match(/\bnel prossimo mese\b|\bentro un mese\b/))) { out.al = piuMesi(oggi, 1); segna(m); }
      else if ((m = n.match(/\b(?:questa settimana|entro (?:la )?fine (?:della )?settimana|entro domenica)\b/))) {
        var gs = new Date(oggi + 'T12:00:00Z').getUTCDay(); out.al = piu(oggi, (7 - gs) % 7); segna(m);
      } else if ((m = n.match(/\b(?:la )?settimana prossima\b|\bprossima settimana\b/))) {
        var g2 = new Date(oggi + 'T12:00:00Z').getUTCDay(), lun = piu(oggi, ((8 - g2) % 7) || 7); out.dal = lun; out.al = piu(lun, 6); segna(m);
      } else if ((m = n.match(/\bdopodomani\b/))) { out.dal = out.al = piu(oggi, 2); segna(m); }
      else if ((m = n.match(/\bdomani\b/))) { out.dal = out.al = piu(oggi, 1); segna(m); }
      else if ((m = n.match(/\b(?:entro (?:la )?fine (?:dell')?anno|entro l'anno|quest'anno)\b/))) { out.al = y + '-12-31'; segna(m); }
      else if ((m = n.match(/\b(?:entro il|nel) (20\d\d)\b/))) { out.al = m[1] + '-12-31'; if (/^nel/.test(m[0]) && m[1] > oggi.slice(0, 4)) out.dal = m[1] + '-01-01'; segna(m); }
      else if ((m = n.match(/\b(?:entro (?:il )?|fino al |entro l')(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/))) { out.al = dataValida(m[3] ? +m[3] : annoDelMese(+m[2], null, oggi), +m[2], +m[1]); segna(m); }
      else if ((m = n.match(/\b(?:dal )(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/))) { out.dal = dataValida(m[3] ? +m[3] : annoDelMese(+m[2], null, oggi), +m[2], +m[1]); segna(m); }
    }
    if (!out.dal && !out.al && (m = n.match(/\b(?:di |per |con asta |asta )?oggi\b/))) { out.oggi = true; }
    // date scritte in cifre o con il mese: non sono importi
    var re = new RegExp('\\b\\d{1,2}[\\/.-]\\d{1,2}[\\/.-]\\d{2,4}\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2} ' + RE_MESE + '|' + RE_MESE + ' \\d{4}\\b', 'g');
    while ((m = re.exec(n))) segna(m);
    if (out.al && out.al < oggi) out.al = null;
    if (out.al) out.entroGiorni = giorniTra(oggi, out.al);
    return out;
  }

  /* ---------- Numeri e importi ---------- */

  function maschera(s, spazi) {
    var a = s.split('');
    spazi.forEach(function (sp) { for (var k = sp[0]; k < sp[1] && k < a.length; k++) a[k] = ' '; });
    return a.join('');
  }
  function valoreCifre(s) {
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return parseFloat(s.replace(/\./g, '').replace(',', '.'));
    if (/^\d+,\d+$/.test(s)) return parseFloat(s.replace(',', '.'));
    return parseFloat(s);
  }
  var RE_NUMERO = /(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)(\s*(?:mila|mln|milioni|milione|k)(?![a-z]))?(\s*(?:€|euro|eur)(?![a-z0-9]))?/g;
  var UNITA = [
    ['euromq', /^\s*(?:euro\s*|€\s*)?(?:al|a|per|\/|ogni)\s*(?:metro(?:\s+(?:quadro|quadrato))?|mq|m2|m²|metroquadro)(?![a-z])/], ['pct', /^\s*(%|per ?cento\b)/], ['anni', /^\s*ann[oi]\b/], ['mesi', /^\s*mes[ei]\b/], ['giorni', /^\s*(giorni|giorno|gg)\b/],
    ['settimane', /^\s*settiman[ae]\b/], ['mq', /^\s*(mq|m2|m²|metri quadr\w*|metri\b|mt\b)/], ['kw', /^\s*(kw|kilowatt)\b/], ['cv', /^\s*cv\b/],
    ['ordinale', /^\s*(°|º|esim[oa]\b)/], ['rate', /^\s*rate\b/]
  ];

  /* tutti i numeri: { v, i, j, unita: 'euro'|'pct'|'anni'|...|null, periodo: 'mese'|'anno'|null, prima, dopo } */
  function numeri(n) {
    var out = [], m;
    RE_NUMERO.lastIndex = 0;
    while ((m = RE_NUMERO.exec(n))) {
      var i = m.index, j = i + m[0].length;
      if (i > 0 && /[a-z0-9]/.test(n.charAt(i - 1))) continue;
      var v = valoreCifre(m[1]), mult = (m[2] || '').trim(), valuta = !!m[3] || /€\s*$/.test(n.slice(Math.max(0, i - 3), i));
      if (mult === 'mila' || mult === 'k') v *= 1000; else if (mult) v *= 1000000;
      var dopo = n.slice(j, j + 40), prima = n.slice(Math.max(0, i - 40), i).replace(/€\s*$/, '');
      var unita = null;
      // "500 € al metro quadro" e "prezzo al mq sotto 400 euro"
      if (UNITA[0][1].test(dopo) || (v < 30000 && /\b(?:al|per|a) (?:metro(?: quadro| quadrato)?|mq|m2)\b[^,;.]{0,25}$/.test(prima))) unita = 'euromq';
      else if (valuta || mult) unita = 'euro';
      else for (var k = 0; k < UNITA.length; k++) if (UNITA[k][1].test(dopo)) { unita = UNITA[k][0]; break; }
      var periodo = null;
      if (/^\s*(?:€|euro)?\s*(?:netti\s+)?(?:al mese|mensil\w*|\/\s*mese|a mese|ogni mese)/.test(dopo) || /\b(mensil\w*|al mese)\s*(?:di|da)?\s*$/.test(prima)) periodo = 'mese';
      else if (/^\s*(?:€|euro)?\s*(?:all'anno|l'anno|annu\w*|\/\s*anno|ogni anno|annui)/.test(dopo)) periodo = 'anno';
      out.push({ v: v, i: i, j: j, unita: unita, mult: !!mult, valuta: valuta, periodo: periodo, prima: prima, dopo: dopo, testo: m[0] });
    }
    // "tra 50 e 80 mila": il "mila" vale anche per il primo numero
    for (var a = 0; a + 1 < out.length; a++) {
      var x = out[a], y = out[a + 1], mezzo = n.slice(x.j, y.i);
      if (/^\s*(e|ed|a|-)\s*(i\s*)?$/.test(mezzo) && (/(tra|fra|da|dai)\s*(i\s*)?$/.test(x.prima) || /^\s*-\s*$/.test(mezzo))) {
        x.coppia = y; y.coppiaDi = x;
        if (!x.unita && y.unita === 'euro') {
          x.unita = 'euro';
          if (y.mult && !x.mult) { var f = /mila|k/.test(y.testo) ? 1000 : 1000000; if (x.v * f <= y.v * 1.0001 || x.v < y.v / f) x.v *= f; }
        }
      }
    }
    return out;
  }

  // ruolo di un importo dalle parole vicine ("2.000 € di stipendio", "risparmi di 30.000", "affitto 600", "su 100.000")
  var RUOLI = [
    ['stipendio', /(stipendio|reddito|entrate|guadagn\w*|netto mensile|busta paga)/], ['risparmi', /(risparmi\w*|anticipo|da parte|liquidit\w*|contanti|ho messo via)/],
    ['altreRate', /(altre rate|altra rata|gia una rata|rata gia|finanziament\w* in corso|prestit\w* in corso)/], ['lavori', /(lavori|ristruttura\w*)/],
    ['condominio', /(condomini\w*|arretrat\w*)/], ['imu', /\b(imu|tasse annue)\b/], ['canone', /(canone|affitt\w*|locazione|pigione)/],
    ['spese', /(spese|costi annui|costi all'anno|manutenzione)/], ['rendita', /(rendita catastale)/], ['valore', /(valore|vale|valgono|stima\w*|perizia|valutat\w*)/],
    ['offerta', /(offr\w*|offerta|rilancio|aggiudicat\w*)/], ['base', /(prezzo base|base d'asta|base d asta|base|asta da|all'asta da|asta di)/],
    ['mutuo', /(mutuo|finanziament\w*|prestito|capitale|rata per|rata di un|rata su)/], ['prezzo', /(\bsu\b|prezzo|pagat\w*|pago|costo|costa|comprat\w*|acquist\w*|investiment\w*|investo|spendo)/]
  ];
  function ruolo(x) {
    var d = x.dopo.replace(/^\s*(?:€|euro)?\s*(?:netti\s+)?(?:al mese\s+|mensili\s+|all'anno\s+|annui\s+)?/, '');
    var md = d.match(/^(?:di|de[il]|d'|per|come|in)\s*(\w+(?: \w+)?)/);
    if (md) for (var k = 0; k < RUOLI.length; k++) if (RUOLI[k][1].test(md[1]) && RUOLI[k][0] !== 'prezzo' && RUOLI[k][0] !== 'base') return RUOLI[k][0];
    var p = x.prima.replace(/\s+$/, '');
    var coda = p.split(/[,;:?!]|\be\b|\bed\b|\bcon\b|\bpiu\b/).pop();
    var migliore = null, pos = -1;
    for (var r = 0; r < RUOLI.length; r++) {
      var re = new RegExp(RUOLI[r][1].source, 'g'), mm;
      while ((mm = re.exec(coda))) if (mm.index >= pos) { pos = mm.index; migliore = RUOLI[r][0]; }
    }
    return migliore;
  }

  // importi in euro: valuta/mila esplicita, oppure numeri senza unità ≥ 1.000, oppure piccoli con una parola di soldi accanto
  function importi(nums) {
    return nums.filter(function (x) {
      if (x.unita === 'euro') return true;
      if (x.unita) return false;
      var r = ruolo(x);
      if (x.v >= 1000) return true;
      return r && ['stipendio', 'risparmi', 'altreRate', 'canone', 'spese', 'condominio', 'imu', 'lavori', 'rendita'].indexOf(r) >= 0;
    }).map(function (x) { x.ruolo = ruolo(x); return x; });
  }

  function limitiPrezzo(lista) {
    var out = { min: null, max: null };
    lista.forEach(function (x) {
      if (x.coppiaDi) return;
      if (x.coppia) { out.min = Math.min(x.v, x.coppia.v); out.max = Math.max(x.v, x.coppia.v); return; }
      var p = x.prima;
      if (/(sopra|oltre|piu di|almeno|minimo|min|a partire da|superiore a|dai)\s*(?:i|ai|a|di|il|l'|dei)?\s*$/.test(p)) out.min = x.v;
      else out.max = x.v;  // "sotto i", "fino a", "massimo", "budget di", "da 100 mila" e importo senza parole: è il tetto
    });
    return out;
  }

  /* ---------- Capire la domanda ---------- */

  function idDa(testo, ctx) {
    var s = String(testo), m = s.match(/\bpvp[-\s]?(\d{4,})\b/i);
    if (m) return 'pvp-' + m[1];
    m = s.match(/\b(?:asta|lotto|annuncio|inserzione|id)\s*(?:n\.?|n°|nr\.?|numero)?\s*(\d{5,})\b/i);
    if (m) return 'pvp-' + m[1];
    // gli id del Demanio vengono dall'indirizzo della pagina e possono avere punti ("...-di-n.-25-lotti-..."): il punto
    // finale della frase non fa parte dell'id
    m = s.match(/\b(dem-[A-Za-z0-9._~%-]{6,}|m[a-z0-9]{9,})/);
    if (m && ctx) { var id = m[1].replace(/[.]+$/, ''); if (trovaAsta(id, ctx.aste)) return id; }
    m = s.match(/(?:^|\s)(\d{6,8})(?:\s|$|[?.!])/);
    if (m && ctx && trovaAsta('pvp-' + m[1], ctx.aste)) return 'pvp-' + m[1];
    return null;
  }
  function idTutti(testo, ctx) {
    var out = [], m, re = /\b(?:pvp[-\s]?)?(\d{6,8})\b/gi;
    while ((m = re.exec(String(testo)))) if (trovaAsta('pvp-' + m[1], ctx && ctx.aste)) out.push('pvp-' + m[1]);
    return unici(out);
  }
  var cacheId = { aste: null, n: -1, indice: null };
  function trovaAsta(id, aste) {
    if (!id || !aste) return null;
    if (cacheId.aste !== aste || cacheId.n !== aste.length) {
      var ind = {}; aste.forEach(function (a) { if (a && a.id) ind[a.id] = a; });
      cacheId = { aste: aste, n: aste.length, indice: ind };
    }
    return cacheId.indice[id] || null;
  }

  var RE = {
    saluto: /^\s*(ciao|salve|buongiorno|buonasera|buon pomeriggio|hey|ehi|ehila|hello|hi|buondi)\b/,
    grazie: /\b(grazie|ti ringrazio)\b/,
    aiuto: /\b(aiuto|help|cosa (sai|puoi) fare|che cosa (sai|puoi) fare|cosa fai|come funzioni|chi sei|chi siete|che domande|esempi|istruzioni|come ti uso|come si usa|come funziona (?:il|questo) sito)\b/,
    // "reddito" è lo stipendio ("con un reddito di 2.000 €"), non "mettere a reddito" (consiglio per affittare)
    mutuo: /\b(mutu[oi]|rata|finanziament\w*|stipendio|(?:il|mio|nostro|di|con) reddito|reddito (?:di|mensile|netto|annuo|familiare)|prestito|quanto posso spendere|posso permettermi|quanto posso permettermi|budget massimo)\b/,
    budget: /\b(quanto posso (spendere|permettermi|comprare|offrire)|posso permettermi|che prezzo posso|budget massimo|fino a quanto posso)\b|\bstipendio\b|\b(?:il|mio|nostro|di|con) reddito\b|\breddito (?:di|mensile|netto|annuo|familiare)\b/,
    rendimento: /\b(rendimento|rendimenti|rendita|rende|rendono|redditivita|resa|affitto|affittare|affittarl[oa]|canone|locazione|cedolare)\b/,
    costi: /\b(cost[oaie]|costano|quanto (si )?spende|quanto spendo|spese|tass[ae]|impost[ae]|totale|prima casa|seconda casa|notaio|registro|iva|conviene|passaggio di proprieta)\b/,
    affari: /\b(affari|affare|occasioni|occasione|cacciatore)\b/,
    ottimi: /\b(ottim[ioae] (affar[ei]|occasion[ei])|affar[ei] ottim\w*|super affar[ei]|affaroni|affarone)\b/,
    oggi: /\b(oggi|del giorno|di giornata|odiern\w*)\b/,
    cerca: /\b(cerc\w*|trov\w*|mostra\w*|fammi vedere|ci sono|elenco|lista|quali aste|aste|asta|vendite|in vendita|comprare|acquistare|compro)\b/,
    libere: /\b(liber[oaie]|non occupat\w*|sgombr\w*|disponibil\w* subito)\b/,
    occupate: /\b(anche|pure) (occupat\w*|non liber\w*)\b|\b(qualsiasi|ogni) stato\b|\bnon solo liber\w*\b|\banche se occupat\w*\b/,
    domanda: /\b(come|cos e|cosa e|cosa sono|che cos|chi|quando|perche|posso|devo|serve|servono|bisogna|funziona|cosa succede|si puo|e possibile|entro quando|quanto tempo|cosa devo|vuol dire|significa|conviene|quali sono)\b/,
    seguito: /^\s*(e|ed|e se|e invece|invece|anche|solo|soltanto|ma|pero|allora|mentre|e per|e con|e nel|e in|e a|e al|e su|e tra|e sotto|e sopra|e fino|e senza|se fosse|e da|e di)\b/,
    dopo: /^\s*(e )?(poi|dopo|e dopo|e poi|passo successivo|avanti|continua|prossimo passo|e adesso)\s*\??\s*$/,
    // quante aste ci sono, prezzi medi. Le forme generiche ("quanti sono", "quanto costano") sono una statistica solo con un
    // soggetto (tipo, categoria, caratteristica o luogo) o dopo una ricerca, mai con spese e tasse: "quanti sono i giorni
    // per pagare?" e "quanto costano le spese di un'asta?" non sono statistiche su tutte le aste d'Italia
    conta: /\b(quant[ei] (?:aste|case|immobili|appartamenti|ville|villette|box|garage|terreni|negozi|capannoni|uffici|magazzini|auto|macchine|moto|lotti|vendite|annunci|rustici|abitazioni)|numero di aste|statistich\w*)\b/,
    contaGenerica: /\b(quant[ei] (?:sono|ce ne sono|ne (?:avete|hai|trovi))|quant[ei] ce ne)\b/,
    media: /\b(prezz[oi] medi[oi]|in media|media dei prezzi|mediamente|prezzo tipico|prezzi tipici)\b/,
    prezzi: /\b(quanto costano|quanto vengono|che prezzi|quanto costa (?:una|un) (?:casa|appartamento|villa|villetta|box|garage|terreno|negozio|capannone|ufficio|magazzino|rustico|auto|macchina))\b/,
    spese: /\b(spes[ae]|tass[ae]|impost[ae]|notai\w*|cauzion\w*|onorari\w*|compens\w*|parcell\w*|commission\w*|bollo|iva|registro)\b/,
    consiglio: /\b(cosa mi consigl\w*|che mi consigl\w*|mi consigl\w*|consigliami|consigliatemi|dammi un consiglio|un consiglio|aiutami a (?:scegliere|trovare|decidere)|non so (?:da dove|cosa|quale|dove)|da dove (?:inizio|parto|comincio)|voglio investire|vorrei investire|devo investire|investire|cosa compro|cosa dovrei comprare|dove conviene comprare|dove investire|(?:voglio|vorrei|cerco) (?:una )?rendita|per (?:una )?rendita|mettere a reddito)\b/,
    confuso: /\b(non ho capito|non capisco|non e chiaro|in che senso|spiegati meglio|non mi e chiaro)\b/,
    mappa: /\b(sulla mappa|nella mappa|in mappa|su una mappa|cartina|sulla cartina)\b/,
    affare: /\b(conviene|e un affare|e un buon affare|buon affare|vale la pena|ne vale la pena)\b/
  };

  function regimeDa(w) {
    var o = {};
    if (/\b(prima casa|prime case|come prima|abitazione principale|ci vado a vivere|per viverci|ci vivo)\b/.test(w)) o.primaCasa = true;
    if (/\b(seconda casa|seconde case|non prima casa|senza agevolazion\w*|come investimento|non e prima casa)\b/.test(w)) o.primaCasa = false;
    if (/\b(da|dall|di|un|una) (impresa|azienda|costruttore|societa|ditta)\b|\bcon (l )?iva\b|\bsoggett\w* (a|ad) iva\b/.test(w)) o.conIva = true;
    if (/\bsenza iva\b|\bda privato\b|\bda un privato\b/.test(w)) o.conIva = false;
    if (/\blusso\b/.test(w)) o.lusso = true;
    if (/\bedificabil\w*\b/.test(w)) o.terreno = 'edificabile';
    else if (/\bagricol\w*\b/.test(w)) o.terreno = 'agricolo';
    if (/\b(coltivatore diretto|coltivatori diretti|iap|imprenditore agricolo)\b/.test(w)) o.coltivatore = true;
    if (/\b(non abitativ\w*|strumentale)\b/.test(w)) o.nonAbitativo = true;
    if (/\b(occupat[oa]|con inquilin\w*|affittat[oa])\b/.test(w) && !/\bnon occupat/.test(w)) o.occupato = true;
    else if (/\b(liber[oa]|non occupat[oa])\b/.test(w)) o.occupato = false;
    if (/\b(il minimo|offerta minima|offro il minimo|offrendo il minimo|al minimo)\b/.test(w)) o.alMinimo = true;
    return o;
  }

  function concettiDa(w) {
    var l = [];
    var t = w.replace(/\bpost[oi] auto\b/g, ' box ');
    ORDINE_CONCETTI.forEach(function (k) {
      if (!CONCETTI[k].re.test(t)) return;
      if (k === 'casa' && /\b(prima|seconda) casa\b/.test(t) && !/\b(cas[ae]|abitazion\w*)\b/.test(t.replace(/\b(prima|seconda) casa\b/g, ' '))) return;
      if (k === 'commerciale' && l.indexOf('negozio') >= 0) return;
      l.push(k);
    });
    // "casa" è generica: se c'è un tipo più preciso (appartamento, villa...) vale quello
    if (l.length > 1 && l.indexOf('casa') >= 0) l.splice(l.indexOf('casa'), 1);
    return l;
  }
  /* Caratteristiche chieste ("con giardino", "vicino al mare", "da ristrutturare"): chiavi di Estrai.caratteristiche.
   * Nelle aste si cercano nel campo caratteristiche (letto dalla descrizione dell'avviso durante la raccolta) e nel titolo.
   * "parola" è quella che si passa alla ricerca per parole dell'elenco e della mappa. */
  var CARATT = {
    giardino: { re: /\bgiardin[oi]\b/, nome: 'giardino', parola: 'giardin' },
    terrazzo: { re: /\bterrazz\w*/, nome: 'terrazzo', parola: 'terrazz' },
    balcone: { re: /\bbalcon\w*/, nome: 'balcone', parola: 'balcon' },
    box: { re: /\b(box|garage|autorimess[ae]|post[oi] auto)\b/, nome: 'box o posto auto', parola: 'box' },
    cantina: { re: /\bcantin[ae]\b/, nome: 'cantina', parola: 'cantin' },
    ascensore: { re: /\bascensor[ei]\b/, nome: 'ascensore', parola: 'ascensor' },
    piscina: { re: /\bpiscin[ae]\b/, nome: 'piscina', parola: 'piscin' },
    mare: { re: /\b(?:(?:vista|fronte|sul|dal|al|zona|riva al|in riva al|verso il|vicin\w* al|vicin\w* il)\s+mare|lungomare)\b/, nome: 'vicino al mare', parola: 'mare' },
    lago: { re: /\b(?:vista|fronte|sul|dal|al|riva al|in riva al|vicin\w* al|vicin\w* il)\s+lago\b/, nome: 'vicino al lago', parola: 'lago' },
    ristrutturare: { re: /\b(da ristrutturare|ristrutturar\w*|da sistemare|da rimettere a posto|rudere|ruderi|al grezzo|da recuperare)\b/, nome: 'da ristrutturare', parola: 'ristruttur' }
  };
  var ORDINE_CARATT = ['giardino', 'terrazzo', 'balcone', 'box', 'cantina', 'ascensore', 'piscina', 'mare', 'lago', 'ristrutturare'];
  // "box" è una caratteristica solo se accompagna un altro immobile ("appartamento con box"); da solo è il tipo di immobile
  var RE_CON_BOX = /\b(?:con|e|piu|oltre al?|compres[oi]|inclus[oi]|dotat[oaie] di|abbia|anche)\s+(?:\w+mente\s+)?(?:(?:il|un|l|doppio|due|un doppio)\s+)?(box|garage|autorimess[ae]|post[oi] auto)\b/;
  function caratteristicheDa(w) {
    var out = [], t = w;
    ORDINE_CARATT.forEach(function (k) {
      var re = k === 'box' ? RE_CON_BOX : CARATT[k].re, m = t.match(re);
      if (!m) return;
      var prima = t.slice(Math.max(0, m.index - 14), m.index);
      if (/\b(senza|non|no|niente)\s+(?:\w+\s+)?$/.test(prima)) return;   // "senza ascensore", "non da ristrutturare"
      if (k === 'box') {
        var resto = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length);
        if (!concettiDa(resto).filter(function (c) { return c !== 'box'; }).length) return;
      }
      out.push(k);
      t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length);
    });
    // "senza box", "niente garage": non è il tipo di immobile cercato
    t = t.replace(/\b(?:senza|niente|no)\s+(?:(?:il|la|l|lo|un|una|i|le|gli)\s+)?(?:box|garage|autorimess[ae]|post[oi] auto)\b/g, ' ');
    return { chiavi: out, resto: t };
  }
  // "con giardino e box o posto auto, vicino al mare"
  function testoCaratt(l) {
    var con = [], altre = [];
    (l || []).forEach(function (k) { if (!CARATT[k]) return; (/^(vicino|da) /.test(CARATT[k].nome) ? altre : con).push(CARATT[k].nome); });
    var parti = [];
    if (con.length) parti.push('con ' + (con.length > 1 ? con.slice(0, -1).join(', ') + ' e ' + con[con.length - 1] : con[0]));
    return parti.concat(altre).join(', ');
  }
  // caratteristiche di un'asta: campo della raccolta più quelle scritte nel titolo (stesse regole, js/estrai.js)
  function caratteristicheAsta(a) {
    if (a._caratt === undefined) {
      var E = modulo('Estrai'), dalTitolo = E && E.caratteristiche ? E.caratteristiche(a.titolo || '') : [];
      a._caratt = unici((Array.isArray(a.caratteristiche) ? a.caratteristiche : []).concat(dalTitolo));
    }
    return a._caratt;
  }

  function categoriaDa(w, concetti) {
    var t = w.replace(/\bpost[oi] auto\b/g, ' ').replace(/\bauto(rimess\w*|veicol\w*)\b/g, ' ');
    if (concetti.length) return 'immobile';
    if (CATEGORIE.moto.test(t)) return 'moto';
    if (CATEGORIE.auto.test(t)) return 'auto';
    if (CATEGORIE.beni.test(t)) return 'beni';
    if (CATEGORIE.immobile.test(t)) return 'immobile';
    return null;
  }

  // voce della guida o delle domande generali (SAPERE) con la frase più lunga contenuta nella domanda
  function voceGuida(w) {
    var migliore = null, punti = 0;
    GUIDA.concat(SAPERE).forEach(function (g) {
      g.domande.forEach(function (d) {
        var k = piatto(d);
        if (k && (' ' + w + ' ').indexOf(' ' + k + ' ') >= 0 && k.length > punti) { punti = k.length; migliore = g; }
      });
    });
    return migliore;
  }

  /* Analisi completa del testo: tutti i parametri che si riconoscono, a prescindere dall'intento. */
  function analizza(testo, ctx, memoria) {
    ctx = ctx || {};
    var oggi = ctx.oggi || oggiLocale();
    var grezzo = String(testo == null ? '' : testo);
    var n = norm(grezzo).replace(/\bun milione\b/g, '1 milione').replace(/\bmezzo milione\b/g, '0,5 milioni');
    var date = leggiDate(n, oggi);
    var spazi = date.spazi.slice(), m, re;
    re = /\bpvp[-\s]?\d+|\b(?:asta|lotto|annuncio|inserzione|id)\s*(?:n\.?|n°|nr\.?|numero)?\s*\d{5,}|\bart(?:icol[oi])?\.?\s*\d+(?:\s*-?\s*(?:bis|ter))?|\b(?:euro|classe)\s*[0-6]\b|\b(?:asta|tentativo)\s+n\.?\s*\d\b/g;
    while ((m = re.exec(n))) spazi.push([m.index, m.index + m[0].length]);
    var n2 = maschera(n, spazi);
    var tutti = numeri(n2), soldi = importi(tutti);
    var w = piatto(n2);
    var ind = indiceLuoghi(ctx.aste);
    var luoghi = trovaLuoghi(grezzo, w, ind);
    // le parole del luogo non contano per tipi e categorie ("Villa Literno", "Casale Monferrato")
    var parole = w.split(' ');
    luoghi.forEach(function (l) { for (var k = l.i; k >= 0 && k < l.i + l.len; k++) parole[k] = ''; });
    var w2 = ' ' + parole.join(' ').replace(/\s+/g, ' ').trim() + ' ';
    // caratteristiche ("con giardino", "con box", "vicino al mare"): le loro parole non contano per tipi e categorie
    var car = caratteristicheDa(w2);
    var concetti = concettiDa(car.resto), categoria = categoriaDa(car.resto, concetti);
    function primo(unita, max) { var x = tutti.filter(function (y) { return y.unita === unita && (!max || y.v <= max); })[0]; return x ? x.v : null; }
    var tasso = /\b(scont\w*|ribass\w*)\b/.test(w) ? null : primo('pct', 25);
    if (tasso == null && (m = w.match(/\btasso (?:del |di |al |fisso (?:del |al )?|variabile (?:del |al )?)?(\d+(?: \d+)?)\b/))) { var tv = parseFloat(m[1].replace(' ', '.')); if (tv < 25) tasso = tv; }
    var anni = primo('anni', 50);
    if (anni == null && (m = w.match(/\b(dieci|quindici|venti|venticinque|trenta|quaranta) anni\b/))) anni = NUMERI_PAROLA[m[1]];
    if (anni == null && (m = w.match(/\b(ventennale|trentennale|quindicennale|decennale)\b/))) anni = { decennale: 10, quindicennale: 15, ventennale: 20, trentennale: 30 }[m[1]];
    var mq = tutti.filter(function (x) { return x.unita === 'mq'; })[0];
    var kw = primo('kw'), cv = primo('cv');
    var pMin = null;
    if ((m = w.match(/\b(?:punteggio|voto) (?:almeno |minimo |sopra |oltre |di almeno |superiore a |maggiore di |da )?(?:il |i |a |di )?(\d{1,3})\b/))) pMin = Math.min(100, +m[1]);
    else if (/\b(?:voto|punteggio) (?:molto |piu )?(?:alto|buono|ottimo)\b|\b(?:buon|bel) (?:voto|punteggio)\b/.test(w)) pMin = 55;
    else if (RE.ottimi.test(w)) pMin = 75;
    else if (/\b(buon[ie]? affar[ei]|affar[ei]|buon[ei] occasion[ei]|occasion[ei]|conveniente|convenienti|affare)\b/.test(w)) pMin = 55;
    var ordina = null;
    if (/\b(piu economic\w*|meno car\w*|prezzo piu basso|prezzi piu bassi|ordina\w* per prezzo|dal prezzo piu basso|costano meno|costa (?:di )?meno|economic\w*|a poco prezzo|a poco|che costano poco|costa poco|low cost|prezzi bassi|prezzo basso|a buon mercato|meno costos\w*)\b/.test(w)) ordina = 'prezzo';
    else if (/\b(piu vicin\w* (nel tempo|come data)|per data|prima data|ordina\w* per data|in scadenza|scadono prima|le prossime aste)\b/.test(w)) ordina = 'data';
    else if (/\b(piu scontat\w*|sconto maggiore|sconto piu alto|maggiore sconto|maggior sconto|(?:miglior|migliore|piu) sconto|sconti (?:migliori|maggiori|piu alti)|migliori sconti|per sconto|ordina\w* per sconto)\b/.test(w)) ordina = 'sconto';
    else if (/\b(per punteggio|ordina\w* per punteggio|punteggio piu alto|le migliori|(?:la|l) asta migliore|migliori? ast[ae])\b/.test(w)) ordina = 'punteggio';
    else if (/\b(piu grand[ei]|piu metri|dal piu grande)\b/.test(w)) ordina = 'mq';
    else if (/\b(?:prezzo al m(?:etro|q)\w*|costo al m(?:etro|q)\w*|al metro quadro) (?:piu basso|minore|migliore)\b/.test(w)) ordina = 'euromq';
    var ordinale = null;
    if ((m = w.match(/\b(?:la|il|l)\s+(prima|primo|seconda|secondo|terza|terzo|quarta|quarto|quinta|quinto|sesta|sesto|ultima|ultimo)\b(?!\s+(casa|asta|offerta|rata))/))) ordinale = m[1];
    else if ((m = w.match(/\b(?:numero|n)\s*([1-6])\b/))) ordinale = +m[1];
    return {
      grezzo: grezzo, n: n2, w: ' ' + w + ' ', w2: w2, oggi: oggi, date: date, numeri: tutti, soldi: soldi, luoghi: luoghi,
      concetti: concetti, categoria: categoria, tasso: tasso != null ? tasso / 100 : null, anni: anni, mq: mq, kw: kw != null ? kw : cv != null ? Math.round(cv * 0.7355) : null,
      daCv: kw == null && cv != null, punteggioMin: pMin, ordina: ordina, regime: regimeDa(' ' + w + ' '), id: idDa(grezzo, ctx), ordinale: ordinale,
      caratteristiche: car.chiavi, inAffitto: /\b(in affitto|affittasi|prendere in affitto|da prendere in affitto|cerco in affitto)\b/.test(w),
      piu: inPiu(w, tutti), paesaggio: (w2.match(/\b(montagna|collina|campagna|pianura)\b/) || [])[1] || null,
      locali: /\b(\d+|una|un|due|tre|quattro|cinque|sei) (camer[ae]|stanz[ae]|local[ei]|van[oi]|bagn[oi])\b|\bcamer[ae] da letto\b|\b(bilocal|trilocal|quadrilocal|monolocal)\w*/.test(w)
    };
  }

  /* Filtri che si dicono a parole (js/filtri.js): prezzo al metro quadro, sconto minimo, numero di asta, rischi da evitare, novità. */
  var ORDINALI_ASTA = { prima: 1, primo: 1, seconda: 2, secondo: 2, terza: 3, terzo: 3, quarta: 4, quarto: 4, quinta: 5, quinto: 5, sesta: 6, sesto: 6 };
  var SENZA = [['abusi', /(abus\w*|difformita|irregolarita)/], ['quota', /(quot[ae]|diritti parziali|comproprietari?)/], ['vincoli', /(vincol\w*|servitu)/],
    ['condominio', /(debiti (?:di |con il )?condomini\w*|(?:spese |debiti |arretrati )(?:condominiali|di condominio)(?: arretrat[ei])?|arretrati)/], ['degrado', /(lavori da (?:fare|finire)|degrado|rudere|ruderi)/], ['superficie', /diritto di superficie/]];
  function inPiu(w, nums) {
    var o = {}, m;
    var e = nums.filter(function (x) { return x.unita === 'euromq'; })[0];
    if (e) o.euroMqMax = e.v;
    var s = /\b(scont\w*|ribass\w*)\b/.test(w) ? nums.filter(function (x) { return x.unita === 'pct' && x.v < 100; })[0] : null;
    if (s) o.scontoMin = Math.round(s.v);
    if ((m = w.match(/\b(?:al|alla|dal|dalla|almeno al?|almeno)?\s*(seconda|secondo|terza|terzo|quarta|quarto|quinta|quinto|sesta|sesto) (?:asta|tentativo|vendita|ribasso)\b/))) o.tentativoMin = ORDINALI_ASTA[m[1]];
    else if ((m = w.match(/\b(\d{1,2}|due|tre|quattro|cinque) (?:volte|tentativi|aste) (?:andat[ei] )?(?:desert[ei]|a vuoto)\b/)) || (m = w.match(/\b(?:desert[ei]|a vuoto) (\d{1,2}|due|tre|quattro|cinque) volte\b/))) o.tentativoMin = quanti(m[1]) + 1;
    else if (/\b(?:aste|immobili|case|appartamenti|lotti|terreni|ville|quali|quelle)\b.*\b(desert[ei]|a vuoto|invendut[ei]|ribassat[ei])\b/.test(w) && !/\b(cosa|che) succede\b|\bse \b/.test(w)) o.tentativoMin = /\b(tante|piu|molte|diverse|parecchie) volte\b/.test(w) ? 4 : 2;
    if (/\b(?:senza|zero|nessun|nessuno|niente|no) (?:\w+ )?(?:rischi\w*|problem\w*|sorpres\w*|criticita|fregatur\w*|guai|grane|rogne)\b|\b(?:pulit[aeio]|sicur[aeio] da comprare|tranquill[aeio])\b/.test(w)) o.pulite = true;
    var no = SENZA.filter(function (x) { return new RegExp('\\b(?:senza|niente|no|non|nessun\\w*) (?:avere |con |una |un |di |alcun\\w* )?' + x[1].source + '\\b').test(w); }).map(function (x) { return x[0]; });
    if (/\b(?:intera|piena|tutta la) proprieta\b|\bproprieta (?:intera|piena)\b/.test(w) && no.indexOf('quota') < 0) no.push('quota');
    if (no.length) o.senza = no;
    if (/\b(novita|di nuovo|appena (?:pubblicat|arrivat|uscit|inserit)\w*|nuov[ei] aste|aste nuove|ultime (?:arrivate|aste|pubblicate|uscite|novita)|ultimi (?:arrivi|annunci)|nuovi (?:annunci|immobili|arrivi|lotti)|nuove (?:uscite|vendite)|pubblicat[ei] (?:oggi|ieri|da poco|di recente))\b/.test(w)) o.nuove = true;
    return o;
  }

  /* Luoghi: uno, più d'uno ("a Como o Lecco", "a Bari, Lecce e Taranto") oppure una distanza ("entro 30 km da Firenze"). */
  function luoghiCerca(x, p, aste) {
    var l = x.luoghi.map(function (y) { return luogoDa(y.voce); });
    if (!l.length) return;
    var km = x.n.match(/(\d{1,3})\s*(?:km|chilometri|kilometri)\b/), vicino = /\b(vicin\w* a|vicino|nei dintorni|dintorni di|intorno a|attorno a|nei pressi|zona di)\b/.test(x.w) && !/\bvicin\w* (?:al|alla) (?:mare|lago|stazione|centro)\b/.test(x.w);
    var pos = (km || vicino) && !l[0].regione ? modulo('Filtri').posizione(l[0], aste) : null;
    if (!pos && (km || vicino) && l[0].comune) pos = modulo('Filtri').posizione(l[0], aste);
    if (pos) { p.vicino = { lat: pos[0], lng: pos[1], km: km ? Math.min(300, +km[1]) : 20, nome: nomeLuogo(l[0]).replace(/^(a|ad|in|nelle|nella) /, '') }; return; }
    if (l.length > 1) { p.luoghi = l; return; }
    for (var k in l[0]) if (l[0][k]) p[k] = l[0][k];
  }

  function parametriCerca(x, aste) {
    var p = {};
    if (x.categoria) p.categoria = x.categoria;
    if (x.concetti.length) p.parole = x.concetti.slice();
    luoghiCerca(x, p, aste);
    for (var h in x.piu) p[h] = x.piu[h];
    if (p.tentativoMin && !x.ordina && !x.piu.scontoMin && /\bvolte\b/.test(x.w)) p.ordina = 'tentativo';
    var lim = limitiPrezzo(x.soldi);
    if (lim.min) p.prezzoMin = lim.min;
    if (lim.max) p.prezzoMax = lim.max;
    if (RE.libere.test(x.w2) && !RE.occupate.test(x.w2)) p.soloLibere = true;
    if (x.punteggioMin) p.punteggioMin = x.punteggioMin;
    if (x.date.dal) p.dal = x.date.dal;
    if (x.date.al) { p.al = x.date.al; p.entroGiorni = x.date.entroGiorni; }
    if (x.date.oggi && !RE.affari.test(x.w) && !p.nuove) { p.dal = p.al = x.oggi; p.entroGiorni = 0; }
    if (x.ordina) p.ordina = x.ordina;
    if (x.mq) {
      if (/(fino a|sotto|meno di|massimo|max|al massimo|non oltre)\s*(i\s*)?$/.test(x.mq.prima)) p.mqMax = x.mq.v; else p.mqMin = x.mq.v;
    }
    if (x.caratteristiche && x.caratteristiche.length) p.caratteristiche = x.caratteristiche.slice();
    return p;
  }

  // richieste di allargare la ricerca precedente ("e anche occupati?", "e senza limite di prezzo?")
  function allarga(w) {
    var o = {};
    if (RE.occupate.test(w)) o.soloLibere = true;
    if (/\b(senza|nessun) limit\w* di prezzo\b|\b(qualsiasi|ogni) prezzo\b|\bsenza (budget|limite)\b/.test(w)) o.prezzo = true;
    if (/\b(qualsiasi|ogni|senza) punteggio\b|\banche (con )?punteggio bass\w*\b|\banche senza punteggio\b/.test(w)) o.punteggio = true;
    if (/\b(qualsiasi|ogni) data\b|\bsenza (limit\w* di )?data\b|\bin qualsiasi momento\b/.test(w)) o.data = true;
    if (/\b(qualsiasi|ogni) (superficie|metratura|dimensione)\b/.test(w)) o.mq = true;
    if (/\bsenza (?:altri|questi|gli altri) filtri\b/.test(w)) o.inPiu = true;
    if (/\btutta la provincia\b/.test(w)) o.provincia = true;
    if (/\btutta la regione\b/.test(w)) o.regione = true;
    if (/\b(tutta italia|in italia|ovunque|qualsiasi zona|ogni zona|in tutta italia)\b/.test(w)) o.luogo = true;
    if (/\b(qualsiasi|ogni) tipo\b|\btutti i tipi\b/.test(w)) o.tipo = true;
    // "e senza le caratteristiche?", "e senza giardino?": solo come seguito ("case senza ascensore a Bari" è una ricerca nuova)
    if (RE.seguito.test(w) || /^\s*senza\b/.test(w)) {
      var mc, tolte = [], re = /\bsenza (?:(?:il|la|l|lo|i|le|un|una|vista|essere|al|sul|vicino|filtro|filtri|sulle|delle|queste)\s+)*(giardin|terrazz|balcon|box|garage|post[oi] auto|cantin|ascensor|piscin|mare|lago|ristruttur|caratteristich)\w*/g;
      while ((mc = re.exec(w))) tolte.push({ giardin: 'giardino', terrazz: 'terrazzo', balcon: 'balcone', garage: 'box', cantin: 'cantina', ascensor: 'ascensore', piscin: 'piscina', ristruttur: 'ristrutturare', caratteristich: 'tutte' }[mc[1]] || (/auto$/.test(mc[1]) ? 'box' : mc[1]));
      if (tolte.length) o.caratt = tolte;
    }
    return o;
  }
  function vuoto(o) { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) return false; return true; }

  function unisciCerca(vecchi, nuovi, w) {
    var p = copia(vecchi), k;
    var al = allarga(w);
    if (nuovi.comune || nuovi.provincia || nuovi.regione || nuovi.luoghi || nuovi.vicino) { delete p.comune; delete p.provincia; delete p.regione; delete p.luoghi; delete p.vicino; }
    if (nuovi.parole) delete p.categoria;
    if (nuovi.prezzoMin || nuovi.prezzoMax) { delete p.prezzoMin; delete p.prezzoMax; }
    if (nuovi.dal || nuovi.al) { delete p.dal; delete p.al; delete p.entroGiorni; }
    if (nuovi.mqMin || nuovi.mqMax) { delete p.mqMin; delete p.mqMax; }
    for (k in nuovi) p[k] = nuovi[k];
    if (al.soloLibere) delete p.soloLibere;
    if (al.prezzo) { delete p.prezzoMin; delete p.prezzoMax; }
    if (al.punteggio) delete p.punteggioMin;
    if (al.data) { delete p.dal; delete p.al; delete p.entroGiorni; }
    if (al.mq) { delete p.mqMin; delete p.mqMax; }
    if (al.provincia && p.comune) delete p.comune;
    if (al.regione) { delete p.comune; delete p.provincia; }
    if (al.luogo) { delete p.comune; delete p.provincia; delete p.regione; delete p.luoghi; delete p.vicino; }
    if (al.inPiu) { ['euroMqMax', 'scontoMin', 'tentativoMin', 'pulite', 'senza', 'nuove'].forEach(function (k) { delete p[k]; }); }
    if (al.tipo) delete p.parole;
    if (al.caratt && p.caratteristiche) {
      p.caratteristiche = al.caratt.indexOf('tutte') >= 0 ? [] : p.caratteristiche.filter(function (k) { return al.caratt.indexOf(k) < 0; });
      if (!p.caratteristiche.length) delete p.caratteristiche;
    }
    return p;
  }

  function intentoForte(x) {
    if (x.id) return true;
    if (RE.mutuo.test(x.w) || RE.affari.test(x.w)) return true;
    if (voceGuida(x.w) && RE.domanda.test(x.w)) return true;
    if (RE.rendimento.test(x.w2) && x.soldi.length) return true;
    return false;
  }

  /* Intento e parametri. memoria: quella della risposta precedente (domande di seguito).
   * Le parole scritte male si correggono prima (correggi): l'esito riporta le correzioni fatte. */
  function capisci(testo, ctx, memoria) {
    ctx = ctx || {};
    memoria = memoria || {};
    var corr = correggi(testo, ctx);
    var x = analizza(corr.testo, ctx, memoria);
    var w = x.w, segue = RE.seguito.test(w), out;
    function esito(intento, parametri, extra) {
      var o = { intento: intento, parametri: parametri || {} };
      if (extra) for (var k in extra) o[k] = extra[k];
      o.analisi = x; o.correzioni = corr.correzioni; o.forse = corr.forse;
      if (RE.mappa.test(w)) o.mappa = true;
      return o;
    }
    var soldi = x.soldi;

    // 1. un'asta precisa (anche il solo codice, "pvp-1234567", come suggerisce l'aiuto: prima era "aiuto")
    if (x.id) {
      var due = idTutti(x.grezzo, ctx);
      if (due.length > 1) return esito('confronto', { ids: due.slice(0, 4) });
      if (RE.costi.test(w.replace(/ (?:mi )?conviene /g, ' ')) || /\bquanto costa\b/.test(w)) return esito('costi', costiDa(x, { id: x.id }));
      if (RE.rendimento.test(x.w2)) return esito('rendimento', rendimentoDa(x, { id: x.id }));
      return esito('spiega', { id: x.id });
    }
    if (!w.trim()) return esito('aiuto');
    // "spiegami la prima" dopo una ricerca
    if (x.ordinale && memoria.ids && memoria.ids.length && !soldi.length) {
      var ord = { prima: 0, primo: 0, seconda: 1, secondo: 1, terza: 2, terzo: 2, quarta: 3, quarto: 3, quinta: 4, quinto: 4, sesta: 5, sesto: 5 };
      var k = typeof x.ordinale === 'number' ? x.ordinale - 1 : x.ordinale.indexOf('ultim') === 0 ? memoria.ids.length - 1 : ord[x.ordinale];
      if (memoria.ids[k]) return esito('spiega', { id: memoria.ids[k] });
    }
    // "spiegami la prima" quando l'ultima ricerca non ha trovato niente
    if (x.ordinale && !soldi.length && (!memoria.ids || !memoria.ids.length) && /\b(spieg\w*|apri\w*|dimmi|parlami|mostra\w*|com e|com era)\b/.test(w)) return esito('nessuna-asta');
    // 2. domande che completano una richiesta lasciata a metà (tasso e durata del mutuo, kW dell'auto, importo, consiglio)
    if (memoria.attesa === 'mutuo' && (x.tasso != null || x.anni != null || soldi.length) && !x.id) {
      return esito('mutuo', mutuoDa(x, memoria.mutuo), { seguito: true });
    }
    if (memoria.attesa === 'veicolo' && (x.kw != null || x.luoghi.length)) return esito('costi', costiDa(x, memoria.costi), { seguito: true });
    if (memoria.attesa === 'costi' && soldi.length) return esito('costi', costiDa(x, memoria.costi), { seguito: true });
    if (memoria.attesa === 'rendimento' && soldi.length) return esito('rendimento', rendimentoDa(x, memoria.rendimento), { seguito: true });
    // consiglio: le risposte alle sue domande (budget, zona, scopo) e, dopo le aste proposte, i cambi di budget, zona o scopo
    // ("e per affittarlo?", "e con 150 mila?"). "e solo liberi?" resta una ricerca (consiglioDa non lo conta come nuovo);
    // un calcolo, una statistica o una domanda sulla procedura non sono una risposta al consiglio
    if (memoria.consiglio && (memoria.attesa === 'consiglio' || segue || scopoDa(w)) && !altraDomanda(x)) {
      var cs = consiglioDa(x, memoria.consiglio);
      if (cs.nuovo) return esito('consiglio', cs.p, { seguito: true });
    }
    if (memoria.intento === 'guida' && memoria.guida && RE.dopo.test(w)) {
      var pos = GUIDA.map(function (g) { return g.id; }).indexOf(memoria.guida);
      if (pos >= 0 && pos + 1 < GUIDA.length) return esito('guida', { voce: GUIDA[pos + 1].id });
    }
    // "conviene?", "è un buon affare?" subito dopo aver parlato di un'asta: si rispiega quell'asta
    if (memoria.ultimaAsta && RE.affare.test(w) && !soldi.length && !x.luoghi.length && !x.concetti.length) return esito('spiega', { id: memoria.ultimaAsta });

    // 3. guida alla procedura (domande sul "come", senza importi; cauzione e offerta minima anche con un importo);
    //    domande generali (SAPERE) solo se è davvero una domanda o non c'è altro da cercare
    var cercaP = parametriCerca(x, ctx.aste);
    var g = voceGuida(w);
    // con un filtro da ricerca (prezzo, punteggio, libere, date, ordine, caratteristiche) è una ricerca anche con il "?":
    // "aste con il punteggio più alto a Milano?" non chiede come funziona il punteggio
    var filtriRicerca = cercaP.punteggioMin || cercaP.prezzoMin || cercaP.prezzoMax || cercaP.soloLibere || cercaP.dal || cercaP.al || cercaP.ordina ||
      cercaP.mqMin || cercaP.mqMax || cercaP.caratteristiche || cercaP.euroMqMax || cercaP.scontoMin || cercaP.nuove || cercaP.vicino || cercaP.luoghi ||
      ((cercaP.tentativoMin || cercaP.pulite || cercaP.senza) && (x.concetti.length || x.luoghi.length || /\b(?:aste|immobili)\b/.test(w)));
    if (g && SAPERE.indexOf(g) >= 0 && (filtriRicerca || !(RE.domanda.test(w) || /\?/.test(x.grezzo) || vuoto(cercaP)))) g = null;
    // "dove conviene comprare?" chiede un consiglio, "mi conviene il mutuo?" il mutuo, non se l'asta conviene
    if (g && g.id === 'conviene' && (/\bdove conviene\b/.test(w) || RE.mutuo.test(w) || soldi.length)) g = null;
    if (g && (RE.domanda.test(w) || !soldi.length) && !(memoria.intento === 'costi' && segue && soldi.length)) {
      var conImporto = (g.id === 'cauzione' || g.id === 'offerta-minima') && soldi.length;
      if (!soldi.length || conImporto) {
        if (!(g.id === 'mutuo' && x.tasso != null) && !(g.id === 'costi' && soldi.length)) return esito('guida', { voce: g.id, importo: conImporto ? soldi[0].v : null });
      }
    }
    // 3b. consiglio guidato ("cosa mi consigli?", "ho 60.000 €, voglio una rendita in Liguria")
    if (RE.consiglio.test(w) && !RE.mutuo.test(w)) return esito('consiglio', consiglioDa(x, null).p);
    if (/^\s*(ho|avrei|dispongo di|posso spendere|ho un budget di|il mio budget e|budget di|budget)\b/.test(w) && soldi.length && !x.luoghi.length && !x.concetti.length && !x.categoria &&
        !RE.mutuo.test(w) && !RE.costi.test(w) && !RE.rendimento.test(x.w2)) return esito('consiglio', consiglioDa(x, null).p);
    // 4. seguiti di un calcolo
    if (memoria.intento === 'costi' && memoria.costi && (segue || !intentoForte(x)) &&
        (!vuoto(x.regime) || soldi.length || x.kw != null) && !RE.mutuo.test(w) && !(x.concetti.length && x.luoghi.length)) {
      return esito('costi', costiDa(x, memoria.costi), { seguito: true });
    }
    if (memoria.intento === 'mutuo' && memoria.mutuo && (segue || !intentoForte(x)) && (x.tasso != null || x.anni != null || soldi.length) && !RE.costi.test(w)) {
      return esito('mutuo', mutuoDa(x, memoria.mutuo), { seguito: true });
    }
    if (memoria.intento === 'rendimento' && memoria.rendimento && segue && (soldi.length || /\bcedolare\b/.test(w))) {
      return esito('rendimento', rendimentoDa(x, memoria.rendimento), { seguito: true });
    }
    if (memoria.ultimaAsta && (segue || /^\s*(quanto costa|e quanto costa|quanto costerebbe|costi)\b/.test(w)) && (RE.costi.test(w) || !vuoto(x.regime)) && !soldi.length) {
      return esito('costi', costiDa(x, { id: memoria.ultimaAsta }), { seguito: true });
    }

    // 4a. classifica delle province: dove costa meno, dove ci sono più aste o più affari
    var mc = w.match(/\b(?:dove|in che (?:zona|citta|provincia|regione)|in qual[ei] (?:zona|citta|provincia|regione)|qual(?:e|i| e)? (?:sono |e )?(?:le |la )?(?:zon[ae]|citta|provinc[ei]a?|region[ei])) (.*)$/);
    if (mc && !RE.mutuo.test(w) && !soldi.length && !x.id) {
      var q = mc[1], per = /\b(cost\w* (?:di )?meno|meno car\w*|piu economic\w*|prezz\w* piu bass\w*|si spende (?:di )?meno|piu conveniente)\b/.test(q) ? 'euromq' : /\b(cost\w* (?:di )?piu|piu car\w*|prezz\w* piu alt\w*)\b/.test(q) ? 'caro' :
        /\b(piu|maggior numero di|tant[ei]) (?:buon[ie]? )?(?:affari|occasioni)\b/.test(q) ? 'affari' : /\bpiu (?:aste|case|immobili|vendite)\b/.test(q) ? 'numero' : null;
      if (per) return esito('classifica', copiaCon(cercaP, { per: per, perRegione: /\bregion[ei]\b/.test(mc[0]) }));
    }

    // 4b. quante aste e prezzi medi ("quante case ci sono a Napoli?", "quanto costano in media gli appartamenti a Roma?");
    //     con i prezzi chiesti senza un importo (con un importo è il calcolo dei costi). Dopo una ricerca, "quante ce ne
    //     sono?" conta quella ricerca
    var soggetto = !!(x.concetti.length || x.categoria || x.caratteristiche.length || x.luoghi.length);
    var dopoRicerca = !!((memoria.intento === 'statistiche' || memoria.intento === 'cerca') && memoria.cerca);
    if (!RE.mutuo.test(w) && !RE.spese.test(w) && (RE.conta.test(w) || (RE.contaGenerica.test(w) && (soggetto || dopoRicerca)) ||
        (!soldi.length && (RE.media.test(w) || (RE.prezzi.test(w) && (soggetto || dopoRicerca)))))) {
      var baseStat = dopoRicerca && (segue || !soggetto) ? memoria.cerca : null;
      return esito('statistiche', baseStat ? unisciCerca(baseStat, cercaP, w) : cercaP, { seguito: !!baseStat });
    }
    // 5. mutuo
    if (RE.mutuo.test(w) && !(RE.cerca.test(w) && x.luoghi.length && !x.tasso)) return esito('mutuo', mutuoDa(x, null));
    // 6. rendimento da affitto (con importi e senza luogo: altrimenti è una ricerca)
    if (RE.rendimento.test(x.w2) && soldi.length && !x.luoghi.length && !x.inAffitto) return esito('rendimento', rendimentoDa(x, null));
    // 7. costi
    if ((RE.costi.test(w) || /\bquanto (costa|viene)\b/.test(w)) && (soldi.length || !(x.luoghi.length || x.concetti.length)) && !(RE.affari.test(w) && !soldi.length) && !x.caratteristiche.length) {
      return esito('costi', costiDa(x, null));
    }
    // 8. affari di oggi
    if (RE.affari.test(w) && (RE.oggi.test(w) || /\b(cacciatore|migliori affari|del giorno)\b/.test(w) || (!x.luoghi.length && !x.concetti.length && !x.categoria && !soldi.length && !x.date.al && !x.caratteristiche.length))) {
      var la = x.luoghi.length ? luogoDa(x.luoghi[0].voce) : {};
      return esito('affari', la);
    }
    // 9. ricerca (anche come seguito di quella precedente o delle statistiche)
    var haCerca = !vuoto(cercaP) || RE.cerca.test(w) || RE.libere.test(w);
    var base = memoria.intento === 'cerca' || memoria.intento === 'statistiche' || memoria.intento === 'consiglio' ? memoria.cerca : memoria.intento === 'affari' ? { punteggioMin: 55 } : null;
    var al = allarga(w);
    // è un seguito se lo dice ("e…", "solo…", "anche…"), se allarga un filtro, oppure se è una frase breve senza un
    // nuovo oggetto ("sotto i 100 mila", "a Lecce"); una domanda completa con luogo o altri filtri è una ricerca nuova
    var breve = String(testo || '').trim().split(/\s+/).length <= 4;   // sulla frase originale: date e importi letti escono da w
    var senzaOggetto = !cercaP.parole && !cercaP.categoria && (breve || !x.luoghi.length);
    if (base && (segue || !vuoto(al) || senzaOggetto) && (!vuoto(cercaP) || !vuoto(al))) {
      out = unisciCerca(base, cercaP, w);
      // "e a Milano?" dopo una statistica resta una statistica; "quali sono le più economiche?" chiede le aste
      return esito(memoria.intento === 'statistiche' && !cercaP.ordina ? 'statistiche' : 'cerca', out, { seguito: true });
    }
    if (haCerca && !vuoto(cercaP)) return esito('cerca', cercaP);
    if (RE.confuso.test(w)) return esito('confuso');
    if (RE.aiuto.test(w)) return esito('aiuto');
    if (RE.grazie.test(w) && !RE.saluto.test(w)) return esito('grazie');
    if (RE.saluto.test(w) || RE.grazie.test(w)) return esito('saluto');
    if (RE.cerca.test(w)) return esito('cerca', cercaP);
    if (g) return esito('guida', { voce: g.id });
    return esito('non-capito');
  }

  /* Consiglio guidato: budget, zona e scopo (viverci, affittare, rivendere), una domanda alla volta.
   * prec = memoria.consiglio. Restituisce { p, nuovo } (nuovo = la frase ha aggiunto qualcosa). */
  var RE_OVUNQUE = /\b(ovunque|dappertutto|tutta italia|in tutta italia|in italia|non importa|qualsiasi zona|ogni zona|indifferente|dove vuoi|dove capita)\b/;
  var RE_SCOPO = {
    vivere: /\b(viverci|vivere|abitare|abitarci|abitazione principale|prima casa|per me|per noi|per la mia famiglia|trasferirmi|trasferirci|andare a vivere|ci vado a vivere)\b/,
    affittare: /\b(affitt\w*|rendita|reddito|mettere a reddito|locare|locazione|b ?& ?b|bnb|airbnb|casa vacanze|case vacanza)\b/,
    rivendere: /\b(rivender\w*|rivendita|guadagnar\w*|speculare|speculazione|flipping|plusvalenza)\b/
  };
  function scopoDa(w) { return RE_SCOPO.rivendere.test(w) ? 'rivendere' : RE_SCOPO.vivere.test(w) ? 'vivere' : RE_SCOPO.affittare.test(w) ? 'affittare' : null; }
  // una domanda di altro tipo mentre si parla di un consiglio: un'asta, il mutuo, gli affari, una statistica, un calcolo dei
  // costi o del rendimento, la procedura ("100 mila per affittarlo" invece è una risposta)
  function altraDomanda(x) {
    var w = x.w;
    if (x.id || RE.affari.test(w) || RE.conta.test(w) || RE.contaGenerica.test(w) || RE.media.test(w)) return true;
    if (/\b(mutu[oi]|rata|rate|finanziament\w*|stipendio|prestito|quanto posso spendere|posso permettermi|quanto cost\w*|quanto (?:si )?spende|costo totale|in totale|impost\w*|tass[ae]|notai\w*|rendiment\w*|canone|cedolare)\b/.test(w)) return true;
    if (x.soldi.some(function (s) { return s.periodo; })) return true;
    return !!(voceGuida(w) && RE.domanda.test(w));
  }
  function consiglioDa(x, prec) {
    var c = copia(prec), nuovo = false, w = x.w;
    var lim = limitiPrezzo(x.soldi.filter(function (y) { return ['stipendio', 'altreRate', 'canone', 'spese', 'condominio', 'imu', 'rendita'].indexOf(y.ruolo) < 0 || (y.ruolo === 'canone' && y.v >= 5000 && !y.periodo); }));
    if (lim.max) { c.budget = lim.max; nuovo = true; }
    if (x.luoghi.length) { c.luogo = luogoDa(x.luoghi[0].voce); nuovo = true; }
    else if (RE_OVUNQUE.test(w)) { c.luogo = {}; nuovo = true; }
    var scopo = scopoDa(w);
    if (!scopo && c.chiesto === 'scopo' && /\b(non (lo )?so|vedremo|indifferente|qualsiasi|tutti|non importa|boh)\b/.test(w)) scopo = 'qualsiasi';
    if (scopo) { c.scopo = scopo; nuovo = true; }
    if (x.concetti.length) { c.parole = x.concetti.slice(); delete c.categoria; nuovo = true; }
    else if (x.categoria && x.categoria !== 'immobile') { c.categoria = x.categoria; nuovo = true; }
    if (x.caratteristiche.length) { c.caratteristiche = x.caratteristiche.slice(); nuovo = true; }
    return { p: c, nuovo: nuovo };
  }

  function costiDa(x, prec) {
    var p = copia(prec);
    delete p.mancano;
    var r = x.regime, k;
    for (k in r) p[k] = r[k];
    if (r.terreno && !p.nonAbitativo) p.tipoImmobile = 'terreno';
    if (x.concetti.length) {
      if (x.concetti.indexOf('terreno') >= 0) p.tipoImmobile = 'terreno';
      else if (x.concetti.some(function (c) { return NON_ABITATIVI.indexOf(c) >= 0; })) { p.tipoImmobile = 'non-abitativo'; p.nonAbitativo = true; }
      else p.tipoImmobile = 'abitazione';
    }
    if (x.categoria && x.categoria !== p.categoria && !(x.categoria === 'immobile' && p.categoria)) p.categoria = x.categoria;
    if (x.kw != null) { p.kw = x.kw; p.daCv = x.daCv; }
    if (x.luoghi.length) { var l = luogoDa(x.luoghi[0].voce); if (l.provincia) p.provincia = l.provincia; }
    var resto = [];
    x.soldi.forEach(function (s) {
      if (s.ruolo === 'offerta') p.offerta = s.v;
      else if (s.ruolo === 'lavori') p.lavori = s.v;
      else if (s.ruolo === 'condominio') p.condominio = s.v;
      else if (s.ruolo === 'valore') p.valoreMercato = s.v;
      else if (s.ruolo === 'rendita') p.rendita = s.v;
      else if (s.ruolo === 'spese' && /procedura|delegato|notaio/.test(s.prima + s.dopo)) p.speseProcedura = s.v;
      else resto.push(s);
    });
    if (resto.length) {
      // nuovo importo dell'asta: sostituisce il precedente (anche l'offerta, se non indicata a parte)
      var b = resto.filter(function (s) { return s.ruolo === 'base'; })[0] || resto[0];
      p.prezzoBase = b.v;
      if (!x.soldi.some(function (s) { return s.ruolo === 'offerta'; })) delete p.offerta;
      if (p.id && !x.id) delete p.id;
    }
    if (r.alMinimo) p.alMinimo = true;
    else if (resto.length || x.soldi.some(function (s) { return s.ruolo === 'offerta'; })) delete p.alMinimo;
    return p;
  }

  function mutuoDa(x, prec) {
    var p = copia(prec);
    delete p.mancano;
    if (x.tasso != null) p.tasso = x.tasso;
    if (x.anni != null) p.anni = x.anni;
    if (x.regime.primaCasa != null) p.primaCasa = x.regime.primaCasa;
    var resto = [];
    x.soldi.forEach(function (s) {
      if (s.ruolo === 'stipendio') p.stipendio = s.v;
      else if (s.ruolo === 'risparmi') p.risparmi = s.v;
      else if (s.ruolo === 'altreRate') p.altreRate = s.v;
      else if (s.periodo === 'mese' && !p.stipendio && RE.budget.test(x.w)) p.stipendio = s.v;
      else resto.push(s);
    });
    if (resto.length) p.capitale = resto[0].v;
    if (RE.budget.test(x.w) || p.stipendio) p.tipo = 'budget';
    else if (resto.length || !p.tipo) p.tipo = 'rata';
    return p;
  }

  function rendimentoDa(x, prec) {
    var p = copia(prec);
    var resto = [], spese = 0, conSpese = false;
    // "se affitto a 500 € al mese una casa da 70 mila": il secondo importo, senza "al mese", è il prezzo, non un altro canone
    var alMese = x.soldi.some(function (s) { return s.periodo === 'mese'; });
    x.soldi.forEach(function (s) {
      if ((s.ruolo === 'canone' && !(alMese && !s.periodo)) || (s.periodo === 'mese' && s.ruolo !== 'spese' && s.ruolo !== 'condominio' && s.ruolo !== 'imu')) {
        if (s.periodo === 'anno') { p.canoneAnno = s.v; delete p.canone; } else { p.canone = s.v; delete p.canoneAnno; }
      } else if (s.ruolo === 'spese' || s.ruolo === 'condominio' || s.ruolo === 'imu') { spese += s.periodo === 'mese' ? s.v * 12 : s.v; conSpese = true; }
      else resto.push(s);
    });
    if (conSpese) p.speseAnnue = spese;
    if (/\bcedolare\b/.test(x.w)) p.cedolare = /\bconcordat\w*\b/.test(x.w) ? 'concordato' : 'libero';
    if (/\bsenza (cedolare|tasse)\b/.test(x.w)) delete p.cedolare;
    if (resto.length) {
      resto.sort(function (a, b) { return a.v - b.v; });
      if (p.canone == null && p.canoneAnno == null && resto.length >= 2) { p.canone = resto[0].v; resto.shift(); }
      p.prezzo = resto[resto.length - 1].v;
      if (p.id && !x.id) delete p.id;
    }
    if (x.id) p.id = x.id;
    return p;
  }

  /* ---------- Risposte ---------- */

  function blocco(tipo, campi) { var b = { tipo: tipo }; for (var k in campi) b[k] = campi[k]; return b; }
  function testo(t) { return blocco('testo', { testo: t }); }
  function avviso(t) { return blocco('avviso', { testo: t }); }
  // chiude la risposta: suggerimenti prima delle fonti, fonti sempre per ultime e senza doppioni
  function chiudi(blocchi, fonti, suggerimenti) {
    var out = blocchi.filter(Boolean);
    if (suggerimenti && suggerimenti.length) out.push(blocco('suggerimenti', { voci: unici(suggerimenti).slice(0, 6) }));
    var visti = {}, voci = [];
    (fonti || []).forEach(function (f) {
      if (!f || !f.nome) return;
      var k = f.nome + '|' + (f.url || '');
      if (visti[k]) return;
      visti[k] = 1;
      var v = { nome: f.nome }; if (f.url) v.url = f.url; if (f.data) v.data = String(f.data).slice(0, 10);
      voci.push(v);
    });
    if (voci.length) out.push(blocco('fonti', { voci: voci }));
    return out;
  }

  function raccoltaDi(ctx) { return ctx.raccolta || (!NODE && root.ASTE_RACCOLTE) || null; }
  function dataDati(ctx) {
    var r = raccoltaDi(ctx);
    var d = ctx.aggiornato || (r && r.aggiornato) || (ctx.affari && ctx.affari.datiDel) || null;
    return d ? String(d).slice(0, 10) : null;
  }
  // fonte che l'ultima raccolta non ha aggiornato (errore o blocco): data dell'ultima raccolta riuscita, non quella del file
  function voceFonte(ctx, nome, etichetta, url) {
    var r = raccoltaDi(ctx), d = dataDati(ctx);
    var f = ((r && r.fonti) || []).filter(function (x) { return x.nome === nome; })[0];
    if (!f || (f.stato !== 'errore' && f.stato !== 'bloccata') || !f.ultimaRaccolta || isNaN(new Date(f.ultimaRaccolta))) return { nome: etichetta, url: url, data: d };
    var quando = d && d === ctx.oggi ? 'oggi' : d ? 'il ' + dataIt(d) : 'nell\'ultima raccolta';
    return { nome: etichetta + ' – ' + quando + ' nessun aggiornamento, aste dell\'ultima raccolta riuscita', url: url, data: String(f.ultimaRaccolta).slice(0, 10) };
  }
  function fontiAste(ctx, lista) {
    var f = [], fonti = {};
    (lista || []).forEach(function (a) { fonti[a.fonte || 'Portale Vendite Pubbliche'] = 1; });
    if (!lista || !lista.length || fonti['Portale Vendite Pubbliche']) f.push(voceFonte(ctx, 'Portale Vendite Pubbliche', 'Portale delle Vendite Pubbliche (Ministero della Giustizia)', URL_PVP));
    if (fonti['Agenzia del Demanio']) f.push(voceFonte(ctx, 'Agenzia del Demanio', 'Agenzia del Demanio – Gare e aste', 'https://www.agenziademanio.it/it/gare-aste/'));
    Object.keys(fonti).forEach(function (k) { if (k !== 'Portale Vendite Pubbliche' && k !== 'Agenzia del Demanio') f.push({ nome: k + ' (avviso indicato nella scheda)' }); });
    return f;
  }
  function fonteValore(chiave, ctx, categoria) {
    var r = raccoltaDi(ctx), sem = r && r.punteggio && r.punteggio.omi && r.punteggio.omi.semestre;
    if (chiave === 'omi' || chiave === 'omi-comune') {
      return { nome: 'Agenzia delle Entrate – Osservatorio del Mercato Immobiliare (OMI)' + (sem ? ', semestre ' + sem : '') + ', licenza CC BY 4.0' + (chiave === 'omi-comune' ? ' (valori tipici del comune)' : ''), url: URL_OMI };
    }
    var et = etichettaFonte(chiave, categoria);
    if (et) return { nome: 'Valore di mercato: ' + et };
    return null;
  }
  function fontiValori(lista, ctx) {
    var f = [];
    lista.forEach(function (a) { if (a.fonteValore) f.push(fonteValore(a.fonteValore, ctx, a.categoria)); });
    return f;
  }
  function regimeT(id, T) { return (T.immobili.regimi || []).filter(function (r) { return r.id === id; })[0] || null; }
  function fonteRegime(id, T, perche) { var r = regimeT(id, T); return r ? { nome: (perche ? perche + ': ' : 'Imposte (' + nomeRegime(r) + '): ') + r.fonte, url: r.url, data: r.verificato } : null; }
  function nomeRegime(r) { return r.nome.charAt(0).toLowerCase() + r.nome.slice(1) + ' – ' + r.gruppo.charAt(0).toLowerCase() + r.gruppo.slice(1); }

  var SUGGERIMENTI_BASE = ['Appartamenti a Bari sotto 150.000 €, solo liberi', 'Quali sono gli affari di oggi?', 'Quanto costa in totale un\'asta da 100.000 € come prima casa?',
    'Rata per 120.000 € in 25 anni al 3,5%', 'Come funziona la cauzione?', 'Affitto 600 € al mese su 100.000 €: che rendimento?'];

  /* --- Ricerca --- */

  function testoAsta(a) {
    if (a._consulente === undefined) a._consulente = ' ' + piatto([a.titolo, a.tipo, a.descrizione].join(' ')) + ' ';
    return a._consulente;
  }
  function passa(a, p, oggi) {
    if (a.dataAsta && a.dataAsta < oggi) return false;
    if ((p.dal || p.al) && !a.dataAsta) return false;
    if (p.categoria && a.categoria !== p.categoria) return false;
    if (p.regione && a.regione !== p.regione) return false;
    if (p.provincia && a.provincia !== p.provincia) return false;
    if (p.comune && a.comune !== p.comune) return false;
    if (p.prezzoMin && !(a.prezzoBase >= p.prezzoMin)) return false;
    if (p.prezzoMax && !(a.prezzoBase <= p.prezzoMax)) return false;
    if (p.soloLibere && a.stato !== 'libero') return false;
    if (p.dal && !(a.dataAsta >= p.dal)) return false;
    if (p.al && !(a.dataAsta <= p.al)) return false;
    if (p.caratteristiche && p.caratteristiche.length) {
      var ca = caratteristicheAsta(a);
      for (var j = 0; j < p.caratteristiche.length; j++) if (ca.indexOf(p.caratteristiche[j]) < 0) return false;
    }
    if (p.parole) for (var i = 0; i < p.parole.length; i++) {
      var c = CONCETTI[p.parole[i]];
      if (!c) continue;
      if (c.tipo ? !(c.tipo.test(a.tipo || '') || (p.parole[i] === 'casa' && c.re.test(testoAsta(a)) && a.categoria === 'immobile')) : !c.re.test(testoAsta(a))) return false;
    }
    return true;
  }
  // i filtri in più nel formato comune alle altre pagine (js/filtri.js): stessi risultati nell'elenco e sulla mappa
  function extraPagina(p) {
    var f = {}, X = modulo('Filtri');
    if (p.mqMin) f.mqMin = p.mqMin;
    if (p.mqMax) f.mqMax = p.mqMax;
    if (p.euroMqMax) f.euroMqMax = p.euroMqMax;
    if (p.tentativoMin) f.tentativo = p.tentativoMin;
    if (p.scontoMin) f.scontoMin = p.scontoMin;
    if (p.punteggioMin) f.voto = p.punteggioMin;
    if (p.pulite) f.pulite = '1';
    if (p.senza && p.senza.length) f.senza = p.senza.join(',');
    if (p.luoghi && p.luoghi.length) f.luoghi = X.scriviLuoghi(p.luoghi);
    if (p.vicino) f.vicino = [p.vicino.lat, p.vicino.lng, p.vicino.km, p.vicino.nome].join(',');
    return f;
  }
  function filtra(aste, p, oggi) {
    var inPiu = modulo('Filtri').prepara(extraPagina(p), aste || []), ieri = p.nuove ? piu(oggi, -1) : null;
    return (aste || []).filter(function (a) { return a && passa(a, p, oggi) && inPiu(a) && (!ieri || (a.pubblicata || a.vista || '') >= ieri); });
  }
  // 0 = valore affidabile (media/alta), 1 = valore poco affidabile, 2 = senza punteggio
  function gruppo(a) { return a.punteggio == null || !isFinite(a.punteggio) ? 2 : (a.affidabilita === 'media' || a.affidabilita === 'alta') ? 0 : 1; }
  function cmp(x, y) { return x < y ? -1 : x > y ? 1 : 0; }
  function ordinaAste(lista, ordina) {
    function perData(a, b) { return cmp(a.dataAsta || '9999', b.dataAsta || '9999'); }
    function sc(a) { return a.sconto != null && isFinite(a.sconto) ? a.sconto : -Infinity; }
    function fine(a, b) { return perData(a, b) || cmp(a.id, b.id); }
    return lista.slice().sort(function (a, b) {
      if (ordina === 'prezzo') { var pa = a.prezzoBase > 0 ? a.prezzoBase : Infinity, pb = b.prezzoBase > 0 ? b.prezzoBase : Infinity; return cmp(pa, pb) || fine(a, b); }
      if (ordina === 'data') return perData(a, b) || gruppo(a) - gruppo(b) || (b.punteggio || 0) - (a.punteggio || 0) || cmp(a.id, b.id);
      if (ordina === 'sconto') { var na = a.sconto == null ? 1 : 0, nb = b.sconto == null ? 1 : 0; return na - nb || gruppo(a) - gruppo(b) || sc(b) - sc(a) || fine(a, b); }
      if (ordina === 'mq' || ordina === 'tentativo') { var c = ordina === 'mq' ? 'superficieMq' : 'tentativo'; return (b[c] || 0) - (a[c] || 0) || fine(a, b); }
      if (ordina === 'euromq') { var ea = modulo('Filtri').euroMq(a), eb = modulo('Filtri').euroMq(b); return cmp(ea === null ? Infinity : ea, eb === null ? Infinity : eb) || fine(a, b); }
      return gruppo(a) - gruppo(b) || (b.punteggio || 0) - (a.punteggio || 0) || sc(b) - sc(a) || fine(a, b);
    });
  }
  function filtriPagina(p) {
    var f = {};
    if (p.categoria) f.cat = p.categoria;
    var t = (p.parole || []).map(function (k) { return CONCETTI[k] ? CONCETTI[k].testo : ''; })
      .concat((p.caratteristiche || []).map(function (k) { return CARATT[k] ? CARATT[k].parola : ''; })).filter(Boolean).join(' ');
    if (t) f.testo = t;
    if (p.regione) f.regione = p.regione;
    if (p.provincia) f.provincia = p.provincia;
    if (p.comune) f.comune = p.comune;
    if (p.prezzoMin) f.min = p.prezzoMin;
    if (p.prezzoMax) f.max = p.prezzoMax;
    if (p.soloLibere) f.stato = 'libero';
    var ex = extraPagina(p); for (var k in ex) f[k] = ex[k];
    if (p.nuove) f.nuove = true;
    if (p.punteggioMin) { f.punteggioMin = p.punteggioMin; f.soloConPunteggio = true; }
    if (p.dal) f.dal = p.dal;
    if (p.al) f.al = p.al;
    f.ordina = { punteggio: 'punteggio', prezzo: 'prezzo-asc', data: 'data', sconto: 'sconto', mq: 'mq', euromq: 'euromq', tentativo: 'tentativo' }[p.ordina || 'punteggio'];
    return f;
  }
  function soggetto(p) {
    if (p.parole && p.parole.length) {
      var l = p.parole.map(function (k) { return CONCETTI[k].nomi[1]; });
      return l.length > 1 ? l[0] + ' con ' + l.slice(1).join(' e ') : l[0];
    }
    return p.categoria ? NOMI_CATEGORIA[p.categoria] : 'aste';
  }
  function femminile(p) { return p.parole && p.parole.length ? !!CONCETTI[p.parole[0]].femminile : !p.categoria; }
  function descriviCerca(p) {
    var parti = [soggetto(p)];
    var luogo = p.luoghi ? p.luoghi.map(nomeLuogo).join(' o ') : p.vicino ? 'entro ' + p.vicino.km + ' km da ' + p.vicino.nome : nomeLuogo(p);
    if (luogo) parti[0] += ' ' + luogo;
    if (p.caratteristiche && p.caratteristiche.length) parti.push(testoCaratt(p.caratteristiche));
    if (p.prezzoMin && p.prezzoMax) parti.push('con prezzo base da ' + eur(p.prezzoMin) + ' a ' + eur(p.prezzoMax));
    else if (p.prezzoMax) parti.push('sotto ' + eur(p.prezzoMax));
    else if (p.prezzoMin) parti.push('sopra ' + eur(p.prezzoMin));
    if (p.mqMin) parti.push('di almeno ' + p.mqMin + ' mq');
    if (p.mqMax) parti.push('fino a ' + p.mqMax + ' mq');
    if (p.euroMqMax) parti.push('fino a ' + eur(p.euroMqMax) + ' al metro quadro');
    if (p.scontoMin) parti.push('con sconto stimato di almeno il ' + p.scontoMin + '%');
    if (p.tentativoMin) parti.push('dalla ' + p.tentativoMin + 'ª asta in poi');
    if (p.pulite) parti.push('senza rischi trovati nel testo');
    if (p.senza && p.senza.length) parti.push('senza ' + p.senza.map(function (k) { return modulo('Filtri').RISCHI[k]; }).join(' e '));
    if (p.nuove) parti.push('pubblicate nelle ultime 24 ore');
    if (p.soloLibere) parti.push(femminile(p) ? 'solo libere' : 'solo liberi');
    if (p.punteggioMin) parti.push('con punteggio di almeno ' + p.punteggioMin + ' (' + modulo('Punteggio').fascia(p.punteggioMin).etichetta.toLowerCase() + ' o meglio)');
    if (p.dal && p.al && p.dal === p.al) parti.push('con asta il ' + dataIt(p.al));
    else if (p.dal && p.al) parti.push('con asta dal ' + dataIt(p.dal) + ' al ' + dataIt(p.al));
    else if (p.al) parti.push('con asta entro il ' + dataIt(p.al));
    else if (p.dal) parti.push('con asta dal ' + dataIt(p.dal));
    var ord = { prezzo: 'ordinate dal prezzo più basso', data: 'ordinate per data dell\'asta', sconto: 'ordinate per sconto', punteggio: 'ordinate per punteggio', mq: 'dalla più grande', euromq: 'dal prezzo al metro quadro più basso', tentativo: 'prima quelle andate deserte più volte' }[p.ordina || 'punteggio'];
    return 'Ho capito: ' + parti.join(', ') + '; ' + ord + '.';
  }

  // le prime 6: in ordine di punteggio una sola per procedura, se ce ne sono abbastanza (i lotti dello stesso palazzo si somigliano)
  function prime(lista, ordina) {
    if (lista.length <= 6 || (ordina && ordina !== 'punteggio')) return lista.slice(0, 6);
    var viste = {}, out = [];
    for (var i = 0; i < lista.length && out.length < 6; i++) {
      var a = lista[i], k = a.rge ? a.tribunale + '|' + a.rge + '|' + (a.annoProcedura || '') : a.id;
      if (gruppo(a) > 0 && gruppo(lista[0]) === 0 && out.length) break;
      if (!viste[k]) { viste[k] = 1; out.push(a); }
    }
    for (var j = 0; j < lista.length && out.length < 6; j++) if (out.indexOf(lista[j]) < 0) out.push(lista[j]);
    return out;
  }

  function rispondiCerca(p, ctx, mem, seguito) {
    var oggi = ctx.oggi, aste = ctx.aste || [];
    var lista = ordinaAste(filtra(aste, p, oggi), p.ordina);
    var top = prime(lista, p.ordina), blocchi = [testo(descriviCerca(p))], sugg = [];
    var nuovaMem = { intento: 'cerca', cerca: p, ids: top.map(function (a) { return a.id; }) };
    if (!aste.length) {
      blocchi.push(testo('Non ho le aste da consultare: il file delle aste raccolte non è stato caricato. Riprova tra poco o apri la pagina Aste.'));
      return { blocchi: chiudi(blocchi, [], SUGGERIMENTI_BASE), memoria: nuovaMem };
    }
    if (!lista.length) {
      blocchi.push(testo('Non ho trovato aste future con questi filtri.'));
      var prove = [], k;
      function prova(etichetta, mod, domanda) {
        var q = copia(p); mod(q);
        var n = filtra(aste, q, oggi).length;
        if (n) { prove.push(etichetta + ': ' + n + (n === 1 ? ' asta' : ' aste')); sugg.push(domanda); }
      }
      // le caratteristiche ci sono solo quando l'avviso le scrive: è il filtro che toglie più aste
      if (p.caratteristiche && p.caratteristiche.length) prova('Senza il filtro «' + testoCaratt(p.caratteristiche) + '»', function (q) { delete q.caratteristiche; }, 'E senza le caratteristiche?');
      if (p.soloLibere) prova('Anche occupate o con stato non indicato', function (q) { delete q.soloLibere; }, 'E anche occupati?');
      if (p.prezzoMin || p.prezzoMax) prova('Senza limite di prezzo', function (q) { delete q.prezzoMin; delete q.prezzoMax; }, 'E senza limite di prezzo?');
      if (p.euroMqMax || p.scontoMin || p.tentativoMin || p.pulite || p.senza || p.nuove) prova('Senza gli altri filtri (prezzo al metro, sconto, ribassi, rischi, novità)', function (q) { ['euroMqMax', 'scontoMin', 'tentativoMin', 'pulite', 'senza', 'nuove'].forEach(function (k) { delete q[k]; }); }, 'E senza questi filtri?');
      if (p.punteggioMin) prova('Con qualsiasi punteggio', function (q) { delete q.punteggioMin; }, 'E con qualsiasi punteggio?');
      if (p.dal || p.al) prova('In qualsiasi data', function (q) { delete q.dal; delete q.al; delete q.entroGiorni; }, 'E in qualsiasi data?');
      if (p.mqMin || p.mqMax) prova('Di qualsiasi superficie', function (q) { delete q.mqMin; delete q.mqMax; }, 'E di qualsiasi superficie?');
      if (p.comune) prova('In tutta la provincia', function (q) { delete q.comune; }, 'E in tutta la provincia?');
      else if (p.provincia) prova('In tutta la regione', function (q) { delete q.provincia; }, 'E in tutta la regione?');
      if (p.parole) prova('Con qualsiasi tipo di immobile', function (q) { delete q.parole; }, 'E di qualsiasi tipo?');
      if (prove.length) blocchi.push(testo('Allargando un filtro alla volta: ' + prove.join('; ') + '.'));
      else blocchi.push(testo('Nessuna asta nemmeno allargando un filtro alla volta: prova un\'altra zona o un altro tipo di bene.'));
      blocchi.push(blocco('aste', { titolo: 'Nessuna asta trovata', totale: 0, ids: [], filtri: filtriPagina(p), nota: 'Apri la pagina Aste con questi filtri per cambiarli a mano.' }));
      return { blocchi: chiudi(blocchi, fontiAste(ctx, []), sugg.concat(['Quali sono gli affari di oggi?'])), memoria: nuovaMem };
    }
    var conAff = lista.filter(function (a) { return gruppo(a) === 0; }).length, bassa = lista.filter(function (a) { return gruppo(a) === 1; }).length, senza = lista.length - conAff - bassa;
    var frase = lista.length === 1 ? 'Ne ho trovata una. Eccola.'
      : 'Ne ho trovate ' + migliaia(String(lista.length)) + '. ' + (top.length < lista.length ? 'Ecco le prime ' + top.length : 'Eccole') + (p.ordina && p.ordina !== 'punteggio' ? '.' : ': prima quelle con il punteggio più alto e un valore di mercato affidabile.');
    blocchi.push(testo(frase));
    var note = [];
    if (!p.ordina || p.ordina === 'punteggio' || p.ordina === 'sconto') {
      if (bassa) note.push(migliaia(String(bassa)) + ' hanno un valore di mercato poco affidabile e sono messe dopo le altre');
      if (senza) note.push(migliaia(String(senza)) + ' sono senza punteggio (valore di mercato non stimabile) e sono in fondo');
    }
    if (p.mqMin || p.mqMax || p.euroMqMax) note.push('ci sono solo le aste con i metri quadri scritti nell\'avviso');
    if (p.scontoMin) note.push('lo sconto si conta solo dove il valore di mercato è affidabile');
    if (p.pulite || p.senza) note.push('i rischi li cerco nel testo dell\'avviso: la perizia può dirne altri');
    if (p.vicino) note.push('la distanza è in linea d\'aria; per le aste senza posizione vale il centro del comune');
    if (p.caratteristiche && p.caratteristiche.length) note.push('le caratteristiche le leggo nel titolo e nella descrizione dell\'avviso: un\'asta che non le scrive non compare, e nell\'elenco la ricerca per parola può trovarne qualcuna in più');
    if (p.prezzoMax || p.prezzoMin) note.push('il limite vale sul prezzo base; l\'offerta minima è il 75% del prezzo base');
    blocchi.push(blocco('aste', { titolo: top.length < lista.length ? 'Le prime ' + top.length + ' di ' + migliaia(String(lista.length)) : (lista.length === 1 ? 'L\'asta trovata' : 'Le ' + lista.length + ' aste trovate'),
      totale: lista.length, ids: top.map(function (a) { return a.id; }), filtri: filtriPagina(p), mappa: true, nota: note.length ? maiuscola(note.join('; ')) + '.' : '' }));
    if (top.some(function (a) { return a.punteggio != null; })) blocchi.push(avviso('Punteggi, sconti e costi sono stime indicative del sito (offerta al prezzo base, seconda casa da privato, ' + eur(modulo('Punteggio').IPOTESI.speseProcedura) + ' di spese di procedura): verifica sempre avviso e perizia.'));
    var fonti = fontiAste(ctx, top).concat(fontiValori(top, ctx));
    if (top.some(function (a) { return a.costoTotale != null; })) fonti.push(fonteRegime(modulo('Punteggio').IPOTESI.regime, ctx.T, 'Costo totale e sconto, imposte'));
    sugg = [];
    if (!p.soloLibere && (!p.categoria || p.categoria === 'immobile')) sugg.push('E solo liberi?');
    if (!p.prezzoMax) sugg.push('E sotto i 100 mila?');
    sugg.push('Spiegami la prima');
    if (p.ordina !== 'prezzo') sugg.push('Ordinale dalla più economica');
    if (!p.punteggioMin) sugg.push('E solo buoni affari?');
    if (p.comune) sugg.push('E in tutta la provincia?');
    return { blocchi: chiudi(blocchi, fonti, sugg), memoria: nuovaMem };
  }

  /* --- Un'asta --- */

  function perchéSenzaValore(a) {
    if (!(num(a.prezzoBase) > 0)) return 'nell\'avviso non c\'è il prezzo base';
    // importi della fonte incoerenti (js/punteggio.js): è quello il motivo, non la stima o l'OMI mancanti (revisione del 18/12/2026)
    var P = modulo('Punteggio'), inc = P && P.importiIncoerenti ? P.importiIncoerenti(a) : null;
    if (inc === 'simbolico') return 'il prezzo base è simbolico (l\'offerta minima è il prezzo base più un rilancio): il prezzo si forma con le offerte, quindi uno sconto non si può calcolare';
    if (inc === 'incerto') return 'nella fonte l\'offerta minima è più di 5 volte il prezzo base, quindi uno dei due importi è sbagliato: controllali nell\'avviso';
    var motivi = ['nell\'avviso non c\'è la stima del perito', num(a.tentativo) >= 2 ? 'non conosciamo il prezzo della prima asta' : !a.tentativo ? 'non sappiamo se è la prima asta (in quel caso il prezzo base di norma coincide con la stima)' : null];
    if (a.categoria === 'immobile') motivi.push(num(a.superficieMq) > 0 ? 'non ci sono quotazioni OMI utilizzabili per questa zona o tipologia' : 'mancano i metri quadri, che servono per usare le quotazioni OMI');
    else motivi.push('per veicoli e beni mobili non esistono quotazioni ufficiali come l\'OMI');
    return motivi.filter(Boolean).join(', ');
  }

  function rispondiSpiega(p, ctx) {
    var a = trovaAsta(p.id, ctx.aste), T = ctx.T, P = modulo('Punteggio'), C = modulo('Calcoli');
    if (!a) {
      return { blocchi: chiudi([testo('Non trovo l\'asta ' + p.id + ' tra quelle in archivio: forse è già conclusa, è stata tolta dal portale o il numero è sbagliato. Puoi cercarla sul Portale delle Vendite Pubbliche.')],
        [voceFonte(ctx, 'Portale Vendite Pubbliche', 'Portale delle Vendite Pubbliche (Ministero della Giustizia)', URL_PVP)], ['Quali sono gli affari di oggi?', 'Appartamenti a Bari sotto 150.000 €, solo liberi']),
        memoria: { intento: 'spiega' } };
    }
    var b = [], fonti = fontiAste(ctx, [a]);
    if (a.linkAvviso) fonti.unshift({ nome: 'Avviso di vendita dell\'asta ' + a.id, url: a.linkAvviso, data: a.vista || dataDati(ctx) });
    var dove = [a.comune, a.provincia ? '(' + a.provincia + ')' : ''].filter(Boolean).join(' ');
    b.push(testo(a.titolo + (dove ? ' – ' + dove : '') + (a.tribunale ? ', Tribunale di ' + a.tribunale : '') + (a.rge ? ', procedura R.G.E. ' + a.rge + (a.annoProcedura ? '/' + a.annoProcedura : '') : '') + '.'));
    // giorno dell'asta e termine per le offerte (js/formato.js): del Demanio a volte si conosce solo il termine
    var D = modulo('Formato').date(a), dem = a.fonte === 'Agenzia del Demanio';
    var quando = D.asta ? 'Asta il ' + dataIt(D.asta.data) + (D.asta.ora ? ' alle ' + D.asta.ora : '') : dem ? 'Giorno della gara indicato nel PDF dell\'avviso' : 'Data dell\'asta non indicata';
    if (D.termine) quando += '; offerte entro il ' + dataIt(D.termine.data) + (D.termine.ora ? ' alle ' + D.termine.ora : '') + ' (dall\'avviso)';
    else quando += dem ? '; il termine per le offerte è nell\'avviso' : '; il termine per le offerte è nell\'avviso (di solito il giorno prima)';
    if (a.tentativo) quando += '. È il ' + a.tentativo + '° tentativo di vendita' + (num(a.primoPrezzo) > 0 && num(a.prezzoBase) > 0 && a.tentativo >= 2 ? ': prezzo sceso del ' + pct(1 - a.prezzoBase / a.primoPrezzo) + ' dalla prima asta' : '');
    b.push(testo(quando + '.'));
    var righe = [];
    // offerta minima della fonte quasi certamente sbagliata (js/punteggio.js): come la scheda, si usa il 75% del prezzo base
    var minFonte = num(a.offertaMinima) > 0 && !(P.importiIncoerenti && P.importiIncoerenti(a) === 'minima');
    var offMin = minFonte ? a.offertaMinima : num(a.prezzoBase) > 0 ? C.offertaMinima(a.prezzoBase, T) : null;
    if (num(a.prezzoBase) > 0) righe.push(['Prezzo base', a.prezzoBase]);
    else b.push(testo('Prezzo base non indicato nei dati raccolti: leggilo nell\'avviso.'));
    if (offMin) righe.push(['Offerta minima' + (minFonte ? ' (dall\'avviso)' : num(a.offertaMinima) > 0 ? ' (75% del prezzo base: la fonte indica ' + eur(a.offertaMinima) + ', quasi certamente sbagliato)' : ' (75% del prezzo base)'), offMin]);
    if (num(a.rialzo) > 0) righe.push(['Rilancio minimo in caso di gara', a.rialzo]);
    var haValore = num(a.valore) > 0;
    if (haValore) {
      righe.push(['Valore di mercato stimato (centrale)', a.valore]);
      if (num(a.valoreMin) > 0 && num(a.valoreMax) > 0) righe.push(['Forchetta del valore', eur(a.valoreMin) + ' – ' + eur(a.valoreMax)]);
      if (a.offertaMax != null) righe.push(['Offerta massima consigliata', a.offertaMax]);
    }
    var tot = haValore && num(a.costoTotale) > 0 ? ['Costo totale stimato al prezzo base', a.costoTotale] : null;
    var I = P.IPOTESI;
    var ipotesi = ['Offerta pari al prezzo base', 'Imposte da seconda casa da privato (nessuna agevolazione)', 'Spese di procedura ' + eur(I.speseProcedura) + ' (ipotesi del sito)'];
    if (a.stato === 'occupato') ipotesi.push('Costi di liberazione ' + eur(I.liberazioneOccupato) + ' perché risulta occupato (ipotesi del sito)');
    if (a.categoria !== 'immobile') ipotesi = ['Offerta pari al prezzo base', 'Diritti d\'asta, IVA e passaggio di proprietà con le ipotesi del calcolatore (' + I.kw + ' kW per i veicoli)'];
    var etichetta = etichettaFonte(a.fonteValore, a.categoria);
    var perche = haValore ? (etichetta || 'Valore stimato dal sito') + '.' : '';
    if (haValore && a.affidabilita === 'bassa') perche += ' Affidabilità bassa: ' + (a.categoria === 'beni' ? 'per un bene mobile c\'è solo ' + ({ 'primo-prezzo': 'il prezzo della prima asta, senza una seconda fonte che lo confermi', 'prima-asta': 'il prezzo base della prima asta, senza una seconda fonte che lo confermi' }[a.fonteValore] || 'la stima del perito, senza una seconda fonte che la confermi') : P.scartoPrimaAsta && P.scartoPrimaAsta(a) ?
      (num(a.tentativo) === 1 ? 'nello storico del Portale degli ultimi 3 anni non ci sono aste precedenti, ma il prezzo base è la metà' : 'la prima asta che risulta nello storico del Portale degli ultimi 3 anni aveva un prezzo base pari alla metà') + ' della stima del perito o meno. Di solito l\'avviso o l\'ordinanza del giudice spiegano perché (costi di bonifica o di demolizione a carico di chi compra, solo una quota della proprietà, una procedura vecchia): leggili prima di fidarti dello sconto' :
      P.asteDeserteVeicolo && P.asteDeserteVeicolo(a) ? 'ci sono state ' + P.asteDeserteVeicolo(a) + ' aste andate deserte, quindi il mercato non ha confermato la stima indicata nell\'avviso, che per auto e moto non sempre è una perizia e invecchia in fretta' :
      'fonte indiretta o fonti in disaccordo') + ', per prudenza il punteggio resta al massimo ' + P.TETTO_INCERTO + '.';
    else if (haValore && a.affidabilita === 'media') perche += a.fonteValore === 'primo-prezzo' || a.fonteValore === 'prima-asta' ? ' Affidabilità media: è in linea con i prezzi al metro quadro di altre case della zona all\'asta.' : ' Affidabilità media: una sola fonte o fonti non del tutto concordi.';
    else if (haValore && a.affidabilita === 'alta') perche += ' Affidabilità alta: due fonti indipendenti concordano.';
    b.push(blocco('conti', { titolo: 'I numeri dell\'asta', righe: righe, totale: tot, affidabilita: haValore ? a.affidabilita || 'bassa' : 'bassa',
      perche: haValore ? perche : 'Senza valore di mercato non si possono stimare costo totale, sconto e offerta massima.', ipotesi: haValore ? ipotesi : [] }));
    if (haValore) {
      var frasi = [];
      if (a.sconto != null) frasi.push('Sconto reale stimato: ' + pct(a.sconto) + ' rispetto al valore di mercato, imposte e spese comprese (' + C.giudizio(a.sconto, T).etichetta.toLowerCase() + ')');
      if (a.punteggio != null) frasi.push('punteggio ' + a.punteggio + '/100 (' + P.fascia(a.punteggio).etichetta + ')');
      if (a.rendimento != null && num(a.omiAffMin) > 0) frasi.push('con l\'affitto tipico della zona (' + eur(a.omiAffMin) + '–' + eur(a.omiAffMax) + ' al mese, OMI) il rendimento lordo sul costo totale è circa ' + pct(a.rendimento));
      if (frasi.length) b.push(testo(maiuscola(frasi.join('; ')) + '.'));
      fonti = fonti.concat([fonteValore(a.fonteValore, ctx, a.categoria)]);
      if (a.categoria === 'immobile') fonti.push(fonteRegime(I.regime, T, 'Costo totale, imposte'));
      else fonti.push(fTariffa(T.veicoli.dirittiAsta, 'Diritti d\'asta: ' + T.veicoli.dirittiAsta.fonte));
    } else {
      b.push(testo('Valore di mercato non disponibile: ' + perchéSenzaValore(a) + '. Per questo mancano costo totale, sconto, offerta massima consigliata e punteggio.'));
    }
    if (!minFonte && offMin) fonti.push(fTariffa(T.asta.offertaMinima, 'Offerta minima: ' + T.asta.offertaMinima.fonte));
    var stato = a.categoria === 'immobile' ? 'Stato: ' + (STATI[a.stato] || 'non indicato') + (a.stato === 'occupato' ? ' (servono tempo e spese per la liberazione)' : a.stato === 'nd' || !a.stato ? ' nei dati raccolti: verificalo in perizia' : '') : '';
    var info = [stato, num(a.superficieMq) > 0 ? 'superficie ' + a.superficieMq + ' mq (letta dall\'avviso)' : ''].filter(Boolean);
    if (info.length) b.push(testo(maiuscola(info.join('; ')) + '.'));
    if (Array.isArray(a.rischi)) {
      b.push(testo(a.rischi.length ? 'Segnali di rischio trovati nel testo dell\'avviso: ' + unici(a.rischi).map(etichettaRischio).join('; ') + '.' : 'Nel testo dell\'avviso non ho trovato segnali di rischio (abusi, quote, vincoli...): leggi comunque la perizia.'));
    } else b.push(testo('Il testo dell\'avviso non è stato controllato per i rischi: leggi avviso e perizia.'));
    if (haValore && a.affidabilita === 'bassa') b.push(avviso('Valore poco affidabile: ' + (etichetta || 'fonte indiretta') + '. Prima di offrire controlla la stima nell\'avviso e nella perizia.'));
    if (a.anomalia === 'offerta-minima-sopra-base') b.push(avviso('Nei dati l\'offerta minima risulta più alta del prezzo base: verifica l\'avviso.'));
    b.push(blocco('aste', { titolo: 'Apri la scheda dell\'asta', totale: 1, ids: [a.id], filtri: {}, nota: 'Nella scheda trovi avviso, perizia, mappa e calcolo dei costi.', link: 'scheda.html?id=' + encodeURIComponent(a.id) }));
    b.push(avviso('Stima indicativa: verifica sempre avviso di vendita e perizia prima di offrire.'));
    var sugg = a.categoria === 'immobile' ? ['Quanto costa come prima casa?', 'Come funziona la cauzione?', 'Posso visitare l\'immobile?'] : ['Come funziona la cauzione?', 'Come si presenta l\'offerta?'];
    if (offMin) sugg.push('E se offro il minimo?');
    return { blocchi: chiudi(b, fonti, sugg), memoria: { intento: 'spiega', ultimaAsta: a.id } };
  }

  /* --- Costi --- */

  function scegliRegime(p, T) {
    var ids = (T.immobili.regimi || []).map(function (r) { return r.id; });
    function c(id) { return ids.indexOf(id) >= 0 ? id : null; }
    var iva = !!p.conIva, scelto = null;
    if (p.tipoImmobile === 'terreno' || p.terreno) {
      scelto = p.terreno === 'edificabile' ? c('terreno-edificabile') : p.coltivatore ? c('terreno-agricolo-cd') : c('terreno-agricolo');
    } else if (p.nonAbitativo || p.tipoImmobile === 'non-abitativo') scelto = iva ? c('strumentale-iva') : c('non-abitativo-privato');
    else if (p.lusso && iva) scelto = c('lusso-iva');
    else if (p.primaCasa) scelto = iva ? c('prima-iva') : c('prima-privato');
    else scelto = iva ? c('seconda-iva') : c('seconda-privato');
    return scelto || c('seconda-privato') || ids[0];
  }

  function rispondiCosti(p, ctx) {
    var T = ctx.T, C = modulo('Calcoli'), P = modulo('Punteggio'), I = C.IPOTESI_RAPIDE;
    var a = p.id ? trovaAsta(p.id, ctx.aste) : null;
    if (p.id && !a) return rispondiSpiega({ id: p.id }, ctx);
    var q = copia(p), fonti = [], ipotesi = [], b = [];
    if (a) {
      q.categoria = a.categoria;
      if (!p.prezzoBase) q.prezzoBase = a.prezzoBase;
      if (!p.valoreMercato && num(a.valore) > 0) { q.valoreMercato = a.valore; q.valoreMin = a.valoreMin; q.fonteValore = a.fonteValore; }
      if (p.occupato == null) q.occupato = a.stato === 'occupato';
      if (!q.provincia) q.provincia = a.provincia;
      if (!q.tipoImmobile && a.categoria === 'immobile') q.tipoImmobile = /commercial|industrial/i.test(a.tipo || '') ? 'non-abitativo' : /\bterren/i.test(a.titolo || '') && !/residenzial/i.test(a.tipo || '') ? 'terreno' : 'abitazione';
      fonti = fonti.concat(fontiAste(ctx, [a]));
    }
    var cat = q.categoria || 'immobile';
    var base = num(q.prezzoBase), offerta = q.alMinimo && base ? C.offertaMinima(base, T) : num(q.offerta) || base;
    var mem = { intento: 'costi', costi: q };
    if (a) mem.ultimaAsta = a.id;
    if (!(offerta > 0)) {
      mem.attesa = 'costi';
      return { blocchi: chiudi([testo(a ? 'Per questa asta il prezzo base non è indicato nei dati raccolti: dimmi tu l\'importo dell\'offerta.' : 'Di che importo è l\'asta? Scrivimi il prezzo base o la tua offerta, per esempio "100.000 €" oppure "quanto costa un\'asta da 80 mila come prima casa".')],
        a ? fonti : [], ['Quanto costa un\'asta da 100.000 € come prima casa?', 'Quanto costa un\'auto da 5.000 € con 70 kW a Milano?']), memoria: mem };
    }
    var valore = num(q.valoreMercato), fonteVal = q.fonteValore ? fonteValore(q.fonteValore, ctx) : valore ? { nome: 'Valore di mercato indicato da te' } : null;
    var r, righe = [['Offerta' + (base && offerta === base ? ' (pari al prezzo base)' : q.alMinimo ? ' minima (75% del prezzo base)' : ''), offerta]], aff, perche;

    if (cat === 'immobile') {
      var regime = scegliRegime(q, T), RT = regimeT(regime, T);
      var input = { prezzoBase: base || offerta, offerta: offerta, valoreMercato: valore, regime: regime, rendita: q.rendita,
        condominioCorrente: q.condominio, lavori: q.lavori, liberazione: q.occupato ? I.liberazioneOccupato : 0,
        speseProcedura: q.speseProcedura != null ? q.speseProcedura : I.speseProcedura };
      r = C.costoImmobile(input, T);
      r.imposte.voci.forEach(function (v) { righe.push([v.voce, tondo2(v.importo)]); });
      r.extra.forEach(function (v) { if (v.importo) righe.push([v.voce, tondo2(v.importo)]); });
      ipotesi.push('Regime fiscale: ' + nomeRegime(RT) + (q.primaCasa == null && !q.tipoImmobile && !q.terreno ? ' (se è la tua prima casa chiedimi "e se fosse prima casa?")' : ''));
      if (r.imposte.prezzoValore) ipotesi.push('Imposte sul valore catastale (prezzo-valore): rendita ' + eur(q.rendita) + ' × ' + String(1 + T.immobili.prezzoValore.rivalutazione).replace('.', ',') + ' × ' + RT.prezzoValore + ' = ' + eur(r.imposte.base));
      else if (RT.prezzoValore && !(num(q.rendita) > 0)) ipotesi.push('Imposte calcolate sul prezzo: con la rendita catastale (in perizia) potresti pagarle sul valore catastale, spesso più basso');
      ipotesi.push('Spese di procedura ' + eur(input.speseProcedura) + (q.speseProcedura != null ? ' (indicate da te)' : ' (ipotesi del sito: trasferimento, trascrizione e cancellazioni variano per tribunale)'));
      if (q.occupato) ipotesi.push('Costi di liberazione ' + eur(I.liberazioneOccupato) + ' perché occupato (ipotesi del sito)');
      var mancano = [];
      if (!num(q.condominio)) mancano.push('arretrati condominiali');
      if (!num(q.lavori)) mancano.push('lavori');
      if (mancano.length) ipotesi.push('Non compresi: ' + mancano.join(' e ') + ' (dimmeli se li conosci)');
      fonti.push({ nome: 'Imposte (' + nomeRegime(RT) + '): ' + RT.fonte, url: RT.url, data: RT.verificato });
      if (r.imposte.prezzoValore) fonti.push(fTariffa(T.immobili.prezzoValore, 'Prezzo-valore: ' + T.immobili.prezzoValore.fonte));
      if (num(q.condominio)) fonti.push(fTariffa(T.asta.condominio, 'Condominio arretrato: ' + T.asta.condominio.fonte));
      aff = RT.stato === 'confermato' ? 'media' : 'bassa';
      perche = 'Le imposte vengono dalle aliquote ufficiali (' + RT.fonte + ', verificate il ' + dataIt(RT.verificato) + '); le spese di procedura sono una stima: l\'importo esatto lo comunica il delegato.';
      if (q.primaCasa && !q.conIva) perche += ' Le agevolazioni prima casa spettano solo se hai i requisiti di legge.';
      var frase = 'Con un\'offerta di ' + eur(offerta) + ' (' + RT.nome.toLowerCase() + ', ' + RT.gruppo.toLowerCase() + ') il costo totale stimato è circa ' + eur(r.totale) + ': ' + eur(r.imposte.totale) + ' di imposte' +
        (r.totale - offerta - r.imposte.totale > 0 ? ' e ' + eur(r.totale - offerta - r.imposte.totale) + ' di altre spese' : '') + '.';
      b.push(testo(frase));
      var offMin = base ? C.offertaMinima(base, T) : null;
      if (base && offerta === base && !q.alMinimo) {
        var rMin = C.costoImmobile(copiaCon(input, { offerta: offMin }), T);
        b.push(testo('L\'offerta minima valida per un prezzo base di ' + eur(base) + ' è ' + eur(offMin) + ' (un quarto in meno, art. 571 c.p.c.): offrendo il minimo il totale scende a circa ' + eur(rMin.totale) + ', se non ci sono altri offerenti.'));
        fonti.push(fTariffa(T.asta.offertaMinima, 'Offerta minima: ' + T.asta.offertaMinima.fonte));
      } else if (q.alMinimo) fonti.push(fTariffa(T.asta.offertaMinima, 'Offerta minima: ' + T.asta.offertaMinima.fonte));
      if (base && offerta < offMin) b.push(avviso('L\'offerta di ' + eur(offerta) + ' è sotto l\'offerta minima (' + eur(offMin) + '): non sarebbe valida.'));
      if (valore > 0) {
        var vMin = num(q.valoreMin) > 0 ? q.valoreMin : valore;
        var om = C.offertaMassima(C.costoImmobile, copiaCon(input, { valoreMercato: vMin }), T, T.giudizio.scontoObiettivo);
        b.push(testo('Rispetto al valore di mercato di ' + eur(valore) + ' lo sconto reale è ' + pct(r.sconto) + ' (' + r.giudizio.etichetta.toLowerCase() + '). ' +
          (om > 0 ? 'Offerta massima consigliata: ' + eur(om) + ', per restare almeno ' + pct(T.giudizio.scontoObiettivo) + ' sotto il valore' + (vMin !== valore ? ' minimo stimato (' + eur(vMin) + ')' : '') + ' con imposte e spese.' : 'Nemmeno un\'offerta molto bassa resta ' + pct(T.giudizio.scontoObiettivo) + ' sotto il valore con imposte e spese.')));
        if (fonteVal) fonti.push(fonteVal);
        if (q.fonteValore && a && a.affidabilita === 'bassa') b.push(avviso('Valore poco affidabile: ' + (ETICHETTE_VALORE[q.fonteValore] || 'fonte indiretta') + '. Lo sconto potrebbe essere molto diverso.'));
      }
      mem.costi.regime = regime;
    } else {
      // veicoli e beni mobili
      if (cat === 'auto' && !(num(q.kw) > 0)) {
        mem.attesa = 'veicolo';
        return { blocchi: chiudi([testo('Per il passaggio di proprietà di un\'auto mi servono la potenza in kW (sul libretto, voce P.2) e la provincia di residenza, che decide la maggiorazione dell\'imposta provinciale. Scrivimi per esempio "70 kW, provincia di Milano".')],
          [], ['70 kW, provincia di Milano']), memoria: mem };
      }
      var V = T.veicoli;
      r = C.costoVeicolo({ tipo: cat, offerta: offerta, valoreMercato: valore, kw: q.kw, provincia: q.provincia, riparazioni: q.lavori }, T);
      r.voci.forEach(function (v) { if (v.importo) righe.push([v.voce, tondo2(v.importo)]); });
      ipotesi.push('Diritti d\'asta ' + pct(V.dirittiAsta.quota) + ' + IVA ' + pct(V.dirittiAsta.ivaSuDiritti) + ': ' + V.dirittiAsta.nota);
      ipotesi.push('Acquisto da procedura senza IVA sul prezzo');
      fonti.push(fTariffa(V.dirittiAsta, 'Diritti d\'asta: ' + V.dirittiAsta.fonte));
      fonti.push(fTariffa(V.ivaOrdinaria, 'IVA: ' + V.ivaOrdinaria.fonte));
      if (cat === 'auto') {
        var m = r.passaggio.ipt;
        ipotesi.push('Potenza ' + q.kw + ' kW' + (q.daCv ? ' (convertita dai CV: 1 CV = 0,7355 kW)' : '') + '; IPT con maggiorazione ' + pct(m.maggiorazione) + (q.provincia ? ' (provincia ' + q.provincia + ')' : ' (provincia non indicata: uso il massimo di legge)') + (m.statoMaggiorazione === 'da-verificare' ? ', da verificare per la tua provincia' : ''));
        ipotesi.push('Esclusi il compenso dell\'agenzia di pratiche auto e il bollo annuo');
        fonti.push(fTariffa(V.ipt, 'IPT: ' + V.ipt.fonte));
        fonti.push(fTariffa(V.passaggio.emolumentiAci, 'Passaggio di proprietà: ' + V.passaggio.emolumentiAci.fonte));
      } else if (cat === 'moto') {
        ipotesi.push('IPT esclusa: ' + V.ipt.notaMoto);
        fonti.push(fTariffa(V.passaggio.emolumentiAci, 'Passaggio di proprietà: ' + V.passaggio.emolumentiAci.fonte));
      }
      aff = 'bassa';
      perche = 'I diritti d\'asta li fissa ogni istituto vendite o gestore (' + V.dirittiAsta.stato + '): leggi le condizioni di vendita del lotto.';
      b.push(testo('Con un\'offerta di ' + eur(offerta) + ' il costo totale stimato è circa ' + eur(r.totale) + (cat === 'moto' ? ' (IPT esclusa)' : '') + '.'));
      if (valore > 0) { b.push(testo('Rispetto al valore di ' + eur(valore) + ' lo sconto reale è ' + pct(r.sconto) + ' (' + r.giudizio.etichetta.toLowerCase() + ').')); if (fonteVal) fonti.push(fonteVal); }
    }
    b.push(blocco('conti', { titolo: 'Costo totale ' + (cat === 'immobile' ? 'dell\'immobile' : cat === 'beni' ? 'del bene' : 'del veicolo') + ' all\'asta', righe: righe,
      totale: ['Costo totale stimato' + (cat === 'moto' ? ' (IPT esclusa)' : ''), tondo2(r.totale)], affidabilita: aff, perche: perche, ipotesi: ipotesi }));
    b.push(avviso('Stima indicativa: verifica avviso e perizia e chiedi al delegato le spese esatte. ' + T.avvertenza));
    if (a) b.push(blocco('aste', { titolo: 'L\'asta', totale: 1, ids: [a.id], filtri: {}, nota: '', link: 'scheda.html?id=' + encodeURIComponent(a.id) }));
    var sugg = [];
    if (cat === 'immobile') {
      var reg = mem.costi.regime;
      if (reg === 'seconda-privato' || reg === 'seconda-iva') sugg.push('E se fosse prima casa?');
      if (reg === 'prima-privato' || reg === 'prima-iva') sugg.push('E se fosse seconda casa?');
      if (!q.conIva && /^(prima|seconda)/.test(reg)) sugg.push('E se vende un\'impresa con IVA?');
      if (!q.alMinimo && base) sugg.push('E se offro il minimo?');
      if (!num(q.lavori)) sugg.push('E con 20.000 € di lavori?');
    }
    sugg.push('Come funziona la cauzione?');
    return { blocchi: chiudi(b, fonti, sugg), memoria: mem };
  }
  function copiaCon(o, extra) { var c = copia(o); for (var k in extra) c[k] = extra[k]; return c; }

  /* --- Mutuo --- */

  var FONTE_MUTUO = { nome: 'Calcolo con ammortamento alla francese su tasso e durata indicati da te' };
  function rispondiMutuo(p, ctx) {
    var M = modulo('Mutuo'), C = modulo('Calcoli'), T = ctx.T;
    var mem = { intento: 'mutuo', mutuo: p };
    var serve = [];
    if (p.tipo === 'budget') { if (!p.stipendio) serve.push('lo stipendio netto mensile'); if (p.risparmi == null) serve.push('i risparmi che puoi usare per anticipo e spese'); }
    else if (!p.capitale) serve.push('l\'importo del mutuo');
    if (p.tasso == null) serve.push('il tasso annuo');
    if (p.anni == null) serve.push('la durata in anni');
    if (serve.length) {
      mem.attesa = 'mutuo';
      var capito = [];
      if (p.capitale) capito.push('mutuo di ' + eur(p.capitale));
      if (p.stipendio) capito.push('stipendio di ' + eur(p.stipendio) + ' al mese');
      if (p.risparmi != null) capito.push('risparmi di ' + eur(p.risparmi));
      if (p.tasso != null) capito.push('tasso ' + pct(p.tasso));
      if (p.anni != null) capito.push('durata ' + p.anni + ' anni');
      var t = (capito.length ? 'Ho capito: ' + capito.join(', ') + '. ' : '') + 'Per fare il conto mi servono ' + serve.join(', ').replace(/, ([^,]*)$/, ' e $1') + '.';
      if (p.tasso == null) t += ' Il sito non inventa tassi: usa quello dell\'offerta della tua banca o di un comparatore di mutui.';
      var es = p.tipo === 'budget' ? 'Esempio: "2.000 € di stipendio e 30.000 € di risparmi al 3% in 30 anni".' : 'Esempio: "al 3,5% in 25 anni".';
      return { blocchi: chiudi([testo(t + ' ' + es)], capito.length ? [{ nome: 'Dati indicati da te' }] : [], p.tipo === 'budget' ? [] : ['Al 3,5% in 25 anni', 'Al 3% in 30 anni']), memoria: mem };
    }
    var b = [], fonti = [FONTE_MUTUO], n = Math.round(p.anni * 12);
    var ipotesi = ['Tasso fisso ' + pct(p.tasso) + ' annuo (indicato da te)', 'Durata ' + p.anni + ' anni: ' + n + ' rate mensili (indicata da te)', 'Ammortamento alla francese: rata costante',
      'Esclusi spese di istruttoria e perizia, assicurazioni e imposta sostitutiva'];
    var avvisoAsta = 'All\'asta il saldo va pagato entro il termine dell\'avviso (di solito 120 giorni dall\'aggiudicazione): chiedi alla banca la valutazione del mutuo prima di offrire.';
    var sugg;
    if (p.tipo === 'budget') {
      var regime = p.primaCasa ? 'prima-privato' : 'seconda-privato', sp = C.IPOTESI_RAPIDE.speseProcedura;
      // imposte e spese d'acquisto calcolate con le tariffe al prezzo trovato (poche iterazioni bastano)
      var quota = 0, bud = null;
      for (var i = 0; i < 8; i++) {
        bud = M.budget({ stipendio: p.stipendio, altreRate: p.altreRate, risparmi: p.risparmi, tasso: p.tasso, anni: p.anni, speseAcquisto: quota });
        if (!(bud.prezzoMax > 0)) break;
        var nuova = (C.costoImmobile({ prezzoBase: bud.prezzoMax, offerta: bud.prezzoMax, regime: regime, speseProcedura: sp }, T).totale - bud.prezzoMax) / bud.prezzoMax;
        if (Math.abs(nuova - quota) < 0.0001) { quota = nuova; break; }
        quota = nuova;
      }
      bud = M.budget({ stipendio: p.stipendio, altreRate: p.altreRate, risparmi: p.risparmi, tasso: p.tasso, anni: p.anni, speseAcquisto: quota });
      var RT = regimeT(regime, T);
      if (!(bud.prezzoMax > 0)) {
        b.push(testo('Con questi numeri la banca non finanzierebbe un acquisto: ' + (bud.rataMax <= 0 ? 'la rata sostenibile (un terzo dello stipendio, tolte le altre rate) è zero.' : 'servono risparmi per l\'anticipo (almeno il ' + pct(1 - M.IPOTESI.ltvMassimo) + ' del prezzo) e per imposte e spese.')));
        return { blocchi: chiudi(b, [FONTE_MUTUO], ['Rata per 120.000 € in 25 anni al 3,5%']), memoria: mem };
      }
      b.push(testo('Con ' + eur(p.stipendio) + ' di stipendio netto e ' + eur(p.risparmi) + ' di risparmi, al ' + pct(p.tasso) + ' in ' + p.anni + ' anni, puoi puntare a un immobile fino a circa ' + eur(bud.prezzoMax) +
        ', con un mutuo di ' + eur(bud.mutuo) + ' e una rata di circa ' + eur(bud.rata) + ' al mese. Il limite è dato da: ' + bud.limitatoDa + '.'));
      b.push(blocco('conti', { titolo: 'Quanto puoi spendere', righe: [
        ['Rata massima (un terzo dello stipendio' + (p.altreRate ? ', tolte le altre rate' : '') + ')', bud.rataMax], ['Mutuo', bud.mutuo], ['Rata del mutuo', bud.rata],
        ['Anticipo (dai risparmi)', bud.anticipo], ['Imposte e spese d\'acquisto (dai risparmi)', bud.spese]],
        totale: ['Prezzo massimo dell\'immobile', bud.prezzoMax], affidabilita: 'media',
        perche: 'È una regola prudente usata dalle banche (rata fino a un terzo del reddito, mutuo fino all\'80% del valore); la banca valuta anche età, contratto di lavoro e altre spese.',
        ipotesi: ['Stipendio netto ' + eur(p.stipendio) + ' al mese e risparmi ' + eur(p.risparmi) + ' (indicati da te)' + (p.altreRate ? '; altre rate ' + eur(p.altreRate) + ' al mese' : ''),
          'Rata fino a ' + String(Math.round(M.IPOTESI.quotaReddito * 100)) + '% del reddito netto; mutuo fino al ' + pct(M.IPOTESI.ltvMassimo) + ' del prezzo'].concat(ipotesi.slice(0, 3))
          .concat(['Imposte d\'acquisto da ' + RT.nome.toLowerCase() + ' (' + RT.gruppo.toLowerCase() + ') e ' + eur(sp) + ' di spese di procedura, pagate con i risparmi']) }));
      fonti.push({ nome: 'Imposte (' + nomeRegime(RT) + '): ' + RT.fonte, url: RT.url, data: RT.verificato });
      sugg = [p.primaCasa ? 'E se fosse seconda casa?' : 'E se fosse prima casa?', 'E in 20 anni?', 'Appartamenti sotto ' + migliaia(String(Math.floor(bud.prezzoMax / 1000))) + ' mila'];
    } else {
      var rata = M.rata(p.capitale, p.tasso, p.anni), totale = rata * n;
      b.push(testo('Per un mutuo di ' + eur(p.capitale) + ' al ' + pct(p.tasso) + ' in ' + p.anni + ' anni la rata è di circa ' + eur(rata) + ' al mese; in tutto restituisci circa ' + eur(totale) + ', di cui ' + eur(totale - p.capitale) + ' di interessi.'));
      if (p.stipendio) b.push(testo('La rata è il ' + pct(rata / p.stipendio) + ' del tuo stipendio: le banche di solito non superano un terzo.'));
      b.push(blocco('conti', { titolo: 'Rata del mutuo', righe: [['Importo del mutuo', p.capitale], ['Interessi totali', tondo2(totale - p.capitale)], ['Totale da restituire', tondo2(totale)]],
        totale: ['Rata mensile', tondo2(rata)], affidabilita: 'alta', perche: 'È la formula esatta della rata a tasso fisso con i numeri che hai indicato; la rata vera dipende dall\'offerta della banca.', ipotesi: ipotesi }));
      sugg = ['E in 20 anni?', 'E al 4%?', 'Quanto posso spendere con 2.000 € di stipendio e 30.000 € di risparmi al 3% in 30 anni?'];
    }
    b.push(avviso(avvisoAsta));
    fonti.push(fCpc('569', 'termine per il saldo prezzo'));
    fonti.push(fCpc('585', 'saldo con mutuo'));
    return { blocchi: chiudi(b, fonti, sugg.concat(['Posso comprare all\'asta con un mutuo?'])), memoria: mem };
  }

  /* --- Rendimento da affitto --- */

  function rispondiRendimento(p, ctx) {
    var T = ctx.T, A = T.affitto, a = p.id ? trovaAsta(p.id, ctx.aste) : null;
    if (p.id && !a) return rispondiSpiega({ id: p.id }, ctx);
    var mem = { intento: 'rendimento', rendimento: p }, fonti = [], b = [], prezzo = num(p.prezzo), fontePrezzo = 'indicato da te';
    if (a) {
      mem.ultimaAsta = a.id;
      fonti = fontiAste(ctx, [a]);
      if (!prezzo) {
        if (num(a.costoTotale) > 0) { prezzo = a.costoTotale; fontePrezzo = 'costo totale stimato dal sito per l\'asta ' + a.id; fonti.push(fonteRegime(modulo('Punteggio').IPOTESI.regime, T, 'Costo totale, imposte')); }
        else if (num(a.prezzoBase) > 0) { prezzo = a.prezzoBase; fontePrezzo = 'prezzo base dell\'asta ' + a.id + ' (costo totale non stimabile)'; }
      }
    }
    var canoneAnno = p.canoneAnno != null ? num(p.canoneAnno) : p.canone != null ? num(p.canone) * 12 : 0;
    if (!canoneAnno && a && num(a.omiAffMin) > 0 && prezzo) {
      var lo = a.omiAffMin * 12 / prezzo, hi = a.omiAffMax * 12 / prezzo;
      b.push(testo('Con l\'affitto tipico della zona (' + eur(a.omiAffMin) + '–' + eur(a.omiAffMax) + ' al mese secondo l\'OMI) il rendimento lordo sul ' + fontePrezzo + ' (' + eur(prezzo) + ') va da ' + pct(lo) + ' a ' + pct(hi) + ' all\'anno.'));
      b.push(blocco('conti', { titolo: 'Rendimento lordo con l\'affitto della zona', righe: [['Affitto annuo (OMI, minimo)', a.omiAffMin * 12], ['Affitto annuo (OMI, massimo)', a.omiAffMax * 12], ['Costo dell\'immobile', prezzo]],
        totale: ['Rendimento lordo', pct(lo) + ' – ' + pct(hi)], affidabilita: a.affidabilita === 'media' || a.affidabilita === 'alta' ? 'media' : 'bassa',
        perche: 'L\'affitto è la quotazione OMI della zona, non un contratto reale; il costo è una stima del sito.', ipotesi: ['12 mesi affittati', 'Costo: ' + fontePrezzo, 'Nessuna spesa né tassa tolta (rendimento lordo)'] }));
      fonti.push(fonteValore('omi', ctx));
      b.push(avviso('Per il rendimento netto dimmi le spese annue (IMU, condominio, manutenzione) e se applichi la cedolare secca.'));
      return { blocchi: chiudi(b, fonti, ['E con la cedolare secca e 1.000 € di spese all\'anno?']), memoria: mem };
    }
    if (!canoneAnno || !prezzo) {
      mem.attesa = 'rendimento';
      return { blocchi: chiudi([testo('Per il rendimento mi servono ' + (!canoneAnno && !prezzo ? 'l\'affitto mensile e il prezzo (o costo totale) dell\'immobile' : !canoneAnno ? 'l\'affitto mensile' : 'il prezzo o il costo totale dell\'immobile') + '. Esempio: "affitto 600 € al mese su 100.000 €".')],
        a ? fonti : [], ['Affitto 600 € al mese su 100.000 €']), memoria: mem };
    }
    var lordo = canoneAnno / prezzo, righe = [['Affitto annuo', canoneAnno], ['Prezzo / costo dell\'immobile', prezzo]];
    var ipotesi = ['Affitto ' + (p.canoneAnno != null ? 'annuo' : eur(p.canone) + ' al mese per 12 mesi') + ' (indicato da te)', 'Prezzo: ' + fontePrezzo];
    b.push(testo('Con ' + (p.canoneAnno != null ? eur(canoneAnno) + ' di affitto all\'anno' : eur(p.canone) + ' di affitto al mese') + ' su ' + eur(prezzo) + ' il rendimento lordo è ' + pct(lordo) + ' all\'anno.'));
    var totale = ['Rendimento lordo annuo', pct(lordo)], conNetto = p.speseAnnue != null || p.cedolare;
    fonti.push({ nome: 'Calcolo: affitto annuo diviso per il prezzo, con i numeri indicati da te' });
    if (conNetto) {
      var ced = p.cedolare === 'concordato' ? A.cedolareConcordato : p.cedolare ? A.cedolareLibero : null;
      var tassa = ced ? canoneAnno * ced.aliquota : 0, spese = num(p.speseAnnue), netto = canoneAnno - tassa - spese;
      if (ced) { righe.push(['Cedolare secca ' + pct(ced.aliquota) + (p.cedolare === 'concordato' ? ' (canone concordato)' : ' (canone libero)'), -tondo2(tassa)]); fonti.push(fTariffa(ced, 'Cedolare secca: ' + ced.fonte)); ipotesi.push(ced.nota); }
      else ipotesi.push('Tasse sull\'affitto non tolte (non hai indicato la cedolare secca)');
      if (spese) { righe.push(['Spese annue (indicate da te)', -spese]); }
      else ipotesi.push('Spese annue non indicate: non tolte');
      righe.push(['Affitto netto annuo', tondo2(netto)]);
      totale = ['Rendimento netto annuo', pct(netto / prezzo)];
      b.push(testo('Tolte ' + [ced ? 'la cedolare secca' : '', spese ? 'le spese' : ''].filter(Boolean).join(' e ') + ' resta ' + eur(netto) + ' all\'anno: rendimento netto ' + pct(netto / prezzo) + '.'));
    } else {
      b.push(testo('Per il rendimento netto dimmi le spese annue (IMU, condominio non ripetibile, manutenzione) e se applichi la cedolare secca (' + pct(A.cedolareLibero.aliquota) + ' a canone libero, ' + pct(A.cedolareConcordato.aliquota) + ' a canone concordato).'));
      fonti.push(fTariffa(A.cedolareLibero, 'Cedolare secca: ' + A.cedolareLibero.fonte));
      ipotesi.push('Nessuna spesa né tassa tolta (rendimento lordo)');
    }
    ipotesi.push('Nessun mese senza inquilino');
    b.push(blocco('conti', { titolo: 'Rendimento da affitto', righe: righe, totale: totale, affidabilita: 'media',
      perche: 'Il calcolo è esatto con i numeri indicati; il rendimento reale dipende da mesi sfitti, morosità e spese straordinarie.', ipotesi: ipotesi }));
    b.push(avviso('Stima indicativa: per il prezzo di un\'asta usa il costo totale (imposte e spese comprese), non solo il prezzo base.'));
    return { blocchi: chiudi(b, fonti, conNetto ? ['E con il canone concordato?', 'Quanto costa in totale un\'asta da 100.000 €?'] : ['E con la cedolare secca e 1.000 € di spese all\'anno?', 'Quanto costa in totale un\'asta da 100.000 €?']), memoria: mem };
  }

  /* --- Affari di oggi --- */

  function rispondiAffari(p, ctx) {
    var A = ctx.affari, mem = { intento: 'affari' };
    if (!A || !Array.isArray(A.migliori)) {
      var r = rispondiCerca(copiaCon(p, { punteggioMin: 55 }), ctx, null, false);
      r.blocchi.unshift(testo('La selezione degli affari di oggi non è disponibile in questa pagina. Intanto cerco tra tutte le aste quelle con punteggio da buon affare.'));
      return r;
    }
    var lista = A.migliori.filter(function (x) {
      return (!p.regione || x.regione === p.regione) && (!p.provincia || x.provincia === p.provincia) && (!p.comune || x.comune === p.comune);
    });
    var dove = nomeLuogo(p), b = [];
    var nA = A.analizzate || 0, nM = A.migliori.length;
    var intro = 'Affari di oggi' + (A.oggi ? ' (' + dataIt(A.oggi) + ')' : '') + ': il Cacciatore di affari ha analizzato ' + migliaia(String(nA)) + (nA === 1 ? ' asta nuova o ribassata' : ' aste nuove o ribassate') + ' nelle ultime 24 ore; ' +
      (!nM ? 'nessuna supera' : nM === 1 ? '1 supera' : nM + ' superano') + ' tutti i criteri (sconto reale almeno ' + pct(A.criteri ? A.criteri.scontoMinimo : 0.15) + ', valore di mercato affidabile, punteggio almeno ' + (A.criteri ? A.criteri.punteggioMinimo : 50) + ').';
    b.push(testo(intro));
    if (!lista.length) {
      b.push(testo(A.migliori.length ? 'Nessuno degli affari di oggi è ' + dove + '. Ti propongo di cercare tra tutte le aste ' + dove + ' quelle con punteggio da buon affare.' : 'Oggi nessuna asta supera i criteri: meglio aspettare che proporre affari incerti.'));
      return { blocchi: chiudi(b, fontiAste(ctx, []).concat([{ nome: 'Cacciatore di affari di Radar Aste Italia (regole in js/cacciatore.js)', data: A.aggiornato }]),
        dove ? ['Buoni affari ' + dove, 'Quali sono gli affari di oggi?'] : ['Buoni affari in Lombardia', 'Appartamenti a Bari sotto 150.000 €, solo liberi']), memoria: copiaCon(mem, { cerca: copiaCon(p, { punteggioMin: 55 }) }) };
    }
    var top = lista.slice(0, 6);
    b.push(blocco('aste', { titolo: dove ? 'Affari di oggi ' + dove : 'Gli affari di oggi', totale: lista.length, ids: top.map(function (x) { return x.id; }), filtri: { punteggioMin: 50, soloConPunteggio: true, ordina: 'punteggio' }, nota: A.nota || '' }));
    var fonti = fontiAste(ctx, top).concat([{ nome: 'Cacciatore di affari di Radar Aste Italia (regole in js/cacciatore.js, nessuna AI)', data: A.aggiornato }]);
    top.slice(0, 3).forEach(function (x, i) {
      var r = x.riassunto || {}, P = modulo('Punteggio');
      var righe = [(i + 1) + '. ' + x.titolo + (x.comune ? ' – ' + x.comune + (x.provincia ? ' (' + x.provincia + ')' : '') : '') + ': punteggio ' + x.punteggio + '/100 (' + P.fascia(x.punteggio).etichetta + '), prezzo base ' + eur(x.prezzoBase) + (x.sconto != null ? ', sconto reale ' + pct(x.sconto) : '') + '.'];
      if (r.perche && r.perche.length) righe.push('Perché: ' + r.perche.slice(0, 3).join('; ') + '.');
      if (r.rischi && r.rischi.length) righe.push('Rischi: ' + r.rischi.slice(0, 2).join('; ') + '.');
      if (r.offertaMassima && r.offertaMassima.testo) righe.push(r.offertaMassima.testo + '.');
      var sc = modulo('Formato').date(x).termine;
      righe.push(sc ? 'Offerte entro il ' + dataIt(sc.data) + (sc.ora ? ' alle ' + sc.ora : '') + ' (dall\'avviso).' : r.scadenza && r.scadenza.testo ? r.scadenza.testo + '.' : 'Asta il ' + dataIt(x.dataAsta) + '.');
      b.push(testo(righe.join(' ')));
      if (x.valore && x.valore.fonte) fonti.push({ nome: 'Valore di mercato: ' + x.valore.fonte });
    });
    fonti.push(fonteRegime(modulo('Punteggio').IPOTESI.regime, ctx.T, 'Costo totale e sconto, imposte'));
    b.push(avviso('Stime indicative calcolate a regole sui dati degli avvisi: leggi sempre avviso e perizia prima di offrire.'));
    mem.ids = top.map(function (x) { return x.id; });
    return { blocchi: chiudi(b, fonti, ['Spiegami la prima', 'Buoni affari in Lombardia', 'Come si presenta l\'offerta?']), memoria: mem };
  }

  /* --- Quante aste e prezzi (statistiche sui dati raccolti, ogni numero contato o calcolato qui) --- */

  function mediana(v) { var o = v.slice().sort(function (x, y) { return x - y; }), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; }
  function rispondiStatistiche(p, ctx) {
    var aste = ctx.aste || [], lista = filtra(aste, p, ctx.oggi);
    if (!aste.length || !lista.length) {
      var r0 = rispondiCerca(p, ctx, null, false);
      r0.memoria.intento = 'statistiche';
      return r0;
    }
    var d = dataDati(ctx), b = [testo(descriviCerca(p).replace(/; ordinate [^.]*\.$/, '.'))];
    var prezzi = lista.map(function (a) { return num(a.prezzoBase); }).filter(function (v) { return v > 0; });
    var sconti = lista.filter(function (a) { return a.sconto != null && isFinite(a.sconto) && (a.affidabilita === 'media' || a.affidabilita === 'alta'); }).map(function (a) { return a.sconto; });
    var immobili = !p.categoria || p.categoria === 'immobile';
    var righe = [['Aste in corso (data dell\'asta da oggi in poi)', migliaia(String(lista.length))]];
    if (prezzi.length) {
      // minimo e massimo con un ciclo: Math.min.apply ha un limite di argomenti in alcuni browser
      var piuBasso = prezzi.reduce(function (m, v) { return v < m ? v : m; }, Infinity), piuAlto = prezzi.reduce(function (m, v) { return v > m ? v : m; }, 0);
      righe.push(['Prezzo base a metà della fila (mediana)', Math.round(mediana(prezzi))]);
      righe.push(['Prezzo base medio', Math.round(prezzi.reduce(function (t, v) { return t + v; }, 0) / prezzi.length)]);
      righe.push(['Il prezzo base più basso', piuBasso]);
      righe.push(['Il prezzo base più alto', piuAlto]);
      if (prezzi.length < lista.length) righe.push(['Senza prezzo base nei dati', migliaia(String(lista.length - prezzi.length))]);
    }
    // libere, occupate e senza indicazione: "3 libere su 95" faceva pensare che le altre fossero occupate, ma di solito
    // l'avviso non lo dice (revisione del 30/11/2026: a Bari 82 su 95 senza indicazione)
    if (immobili) {
      var nStato = function (s) { return migliaia(String(lista.filter(function (a) { return a.stato === s; }).length)); };
      righe.push(['Stato secondo l\'avviso', nStato('libero') + ' libere, ' + nStato('occupato') + ' occupate, ' + migliaia(String(lista.filter(function (a) { return a.stato !== 'libero' && a.stato !== 'occupato'; }).length)) + ' non indicato']);
    }
    b.push(blocco('conti', { titolo: 'In numeri', righe: righe, affidabilita: 'alta',
      perche: 'Conteggi e prezzi base letti dagli avvisi delle aste raccolte' + (d ? ' il ' + dataIt(d) : '') + ': sono dati, non stime. ' +
        'Il più basso e il più alto possono essere casi particolari (una quota, più lotti insieme, un errore dell\'avviso): guarda la mediana.', ipotesi: [] }));
    if (sconti.length >= 3) b.push(testo('Sconto reale stimato dal sito: a metà della fila ' + pct(mediana(sconti)) + ', calcolato solo sulle ' + migliaia(String(sconti.length)) + ' aste con un valore di mercato ad affidabilità media o alta.'));
    b.push(avviso('Il prezzo base è il prezzo d\'asta, non il valore di mercato: un prezzo basso può voler dire un bene piccolo, da sistemare o venduto solo in parte. Guarda lo sconto stimato e la perizia di ogni asta.'));
    var top = ordinaAste(lista, p.ordina).slice(0, 6);
    b.push(blocco('aste', { titolo: top.length < lista.length ? 'Le prime ' + top.length + ' ' + ({ prezzo: 'dal prezzo più basso', data: 'per data dell\'asta', sconto: 'per sconto' }[p.ordina] || 'per punteggio') : 'Le aste',
      totale: lista.length, ids: top.map(function (a) { return a.id; }), filtri: filtriPagina(p), mappa: true, nota: '' }));
    var fonti = fontiAste(ctx, lista);
    if (sconti.length >= 3) fonti.push({ nome: 'Sconto reale: stima di Radar Aste Italia su valore di mercato e costo totale (js/punteggio.js)' });
    var sugg = [];
    if (immobili && !p.soloLibere) sugg.push('E solo liberi?');
    sugg.push('Quali sono le più economiche?', 'Spiegami la prima');
    if (p.comune) sugg.push('E in tutta la provincia?');
    return { blocchi: chiudi(b, fonti, sugg), memoria: { intento: 'statistiche', cerca: p, ids: top.map(function (a) { return a.id; }) } };
  }

  /* --- Classifica delle province: conteggi e mediane sui dati raccolti --- */

  function rispondiClassifica(p, ctx) {
    var per = p.per, reg = p.perRegione, q = copia(p); delete q.per; delete q.perRegione; delete q.ordina; if (per === 'affari') q.punteggioMin = 55;
    if ((per === 'euromq' || per === 'caro') && !q.parole) { q.parole = ['casa']; delete q.categoria; }
    var X = modulo('Filtri'), G = modulo('GEO'), g = {}, prezzo = per === 'euromq' || per === 'caro', minimo = prezzo ? 10 : 1, lista = filtra(ctx.aste || [], q, ctx.oggi);
    lista.forEach(function (a) {
      var v = prezzo ? X.euroMq(a) : 1;
      var k = reg ? a.regione : a.provincia;
      if (!k || v === null) return;
      (g[k] = g[k] || []).push(v);
    });
    var righe = Object.keys(g).filter(function (k) { return g[k].length >= minimo; }).map(function (k) { return { k: k, n: g[k].length, v: prezzo ? mediana(g[k]) : g[k].length }; })
      .sort(function (a, b) { return (per === 'euromq' ? a.v - b.v : b.v - a.v) || b.n - a.n || cmp(a.k, b.k); }).slice(0, 8);
    function nomeP(k) { return !reg && G && G.province[k] ? G.province[k].nome : k; }
    var primo = reg ? 'al primo posto ' : 'al primo posto la provincia di ', zona = reg ? 'regione' : 'provincia';
    if (!righe.length) return rispondiStatistiche(q, ctx);
    var sogg = soggetto(q) + (q.regione ? ' ' + nomeLuogo({ regione: q.regione }) : '');
    var b = [testo(prezzo ? 'Dove il prezzo base al metro quadro è più ' + (per === 'caro' ? 'alto' : 'basso') + ' (' + sogg + '): ' + primo + nomeP(righe[0].k) + '.'
      : 'Dove ci sono più ' + (per === 'affari' ? 'buoni affari (punteggio da 55 in su)' : sogg) + ': ' + primo + nomeP(righe[0].k) + '.')];
    b.push(blocco('conti', { titolo: prezzo ? 'Prezzo base al metro quadro, a metà della fila' : 'Aste per ' + zona, righe: righe.map(function (r) { return [nomeP(r.k) + (prezzo ? ' (' + r.n + ' aste)' : ''), prezzo ? Math.round(r.v) : migliaia(String(r.n))]; }), affidabilita: 'alta',
      perche: prezzo ? 'Mediana dei prezzi base delle aste con i metri quadri nell\'avviso, solo dove ci sono almeno ' + minimo + ' aste. È il prezzo d\'asta, non quello di mercato: conta anche lo stato delle case.' : 'Conteggio delle aste raccolte con la data da oggi in poi.', ipotesi: [] }));
    var mem = copia(q); if (reg) mem.regione = righe[0].k; else { mem.provincia = righe[0].k; delete mem.regione; }
    return { blocchi: chiudi(b, fontiAste(ctx, lista), ['Case ' + (reg ? nomeLuogo({ regione: righe[0].k }) : 'in provincia di ' + nomeP(righe[0].k)), 'Dove ci sono più affari?', 'Case sotto 500 € al metro quadro'].filter(function (s) { return per !== 'affari' || !/affari/.test(s); })), memoria: { intento: 'statistiche', cerca: mem } };
  }

  /* --- Confronto di due o più aste (codici nella domanda) --- */

  function rispondiConfronto(p, ctx) {
    var l = p.ids.map(function (id) { return trovaAsta(id, ctx.aste); }).filter(Boolean), X = modulo('Filtri'), b = [], lettere = ['A', 'B', 'C', 'D'];
    l.forEach(function (a, i) { b.push(testo(lettere[i] + ': ' + a.titolo + (a.comune ? ' – ' + a.comune + (a.provincia ? ' (' + a.provincia + ')' : '') : '') + '.')); });
    function riga(nome, f) { var v = l.map(function (a, i) { var t = f(a); return lettere[i] + ' ' + (t == null || t === '' ? 'non noto' : t); }); return [nome, v.join(' · ')]; }
    b.push(blocco('conti', { titolo: 'A confronto', affidabilita: l.some(function (a) { return a.affidabilita === 'bassa' || a.affidabilita == null; }) ? 'bassa' : 'media', ipotesi: [],
      perche: 'Prezzi dagli avvisi; valore, sconto e punteggio sono stime del sito: dove l\'affidabilità è bassa vanno verificati.', righe: [
        riga('Punteggio', function (a) { return a.punteggio == null ? null : a.punteggio + '/100'; }), riga('Prezzo base', function (a) { return num(a.prezzoBase) > 0 ? eur(a.prezzoBase) : null; }),
        riga('Costo totale stimato', function (a) { return num(a.costoTotale) > 0 ? eur(a.costoTotale) : null; }), riga('Valore stimato', function (a) { return num(a.valore) > 0 ? eur(a.valore) + ' (affidabilità ' + (a.affidabilita || 'bassa') + ')' : null; }),
        riga('Sconto stimato', function (a) { return a.sconto == null ? null : pct(a.sconto); }), riga('Metri quadri', function (a) { return num(a.superficieMq) > 0 ? a.superficieMq : null; }),
        riga('Prezzo al metro quadro', function (a) { var e = X.euroMq(a); return e ? eur(Math.round(e)) : null; }), riga('Stato', function (a) { return a.categoria === 'immobile' ? STATI[a.stato] : 'non si applica'; }),
        riga('Rischi nel testo', function (a) { return Array.isArray(a.rischi) ? (a.rischi.length ? a.rischi.map(etichettaRischio).join(', ').toLowerCase() : 'nessuno') : null; }), riga('Asta', function (a) { return dataIt(a.dataAsta) + (a.tentativo ? ', ' + a.tentativo + '° tentativo' : ''); })] }));
    // un verdetto solo se le due stime sono affidabili: altrimenti si dice cosa manca
    var ord = ordinaAste(l, 'punteggio'), x = ord[0], y = ord[1];
    if (gruppo(x) === 0 && gruppo(y) === 0) b.push(testo(x.punteggio - y.punteggio >= 5 ? 'Sui numeri è messa meglio ' + lettere[l.indexOf(x)] + ' (' + x.punteggio + ' contro ' + y.punteggio + ').' : 'I punteggi sono vicini (' + x.punteggio + ' e ' + y.punteggio + '): decidono la perizia, la zona e lo stato.'));
    else b.push(testo('Non posso dire quale conviene: ' + l.filter(function (a) { return gruppo(a) > 0; }).map(function (a) { return lettere[l.indexOf(a)]; }).join(' e ') + ' non ' + (l.filter(function (a) { return gruppo(a) > 0; }).length > 1 ? 'hanno' : 'ha') + ' un valore di mercato affidabile. Guarda la stima nella perizia.'));
    b.push(blocco('aste', { titolo: 'Le aste a confronto', totale: l.length, ids: l.map(function (a) { return a.id; }), filtri: {}, nota: 'Apri le schede per avviso, perizia e mappa.' }));
    return { blocchi: chiudi(b, fontiAste(ctx, l).concat(fontiValori(l, ctx)), ['Spiegami la prima', 'Spiegami la seconda', 'Cosa controllare prima di offrire?']), memoria: { intento: 'confronto', ids: l.map(function (a) { return a.id; }) } };
  }

  /* --- Consiglio guidato: budget, zona e scopo, poi una ricerca con i criteri spiegati --- */

  function rispondiConsiglio(c, ctx) {
    c = copia(c);
    var mem = { intento: 'consiglio', attesa: 'consiglio', consiglio: c };
    var capito = [];
    if (c.budget) capito.push('fino a ' + eur(c.budget));
    if (c.luogo) capito.push(vuoto(c.luogo) ? 'in tutta Italia' : nomeLuogo(c.luogo));
    if (c.scopo) capito.push({ vivere: 'per viverci', affittare: 'per affittarlo', rivendere: 'per rivenderlo', qualsiasi: 'senza uno scopo preciso' }[c.scopo]);
    var pre = capito.length ? 'Ho capito: ' + capito.join(', ') + '. ' : 'Volentieri. ';
    function chiedi(cosa, domanda, voci) { c.chiesto = cosa; return { blocchi: chiudi([testo(pre + domanda)], [], voci), memoria: mem }; }
    if (!c.budget) return chiedi('budget', 'Per consigliarti mi servono tre cose: quanto vuoi spendere, dove e per cosa. Iniziamo: quanto vuoi spendere al massimo come prezzo d\'asta?', ['Fino a 50 mila', 'Fino a 100 mila', 'Fino a 200 mila']);
    if (!c.luogo) return chiedi('luogo', 'In che zona? Scrivimi un comune, una provincia o una regione, oppure "ovunque".', ['In Lombardia', 'In provincia di Roma', 'Ovunque']);
    if (!c.scopo) return chiedi('scopo', 'Per cosa ti serve: per viverci, per affittarlo o per rivenderlo?', ['Per viverci', 'Per affittarlo', 'Per rivenderlo']);
    var p = {}, perche = [];
    for (var k in c.luogo) p[k] = c.luogo[k];
    p.prezzoMax = c.budget;
    if (c.categoria) p.categoria = c.categoria;
    else {
      p.categoria = 'immobile';
      if (c.parole && c.parole.length) p.parole = c.parole.slice();
      else if (c.scopo !== 'rivendere') { p.parole = ['casa']; perche.push('abitazioni'); }
    }
    if (c.caratteristiche && c.caratteristiche.length) p.caratteristiche = c.caratteristiche.slice();
    if (c.scopo === 'vivere') { p.soloLibere = true; perche.push('solo libere, così puoi entrarci senza aspettare la liberazione'); }
    if (c.scopo === 'affittare') perche.push('ordinate per punteggio: prima sconto reale alto, pochi rischi e valore di mercato affidabile');
    if (c.scopo === 'rivendere') { p.punteggioMin = 55; p.ordina = 'sconto'; perche.push('solo buoni affari (punteggio almeno 55), ordinati per sconto reale: per rivendere conta comprare molto sotto il valore di mercato'); }
    var r = rispondiCerca(p, ctx, null, false);
    var note = [testo('Il budget l\'ho usato come tetto del prezzo base. Al prezzo si aggiungono imposte e spese: per un\'asta che ti interessa chiedimi "quanto costa in totale". L\'offerta può partire dal 75% del prezzo base.')];
    if (c.scopo === 'affittare') note.push(testo('Per il rendimento chiedimi per esempio "affitto 600 € al mese su 100.000 €": il canone lo scegli tu, non lo invento.'));
    if (c.scopo === 'vivere') note.push(testo('Se sarà la tua prima casa le imposte sono più basse: dopo aver aperto un\'asta chiedimi "quanto costa come prima casa?".'));
    var dove = 0;
    for (var i = 0; i < r.blocchi.length; i++) if (r.blocchi[i].tipo === 'suggerimenti' || r.blocchi[i].tipo === 'fonti') { dove = i; break; } else dove = i + 1;
    r.blocchi = [testo('Ecco cosa ti propongo con quello che mi hai detto (' + capito.join(', ') + ')' + (perche.length ? ': ' + perche.join('; ') : '') + '.')]
      .concat(r.blocchi.slice(0, dove), note, r.blocchi.slice(dove));
    r.memoria.consiglio = c;
    return r;
  }

  /* --- Quando non capisco: dico cosa ho riconosciuto e propongo domande vicine --- */

  function rispondiNonCapito(x) {
    var sugg = [], frasi = [];
    var l = x && x.luoghi.length ? luogoDa(x.luoghi[0].voce) : null, dove = l ? nomeLuogo(l) : '';
    if (dove) { frasi.push('Ho riconosciuto un luogo: ' + dove.replace(/^(a|in|nelle) /, '') + '.'); sugg.push('Aste ' + dove, 'Case libere ' + dove, 'Quante aste ci sono ' + dove + '?'); }
    if (x && x.soldi.length) {
      var v = x.soldi[0].v;
      frasi.push('Ho visto un importo: ' + eur(v) + '.');
      sugg.push('Aste sotto ' + eur(v), 'Quanto costa in totale un\'asta da ' + eur(v) + '?', 'Ho ' + eur(v) + ', cosa mi consigli?');
    }
    var t = (frasi.length ? frasi.join(' ') + ' Però non ho capito cosa vuoi sapere. ' : 'Non sono sicuro di aver capito. ') +
      'Rispondo con regole fisse, non con un\'intelligenza artificiale: capisco domande sulle aste (zona, tipo, prezzo, caratteristiche come giardino o box), quante sono e che prezzi hanno, i conti (costo totale, mutuo, affitto) e come funziona la procedura. Prova così:';
    return { blocchi: chiudi([testo(t)], [], sugg.length ? sugg : ESEMPI.slice(0, 6)), memoria: {} };
  }

  /* --- Guida --- */

  function rispondiGuida(p, ctx) {
    var T = ctx.T, C = modulo('Calcoli');
    var sa = SAPERE.filter(function (x) { return x.id === p.voce; })[0];
    if (sa) {
      var giro = { 'cosa-e': ['Conviene comprare all\'asta?', 'Come si presenta l\'offerta?', 'Quali sono gli affari di oggi?'],
        conviene: ['Quali sono i rischi di un\'asta?', 'Quali sono gli affari di oggi?', 'Come funziona il punteggio?'],
        rischi: ['Chi libera l\'immobile se è occupato?', 'Devo pagare le spese condominiali arretrate?', 'Conviene comprare all\'asta?'],
        deserta: ['Quanto posso offrire meno del prezzo base?', 'Conviene comprare all\'asta?'],
        delegato: ['Posso visitare l\'immobile?', 'Come si presenta l\'offerta?'],
        punteggio: ['Quali sono gli affari di oggi?', 'Conviene comprare all\'asta?'] }[sa.id] || [];
      return { blocchi: chiudi([testo(sa.titolo + (/\?$/.test(sa.titolo) ? ' ' : '. ') + (typeof sa.testo === 'function' ? sa.testo(ctx) : sa.testo)), avviso(AVVISO_GUIDA)], sa.fonti.slice(), giro),
        memoria: { intento: 'sapere', sapere: sa.id } };
    }
    var pos = 0;
    GUIDA.forEach(function (g, i) { if (g.id === p.voce) pos = i; });
    var g = GUIDA[pos], b = [testo(g.titolo + '. ' + g.testo)], fonti = g.fonti.slice();
    if (p.importo && g.id === 'cauzione') {
      b.push(testo('Su un\'offerta di ' + eur(p.importo) + ' la cauzione è di almeno ' + eur(p.importo * T.asta.cauzione.quota) + ' (' + pct(T.asta.cauzione.quota) + ' del prezzo offerto): l\'importo preciso è nell\'avviso.'));
      fonti.push(fTariffa(T.asta.cauzione, 'Cauzione: ' + T.asta.cauzione.fonte));
    }
    if (p.importo && g.id === 'offerta-minima') {
      b.push(testo('Con un prezzo base di ' + eur(p.importo) + ' l\'offerta minima valida è ' + eur(C.offertaMinima(p.importo, T)) + '.'));
      fonti.push(fTariffa(T.asta.offertaMinima, 'Offerta minima: ' + T.asta.offertaMinima.fonte));
    }
    b.push(avviso(AVVISO_GUIDA));
    var sugg = [];
    if (GUIDA[pos + 1]) sugg.push(GUIDA[pos + 1].domande[0]);
    if (g.id === 'costi' || g.id === 'offerta-minima') sugg.push('Quanto costa in totale un\'asta da 100.000 € come prima casa?');
    if (g.id === 'mutuo') sugg.push('Rata per 120.000 € in 25 anni al 3,5%');
    sugg.push('E poi?');
    if (pos > 0) sugg.push(GUIDA[0].domande[0]);
    return { blocchi: chiudi(b, fonti, sugg), memoria: { intento: 'guida', guida: g.id } };
  }

  function rispondiSemplice(intento) {
    var t = {
      saluto: 'Ciao! Sono il consulente d\'asta di Radar Aste Italia, in modalità semplice: capisco domande con regole fisse, senza intelligenza artificiale. Cerco tra le aste raccolte dal Portale delle Vendite Pubbliche, faccio i conti di costi, mutuo e rendimento e ti spiego come funziona l\'asta. Prova con una di queste domande.',
      aiuto: 'Posso: cercare aste per zona, tipo, prezzo, stato e data; mostrarti gli affari di oggi; spiegarti un\'asta (scrivi il codice, per esempio pvp-1234567); calcolare il costo totale, la rata del mutuo, quanto puoi spendere e il rendimento da affitto; rispondere sulla procedura (offerta, cauzione, gara, saldo, decreto, liberazione). Non invento numeri: se un dato manca te lo dico.',
      'non-capito': 'Non ho capito la domanda: funziono con regole semplici. Prova a scrivere zona, tipo di immobile e prezzo, oppure un calcolo o una domanda sulla procedura, come negli esempi qui sotto.',
      grazie: 'Prego! Se ti serve altro chiedimi pure: posso cercare aste, contarle e confrontarne i prezzi, fare i conti di un acquisto o del mutuo e spiegarti come funziona un\'asta.',
      confuso: 'Scusa, provo a spiegarmi meglio. Scrivimi cosa cerchi con parole semplici: la zona, il tipo di immobile e quanto vuoi spendere (per esempio "case a Bari sotto 100 mila"). Oppure chiedimi un conto ("quanto costa in totale un\'asta da 80 mila") o come funziona qualcosa ("come funziona la cauzione"). Se una mia risposta non ti è chiara, chiedimi di spiegarti la parola che non capisci.',
      'nessuna-asta': 'Nell\'ultima risposta non c\'erano aste da aprire. Cerca prima qualcosa, per esempio "appartamenti a Bari sotto 150 mila", poi chiedimi "spiegami la prima".'
    }[intento];
    return { blocchi: chiudi([testo(t)], [], ESEMPI.slice(0, 6)), memoria: {} };
  }

  /* Risposta completa. ctx = { aste, T, oggi, affari, raccolta? }; memoria = risposta.memoria precedente. */
  function rispondi(domanda, ctx, memoria) {
    ctx = copia(ctx);
    if (!ctx.oggi) ctx.oggi = oggiLocale();
    if (!ctx.T) ctx.T = root.TARIFFE || null;
    if (!ctx.aste) ctx.aste = [];
    var c = capisci(domanda, ctx, memoria || {});
    var r;
    if (!ctx.T && ['costi', 'mutuo', 'rendimento', 'spiega', 'guida'].indexOf(c.intento) >= 0) {
      r = { blocchi: [testo('Le tariffe del sito (config/tariffe.js) non sono caricate: non posso fare calcoli.')], memoria: {} };
    } else if (c.intento === 'cerca') r = rispondiCerca(c.parametri, ctx, memoria, c.seguito);
    else if (c.intento === 'spiega') r = rispondiSpiega(c.parametri, ctx);
    else if (c.intento === 'costi') r = rispondiCosti(c.parametri, ctx);
    else if (c.intento === 'mutuo') r = rispondiMutuo(c.parametri, ctx);
    else if (c.intento === 'rendimento') r = rispondiRendimento(c.parametri, ctx);
    else if (c.intento === 'affari') r = rispondiAffari(c.parametri, ctx);
    else if (c.intento === 'guida') r = rispondiGuida(c.parametri, ctx);
    else if (c.intento === 'statistiche') r = rispondiStatistiche(c.parametri, ctx);
    else if (c.intento === 'classifica') r = rispondiClassifica(c.parametri, ctx);
    else if (c.intento === 'confronto') r = rispondiConfronto(c.parametri, ctx);
    else if (c.intento === 'consiglio') r = rispondiConsiglio(c.parametri, ctx);
    else if (c.intento === 'non-capito') r = rispondiNonCapito(c.analisi);
    else r = rispondiSemplice(c.intento);
    // prima della risposta: parole corrette, affitto (qui solo vendite), richiesta della mappa
    var pre = [];
    if (c.correzioni && c.correzioni.length) pre.push(testo('Ho letto ' + c.correzioni.map(function (k) { return '«' + k[0] + '» come «' + k[1] + '»'; }).join(', ') + '.'));
    // solo dove il luogo conta (ricerca, statistica, consiglio) e se un luogo non c'è già
    var pc = c.parametri || {}, conLuogo = pc.comune || pc.provincia || pc.regione || (pc.luogo && !vuoto(pc.luogo));
    if (c.forse && c.forse.length && ['cerca', 'statistiche', 'consiglio'].indexOf(c.intento) >= 0 && !conLuogo) {
      var fx = c.forse[0];
      pre.push(testo('Non trovo aste in corso a «' + fx.scritto + '».' + (fx.luoghi.length ? ' Forse intendevi ' + fx.luoghi.join(' o ') + '?' : '') +
        (c.intento === 'consiglio' ? '' : ' Intanto ho cercato in tutta Italia.')));
      var sg = r.blocchi.filter(function (b) { return b.tipo === 'suggerimenti'; })[0], nuove = fx.luoghi.map(function (l) {
        var nome = l.replace(/ \([A-Z]{2}\)$/, '');
        return c.intento === 'consiglio' ? 'A ' + nome : c.intento === 'statistiche' ? 'Quante aste ci sono a ' + nome + '?' : 'Aste a ' + nome;
      });
      if (sg) sg.voci = unici(nuove.concat(sg.voci)).slice(0, 6);
      else if (nuove.length) r.blocchi.splice(r.blocchi.length - (r.blocchi.length && r.blocchi[r.blocchi.length - 1].tipo === 'fonti' ? 1 : 0), 0, blocco('suggerimenti', { voci: nuove }));
    }
    if (c.analisi && c.analisi.locali && (c.intento === 'cerca' || c.intento === 'statistiche')) pre.push(testo('Il numero di camere, locali o bagni non è nei dati dell\'elenco, quindi non posso usarlo come filtro: lo trovi nella descrizione di ogni asta.'));
    if (c.analisi && c.analisi.paesaggio && c.intento === 'cerca') pre.push(testo('Negli avvisi non c\'è scritto se una casa è in ' + c.analisi.paesaggio + ': questo non posso usarlo come filtro. Scrivimi una provincia o una regione e cerco lì.'));
    if (c.analisi && c.analisi.inAffitto && (c.intento === 'cerca' || c.intento === 'statistiche')) pre.push(testo('Qui ci sono solo vendite all\'asta, non case in affitto. Se vuoi comprare per affittare, chiedimi il rendimento, per esempio "affitto 600 € al mese su 100.000 €".'));
    if (c.mappa) {
      var conMappa = r.blocchi.filter(function (b) { return b.tipo === 'aste' && b.mappa && b.totale > 0; });
      conMappa.forEach(function (b) { b.mappaPrima = true; });
      if (conMappa.length) pre.push(testo('Per vederle sulla mappa apri il link «Vedi sulla mappa» qui sotto: lì compaiono quelle con la posizione.'));
    }
    if (pre.length) r.blocchi = pre.concat(r.blocchi);
    var mem = r.memoria || {};
    // le aste mostrate e l'ultima asta restano in memoria per "spiegami la prima" e "quanto costa?"
    if (!mem.ids && memoria && memoria.ids && c.intento !== 'cerca' && c.intento !== 'affari') mem.ids = memoria.ids;
    if (!mem.ultimaAsta && memoria && memoria.ultimaAsta && c.intento !== 'spiega') mem.ultimaAsta = memoria.ultimaAsta;
    return { intento: c.intento, parametri: pulisci(c.parametri), seguito: !!c.seguito, blocchi: r.blocchi, memoria: mem };
  }
  function pulisci(p) { var o = {}; for (var k in p) if (p[k] != null && k !== 'mancano') o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; }

  function capisciPubblico(testo, ctx, memoria) {
    var c = capisci(testo, ctx, memoria);
    return { intento: c.intento, parametri: pulisci(c.parametri), seguito: !!c.seguito, correzioni: c.correzioni || [] };
  }

  var Consulente = { capisci: capisciPubblico, rispondi: rispondi, ESEMPI: ESEMPI, GUIDA: GUIDA,
    // per i test e per altre pagine
    _interni: { numeri: function (t) { return importi(numeri(norm(t))); }, leggiDate: leggiDate, ordinaAste: ordinaAste, filtra: filtra, eur: eur, pct: pct,
      distanza: distanza, correggi: correggi, caratteristicheDa: function (t) { return caratteristicheDa(' ' + piatto(t) + ' ').chiavi; } } };
  if (NODE) module.exports = Consulente;
  else root.Consulente = Consulente;
})(typeof window !== 'undefined' ? window : globalThis);
