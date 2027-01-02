# ROADMAP – Radar Aste Italia

Questo file dice **da dove ripartire**. Si aggiorna ogni volta che una voce cambia stato.

Legenda: ✅ fatto · 🔄 in corso · ⬜ da fare · ⏸ aspetta una tua decisione · ⛔ non si può fare (motivo indicato)

Ultimo aggiornamento: 02/01/2027 (punteggi confermati dalla zona, elenco in tabella, assistente che capisce prezzo al metro, sconto, ribassi, rischi e distanza. La #6 è pubblicata).

---

## In breve

**Fatto in questa sessione** (tutto salvato sul branch `claude/radar-aste-italia-9b0g40`):
- i **cinque assistenti** sono nel sito, ognuno con la sua pagina sotto "Assistenti": Cacciatore di affari, Consulente d'asta (chat), Stratega d'asta, Combinazioni d'oro, Agente di arricchimento;
- **menu nuovo** a sei sezioni (Home, Aste, Mappa, Assistenti, Strumenti, Le mie aste) e **stile "Classica"** in tutte le pagine;
- **home nuova** con la domanda al consulente in alto;
- valori di mercato **più prudenti**: con fonti discordanti si usa il valore più basso e il punteggio si ferma a "Da valutare";
- **README** e documentazione riscritti; **182 test** automatici.

**Il sito si aggiorna di nuovo dal 28/11.** Dal 3/11 al 27/11 la raccolta falliva per un test con una data fissa. Il 28/11 hai unito la pull request [#4](https://github.com/mazzucchellipietro6-spec/radaraste/pull/4) e le raccolte n. 52, 53 e 54 sono riuscite. Il 30/11 (n. 55) la pubblicazione non è riuscita per un problema di GitHub (pacchetto del sito caricato e subito dopo non trovato); l'1/12 GitHub ha avviato la raccolta n. 56 solo alle 22:45 UTC e il 3/12 la n. 57 alle 03:56 UTC, tutte e due riuscite: il sito ha di nuovo le aste del giorno. Dal Merge della #6 la pubblicazione si riprova da sola una volta.

**Pubblicata il 2/1/2027**, su tua richiesta («rendilo pubblico, cioè aggiornalo»): la pull request [#6](https://github.com/mazzucchellipietro6-spec/radaraste/pull/6). Lo stesso giorno, con la stessa richiesta, anche i punteggi nuovi, la tabella e l'assistente più capace (vedi il diario del 2/1). La #6 contiene:
- la posizione che non va più nei link verso l'elenco;
- le foto degli annunci nella mappa;
- dal 29/11, le schede della mappa con la foto in alto e sotto descrizione e dati;
- dal 30/11, l'assistente che capisce molte più domande (anche scritte male) e il pulsante «Chiedi» in alto su ogni pagina;
- dall'1/12, il secondo tentativo di pubblicazione e il lettore della perizia con meno falsi allarmi;
- dal 2/12, le correzioni del collaudo di tutte le pagine (telefono, mappa, bersagli da 44 px, ricerca istantanea).

**Pubblicato:**
- il 13/10 hai unito la pull request [#2](https://github.com/mazzucchellipietro6-spec/radaraste/pull/2);
- il 19/10 è stata pubblicata la correzione [#3](https://github.com/mazzucchellipietro6-spec/radaraste/pull/3). La scheda dell'asta era rotta. Ora ha zona OMI, linea del tempo, probabilità di vincere e stampa in PDF; in più c'è la mappa di calore degli sconti;
- il 28/11 hai unito la pull request [#4](https://github.com/mazzucchellipietro6-spec/radaraste/pull/4): raccolta ripartita, mappa più interattiva, lettore della perizia, Radar 3D, Stratega su più anni, abbonamenti in modalità test (spenti).

**Squadra quotidiana (dal 20/10):** ogni mattina alle 08:13 una squadra di assistenti controlla raccolta, dati e sito, ripara e porta avanti questa ROADMAP. Ruoli e regole sono in [SQUADRA.md](SQUADRA.md); il diario è in [docs/diario-squadra.md](docs/diario-squadra.md). Pubblica sempre tu, con Merge.

**Resta da fare:** zona abbonamenti in modalità TEST (senza attivare nulla), Stratega su più anni, Radar 3D, aste auto dall'estero, idee extra. Elenco completo sotto.

**Da decidere tu:** sezione "Da decidere" in fondo. Le più urgenti:
- il repository privato per i file OMI;
- il bot Telegram;
- il servizio AI del consulente;
- gli account per gli abbonamenti.

---

## Regole di lavoro (decise da te)

- Una cosa alla volta: realizzarla, provarla sui dati reali, controllare che il resto funzioni ancora, salvare su GitHub nel branch di lavoro, aggiornare questo file.
- Mai dati inventati: se una fonte è bloccata o vietata, fermarsi su quella voce e scriverlo in "Da decidere".
- Servizi a pagamento o chiavi API: mai attivarli senza il tuo via. Le chiavi solo nelle variabili d'ambiente, mai nel codice.
- Per le scelte normali decido io e lo scrivo qui; quello che spetta a te va in "Da decidere".
- Pubblicazione su `main` solo quando lo chiedi tu, con il pulsante Merge sulla pull request. Il 19/10 la correzione della scheda rotta l'ho unita io (#3), perché il sito pubblicato era guasto da 6 giorni: d'ora in poi anche le correzioni urgenti aspettano il tuo Merge.
- Dal 20/10 lavora ogni mattina la squadra descritta in [SQUADRA.md](SQUADRA.md), con queste stesse regole.

---

## Fatto ✅

### Il sito
- ✅ **Pubblicazione su GitHub Pages e raccolta automatica ogni mattina** (04:17 UTC): prima pubblicazione il 12/10.
- ✅ **Menu chiaro**, uguale in tutte le pagine.
  - Su computer: tendine per Assistenti e Strumenti.
  - Su telefono: barra in basso (Home, Aste, Mappa, Assistenti, Menu) e foglio "Menu" con tutto il resto.
  - Piè di pagina a colonne.
  - Nessuna pagina doppia: il test `tests/sito.test.mjs` lo controlla.
- ✅ **Design "Classica"** in tutte le pagine:
  - Source Serif 4 per i titoli, Inter per testi e numeri con cifre tabulari;
  - carta calda e un solo colore principale, il blu notte;
  - tema chiaro e scuro, nessun effetto vistoso.
- ✅ **Home**: domanda al consulente, Affari di oggi, stato dei cinque assistenti, migliori affari in corso, nuove nelle ultime 24 ore, in scadenza, "Nuovo alle aste? Tre passi".
- ✅ **Mappa interattiva**:
  - OpenStreetMap con cluster colorati per punteggio e dati per regione al passaggio;
  - anteprima dell'asta e "Cerca in questa zona";
  - su telefono fogli dal basso;
  - se lo sfondo è bloccato restano confini e nomi delle regioni.
  - Il foglio di stile della mappa mancava del tutto: ora c'è.
  - **Più interattiva (27-28/11, su tua richiesta, in attesa del Merge):**
    - da vicino ogni puntino mostra il prezzo base;
    - "Colora per" punteggio, sconto (solo valori di affidabilità media o alta) o data dell'asta, con la legenda giusta;
    - "Cerca un luogo": comuni, province, regioni e tribunali con aste, anche da tastiera;
    - "Vicino a me" o un punto scelto: cerchio di 5-100 km e aste ordinate per distanza. La posizione la chiede il browser solo quando premi il pulsante, resta nella scheda del browser e non entra nei link;
    - filtri "Asta entro" (7 giorni-3 mesi) e "Sconto minimo"; elenco della zona ordinabile (migliori, più vicine, prima asta, prezzo) con un anello sulla mappa quando passi sopra una voce;
    - "Condividi questa vista" e schermo intero.
- ✅ **Lettore della perizia (27/11, su tua richiesta, in attesa del Merge):**
  - nella scheda di ogni immobile, "Leggi la perizia" la scarica dal Portale e la legge nel tuo browser; c'è anche la pagina "Lettore della perizia" negli Strumenti, per qualsiasi PDF;
  - trova abusi edilizi, conformità catastale, chi abita l'immobile, vincoli e servitù, spese condominiali arretrate, agibilità, impianti, stato di conservazione, quote parziali e costi indicati dal perito;
  - per ogni punto mostra la frase esatta e la pagina; distingue le frasi rassicuranti ("non sono state riscontrate difformità", "Nessuna", "€ 0,00") e salta le domande del giudice e l'indice;
  - provato su 8 perizie vere del Portale (tenute solo in locale: contengono nomi e codici fiscali), da 6 a 79 pagine: meno di un secondo ciascuna;
  - le perizie scansionate (pagine fotografate) non si possono leggere: il lettore lo dice e indica i capitoli da cercare;
  - nessun servizio a pagamento e nessun invio: il PDF non lascia il computer. pdf.js 4.10.38 (Apache 2.0) si carica solo quando serve;
  - dall'1/12 (in attesa del Merge) meno falsi allarmi, visti in altre 8 perizie vere: domande del giudice, ipotesi, moduli vuoti, titoli, formalità che si cancellano, quote «per ½ e per ½» che fanno l'intero. Sulle 16 perizie vere le segnalazioni passano da 193 a 165, senza perdere problemi veri: il Revisore ha provato 55 frasi pensate per ingannare le regole e ha ristretto quelle che nascondevano un problema.
- ✅ **Scheda asta**:
  - valore con forchetta, fonte e affidabilità, controlli di coerenza;
  - costi e "Simula la tua offerta";
  - rischi con la frase che li prova, storico dei tentativi;
  - "Promemoria" (file per il calendario), "Chiedi al consulente", "Posso permettermela?".
- ✅ **Le mie aste**: note, stato, backup, promemoria in calendario di tutte le aste seguite.
- ✅ **Strumenti**:
  - calcolatore "Conviene?";
  - simulatore mutuo: tasso inserito da te, imposte dalle aliquote ufficiali;
  - confronto fino a tre aste;
  - guida all'asta in 15 passi con le norme;
  - tariffe e fonti.
- ✅ **Controllo su telefono**: nessuna delle 18 pagine è più larga dello schermo e nessuna ha errori JavaScript (controllo automatico del 13/10).

### I cinque assistenti
- ✅ **Cacciatore di affari** (`affari.html`, `js/cacciatore.js`, `scripts/cacciatore.mjs`).
  - Ogni mattina analizza le aste nuove o ribassate e scarta quelle con dati incoerenti.
  - Cerca segnali di affare (compresa la domanda di affitti dalla zona OMI) e di pericolo.
  - Sceglie al massimo 10 affari, con perché conviene, rischi, offerta massima e scadenza.
  - Preferenze personali: zona, budget, categoria, strategia.
  - Tiene lo storico delle segnalate, conservato da un giorno all'altro, e prepara il messaggio Telegram.
  - Il 13/10, su 1.138 aste nuove o ribassate, ne passano 3: le altre hanno un valore poco affidabile. Meglio pochi affari veri.
- ✅ **Consulente d'asta** (`consulente.html`, `js/consulente.js`).
  - Chat che capisce domande in italiano: luoghi, tipi, importi, date, domande di seguito.
  - Cerca, spiega un'asta, fa i conti (costi, mutuo, rendimento) e risponde sulle regole.
  - Fonti e affidabilità sotto ogni risposta.
  - Dal 30/11 (in attesa del Merge): corregge gli errori di battitura e dice cosa ha corretto; capisce giardino, terrazzo, balcone, box, cantina, ascensore, piscina, mare, lago e "da ristrutturare"; dice quante aste ci sono e che prezzi hanno; consiglia con tre domande (budget, zona, scopo); spiega cos'è un'asta, se conviene, i rischi, le aste deserte, delegato e custode e il punteggio; ogni elenco si apre anche sulla mappa. Si apre dal pulsante «Chiedi» in alto su ogni pagina.
  - Collegamento AI pronto ma **spento**: `functions/api/consulente.js` e `config/consulente.js`, costi e attivazione in `CONSULENTE.md`.
- ✅ **Stratega d'asta** (`stratega.html`, `js/stratega.js`, `scripts/lib/statistiche.mjs`).
  - Con capitale, mutuo, orizzonte, strategia e prudenza sceglie le aste e dice quanto offrire, la cauzione e quando pagare.
  - Non propone mai un piano che non si può pagare.
  - Simulazione Monte Carlo (5.000 giri, riproducibile) con le probabilità tratte dagli **esiti reali** delle vendite passate.
  - Istogramma delle aste vinte, ipotesi, cosa non sappiamo, avviso "simulazione, non consulenza".
- ✅ **Combinazioni d'oro** (`combinazioni.html`, `js/combinazioni.js`).
  - Lotti della stessa procedura che insieme valgono di più: casa e box, più abitazioni, casa e terreno, spazi per un'attività.
  - Somme dai lotti, risparmio fiscale "prima casa" sulle pertinenze calcolato con le aliquote, avvisi su quote e occupati.
  - Il 13/10: 1.042 combinazioni tra 2.106 procedure con più lotti.
- ✅ **Agente di arricchimento** (`arricchimento.html`).
  - Ogni giorno legge fino a 1000 schede di dettaglio del Portale (600 fino al 6/11) (descrizione, foto, documenti, stima, termine), ricostruisce i tentativi e legge rischi e metri quadri dal testo.
  - Collega la zona OMI.
  - La pagina mostra a che punto è e da dove vengono i valori.

### Dati e calcoli
- ✅ **Quotazioni OMI** (semestre 2025/2): valore e affitto per zona.
  - 3.728 immobili con quotazione, 514 con la zona riconosciuta dall'indirizzo.
  - Verifica su 42 aste reali: rapporto mediano 0,94 tra valore OMI e prezzo della prima asta.
- ✅ **Valore prudente** (`js/punteggio.js`).
  - L'OMI della zona e il perito (o la prima asta) si controllano a vicenda: se concordano l'affidabilità è alta, se no si usa il valore più basso.
  - Lotti con più unità e OMI oltre 3 volte il prezzo base senza conferma → affidabilità bassa.
  - Con affidabilità bassa il punteggio si ferma a 54 ("Da valutare").
- ✅ **`scripts/ricalcola.mjs`**: ricalcola valori, punteggi, combinazioni e statistiche senza nessuna richiesta in rete. Serve dopo l'aggiornamento OMI o un cambio di regole.
- ✅ **Workflow quotidiano**:
  - OMI da un repository privato (`vars.OMI_REPO` + `secrets.OMI_TOKEN`);
  - Cacciatore e Telegram dopo la raccolta;
  - storico del Cacciatore conservato;
  - cartella OMI e indice storico mai pubblicati.
- ✅ **Codice fiscale tolto** dai nomi dei file OMI e da tutta la storia di git (13/10). I file OMI originali sono fuori dal repository per le condizioni d'uso dell'Agenzia delle Entrate.

### Codice e documentazione
- ✅ 182 test automatici (`npm test`): calcoli, punteggio, OMI, raccolta, storico, assistenti, consulente, stratega, combinazioni, calendario, integrità del sito.
- ✅ README riscritto: cosa fa il sito, come si aggiorna, **come si aggiornano i file OMI ogni semestre**.
- ✅ Font vecchi, proposte di stile e regole CSS non usate eliminati; icona dell'app nei colori nuovi.

---

## In corso 🔄

- 🔄 **Pull request [#6](https://github.com/mazzucchellipietro6-spec/radaraste/pull/6)**: le ultime correzioni del Revisore del 28/11 (la posizione non va più nei link verso l'elenco), le foto degli annunci nella mappa con la copertina leggera, dal 29/11 le schede della mappa con foto, descrizione e dati, dal 30/11 l'assistente che capisce di più dal 18/12 la regola contro gli sconti falsi dal 20/12 quella per i veicoli rimasti invenduti dopo molte aste e dal 21/12 le quote scritte «½» o «¼» (vedi il registro dei controlli). Per pubblicare premi **Merge**. La pull request #4 è stata unita il 28/11.
- 🔄 **Zona abbonamenti in modalità TEST** (vedi "Da decidere", punto 2). È tutta spenta finché non crei gli account. Nel sito pubblicato le pagine prezzi, account e bozze legali esistono ma non sono collegate da nessun menu.
  - Pronti e riveduti:
    - piani e blocchi (`config/abbonamenti.js`, `js/piani.js`) e funzioni Stripe di prova (`functions/`, `servizi/`);
    - dal 27/10 anche account e accesso, con lo schema del database (provato su PostgreSQL), la pagina prezzi e le bozze legali.
    - La revisione dell'account ha trovato e chiuso due falle gravi: si poteva far entrare qualcuno nell'account di un altro con un link, e i dati di una persona potevano finire nell'account di un'altra.
  - Dal 29/10 è riveduta anche la preparazione per Cloudflare Pages: intestazioni di sicurezza provate nel browser, passo nel workflow dopo GitHub Pages, wrangler 4.151.2, guida `ABBONAMENTI.md` completa. **Tutta la zona abbonamenti è ora riveduta.**
- ✅ **Stratega su più anni** (28/10): proiezione da 1 a 5 anni, con il grafico "Il patrimonio nel tempo" (caso basso, mediana, caso alto) e ipotesi e fonti elencate. Il calcolo è stato corretto: costi e sfitto come il calcolatore, plusvalenza prudente, rivalutazione solo degli immobili.
- ✅ **Radar 3D** (29/10, in attesa del Merge):
  - colonne per sconto e punteggio, esagoni, viaggio nel tempo, "Mostrami il miglior affare";
  - ripieghi dello sfondo e al 2D;
  - maplibre-gl 5.24.0 e deck.gl 9.3.11 inclusi con le licenze.
  - Oggi solo 114 aste su 12.170 con posizione hanno uno sconto affidabile: le altre sono punti grigi.
- ⛔ **Aste auto dall'estero** (verifica del 30/10, in `docs/fonti-estere.md`):
  - le fonti ufficiali (VEBEG, Zoll-Auktion, Stato francese, BOE, Finshop) sono bloccate dalla rete di questo ambiente;
  - le piattaforme private o lo vietano nelle condizioni d'uso (Autorola, Ayvens) o bloccano i programmi (BCA, Copart, OPENLANE).
  - Nulla raccolto. Vedi "Da decidere".
- ✅ **Foto nelle card** (6/11, su richiesta, in attesa del Merge):
  - quando l'avviso ha delle foto, la prima compare in alto nelle card di home, elenco, affari e mappa; se non si apre torna l'icona;
  - le schede lette ogni giorno passano da 600 a 1000, con le stesse pause;
  - oggi le foto sono pubblicate per circa metà delle aste di cui si legge il dettaglio.
  - dal 28/11 la copertina è la prima foto leggera dell'immobile (fino a circa 700 KB, altrimenti la più leggera): il Portale dà solo i file originali, da 0,1 a quasi 4 MB. La galleria della scheda resta con tutte le foto. Vale per le schede lette da ora in poi.
- ✅ **Schede della mappa** (29/11, su tua richiesta del 28/11, in attesa del Merge della pull request #6):
  - in "In questa zona" e "Stesso punto" ogni asta è una scheda: la foto in alto se l'annuncio ce l'ha, poi punteggio, titolo, luogo, prezzo base e data;
  - sotto ci sono le etichette con i dati che ci sono davvero: sconto solo con valore affidabile e con l'affidabilità accanto, libero o occupato, superficie, tentativo, punti da controllare;
  - l'anteprima mostra la descrizione completa con "Leggi tutto", i dati in breve, il valore usato per lo sconto con fonte e affidabilità, i punti da controllare e il link ai punti critici della perizia;
  - provate su telefono, iPad in verticale e in orizzontale e computer, in chiaro e scuro. Corretto anche un difetto di telefono e iPad: con il foglio pieno la foto copriva titolo e luogo.
- ✅ **Assistente che capisce di più** (30/11, su tua richiesta del 29/11: "un assistente intelligente a cui scrivere quello che voglio", in attesa del Merge della pull request #6):
  - errori di battitura: "apartamento a milanno" diventa "appartamento a Milano" e la risposta lo dice; per un nome incompleto ("a Montecchio") propone i comuni;
  - caratteristiche lette dal testo dell'avviso durante la raccolta (giardino, terrazzo, balcone, box, cantina, ascensore, piscina, mare, lago, da ristrutturare): sui dati del 30/11 le hanno 6.745 immobili su 17.427 con descrizione. Anche elenco e mappa le trovano con la ricerca per parole;
  - "quante case libere ci sono in Sicilia?", "quanto costano in media gli appartamenti a Milano?": conteggio e prezzi base contati sulle aste raccolte, con fonte;
  - consiglio guidato ("cosa mi consigli?", "ho 80 mila euro"), domande generali con la norma accanto, risposte oneste su affitto e numero di camere;
  - pulsante «Chiedi» in alto su ogni pagina; la risposta compare subito in vista su telefono, iPad e computer;
  - corrette tre regole vecchie: "negozi a Roma" non trovava niente (anche "ufficio" e "posto auto" al singolare).
  - il Revisore ha provato 230 frasi e 10.220 parole vere: ha tolto le correzioni sbagliate di parole giuste ("sono Mario" diventava "marzo", "a Cortina" Cortona, "con terrazzo" il comune di Terrazzo), ha reso più sicure statistiche e consigli e più precise le caratteristiche;
  - le caratteristiche entrano nei dati pubblicati con la prima raccolta dopo il Merge;
  - Resta a regole fisse, gratis e senza mandare dati a nessuno: per le frasi davvero libere serve un'AI vera (vedi "Da decidere", punto 4).
- ✅ **Squadra quotidiana** attiva dal 20/10 ([SQUADRA.md](SQUADRA.md)). Lavora leggera: dal 2/11 al massimo 2 agenti al giorno.

---

## Da fare ⬜ (in ordine)

1. ⬜ **Aste auto dall'estero**: solo siti che lo consentono (da verificare robots.txt e condizioni d'uso uno per uno).
2. ✅ **Report PDF** dell'asta: pulsante "Stampa o salva in PDF" nella scheda, due pagine A4 con valore, costi, rischi e fonti (19/10).
3. 🔄 **Dati di zona** nella scheda: ✅ zona OMI, fascia, quotazioni e compravendite del comune (19/10); ⬜ servizi vicini (OpenStreetMap). Rischio frane e alluvioni solo con il tuo via (punto 8 di "Da decidere").
4. ⬜ **Stratega su più anni**:
   - strategia in più mosse su 1-5 anni e grafico del patrimonio nel tempo;
   - reinvestimento di affitti e guadagni;
   - sforamento dei lavori e tempi di vendita nella simulazione.
   - Oggi l'orizzonte arriva a 12 mesi e la simulazione considera vittorie e cassa.
5. 🔄 **Consulente**: ✅ lettura delle perizie nel browser (27/11, vedi "Fatto"); ⬜ avvisi quando esce l'asta giusta; ⬜ punti critici già pronti sulle card senza aprire la perizia (vedi "Da decidere").
6. ✅ **Radar 3D** (MapLibre + deck.gl, colonne per sconto e punteggio, esagoni, "viaggio nel tempo", "Mostrami il miglior affare", ritorno al 2D sui dispositivi lenti; in `main` dal 28/11). Dal 2/1 i 10 migliori sono numerati sulla mappa, c'è il giro guidato e gli esagoni si colorano per ribasso o per sconto. ⬜ Lo sfondo vettoriale OpenFreeMap è bloccato da questo ambiente: qui si prova solo con i confini delle regioni.
7. ⬜ **Idee extra**:
   - s) storico delle aste concluse e "a quanto si vendono davvero" (il Portale non pubblica il prezzo di aggiudicazione: si può dire solo se è stata aggiudicata);
   - t) affitti: ✅ affitto OMI e rendimento lordo già nel punteggio e nella scheda; resta il rendimento netto;
   - u) ✅ mappa di calore degli sconti (19/10);
   - v) ✅ linea del tempo di ogni asta (19/10);
   - w) ✅ "Simula la tua offerta" con la probabilità di vincere (19/10);
   - x) "Come funziona": ✅ tre passi in home e guida.
8. ⬜ Azioni di GitHub su Node 24 (oggi avviso di deprecazione, funzionano).
9. ⬜ Scheda: per le vendite «prezzo base + rilancio» (73 il 18/12, 62 del Tribunale di Vicenza) spiegare la formula invece di «Più alta del prezzo base: verifica nell'avviso».
10. ⬜ Importi della fonte che non tornano, difetti di prima trovati dal Revisore il 18/12:
    - quando non si sa quale importo sia giusto (5 aste il 18/12), costo totale e «Simula l'offerta» della scheda si calcolano lo stesso sul prezzo base dubbio (per esempio tra 912 e 1.368 € per un immobile con offerta minima di 684.000 €). Andrebbe detto che il prezzo base è dubbio;
    - il calcolo completo (calcolatore) usa ancora l'offerta minima sbagliata della fonte (per esempio 7.673.625 € invece di 76.736 €). Scheda e assistente dal 18/12 usano il 75% del prezzo base e lo dicono;
    - un prezzo base di 1 € con offerta minima di 100 € e nessun rilancio risulterebbe «offerta minima sbagliata», con un valore di 1 € alla prima asta. Oggi non ci sono casi così.
11. ⬜ Prezzo base e offerta minima sbagliati tutti e due: per esempio pvp-4650735, prima asta con prezzo base 109 € e offerta minima 81,75 €. La scheda mostra un costo totale del 5.138% sopra il valore (affidabilità bassa, fuori dagli affari). Serve un controllo diverso, per esempio con lo storico.
12. ⬜ Veicoli e beni con una «stima» dell'avviso che non è di un perito, alla prima o seconda asta: oggi l'affidabilità resta media. Dal 20/12 i veicoli con almeno 3 aste deserte hanno affidabilità bassa (vedi il registro). Resta da studiare se leggere nell'avviso frasi come «ricerca di mercato» o «AutoScout»: il 20/12 i veicoli con la sola stima erano 50, quasi tutti con sconti piccoli o negativi. Idea del Revisore: nei veicoli al 2° e 3° tentativo la stima è uguale al prezzo della prima asta, mentre a Olbia era 1,75 volte la prima asta dello storico. Un controllo «stima di almeno 1,5 volte il primo prezzo» l'avrebbe preso subito.
13. ⬜ Testi che non tornano per veicoli e valori poco affidabili, difetti di prima trovati il 20/12:
    - con affidabilità bassa, la scheda e il report da stampare dicono ancora «Al prezzo base: affare» e «Giudizio al prezzo base: Affare», con un'offerta massima consigliata (per esempio 5.200 € per l'annuncio di Olbia). Solo per il capannone del 18/12 c'è «da verificare». Va deciso per tutti i valori poco affidabili;
    - fuori da valore() e dal consulente, i veicoli hanno ancora l'etichetta «Stima del perito» (js/asta.js e il calcolatore quando manca l'etichetta, le card dell'elenco in js/schede.js);
    - nella scheda la frase sulla forchetta («Il valore reale dipende dallo stato dell'immobile») compare anche per auto, moto e beni;
    - il sito chiama «andate deserte» anche le vendite senza esito registrato seguite da un nuovo tentativo (scheda, confronta, mappa, Cacciatore).
14. ⬜ Rischio «quota» più preciso, difetti di prima trovati dal Revisore il 21/12 (valgono per «1/2» come per «½»):
    - proprietà piena divisa tra più persone («per ½ ciascuno degli esecutati», «1/1 … ½ + ½»): oggi toglie 20 punti come una quota. Il lettore della perizia (js/perizia.js) somma già le quote fino all'intero: va fatto anche qui, distinguendo «½ ciascuno» da «1/6 di ciascuno dei due terreni», che è una quota vera;
    - lotti con la quota solo su un bene secondario o su una pertinenza (corte, locale caldaia, strada d'accesso): oggi tolgono 20 punti come se l'intero lotto fosse una quota;
    - millesimi con i decimali («6,01/1000») letti come 1/1000: 13 aste;
    - quote vere senza parole come «quota» o «proprietà» vicino («½ di villino»): non trovate;
    - una sola tabella delle frazioni per js/estrai.js e js/perizia.js.
15. ⬜ La raccolta «del mattino» parte con molte ore di ritardo. È programmata alle 04:17 UTC, ma GitHub la fa partire molto dopo: dal 5 al 16/12 tra le 13:27 e le 21:02 UTC, dal 17 al 23/12 tra le 10:07 e le 11:56 UTC. Il 2/12 e il 15/12 è partita solo dopo la mezzanotte del giorno dopo. Effetti: il sito si aggiorna nel pomeriggio, e le aste del giorno già iniziate escono dall'elenco (120 il 23/12, 414 il 22/12). Possibili rimedi, da provare dopo il Merge della #6 perché l'orario vale solo su `main`:
    - aggiungere una seconda partenza programmata, con un primo passo che si ferma se i dati di oggi sono già pubblicati. Così il Portale non riceve le richieste due volte;
    - oppure farla partire ogni mattina con il giro della squadra (avvio manuale del workflow): serve il tuo via, perché è un'azione su `main`.
16. ✅ (27/12) Home, riquadro «Sconto medio sul valore». Il 26/12 mostrava **-4%** in verde. Il numero è giusto: lo sconto reale tiene conto di imposte e spese. Ma si leggeva come una buona notizia, e la nota «su 230 aste con il valore di mercato» faceva credere che il valore ci fosse solo in quelle (c'è in 18.834 aste su 22.180; nella media entrano solo quelle con valore affidabile). A tirare giù la media sono le prime aste: lì il prezzo base è quasi sempre la stima e, con imposte e spese, si paga più del valore. Dati del 27/12: 257 aste con valore affidabile, media -4%; prima asta -26% (136 aste, in 116 il prezzo base è uguale alla stima); dal 2° tentativo in poi +25% (96 aste). Fatto (js/riepilogo.js, js/pages/home.js, test in tests/riepilogo.test.js):
    - il numero è verde solo se è positivo; un valore che arrotonda a zero si scrive «0%», non «-0%»;
    - nuova nota: «spese comprese, su 257 aste con valore affidabile · dal 2° tentativo: +25%». La media dal 2° tentativo compare solo con almeno 3 aste, come per la mappa;
    - resta la media, non la mediana: è la stessa misura della mappa. Nessuna soglia sui lotti piccoli: sarebbe una scelta arbitraria;
    - si vedrà sul sito pubblicato solo dopo il Merge della #6;
    - ⬜ da valutare: una breve spiegazione quando il numero è sotto zero (per esempio «sotto zero: con imposte e spese si paga più del valore»). Non fatta per non allungare la nota, che sul telefono prende già 4 righe.
17. ⬜ Valore scritto nella descrizione dell'avviso diverso dalla stima del Portale (controllo dei dati del 29/12). Caso pvp-4680964, una Toyota Yaris del 2017: il campo «stima» del Portale dice 8.500 €, ma la descrizione dice «valore € 1.500,00 … valore complessivo € 1.500,00», uguale al prezzo base. Lo sconto del 76% (punteggio 75) si regge solo sulla stima. È tra gli affari pubblicati il 28/12 e nei dati locali del 29/12, anche con le regole della #6. Nello stesso giorno, per lo stesso venditore (pvp-4680945, quattro veicoli), i valori dei singoli mezzi scritti nella descrizione sommano proprio alla stima (8.000 + 13.500 + 300 + 200 = 22.000 €): lì i numeri tornano. Sui dati locali solo 8 aste su 558 con la stima hanno un «valore € …» scritto nel testo; le due con il valore uguale al prezzo base e la stima almeno 1,5 volte più alta sono questi due veicoli. Proposta:
    - se la descrizione scrive un valore uguale al prezzo base (±2%), nessun valore scritto è uguale alla stima e i valori scritti non sommano alla stima, allora affidabilità bassa, punteggio al massimo 54 e un controllo che dice quali sono i due numeri;
    - serve il testo dell'avviso nel calcolo del valore. Si può passare come già si fa per le quotazioni OMI (opzione `testi` di `valutaTutte`, in scripts/lib/arricchimento.mjs e scripts/ricalcola.mjs); poi va controllato che il Cacciatore e la scheda diano lo stesso risultato;
    - da fare come lavoro di un giorno, con il Revisore, provando prima la regola su tutte le aste con dettaglio (sul sito pubblicato ce ne sono circa 22.000, nei dati locali solo 4.400).
18. ✅ (31/12) Portale che non risponde per qualche minuto: prima si perdeva tutto il giorno. Il 24/12 e il 30/12 la raccolta di GitHub non ha raggiunto il Portale (connessione scaduta). Ha fatto 3 tentativi in circa 47 secondi, poi ha tenuto le aste del giorno prima; le raccolte locali delle 07:14 UTC degli stessi giorni invece lo raggiungevano. Ora, solo per gli errori di rete sul primo contatto (robots.txt), i tentativi sono 6, con attese di 5 s, 10 s, 1, 3 e 6 minuti (circa 11 minuti in tutto; `scripts/lib/http.mjs`, test in `tests/raccolta.test.mjs`). 401 e 403 su robots.txt, 401, 403 e 429 sulle pagine, ed errori 5xx: come prima. Nel caso peggiore (Portale e Demanio sempre irraggiungibili) la raccolta dura circa 25 minuti, nei limiti del workflow. Vale solo dopo il Merge della #6. Restano da valutare:
    - ⬜ ricordare il fallimento per tutta la raccolta, così un chiamante futuro non rifà gli 11 minuti (oggi nessuno richiama un sito dopo che la sua fonte si è fermata);
    - ⬜ un 429 su robots.txt oggi vale come «nessuna restrizione» (come prima): decidere se deve fermare la fonte;
    - ⬜ se il Portale continua a non rispondere solo dalla raccolta di GitHub, forse c'è un filtro sugli indirizzi: va annotato, non aggirato.

19. ✅ (2/1) Sito e Radar migliori, chiesti dall'utente («rendilo incredibile»). Vale solo dopo il Merge della #6.
    - **Radar 3D**: quasi tutti gli esagoni erano grigi, perché lo sconto affidabile c'è per 204 aste su 12.167 con posizione. Ora il colore di partenza è il ribasso medio dal primo prezzo noto al Portale, che c'è per 5.888 aste. Lo sconto resta a scelta.
    - **Offerte chiuse**: 45 aste su 22.977 avevano il termine per le offerte già passato ma l'asta ancora da fare. Ora sono in fondo, fuori dalle classifiche, e la scheda lo dice.
    - **Termini impossibili**: in 30 avvisi su 5.713 il termine è prima della pubblicazione o più di 120 giorni prima dell'asta (di solito l'anno sbagliato). Non si usa: la scheda dice «da verificare nell'avviso».
    - **Home**: classifica delle 10 aste migliori.
20. ✅ (2/1) Widget «Aste migliori» per la schermata Home di iPad e iPhone, chiesto dall'utente. Il sorgente è in `widget-ipad/`; legge `data/riepilogo.js` del sito pubblicato, quindi mostra la classifica di `main`. ⬜ Da provare su un iPad vero: qui le misure sono calcolate, non viste.

---

## Scelte fatte da me (puoi cambiarle)

- **Beni mobili più prudenti (26/10).** Con la sola stima del perito l'affidabilità è bassa e il punteggio si ferma a "Da valutare" (54). Vale per tutta la categoria "beni": anche barche, quote societarie e marchi. Caso reale: "Merci in giacenza" a Nuoro passa da 77 a 54.
- **Combinazioni d'oro (26/10).** Niente risparmio "prima casa" quando la "pertinenza" costa più dell'abitazione o non è una pertinenza (uffici, D/8). Niente gruppi di lotti senza comune.
- **Squadra leggera (26/10).** Al massimo 3 agenti al giorno, con i controlli a rotazione, per non esaurire il limite settimanale del tuo piano Claude.

- **Stile "Classica"** (proposta A) invece di "Istituzionale" (B): più riconoscibile, da rapporto finanziario. Cambiare è solo questione di colori e caratteri in `assets/css/style.css`.
- **Probabilità dello Stratega dalle ultime 4 settimane di esiti.** Nell'indice del Portale le vendite più vecchie perdono quasi sempre l'esito "aggiudicata": sull'intero periodo verrebbe un 3% falso, sulle ultime 4 settimane circa il 27%. Il metodo è spiegato nella pagina, con la forchetta minima e massima.
- **Combinazioni d'oro** = lotti della stessa procedura che insieme valgono di più, come hai scritto il 13/10. L'unico vantaggio in euro calcolato è quello fiscale; gli altri sono motivi scritti.
- **Probabilità di vincere con altri offerenti**: è un'ipotesi che sceglie l'utente (30% di partenza), perché nessun dato pubblico la misura.

---

## Da decidere ⏸ (per te)

**Nuove del 2/12 (collaudo di tutte le pagine):**
- **Peso dei dati.** `data/aste.js` pesa 7,4 MB (2,2 MB compresso). Su un telefono medio in 4G elenco, mappa e assistente sono pronti in 3,3–4,0 secondi (stima del Collaudatore). Prima che superino i 5 secondi conviene dividerlo, per esempio per regione, o caricare prima un elenco leggero. È un lavoro grande: dimmi se lo vuoi.
- **Importi da 4 cifre** senza il punto delle migliaia («4857 €» accanto a «10.000 €»): è la regola dell'italiano nel browser, si può cambiare.
- **Mappa: tasto indietro** del browser. Oggi esce dalla pagina anche con un'anteprima aperta; potrebbe prima chiudere l'anteprima.
- **Conteggi della chat e dell'elenco.** L'assistente filtra per tipo di immobile, l'elenco per parola: «Apri tutte le 7 aste» può aprire un elenco di 8. Per allinearli bisognerebbe dare all'elenco lo stesso filtro per tipo.

**Nuove del 28/11 (lettore della perizia):**
- **Punti critici su tutte le aste, già pronti.** Oggi il lettore parte quando apri la scheda e premi "Leggi la perizia". Si potrebbe leggere ogni perizia durante la raccolta del mattino e mostrare i punti critici direttamente sulle card e sulla mappa. Servono il tuo via e una verifica:
  - scaricare ogni giorno qualche migliaio di PDF dal Portale (circa 1 MB l'uno), con le stesse pause della raccolta;
  - le perizie contengono nomi e codici fiscali: nel sito andrebbero solo gli esiti per tema ("abusi: da verificare"), mai le frasi;
  - prima vanno rilette le condizioni d'uso del Portale per questo uso.
- **Perizie scansionate.** Per leggerle servirebbe il riconoscimento del testo (OCR). Si può fare gratis nel browser (Tesseract.js, alcuni MB e qualche decina di secondi per perizia), oppure con un servizio AI a pagamento che capirebbe anche il contesto: i costi vanno in `CONSULENTE.md` e decidi tu.
- **Testi legali e posizione.** La pagina dei cookie ora dice che i filtri della mappa possono contenere il centro del cerchio della distanza; l'informativa privacy (bozza) non parla ancora della posizione né delle tile di OpenStreetMap, che vedono la zona guardata come in ogni mappa. Sono testi tuoi da approvare.
- **Mappa, ritocchi minori trovati dal Revisore:**
  - «Sconto minimo» non passa all'elenco, che non ha questo filtro;
  - i numeri della ricerca dei luoghi non tengono conto dei filtri;
  - con «Vicino a me» l'elenco riceve un riquadro di circa 10 km invece del cerchio;
  - dal 29/11 i lettori di schermo leggono per intero ogni scheda della zona (160-230 caratteri); si può accorciare spostando le etichette in una descrizione a parte;
  - la superficie nelle schede della zona tornerebbe solo aggiungendo all'elenco da dove viene (`superficieDa`), cosa che tocca la raccolta.
- **Lettore, ritocchi minori:** avviso quando solo alcune pagine sono scansionate; avanzamento annunciato meno spesso ai lettori di schermo; altre frasi da riconoscere («la conformità urbanistica non sussiste») e altri falsi allarmi da togliere.
- **Prova con il tuo browser.** Il Portale permette di leggere le perizie da altri siti (intestazioni CORS presenti), ma il suo firewall blocca i browser automatici che uso per le prove, e non l'ho aggirato. Quindi "Leggi la perizia" è provato fino allo scarico. Dopo il Merge provalo su un immobile: se il Portale non lo lascia scaricare, la scheda lo dice e propone di scegliere il PDF a mano, che funziona.

**Nuove del 30/10-2/11:**
- **Aste estere:** per verificare le fonti ufficiali bisogna aprire la rete dell'ambiente a www.vebeg.de, www.zoll-auktion.de, www.encheres-domaine.gouv.fr, subastas.boe.es e finshop.belgium.be (menu dell'ambiente → Edit → Network access → Allowed domains). Va deciso anche come mostrarle: pagina "Estero" o filtro per paese, fuori da OMI, costi italiani e punteggio.
- **Sconti assurdi:** 150 aste hanno uno sconto oltre il 70% con affidabilità bassa; per esempio un valore di 23,4 milioni su una base di 100.000 €. Nascondere valore e sconto quando i controlli li dicono incoerenti?
- **Provincia dal tribunale:** 1.957 aste senza comune prendono la provincia dal tribunale; per 7 è sbagliata (4 ville di Settime, AT, risultano in Lombardia). Prenderla dal testo?
- **Terreni con un piccolo fabbricato:** in alcuni l'OMI si calcola sulla superficie del terreno (Lamezia: 1.540 m² con un deposito di 54 m²). Il punteggio è protetto, ma la scheda mostra quel valore. Abbassare l'affidabilità quando c'è un vero terreno oltre al fabbricato?
- **Anteprima abbonamenti:** con ?anteprima=abbonamenti le pagine non mostrano ancora i blocchi dei piani (Stratega, affari e combinazioni oltre 3). Aggiungerli?

**Nuove del 29/10:**
- **Offerta massima dopo molte aste deserte.** Esempio: Sant'Elpidio a Mare, laboratorio di 828 m². Il valore è confermato da OMI e perito, ma dopo 4 ribassi a luglio nessuno ha offerto 169.214 €, mentre il sito consiglia fino a 308.400 €. Vuoi che, dopo molte aste deserte, l'affidabilità scenda o che l'offerta consigliata non superi l'ultimo prezzo andato deserto?
- **OpenFreeMap** (sfondo del Radar 3D): condizioni d'uso da verificare. Da qui il sito è bloccato. Se preferisci, si spegne con una riga e resta OpenStreetMap.

**Nuove del 28/10:**
- **Stratega, reinvestimento:** con "Reinvesti i guadagni" le cifre crescono molto: sui dati reali 300.000 € diventano circa 1,25 milioni in 5 anni, supponendo altre aste con lo stesso margine. È spento di partenza e segnato come ipotesi ottimista. Lo teniamo?
- **Stratega, plusvalenza:** per prudenza i costi di vendita non riducono la base tassata. Se un commercialista conferma che la provvigione d'agenzia si può dedurre, l'imposta scende.
- **Calcolatore aperto da un'asta:** parte da "seconda casa da privato", come la scheda; il calcolo libero parte da "prima casa". Va bene così?

**Nuove del 27/10 (abbonamenti, da vedere con calma prima di attivarli):**
- **Rimborso alla cancellazione dell'account:** oggi il server annulla l'abbonamento senza rimborsare la parte già pagata.
- **IVA:** regime IVA del titolare e IVA per i clienti degli altri Paesi UE (segnaposto nei termini).
- **Recesso:** per non dover rimborsare tutto a chi recede entro 14 giorni, prima del pagamento serve una casella "inizia subito" (art. 57 c. 3). Da decidere con il professionista, insieme ai ruoli di Stripe, alla sede di Supabase e a quando partono i 14 giorni con la prova gratuita.
- **Prova gratuita:** il server la controlla per account; chi cancella l'account e lo ricrea con la stessa email può riaverla. Va bene così?
- **Link di accesso via email:** vanno aperti nello stesso browser in cui si chiedono (protezione PKCE). Le app di posta con il loro browser interno non funzionano: in futuro si può usare un codice di 6 cifre.
- **Computer condivisi:** uscendo, i dati restano nel browser. Serve un pulsante "Esci e cancella i dati"?
- **Registrazione con Google:** il consenso alle condizioni non viene registrato nell'account.
- **GitHub Pages:** se il sito resta anche lì, va scritto nell'informativa privacy.

**Nuove del 26/10:**
- **Limiti d'uso della squadra.** Il 22/10 un giro di 5 agenti ha esaurito il limite settimanale del tuo piano: i giri del 23, 24 e 25 sono saltati. Ora la squadra lavora leggera. Se vuoi che faccia di più ogni giorno serve un piano Claude con limiti più alti; altrimenti va bene così, solo più lenta.
- **Fonti concordi.** Quando OMI e perito concordano entro il 35% si usa l'OMI anche se è il più alto. Esempio: Codogno pvp-4617243, OMI 150.608 € contro 112.450 € della prima asta. Vuoi usare sempre il valore più basso?

**Già in elenco:**

1. **Repository privato per i file OMI.** Crea `radaraste-omi` privato, caricaci gli zip, poi aggiungi il secret `OMI_TOKEN` e la variabile `OMI_REPO`: passi esatti nel README, sezione "Quotazioni OMI". Senza, il sito pubblicato usa solo perizie e prima asta. Le quotazioni OMI ci sono solo nella mia copia locale e nell'anteprima.
2. **Abbonamenti.** Nel messaggio del 13/10 hai scritto prima "lascia stare gli abbonamenti" e poi "zona abbonamenti in modalità TEST".
   - Li preparo solo in TEST: nessun pagamento reale, nessun account creato, pagine non collegate al menu.
   - Per farli funzionare servono account e chiavi che puoi creare solo tu:
     - Cloudflare Pages;
     - Supabase (database utenti, piano gratuito);
     - Stripe in modalità test;
     - un servizio per le email.
   - Vanno approvati anche i prezzi che ti proporrò.
3. **Telegram**: crea il bot con @BotFather (gratis) e metti `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` nei Secrets (passi nel README). Il messaggio del mattino è già pronto ogni giorno.
4. **Consulente AI**: se attivarlo, con quale servizio (consiglio Claude Sonnet 5.5) e con quale tetto di spesa. Costi per 10/100/1000 utenti in `CONSULENTE.md`. Serve anche Cloudflare Pages (punto 2). Dal 30/11 l'assistente gratuito capisce molte più domande; con l'AI capirebbe anche le frasi lunghe e libere e i ragionamenti su misura ("conviene di più questa o quella?").
5. **Astalegale e Fallco**: attivarle o no? Il robots.txt lo consente, ma sono banche dati private tutelate (art. 102-bis L.d.A.) e duplicano il PVP.
6. **Domini bloccati da questo ambiente** (impostazioni dell'ambiente → accesso alla rete):
   - `mazzucchellipietro6-spec.github.io`, per controllare il sito pubblicato da qui;
   - `resource-pvp.giustizia.it`, per leggere le perizie in automatico; le foto nel browser degli utenti si vedono già;
   - `tiles.openfreemap.org`, per il Radar 3D;
   - `pst.giustizia.it`, per i manuali dell'offerta telematica;
   - `www.istat.it`.
7. **Perimetri delle zone OMI (KML)**: se li scarichi insieme alle quotazioni, la zona si riconosce dalle coordinate dell'asta (51% delle aste le hanno) e non solo dall'indirizzo. Oggi si riconosce per il 14% degli immobili con quotazione.
8. **Frane e alluvioni (ISPRA IdroGEO)**: il robots.txt vieta i programmi automatici su `/api/` e `/opendata/`. Due strade:
   - scarichi tu una volta il file per comune (licenza da verificare);
   - chiediamo il permesso a ISPRA.

---

## Registro dei controlli

### Verifica delle stime OMI (13/10/2026, 42 aste reali)
- Valore OMI / prezzo della prima asta: mediana 0,94 su 25 aste, 12 su 25 entro ±35%.
- Perito / OMI:
  - 0,96 a San Severino Marche e 1,00 a Gualdo Tadino;
  - 0,61 per un capannone a Lecce;
  - 3,22 per il villino di Augusta (metri quadri parziali);
  - 6,6 per la tenuta di Santa Croce Camerina (lotto con più unità letto come box).
- Da questi casi sono nate le regole su lotti con più unità, box e superfici diverse.
- Casi reali del 13/10 corretti con il valore prudente:
  - Bonea, fabbricato antico: OMI 117.000 € contro 51.770 € della prima asta;
  - Albosaggia, quattro unità: perizia 36.600 € contro OMI 68.880 €;
  - Agrigento: OMI 6 volte il prezzo base senza perizia.

### Problemi trovati e risolti
- ✅ Foglio di stile della mappa mancante (la pagina era senza impaginazione).
- ✅ Termine delle offerte con l'ora (`AAAA-MM-GGTHH:MM`) letto male da Cacciatore e calendario.
- ✅ Il ricalcolo sostituiva le descrizioni complete delle schede con quelle brevi: corretto e verificato.
- ✅ Sul telefono la riga di esempi della chat allargava la pagina.
- ✅ Coordinate fuori dall'Italia, biciclette tra le auto, prezzi base a zero, aste di oggi già iniziate, titoli tagliati, offerte minime sopra il prezzo base: corretti nella raccolta del 12-13/10.
- ✅ 19/10: la scheda dell'asta pubblicata mostrava "Scheda non disponibile" (un file mancava nella pagina) e il piè di pagina aveva 7 link a pagine non ancora create. Corretti con la #3; ora un test controlla che ogni voce del menu e del piè di pagina porti a una pagina esistente.
- ✅ 22-26/10, trovati dalla squadra e corretti (in attesa del Merge):
  - Combinazioni d'oro con un falso "risparmio prima casa" su uffici, D/8 e pertinenze più care della casa.
  - Fonti OMI e perito considerate concordi anche con l'OMI più alto del 54%.
  - Stato di conservazione mai passato all'OMI.
  - Rischio "degrado" non visto per "allo stato grezzo", "diruto", "collabenti".
  - Un affare intitolato "NESSUNA" con "nessun rischio".
  - Date del Demanio: termine delle offerte scambiato per giorno dell'asta.
  - Titoli sporchi e frasi sbagliate ("solo 0 aste", "ne ho trovate 1").
  - Beni mobili segnati "Ottimo affare" con la sola stima.
  - Stratega con due cifre diverse per la stessa cosa.
  - Accessibilità di alcune pagine.
- ✅ 3/11: test con date fisse che scadevano da soli. Su `main` uno ha bloccato la raccolta del 3/11 (la correzione è nella #4); sul branch ne è stato trovato e corretto un altro che sarebbe scaduto tra un anno. Nuovo comando `npm run test:futuro` (orologio avanti di 90 giorni); il Guardiano lo lancia ogni settimana.
- ⬜ Azioni di GitHub su Node 20 (avviso di deprecazione).
- ✅ 26/10: sigle di provincia diverse tra aste e indice OMI corrette: 252 immobili in più con il valore OMI nei dati locali. Restano 606 "comune non trovato": 326 senza nome del comune; 280 con nomi scritti in modo diverso nell'indice ("S MARIA CAPUA VETERE", "MERANO .MERAN."), da fare.
- ✅ 22/12, controllo breve del capo squadra (il Controllore ha saltato il turno: dati locali non di oggi): tra i 10 affari pubblicati il 21/12, il n. 4 (punteggio 78, sconto 65%) è un negozio a Napoli. La prima asta del 13/10/2026 aveva un prezzo base di 99.659 €, il 42% della stima di 236.228 € indicata sul Portale. L'avviso dice: piena proprietà, occupato senza titolo, costi per sanare le difformità già tolti dal perito nella stima. Non spiega perché il prezzo della prima asta fosse così basso. La perizia (2 MB) non si è scaricata per intero perché il Portale era lento, e non ho insistito. Con la regola del 18/12, nella #6, l'asta ha affidabilità bassa e resta fuori dagli affari.
- ✅ 21/12, trovato dal Guardiano della raccolta e corretto (in attesa del Merge): il primo affare scelto sui dati locali (punteggio 67) era la «Quota di ½ pro-indiviso» di un terreno, senza il rischio «quota». Il sito riconosceva le quote scritte con le cifre («1/2»), non quelle scritte con un carattere solo («½», «¼»). Ora le legge allo stesso modo: sui dati del 21/12 prendono il rischio 57 aste (da 94 con questi caratteri), nessuna lo perde, e quel terreno scende a 49, fuori dagli affari. Il Revisore le ha guardate tutte e 57: 29 quote vere, 12 lotti con la quota solo su un bene secondario, 6 quote di sole pertinenze e 10 proprietà piene divise tra più persone. Sono gli stessi errori che le cifre fanno già (vedi «Da fare», punto 14). La scheda mostra il rischio appena il sito è pubblicato; punteggio e Cacciatore cambiano dalla raccolta successiva.
- ✅ 20/12, lavoro della domenica (in attesa del Merge): tra i 10 affari pubblicati il 19/12, il n. 5 (punteggio 87, sconto 77%) era un annuncio di Olbia con tre veicoli del 1997 e del 2005 in lotti separati, al 6° tentativo dopo 5 aste deserte. La «stima» di 8.700 € era una ricerca di mercato su AutoScout del 2024. Ora auto e moto con il valore dalla sola stima e almeno 3 aste deserte hanno affidabilità bassa: punteggio al massimo 54 e fuori dagli affari. Sui dati del 20/12 cambia solo quell'annuncio (1.056 veicoli, 50 con la sola stima). Per auto e moto la fonte del valore ora si chiama «Stima indicata nell'avviso», non «Stima del perito», in scheda e assistente. Il Revisore ha tolto un «spesso non è una perizia» non dimostrato (verificato su un solo caso) e il conteggio delle aste deserte ricavato dal tentativo, che conta anche le aste aggiudicate.
- ✅ 18/12, trovato dal Controllore dei dati e corretto (in attesa del Merge):
  - tra i 7 affari pubblicati il 17/12, il n. 2 era una trappola: capannone alla prima asta con il prezzo base a poco più di un quarto della stima, perché circa 290.000 € di bonifica restano a chi compra (lo dice solo l'avviso). Ora un immobile con il prezzo della prima asta alla metà della stima o meno ha affidabilità bassa, il punteggio resta al massimo 54 e il Cacciatore lo scarta. Sui dati del 18/12 erano tali proprio i 3 sconti «affidabili» sopra il 70%;
  - offerta minima più di 5 volte il prezzo base: la scheda poteva mostrare «valore 912 €» e «costo totale 614% sopra il valore». Ora, se è l'offerta minima a essere sbagliata (di solito manca la virgola dei centesimi), il valore resta con un avviso e scheda e assistente usano il 75% del prezzo base (prima la scheda diceva «È sotto l'offerta minima ammessa: a queste condizioni l'asta non conviene»). Se il prezzo base è simbolico o non si sa quale importo sia sbagliato, niente valore, con il motivo scritto;
  - nella scheda del capannone restavano «Al prezzo base: affare · 70%» e un'offerta massima consigliata di 232.300 € «costi compresi», bonifica esclusa. Ora c'è «sconto 70% da verificare» e l'avvertenza che sconto e offerta massima non comprendono quei costi.
