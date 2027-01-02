const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/estrai.js');

test('superficie indicata in modi diversi', () => {
  assert.equal(E.superficie('Appartamento in Via Diaz n. 25, della superficie commerciale di 100,34 mq.').mq, 100.34);
  assert.equal(E.superficie('categoria A/2, consistenza 5,5 vani, superficie catastale totale 80 mq, r.c. 355,06').mq, 80);
  assert.equal(E.superficie('Locale in Via Beata Chiara di circa 29 mq.').mq, 29);
  assert.equal(E.superficie('Terreno di 1.930 mq').mq, 1930);
});

test('superficie: ignora giardini e box, usa i vani se non c\'è altro', () => {
  assert.equal(E.superficie('Villetta con giardino di 300 mq e box'), null);
  const v = E.superficie('Unità immobiliare cat. A/3, consistenza 6,5 vani');
  assert.equal(v.mq, null); assert.equal(v.vani, 6.5);
  assert.equal(E.superficie('Appartamento al secondo piano'), null);
});

test('stato di conservazione', () => {
  assert.equal(E.conservazione('capannone lasciato inconcluso e al grezzo').stato, 'grezzo');
  assert.equal(E.conservazione('risulta completato e rifinito, dotato di impianti').stato, 'buono');
  assert.equal(E.conservazione('vigneto in stato di abbandono').stato, 'da ristrutturare');
  assert.equal(E.conservazione('Appartamento al piano terzo'), null);
});

test('veicoli: marca, modello, anno, km, alimentazione', () => {
  const a = E.veicolo('LOTTO 1: AUTOVETTURA TOYOTA CHR TG GJ*****, BENZINA/IBRIDO ELETTRICO, CILINDRATA 1800cc, ANNO PRIMA IMMATRICOLAZIONE 2022. KM RILEVATI 44.213 KM');
  assert.deepEqual([a.marca, a.modello, a.anno, a.km, a.alimentazione], ['Toyota', 'CHR', 2022, 44213, 'ibrida']);
  const b = E.veicolo('Lotto 2: Autocarro marca Fiat, modello Fiorino di colore bianco, targato, anno 2009, alimentazione gasolio');
  assert.deepEqual([b.tipo, b.marca, b.modello, b.anno, b.alimentazione], ['autocarro', 'Fiat', 'Fiorino', 2009, 'diesel']);
  const c = E.veicolo('Automobile Mercedes Benz C220 SW diesel targata CJ282TK anno 2003');
  assert.deepEqual([c.marca, c.modello, c.anno], ['Mercedes-Benz', 'C220 SW', 2003]);
  assert.equal(E.veicolo('Fiat Punto tg DC075KW anno di immatricolazione 2006 Kilometraggio 330.000').km, 330000);
});

test('veicoli: lotti multipli e auto d\'epoca segnalati', () => {
  assert.equal(E.veicolo('a) Automezzo: si tratta di un’ape quadriciclo b) Automezzo: si tratta di una ford focus c) Automezzo: furgone Peugeot').multiplo, true);
  assert.equal(E.veicolo('autovettura Fiat 500 d\'epoca, targa FG138586, stato pessimo').epoca, true);
});

test('rischi: quota parziale sì, piena proprietà no', () => {
  const chiavi = (t) => E.rischi(t).map((r) => r.chiave);
  assert.ok(chiavi('Quota 1/12 di appartamento a Primaluna').includes('quota'));
  assert.ok(chiavi('Diritti pari a ½ della nuda proprietà su un fabbricato').includes('quota'));
  // frazioni scritte con un carattere solo, come le cifre (caso del 21/12/2026: «Quota di ½ pro-indiviso di Terreno», primo tra gli affari locali)
  assert.ok(chiavi('Quota di ½ pro-indiviso di terreno agricolo, seminativo').includes('quota'));
  assert.ok(chiavi('Diritto di proprietà per la quota di ¼ su un appezzamento di terreno').includes('quota'));
  assert.ok(chiavi('Quota indistinta di ⅔ di un fabbricato').includes('quota'));
  assert.equal(E.rischi('Quota di ½ pro-indiviso di terreno').find((r) => r.chiave === 'quota').prova.includes('½'), true);
  // la prova è ritagliata intorno alla frazione giusta anche lontano dall'inizio del testo
  const lungo = 'Fabbricato rurale su due piani con corte esclusiva e accesso dalla strada provinciale, per la quota di ¼ della piena proprietà';
  assert.match(E.rischi(lungo).find((r) => r.chiave === 'quota').prova, /quota di ¼ della piena/);
  // senza parole come quota, proprietà o diritti vicino non è una quota
  assert.ok(!chiavi('Appartamento di ½ piano rialzato con giardino').includes('quota'));
  // dati catastali e numeri misti («1½» è 1,5) non sono quote
  assert.ok(!chiavi('Terreno in piena proprietà, foglio 7 particella ½ seminativo').includes('quota'));
  assert.ok(!chiavi('Quota di 1½ ettari di terreno in piena proprietà').includes('quota'));
  assert.ok(!chiavi('Quota di 1 ½ ettari di terreno in piena proprietà').includes('quota'));
  assert.ok(!chiavi('Piena proprietà per la quota di 1000/1000 di una unità immobiliare').includes('quota'));
  assert.ok(!chiavi('Per la quota 1/1 di usufrutto e 1/1 di nuda proprietà: appartamento').includes('quota'));
  assert.ok(chiavi('Sono presenti difformità edilizie sanabili').includes('abusi'));
  assert.ok(chiavi('Terreno agricolo ad uso seminativo').includes('agricolo'));
});

test('superficie: totale dichiarato prima delle misure parziali, pertinenze escluse (casi reali del PVP)', () => {
  // pvp-4644196: portico di 18 mq citato prima del totale
  assert.equal(E.superficie('piano interrato non residenziale: magazzino, deposito e sottoscala; oltre portico di circa 18 mq; per complessivi mq 176,00 circa (superficie commerciale)').mq, 176);
  // pvp-4618538: solo cantina e box hanno i mq → nessuna superficie per l'appartamento
  const capurso = E.superficie('Appartamento al secondo piano composto da tre vani e accessori, cantinola al piano interrato della superficie di circa mq 8, box auto al piano interrato della superficie di circa 12 mq.');
  assert.ok(!capurso || !capurso.mq);
  // pvp-4633087: i mq sono del garage C/6
  const tito = E.superficie('- unità immobiliare adibita ad abitazione, sita in Tito, cat. A/2, classe 05, vani 4,5, rendita €. 325,37;- unità immobiliare adibita a garage, sita in Tito, cat. C/6, classe 04, mq 22, rendita €. 28,41');
  assert.ok(!tito || !tito.mq);
  // pvp-4628804: abitazione e box con "6,5 vani e 28 mq": i 28 mq non sono dell'abitazione
  assert.equal(E.superficie('quota intera di un\'abitazione di tipo civile e di un box auto, Ctg. A/2 e C/6, 6,5 vani e 28 mq.').mq, null);
  assert.equal(E.superficie('Appartamento a PORTO RECANATI, della superficie commerciale di 66,6 mq').mq, 66.6);
  assert.equal(E.superficie('appartamento di 76 mq di 5 vani catastali e terrazzo di 20 mq').mq, 76);
});

test('degrado e stato di conservazione: "allo stato grezzo", "al rustico avanzato", "diruto", "collabenti" (casi reali del PVP, 22/10/2026)', () => {
  const casi = [
    // pvp-4644746 (Sora)
    ['appartamento ubicato a Sora (Fr) via dei Passionisti snc, primo piano posto al primo piano, adibito a civile abitazione attualmente allo stato grezzo, inserito in un fabbricato privo di ascensore', 'grezzo'],
    // pvp-4619319 (Castegnato)
    ['Piena proprietà di appartamento al rustico avanzato posto al piano secondo con cantina esclusiva', 'grezzo'],
    // pvp-4631333 (Camerino)
    ['Diritti di piena proprietà su fabbricati diruti a CAMERINO Frazione Tuseggia', 'rudere'],
    // pvp-4623490 (Luni)
    ['Quota di 12/42 della piena proprietà di due unità collabenti site nel Comune di Luni (SP).', 'rudere']
  ];
  for (const [t, stato] of casi) {
    assert.ok(E.rischi(t).some((r) => r.chiave === 'degrado'), t);
    assert.equal(E.conservazione(t).stato, stato, t);
  }
  // pvp-4638150 (Cerreto Guidi): il fabbricato accessorio "in parte diruto" è un rischio da verificare
  assert.ok(E.rischi('altro fabbricato accessorio di circa mq 34, in pessimo stato di conservazione ed in parte diruto, e corte esterna esclusiva').some((r) => r.chiave === 'degrado'));
  // fabbricato "rustico" (rurale) o in buono stato: nessun degrado
  assert.ok(!E.rischi('Fabbricato rustico in pietra ristrutturato, in buono stato').some((r) => r.chiave === 'degrado'));
});

test('superficie: casi reali del 30/10/2026 che prima restavano senza metri quadri', () => {
  // pvp-4653789, Ardea: "balcone / terrazzo." finisce la frase prima, non è la pertinenza della superficie che segue
  assert.equal(E.superficie('piena proprietà di appartamento in Ardea (RM) Via dell’Orsa Maggiore n. 28 piano primo e composto da soggiorno, cucina, disimpegno, bagno, ripostiglio, camera da letto e balcone / terrazzo. Superficie commerciale totale 72,35 mq. Identificato al catasto fabbricati Fg. 56 Part. 1177 Sub. 502 cat. A7 r.c. € 787,60.').mq, 72.35);
  // pvp-4649281, Modena: "metri quadrati 17"
  assert.equal(E.superficie('Posto auto interrato, categoria C/6, metri quadrati 17, sito in Modena, alla Via Pier Paolo Pasolini.').mq, 17);
  // pvp-4653557, Modica: "Piena proprietà deposito" (la à di "proprietà" impediva di riconoscere il lotto)
  assert.equal(E.superficie('Piena proprietà deposito distinto al N.C.E.U. del Comune di Modica al (RG) Foglio 62 P.lla 1234 sub. 1 Sezione A, Zona Cens. 1, Cat. C/2, Classe 4, Consistenza 265 mq.').mq, 265);
  // pvp-4653660, Albano Laziale: "mq. convenzionali di 126,48" (il giardino di 33,81 mq resta fuori)
  assert.equal(E.superficie('Appartamento ubicato a Albano Laziale (RM) - Via del Mare n.3 (ex 4) Località Pavona: In particolare appartamento posto al piano rialzato e al piano primo del fabbricato "A", distinto con il numero interno 30 (trenta), composto da quattro camere e accessori per un totale di mq. convenzionali di 126,48 e giardino di mq. 33,81.').mq, 126.48);
  // invariati: superficie catastale "escluse aree scoperte" (pvp-4629380) e terreni (pvp-4639263, Bevagna)
  assert.equal(E.superficie('appartamento ad uso abitativo posto al piano secondo di un palazzo pluripiano, superficie totale escluse aree scoperte 60 mq.').mq, 60);
  assert.equal(E.superficie('Quote di terreni agricoli a Bevagna (PG), località Cantalupo. La superficie catastale complessiva dei terreni è pari a circa 14.181 mq.').mq, 14181);
  // la pertinenza nell'etichetta resta fuori anche dopo un punto (frase di prova)
  assert.equal(E.superficie('Appartamento al primo piano. Superficie del giardino 300 mq.'), null);
});

test('rischi: veicolo sprovvisto del documento unico (caso reale pvp-4652799, Peugeot Bipper, tra gli affari del 29/10/2026)', () => {
  const chiavi = (t) => E.rischi(t).map((r) => r.chiave);
  assert.ok(chiavi('Autocarro/Furgone PEUGEOT Bipper targato GA529JT, anno di prima immatricolazione in Italia 2020, alimentazione a gasolio, cilindrata 1.248 cmc, portata 585kg, chilometraggio rilevato da cruscotto 147.024 km circa, provvisto di una chiave. All’atto della vendita sprovvisto di documento unico. Revisione in scadenza a giugno 2027.').includes('documenti'));
  // con il documento unico nessun rischio (casi reali pvp-4636035 e pvp-4651171)
  assert.ok(!chiavi('dichiarata marciante, provvista di documento unico e n. 2 copie di chiavi.').includes('documenti'));
  assert.ok(!chiavi('classe ambientale EURO 6B, scadenza revisione 12/2026, con documento unico di circolazione e n.1 chiave.').includes('documenti'));
});

test('superficie: niente superficie del terreno o dell\'area esterna per un fabbricato (revisione del 30/10/2026)', () => {
  // pvp-4641116, Mozzecane: "c) Area di complessivi mq.10.333 destinata a parcheggio", stimato come capannone di 10.333 mq
  assert.equal(E.superficie('a) capannone destinato a deposito oli minerali e carburanti ad uso commerciale, sviluppantesi su tre livelli, b) deposito oli minerali e carburanti con pensilina di mq. 236,00 con bracci di carico ATB e da un ufficio; nel sottosuolo n. 6 serbatoi da 80 mc. e un serbatoio da 50 mc. c) Area di complessivi mq.10.333 destinata a parcheggio sulla quale è in opera una pesa per autobotti.'), null);
  // pvp-4629650, Cremosano: il totale letto era la superficie scoperta (1.231 mq); il primo "Superficie totale" comprende lo scoperto
  assert.equal(E.superficie('Capannone artigianale adibito alla produzione e al commercio, a Cremosano (CR), in via Via Dei Tigli n. 5-7. Superficie totale 3.581 mq, con una superficie coperta di 2.350 mq e una superficie scoperta di 1.231 mq. Superficie commerciale totale indicativa: 1815 mq'), null);
  // pvp-4541059, Buddusò, e pvp-4636793, Aidone: terreno con un fabbricato sopra (con la "à" di "proprietà" letta dal 30/10)
  assert.equal(E.superficie('Piena proprietà su appezzamento di terreno della superficie di 14.168 metri quadraticirca, con sovrastante capannone industriale che occupa una superficie di 2.372 metriquadrati circa, siti nel Comune di Buddusò, località “Sa Matta”.'), null);
  assert.equal(E.superficie('Piena proprietà di appezzamenti di terreno e fabbricato destinato a civile abitazione, c.da Giardinazzi - Aidone (EN). Il fabbricato, nel comune di Aidone Fg 63: - part. 287 sub 6, cat. A/7, oltre a terrazzo e portico di superficie circa mq.100,00.'), null);
  // invariati: terreni senza fabbricati (pvp-4619973, pvp-4613565), totale di un appartamento con l'area citata prima (pvp-4611021)
  assert.equal(E.superficie('Piena proprietà di terreno edificabile pianeggiante di 1488 metri quadrati.').mq, 1488);
  assert.equal(E.superficie('Tre terreni formanti un sol corpo di circa complessivi mq. 7.425 catastali e attualmente piantumati.').mq, 7425);
  assert.equal(E.superficie('appartamento posto al 2° piano, dotato di garage e scoperto comune - La superficie lorda dell’appartamento è di mq. 90, costituita da ingresso').mq, 90);
});

/* ---------- caratteristiche dell'immobile (frasi riscritte, non copiate da avvisi reali) ---------- */
test('caratteristiche: solo quelle scritte e non negate', () => {
  assert.deepEqual(E.caratteristiche('Appartamento al terzo piano di uno stabile privo di ascensore, con balcone e cantina.'), ['balcone', 'cantina']);
  assert.deepEqual(E.caratteristiche('Villa con ampio giardino e piscina, a circa 300 metri dal mare.'), ['giardino', 'piscina', 'mare']);
  assert.deepEqual(E.caratteristiche('L\'immobile non è dotato di ascensore né di giardino.'), []);
  assert.deepEqual(E.caratteristiche('Appartamento senza ascensore con giardino condominiale'), ['giardino']);
  assert.deepEqual(E.caratteristiche('Casa sul lago con posto auto scoperto'), ['box', 'lago']);
});

test('caratteristiche: nomi di vie e luoghi, pavimenti e box doccia non contano', () => {
  assert.deepEqual(E.caratteristiche('Negozio in via dei Giardini 5, pavimenti in terrazzo alla veneziana, bagno con box doccia.'), []);
  assert.deepEqual(E.caratteristiche('Appartamento a Giardini Naxos con terrazzo vista mare'), ['terrazzo', 'mare']);
  assert.deepEqual(E.caratteristiche('Unità in Sant\'Elpidio a Mare, località Lido'), []);
});

test('caratteristiche: da ristrutturare dallo stato di conservazione', () => {
  assert.deepEqual(E.caratteristiche('Fabbricato rimasto al grezzo con autorimessa al piano terra'), ['box', 'ristrutturare']);
  assert.deepEqual(E.caratteristiche('Appartamento in buono stato con terrazza'), ['terrazzo']);
  assert.ok(E.CARATTERISTICHE.indexOf('ristrutturare') >= 0);
});

test('caratteristiche: apostrofo attaccato, "non" fino alla virgola, comuni "al Mare" e distanze oltre 2 km (revisione del 30/11/2026)', () => {
  assert.deepEqual(E.caratteristiche('Fabbricato privo dell’ascensore, con balcone.'), ['balcone']);
  assert.deepEqual(E.caratteristiche('Bagno, sottotetto non abitabile, cantina, autorimessa e area verde.'), ['box', 'cantina']);
  assert.deepEqual(E.caratteristiche('Il bene non dispone di posto auto.'), []);
  assert.deepEqual(E.caratteristiche('Villetta con giardinetto privato e due garages'), ['giardino', 'box']);
  assert.deepEqual(E.caratteristiche('Magazzino a Santo Stefano al Mare; casa a Spinone al Lago'), []);
  assert.deepEqual(E.caratteristiche('Terreno a circa 16 km dal mare e a 5 km dal lago'), []);
  assert.deepEqual(E.caratteristiche('Appartamento a 300 metri dal mare'), ['mare']);
});

/* ---------- regole del 2/1/2027 (frasi inventate, sul modello degli avvisi veri) ---------- */
test('occupazione: solo frasi chiare, niente "libero su tre lati" o "occupato da mobilia"', () => {
  const stato = (t) => { const r = E.occupazione(t); return r && r.stato; };
  for (const t of ['Stato di occupazione: libero.', 'Il bene risulta libero nella disponibilità del custode', 'Appartamento al primo piano. Libero da persone e cose.',
    'Immobili liberi.', 'Libero al decreto di trasferimento.', 'risulta libero da persone. Il fabbricato risulta occupato da mobilia']) assert.equal(stato(t), 'libero', t);
  for (const t of ['Stato occupativo: occupato dai debitori esecutati', 'L\'appartamento è occupato dal debitore', 'Occupato da terzi con contratto di locazione',
    'ad oggi è locato con contratto', 'Detenuto da terzi senza titolo', 'Giuridicamente libero, di fatto occupato dal debitore.']) assert.equal(stato(t), 'occupato', t);
  for (const t of ['villetta libera su tre lati', 'complesso collocato all\'interno del paese', 'non risulta occupato', 'è libera da ipoteche', 'area già occupata da una tettoia',
    'trasferirà il bene libero da persone e cose', 'la superficie è occupata dalle fondazioni', 'locale di sgombero', '']) assert.equal(stato(t), null, t);
  assert.match(E.occupazione('Piena proprietà. Stato di occupazione: libero.').prova, /Stato di occupazione: libero/);
});

test('quota scritta in percentuale, immobili non finiti, metri quadri scritti in altri modi', () => {
  const chiavi = (t) => E.rischi(t).map((r) => r.chiave);
  assert.ok(chiavi('Quota pari al 50% dell\'unità immobiliare').includes('quota'));
  assert.ok(chiavi('venduti per la sola quota del 33,33%').includes('quota'));
  assert.ok(!chiavi('Quota di proprietà del 100% di un immobile').includes('quota'));
  assert.ok(!chiavi('balconi calcolati nella misura del 30%').includes('quota'));
  for (const t of ['IMMOBILE IN COSTRUZIONE', 'sottotetto allo stato rustico', 'Categoria F/3', 'fabbricato da ultimare']) assert.ok(chiavi(t).includes('degrado'), t);
  for (const t of ['casa rustica ristrutturata', 'in fase di costruzione sono state realizzate le rifiniture', 'foglio 3 particella 4']) assert.ok(!chiavi(t).includes('degrado'), t);
  assert.equal(E.superficie('appartamento al primo piano con cantina - sup. commerciale mq 153,07.').mq, 153.07);
  assert.equal(E.superficie('appartamento, consistenza 4 vani mq cat. 128, rendita').mq, 128);
  assert.equal(E.superficie('appartamento per complessivi mq netti 82,98').mq, 82.98);
});
