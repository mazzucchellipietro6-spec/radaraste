# Diario della squadra

Un paragrafo per ogni giro del mattino, il più recente in alto: come sta il sito, cosa è stato fatto, cosa aspetta una decisione. Ruoli e regole in [SQUADRA.md](../SQUADRA.md).

---

## 02/01/2027 – Collaudo del sito: tutte le pagine senza errori, anche dopo il cambio d'anno

- **Sito pubblicato:** aggiornato. La raccolta n. 86 dell'1/1 è partita alle 12:54 UTC ed è riuscita alle 12:58 UTC:
  - Portale 22.965 aste future, Demanio 11. 22.976 aste scritte;
  - è durata 4 minuti perché a Capodanno le aste nuove erano pochissime: 14 dettagli da leggere, 22.950 già in archivio. La solita vendita (4653808) rifiutata dal Portale e saltata;
  - Cacciatore: 3 affari su 63 aste. Tra questi c'è ancora la quota di ¼ a Rodi Garganico con lo sconto falso del 72%, che le regole della #6 fermano.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** 22.977 aste da 2 fonti (Portale 22.966, Demanio 11), 300 dettagli letti senza errori, 348 richieste al Portale e 23 al Demanio. Cacciatore locale: 2 affari su 7 aste nuove (l'ufficio di Umbertide e un terreno a Guardamiglio).
- **Collaudo del sito (sabato, fatto dal capo squadra):**
  - tutte le 28 pagine su computer e telefono, in tema chiaro e scuro: nessun errore, nessun file mancante, nessun link rotto, nessuna pagina oltre i 3 secondi. Nessun problema con le date del nuovo anno;
  - percorsi principali su computer (chiaro) e telefono (scuro): cerca «Milano» (580 aste), apri la scheda, «Segui», l'asta compare in «Le mie aste», due domande al consulente con risposta;
  - test automatici: 557, tutti verdi.
- **Nessun cambiamento al codice e nessun agente.**
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

### Dopo il giro: il widget e il Radar migliore

Due richieste dell'utente: «Creami un widget che mi dà le aste più importanti in un widget, magari 10 aste» e «Rendi migliore anche tutto il sito, tutto il radar del sito, rendilo incredibile».

- **Widget «Aste migliori»** per la schermata Home di iPad e iPhone: creato, privato. Mostra fino a 10 aste con prezzo, sconto, luogo e data, e un tocco apre la scheda. Legge la classifica del sito pubblicato. Il sorgente è in `widget-ipad/`. Le misure sono calcolate: non è stato provato su un iPad vero.
- **Radar 3D:** i 10 migliori numerati sulla mappa, il «Giro dei 10 migliori», gli esagoni colorati per ribasso dal primo prezzo noto (5.888 aste) o per sconto (204 aste).
- **Home:** classifica delle 10 aste migliori, con il pulsante per vederle in 3D.
- **Offerte chiuse:** le aste con il termine per le offerte già passato vanno in fondo all'elenco e fuori dalle classifiche, e la scheda lo dice. Il conto alla rovescia va al termine per le offerte, quando è noto.
- **Revisore indipendente (1 agente):** due errori seri, corretti.
  - In 30 avvisi su 5.713 il termine per le offerte non può essere giusto: di solito è sbagliato l'anno. Il sito avrebbe detto «offerte chiuse» su aste ancora aperte. Ora dice «da verificare nell'avviso». Le aste davvero chiuse sono 45, non 75.
  - Verso mezzogiorno la home poteva scrivere «Nessuna asta nei prossimi 7 giorni» con migliaia di aste in arrivo. Ora la lista ne tiene abbastanza fino a domani sera.
  - Secondo passaggio: approvato con quattro ritocchi, fatti (legenda degli esagoni, lista delle scadenze, termine dubbio nel consulente con AI, un numero nella ROADMAP).
- **Trovato rifacendo le prove:** su iPad in orizzontale l'avviso sullo sfondo della mappa copriva il pulsante del giro. Corretto e misurato su nove schermi.
- **Prove:** 571 test verdi, anche con l'orologio avanti di 90 giorni; collaudo delle 28 pagine su computer e telefono, chiaro e scuro, senza errori; Radar provato su iPad, telefono e computer.

### Pomeriggio: «rendi il sito micidiale» e «rendilo pubblico»

Due richieste dell'utente: «Rendi il sito micidiale… che mi riesce a vedere tutto, e fa i punteggi migliori, capisce meglio» e «E rendilo pubblico, cioè aggiornalo, perché io lo vedo ancora arretrato».

- **Pubblicato:** la pull request #6 è stata unita su questa richiesta. Raccolta e pubblicazione n. 87 riuscite alle 10:14 UTC.
- **Punteggi migliori:**
  - il prezzo della prima asta vale come stima affidabile solo se lo confermano le case di altre procedure nella zona. I punteggi completi sono passati da 350 a 1.387 (dati locali, 22.977 aste);
  - «Ottimo affare» solo con una seconda fonte: oggi 11 aste, 355 i buoni affari;
  - trovato controllando i primi in classifica: 16 lotti della stessa procedura a Roccella Ionica si confermavano a vicenda. Ora conta un solo valore per procedura, mai quella dell'asta stessa;
  - i punti per i tentativi salgono fino alla terza asta e poi scendono;
  - nella classifica al massimo un lotto per procedura e due per comune.
- **Legge meglio gli avvisi:** libero o occupato dal testo quando il Portale non lo dice (circa 310 aste in più; dove lo dicono entrambi concordano 354 volte su 368), quote in percentuale, immobili da finire, più superfici. I titoli negli elenchi perdono le formule legali, mai una quota parziale o la nuda proprietà.
- **Vedere tutto:** tabella ordinabile nella pagina Aste, risultati a colpo d'occhio, filtri per metri quadri, sconto, ribassi, voto e rischi. Su computer e iPad i filtri si aprono con un pulsante, così le aste si vedono subito.
- **Assistente:** provate 80 domande scritte come le direbbe una persona. «500 euro al metro quadro» veniva letto come un prezzo di 500 €; «senza abusi», «terza asta», «sconto oltre il 40%», «entro 30 km da» e «a Como o Lecco» erano ignorati. Ora funzionano, con il confronto di due aste e la classifica delle province. Assistente, elenco e mappa danno lo stesso numero di aste (9 ricerche su 9).
- **«Lo vedo ancora arretrato»:** oltre alla #6 non ancora unita, c'era una seconda causa. Il browser mostrava prima la copia salvata e si aggiornava in sottofondo: a ogni pubblicazione la prima apertura era quella vecchia. Ora chiede prima al sito e usa la copia solo senza rete o con rete lenta (oltre 4 secondi). Chi ha la copia vecchia passa alla nuova da solo. Home, Aste e Affari si ricaricano quando si torna su una scheda lasciata aperta da più di 3 ore. Provato in Chromium, non su un iPad vero.
- **Online dalle 11:41 (ora italiana):** pull request #7 unita, pubblicazione n. 88 riuscita in meno di 4 minuti. 22.980 aste, 19.869 con punteggio, 3.586 con punteggio completo: più che nei dati locali, perché lì sono lette quasi tutte le schede (22.968). Cacciatore: 2 affari su 12 aste nuove o ribassate. L'elenco pubblicato non si può aprire da questo ambiente: i primi in classifica sono stati controllati a mano solo sui dati locali.
- **Prove:** 595 test verdi, anche con l'orologio avanti di 90 giorni; 28 pagine su computer e telefono, chiaro e scuro, senza errori. Il Revisore non ha riguardato questa parte: oggi aveva già lavorato due volte.

## 01/01/2027 – Controllo dei dati: tra gli affari pubblicati c'è una quota di ¼ con uno sconto falso del 72%

- **Sito pubblicato:** aggiornato. La raccolta n. 85 del 31/12 è partita alle 12:26 UTC ed è riuscita alle 12:55 UTC. Il Portale rispondeva di nuovo:
  - Portale 22.960 aste future, Demanio 11. 22.967 aste scritte;
  - 518 dettagli letti, 22.437 già in archivio; la solita vendita (4653808) rifiutata dal Portale e saltata;
  - Cacciatore: 6 affari su 353 aste nuove o ribassate.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** 22.976 aste da 2 fonti (Portale 22.965, Demanio 11), 300 dettagli letti senza errori, 348 richieste al Portale e 23 al Demanio. Cacciatore locale: 2 affari su 63 aste (Capodanno). Il primo è un ufficio di 100 mq a Umbertide, libero, al 2° tentativo: sconto 51%, punteggio 85. La prima asta partiva dal 56% della stima: nessun segnale di trappola.
- **Controllo dei dati (venerdì, fatto dal capo squadra):**
  - nessun id doppio, nessuna asta già passata o senza data, nessun punteggio fuori scala, nessun link all'avviso mancante. 260 prezzi base a zero nella fonte e 113 offerte minime sopra il prezzo base, segnalate dal sito;
  - **affare pubblicato ieri con uno sconto falso:** «Piena proprietà, per la quota indivisa di ¼, di appartamento» a Rodi Garganico. Prezzo base 15.306 €, sconto 72%, punteggio 58. Si vende un quarto dell'appartamento, ma lo sconto è calcolato sulla stima di tutto l'appartamento (64.500 €). Un quarto della stima fa circa 16.100 €, quindi il prezzo è quasi quello. Con le regole della #6 l'asta ha il rischio «quota» (correzione del 21/12 per il carattere «¼») e affidabilità bassa, perché la prima asta partiva dal 32% della stima: punteggio 54, fuori dagli affari;
  - dei due sconti affidabili sopra il 70%, uno è il rustico in provincia di Sondrio, già visto il 25/12; l'altro è la Toyota Yaris con la stima contraddetta dall'avviso (ROADMAP, punto 17);
  - con il nuovo anno il limite delle date si è spostato al 1° gennaio 2030. Così è entrata un'asta del Portale fissata proprio al 1/1/2030: un autocarro con un numero d'annuncio molto vecchio e senza prezzo base. Una data di Capodanno è probabilmente un segnaposto, ma è una sola asta e senza prezzo non entra nei calcoli;
  - test: 557, tutti verdi.
- **Nessun cambiamento al codice e nessun agente.**
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io. Senza, il sito continua a pubblicare affari come la quota di Rodi Garganico;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 31/12/2026 – Il 30/12 di nuovo il Portale non rispondeva alla raccolta; ora riprova per circa 11 minuti invece di 47 secondi

- **Sito pubblicato:** aggiornato, ma senza aste nuove del Portale. La raccolta n. 84 del 30/12 è partita alle 11:57 UTC ed è finita alle 12:00 UTC:
  - Portale **non raggiungibile** (connessione scaduta), come il 24/12. La raccolta ha tenuto le aste del Portale del 29/12 e ha tolto quelle già passate: 22.487 aste scritte. Demanio 11;
  - Cacciatore: 5 affari su 186 aste, scelti tra le aste del giorno prima.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Controllo della raccolta (giovedì, fatto dal capo squadra):**
  - il 24/12 e il 30/12 la raccolta ha provato a raggiungere il Portale 3 volte in circa 47 secondi, poi ha rinunciato per tutto il giorno. Le raccolte locali delle 07:14 UTC degli stessi giorni invece lo raggiungevano. Non sappiamo quanto sia durata l'interruzione;
  - le altre raccolte della settimana sono riuscite; la raccolta parte ancora tra le 11 e le 13 UTC (ROADMAP, punto 15).
- **Lavoro del giorno (ROADMAP, punto 18), fatto dal capo squadra:**
  - quando il sito non risponde, il primo contatto (robots.txt) ora si riprova 6 volte, con attese di 5 s, 10 s, 1, 3 e 6 minuti: circa 11 minuti invece di 47 secondi. Se il Portale torna entro quel tempo, la raccolta lo legge normalmente;
  - non cambia niente per i rifiuti espliciti: un 401 o 403 su robots.txt ferma subito la fonte; un 401, 403 o 429 su una pagina non si riprova mai. Riprovare dopo una connessione scaduta, con lo stesso nome e dallo stesso indirizzo, non aggira nessun blocco;
  - nel caso peggiore (Portale e Demanio sempre irraggiungibili) la raccolta dura circa 25 minuti, nei limiti del workflow;
  - vale solo dopo il Merge della #6.
- **Revisore (1 agente), due giri:**
  - primo giro: il codice era giusto. Ha provato tutte le 255 combinazioni di errori e una raccolta intera con una rete finta. Ha trovato però due problemi: nel commento una frase falsa sul 429, e un test che non controllava le attese (togliendole, i test restavano verdi). Ha proposto un test che le controlla davvero: l'ho messo;
  - secondo giro: restava una frase imprecisa («fermano la fonte» anche per le pagine, mentre un 403 su un dettaglio salta solo quella vendita). L'ho corretta con le sue parole;
  - con il test nuovo, 12 versioni sbagliate del codice su 13 fanno fallire i test; la tredicesima si comporta come il codice giusto;
  - restano nella ROADMAP: ricordare il fallimento per tutta la raccolta, decidere cosa fare con un 429 su robots.txt, e annotare (non aggirare) un eventuale filtro sugli indirizzi di GitHub.
- **Dati locali di stamattina:** 22.936 aste da 2 fonti (Portale 22.925, Demanio 11), 300 dettagli letti senza errori, 350 richieste al Portale e 23 al Demanio. Cacciatore locale: 6 affari su 317 aste. Il primo, una casa a Troia, «costituisce porzione (pari al 75,90%)» di un edificio più grande: è la parte fisica dell'edificio, non una quota di proprietà.
- **Test:** 557, tutti verdi (uno nuovo).
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 30/12/2026 – Collaudo del sito: tutte le pagine senza errori

- **Sito pubblicato:** aggiornato. La raccolta n. 83 del 29/12 è partita alle 12:42 UTC ed è riuscita alle 13:01 UTC:
  - Portale 22.667 aste future, Demanio 11. 84 aste del giorno già iniziate tolte, perché la raccolta è partita dopo mezzogiorno (ROADMAP, punto 15). 22.594 aste scritte;
  - 288 dettagli letti, 22.294 già in archivio; la solita vendita (4653808) rifiutata dal Portale e saltata;
  - Cacciatore: 10 affari su 534 aste nuove o ribassate. Ci sono ancora la Toyota Yaris con la stima contraddetta dall'avviso (ROADMAP, punto 17) e l'albergo di Villacidro, che le regole della #6 fermano. Per altri cinque affari nei dati locali manca il dettaglio, quindi non si possono confrontare.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** 22.732 aste da 2 fonti (Portale 22.721, Demanio 11), 300 dettagli letti senza errori, 351 richieste al Portale e 23 al Demanio. Cacciatore locale: 5 affari su 366 aste.
- **Collaudo del sito (mercoledì, fatto dal capo squadra):**
  - tutte le 28 pagine su computer e telefono, in tema chiaro e scuro: nessun errore, nessun file mancante, nessun link rotto, nessuna pagina oltre i 3 secondi;
  - percorsi principali su computer (chiaro) e telefono (scuro): cerca «Milano» (575 aste), apri la scheda, «Segui», l'asta compare in «Le mie aste», due domande al consulente con risposta;
  - il riquadro «Sconto medio sul valore» cambiato il 27/12 funziona anche con il riepilogo scritto dalla raccolta: «-3%», non verde, con la nota «spese comprese, su 306 aste con valore affidabile · dal 2° tentativo: +25%»;
  - test automatici: 556, tutti verdi.
- **Nessun cambiamento al codice e nessun agente.**
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 29/12/2026 – Controllo dei dati: 3 dei 7 affari pubblicati ieri li fermerebbe la #6; una Yaris con la stima contraddetta dall'avviso

- **Sito pubblicato:** aggiornato. La raccolta n. 82 del 28/12 è partita alle 13:17 UTC ed è riuscita alle 13:34 UTC:
  - Portale 22.427 aste future, Demanio 11. 27 aste del giorno già iniziate tolte, 22.411 aste scritte;
  - 250 dettagli letti, 22.149 già in archivio; la solita vendita (4653808) rifiutata dal Portale e saltata;
  - Cacciatore: 7 affari su 264 aste nuove o ribassate. Dopo le feste le aste nuove ricominciano ad arrivare.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** 22.509 aste da 2 fonti (Portale 22.498, Demanio 11), 300 dettagli letti senza errori, 350 richieste al Portale e 23 al Demanio. Cacciatore locale: 4 affari su 361 aste.
- **Controllo dei dati (martedì, fatto dal capo squadra)** sui dati locali di stamattina:
  - nessun id doppio, nessuna asta già passata, senza data o oltre il 2029, nessun punteggio fuori scala, nessun link all'avviso mancante. 251 prezzi base a zero nella fonte e 114 offerte minime sopra il prezzo base, segnalate dal sito;
  - **affari pubblicati ieri, confrontati con le regole della #6.** Su 7, tre li fermerebbe la regola del 18/12, perché la prima asta partiva da metà della stima o meno: la casa di Montegranaro (prima asta 34% della stima), la casa di Carsoli (36%) e l'albergo di Villacidro (23%, ed è occupato). Con le regole della #6 hanno affidabilità bassa e punteggio 54. Il negozio di Fluminimaggiore non si può confrontare: nei dati locali manca il suo dettaglio. Gli altri (capannone a Viterbo, appartamento a Catania) passano anche con le regole nuove;
  - **caso nuovo: una Toyota Yaris del 2017** (terza tra gli affari pubblicati, prima nei dati locali, sconto 76%, punteggio 75). Nel Portale la stima è 8.500 €, ma la descrizione dell'avviso dice «valore € 1.500,00 … valore complessivo € 1.500,00», cioè il prezzo base. I due numeri non tornano e lo sconto si regge solo sulla stima. Per un'altra vendita dello stesso giorno con quattro veicoli, invece, i valori scritti sommano proprio alla stima. Ho messo nella ROADMAP (punto 17) una regola per questi casi. Non l'ho scritta oggi: va provata su più aste e rivista dal Revisore;
  - test: 556, tutti verdi.
- **Nessun cambiamento al codice e nessun agente.**
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io. Ogni giorno il sito pubblica affari che le regole nuove fermerebbero;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 28/12/2026 – Controllo della raccolta: tutto regolare; il primo affare pubblicato ieri è una trappola che la #6 fermerebbe

- **Sito pubblicato:** aggiornato. La raccolta n. 81 del 27/12 è partita alle 11:13 UTC ed è riuscita alle 11:28 UTC:
  - Portale 22.177 aste future, Demanio 11. 22.188 aste scritte;
  - è durata 16 minuti invece dei soliti 53 perché **i dettagli da leggere erano quasi finiti**: 239 letti, 21.937 già in archivio. Ora quasi ogni asta pubblicata ha stima e descrizione. Una sola vendita (4653808) è rifiutata ogni giorno dal Portale (HTTP 403) e viene saltata;
  - Cacciatore: 2 affari su 42 aste nuove o ribassate.
- **Attenzione, il primo affare pubblicato ieri è una trappola.** È una casa di 282 mq a Montegranaro, punteggio 76, sconto 74%:
  - la stima del perito è 208.299 €, ma la prima asta nello storico del Portale partiva già da 70.233 €, un terzo della stima. Di solito un motivo c'è ed è scritto nell'avviso: costi a carico di chi compra, una quota, aste più vecchie. In più la casa è occupata;
  - la regola del 18/12 (prima asta a metà della stima o meno: affidabilità bassa, punteggio al massimo 54, fuori dagli affari) la ferma già. Ma è solo nella pull request #6: il sito pubblicato usa ancora le regole del 28/11;
  - sui dati locali, con le regole della #6, la stessa casa ha punteggio 54 e non è tra gli affari.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Il caso di Montegranaro è un buon motivo per unirla presto. Aspetto la tua risposta: faccio io il Merge?
- **Controllo della raccolta (lunedì, fatto dal capo squadra):**
  - raccolte dal 24 al 27/12: tutte riuscite. Il 24/12 il Portale non rispondeva e sono rimaste le aste del giorno prima; dal 25/12 tutto regolare;
  - aste del Portale: 21.918 il 23/12, 22.135 il 25/12, 22.137 il 26/12, 22.177 il 27/12. Durante le feste ne arrivano poche nuove;
  - la raccolta parte ancora verso le 11 UTC invece che alle 04:17 (ROADMAP, punto 15);
  - GitHub avvisa ancora che le azioni del workflow sono per Node 20. Per ora funzionano;
  - Telegram non manda messaggi perché il token non c'è: aspetta te;
  - test con l'orologio spostato di 90 giorni avanti (`npm run test:futuro`): 556, tutti verdi.
- **Dati locali di stamattina:** 22.221 aste da 2 fonti (Portale 22.212, Demanio 11), 300 dettagli letti senza errori, 350 richieste al Portale e 23 al Demanio. Cacciatore locale: nessun affare su 49 aste.
- **Nessun cambiamento al codice e nessun agente.** Test: 556, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 27/12/2026 – Lavoro della domenica: il riquadro «Sconto medio» della home non è più verde quando è sotto zero

- **Sito pubblicato:** aggiornato. La raccolta n. 80 del 26/12 è partita alle 11:02 UTC ed è riuscita alle 11:56 UTC:
  - Portale 22.137 aste future, Demanio 11. 22.148 aste scritte;
  - 1.000 dettagli letti. Uno (4653808) di nuovo rifiutato dal Portale con HTTP 403 e saltato: è la terza volta, sempre la stessa vendita, quindi è un rifiuto stabile del sito e la raccolta fa bene a saltarla;
  - Cacciatore: nessun affare su 6 aste nuove o ribassate (Santo Stefano). Il sito lo dice chiaramente, come provato ieri.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** 22.180 aste da 2 fonti (Portale 22.169, Demanio 11), 300 dettagli letti senza errori, 350 richieste al Portale e 23 al Demanio. Cacciatore locale: 1 affare su 34 aste, un locale commerciale a Magliano in Toscana (punteggio 73, sconto 35%).
- **Lavoro della domenica (ROADMAP, punto 16), fatto dal capo squadra:**
  - il riquadro «Sconto medio sul valore» della home mostrava -4% in verde, come se fosse una buona notizia. Il numero è giusto, perché lo sconto reale tiene conto di imposte e spese. Lo tirano giù le prime aste: lì il prezzo base è quasi sempre la stima, e con le spese si paga più del valore;
  - dati di oggi: 257 aste con valore affidabile, media -4%. Alla prima asta -26% (136 aste); dal 2° tentativo in poi +25% (96 aste);
  - ora il numero è verde solo se è positivo. La nota dice «spese comprese, su 257 aste con valore affidabile · dal 2° tentativo: +25%». Prima diceva «con il valore di mercato», ma il valore c'è in 18.834 aste su 22.180: nella media entrano solo quelle con valore affidabile;
  - provato con il browser su computer e telefono, in tema chiaro e scuro: nessun errore;
  - sul sito pubblicato si vedrà solo dopo il Merge della #6.
- **Revisore (1 agente):**
  - primo giro: due frasi da correggere. Nel commento del codice c'era «122 prime aste su 136 con il prezzo base uguale alla stima», ma uguali sono 116 (altre 6 differiscono di meno dell'1%). La nota diceva «con il valore di mercato», fuorviante. Entrambe corrette;
  - ho applicato anche i suoi suggerimenti: «0%» invece di «-0%», «2° tentativo: +25%» che non va a capo a metà, e un test più severo (fallisce se si tolgono i filtri);
  - secondo giro: approvato. Ha provato 6 versioni sbagliate del calcolo e il test le ferma tutte; i numeri del commento tornano sui dati di oggi.
- **Test:** 556, tutti verdi (uno nuovo).
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 26/12/2026 – Collaudo del sito: tutte le pagine senza errori, anche nel giorno senza affari

- **Sito pubblicato:** aggiornato. La raccolta n. 79 del 25/12 è partita alle 11:36 UTC ed è riuscita alle 12:30 UTC:
  - il Portale ha risposto di nuovo dopo il blocco del 24/12: 22.135 aste future. Demanio 11;
  - 1.000 dettagli letti; uno (4653808) rifiutato dal sito con HTTP 403 e saltato, come già il 21/12;
  - 22.145 aste scritte. Cacciatore: 2 affari su 85 aste nuove o ribassate (giorno di Natale);
  - la raccolta continua a partire verso mezzogiorno invece che alle 04:17 UTC (ROADMAP, punto 15).
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** 22.146 aste da 2 fonti (Portale 22.135, Demanio 11), 300 dettagli letti senza errori, 350 richieste al Portale e 23 al Demanio. Solo 4 aste nuove dal 25/12: il Cacciatore non ne ha scelta nessuna.
- **Collaudo del sito (sabato, fatto dal capo squadra):**
  - tutte le 28 pagine su computer e telefono, in tema chiaro e scuro: nessun errore, nessun file mancante, nessun link rotto, nessuna pagina oltre i 3 secondi;
  - percorsi principali su computer (chiaro) e telefono (scuro): cerca «Milano» (557 aste), apri la scheda, «Segui», l'asta compare in «Le mie aste», due domande al consulente con risposta;
  - **giorno senza affari:** «Affari del giorno», la home e il consulente dicono chiaramente che oggi nessuna asta supera i criteri («meglio nessun consiglio che un consiglio incerto») e perché (4 aste scartate per valore poco affidabile). Nessuna lista vuota, nessun errore;
  - **da migliorare:** il riquadro «Sconto medio sul valore» della home mostra -4% in verde. Il calcolo è giusto, ma lo tirano giù i lotti piccoli, dove le spese fisse superano il valore (un fondino da 2.100 € costa in tutto 7.700 €). Ho messo nella ROADMAP (punto 16) come renderlo più chiaro;
  - test automatici: 555, tutti verdi.
- **Nessun cambiamento al codice e nessun agente.**
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 25/12/2026 – Il 24/12 il Portale non rispondeva alla raccolta; controllo dei dati senza anomalie

- **Sito pubblicato:** aggiornato, ma senza aste nuove del Portale. La raccolta n. 78 del 24/12 è partita alle 11:38 UTC ed è finita alle 11:40 UTC:
  - Portale: **non raggiungibile** (connessione scaduta). La raccolta ha tenuto le aste del Portale del 23/12, come previsto quando una fonte si ferma, e ha tolto quelle già passate. 21.759 aste scritte;
  - Demanio 11 vendite (una in più);
  - Cacciatore: 6 affari su 379 aste.
  - Stamattina il Portale risponde di nuovo: è stato un problema del Portale, non nostro. La raccolta di oggi (n. 79), di solito verso mezzogiorno, dovrebbe riprendere le aste nuove.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** 22.144 aste da 2 fonti (Portale 22.133, Demanio 11), 300 dettagli letti senza errori, 351 richieste al Portale e 23 al Demanio. Cacciatore locale: 2 affari su 84 aste (giorno di Natale: poche aste nuove).
- **Controllo dei dati (venerdì, fatto dal capo squadra)** sui dati locali di stamattina:
  - nessun id doppio, nessuna asta già passata, senza data o oltre il 2029, nessun punteggio fuori scala, nessun link all'avviso mancante;
  - 241 prezzi base a zero nella fonte (228 il 18/12) e 112 offerte minime sopra il prezzo base, segnalate dal sito;
  - 202 sconti con valore affidabile, 1 sopra il 70%: un rustico di 122 mq in provincia di Sondrio, prezzo base 6.407 € e stima 48.000 € (sconto 81%). Il prezzo base è la stima con 7 ribassi del 25%, quindi è all'8° tentativo circa; lo storico del Portale non lo collega alle aste precedenti. Non è un errore dei dati: il calcolo è giusto, ma vuol dire che nessuno l'ha voluto a prezzi più alti;
  - i due affari locali (un appartamento a Campagnatico al 3° tentativo, sconto 63%; un locale interrato a Napoli, sconto 53%) hanno la prima asta sopra la metà della stima: nessuna trappola come quella del capannone;
  - gli sconti sopra il 50% vengono dalle aste al 2°, 3° e 4° tentativo (15 su 17), mai dalla prima asta;
  - 2.193 aste senza il nome del comune nella fonte (485 immobili): difetto già noto.
- **Nessun cambiamento al codice e nessun agente.** Test: 555, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 24/12/2026 – Controllo della raccolta: tornata regolare dopo il 503 del 22/12; parte sempre con ore di ritardo

- **Sito pubblicato:** aggiornato. La raccolta n. 77 del 23/12 è partita alle 11:35 UTC ed è riuscita alle 12:28 UTC:
  - Portale 21.918 aste future, Demanio 10;
  - 120 aste del giorno già iniziate tolte, 21.808 aste scritte;
  - 1.000 dettagli letti senza errori: il Portale ha ripreso a darli dopo i 503 del 22/12;
  - Cacciatore: 10 affari su 1.172 aste nuove o ribassate.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Controllo della raccolta (giovedì, fatto dal capo squadra):**
  - raccolte dal 20 al 23/12: tutte riuscite. Tempi: 53, 54, 7 e 54 minuti. I 7 minuti del 22/12 sono la lettura dei dettagli interrotta dal Portale (5 errori HTTP 503 di fila): un problema del Portale, non nostro;
  - aste del Portale: 20.706, 21.169, 21.780, 21.918, quindi 1.212 in più in tre giorni. Demanio da 9 a 10. Prima di Natale il Portale pubblica molte aste nuove;
  - **orario:** la raccolta è programmata alle 04:17 UTC, ma GitHub la fa partire con molte ore di ritardo. Dal 5 al 16/12 è partita tra le 13:27 e le 21:02 UTC, dal 17 al 23/12 tra le 10:07 e le 11:56 UTC. Il 2/12 e il 15/12 è partita solo dopo la mezzanotte del giorno dopo. Il sito si aggiorna quindi verso mezzogiorno o nel pomeriggio, e le aste del giorno già iniziate escono dall'elenco. Ho messo due rimedi nella ROADMAP (punto 15): valgono solo dopo il Merge della #6;
  - GitHub avvisa che le azioni del workflow sono ancora per Node 20 e le fa girare su Node 24. Per ora funzionano (è già nella ROADMAP);
  - Telegram non manda messaggi perché il token non c'è: aspetta te.
- **Dati locali di stamattina:** 22.073 aste da 2 fonti (Portale 22.062, Demanio 11), 300 dettagli letti senza errori, 351 richieste al Portale e 23 al Demanio. Cacciatore locale: 2 affari su 693 aste.
- **Nessun cambiamento al codice e nessun agente.** Test: 555, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 23/12/2026 – Collaudo del sito: tutte le pagine senza errori; ieri il Portale non dava i dettagli

- **Sito pubblicato:** aggiornato, ma a metà. La raccolta n. 76 del 22/12 è partita alle 11:43 UTC ed è finita alle 11:50 UTC, in 7 minuti invece dei soliti 53:
  - Portale 21.780 aste future, Demanio 10;
  - 414 aste del giorno già iniziate tolte, perché la raccolta è partita a mezzogiorno. 21.376 aste scritte;
  - **dettagli: nessuno letto.** Il Portale ha risposto 5 volte di fila «errore del sito» (HTTP 503) e la raccolta si è fermata da sola, com'è previsto. Restano i 19.344 dettagli delle raccolte precedenti; le aste nuove di ieri non hanno stima né descrizione completa;
  - Cacciatore: 8 affari su 1.305 aste. 1.072 aste scartate per «valore poco affidabile», molte perché senza dettaglio.
  - Il negozio di Napoli e la metà del terreno di Barrafranca non sono più tra gli affari pubblicati.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali di stamattina:** il Portale risponde di nuovo, anche per i dettagli. 21.576 aste da 2 fonti (Portale 21.566, Demanio 10), 300 dettagli letti senza errori, 352 richieste al Portale e 22 al Demanio. Cacciatore locale: 4 affari su 817 aste (due immobili e due auto).
- **Collaudo del sito (mercoledì, fatto dal capo squadra):**
  - tutte le 28 pagine su computer e telefono, in tema chiaro e scuro: nessun errore, nessun file mancante, nessun link rotto, nessuna pagina oltre i 3 secondi;
  - percorsi principali su computer (chiaro) e telefono (scuro): cerca «Milano» (545 aste), apri la scheda, «Segui», l'asta compare in «Le mie aste», due domande al consulente con risposta;
  - test automatici: 555, tutti verdi.
- **Nessun cambiamento al codice e nessun agente.**
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 22/12/2026 – Portale lento per i dati locali; tra gli affari pubblicati altri due casi che la #6 fermerebbe

- **Sito pubblicato:** aggiornato. La raccolta n. 75 del 21/12 è partita tardi, alle 11:56 UTC, ed è riuscita alle 12:50 UTC:
  - Portale 21.169 aste future (463 più del giorno prima), Demanio 9;
  - 156 aste del giorno già iniziate tolte, perché la raccolta è partita a mezzogiorno. 21.022 aste scritte;
  - 1.000 dettagli letti. Il Portale ha rifiutato lo stesso dettaglio di ieri (HTTP 403): saltato, non aggirato;
  - Cacciatore: 10 affari su 512 aste nuove o ribassate.
- **Due affari pubblicati che le regole della pull request #6 fermerebbero:**
  - il n. 6 (punteggio 67) è la «Quota di ½» del terreno di Barrafranca trovata ieri. Con la #6 avrebbe il rischio «quota» e scenderebbe a 49;
  - il n. 4 (punteggio 78, sconto 65%) è un negozio a Napoli. La prima asta del 13/10/2026 aveva un prezzo base del 42% della stima indicata sul Portale. Con la regola del 18/12 avrebbe affidabilità bassa e sarebbe fuori dagli affari. Ho letto l'avviso, con una sola richiesta: piena proprietà, occupato senza titolo, costi per sanare le difformità già tolti dal perito nella stima. Non spiega perché il prezzo della prima asta fosse così basso. La perizia non si è scaricata per intero (Portale lento) e non ho insistito;
  - gli altri 8 non li ho potuti confrontare: nei dati locali manca il loro dettaglio.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Dati locali:** stamattina il Portale non ha risposto: due tentativi scaduti per tempo, il primo dopo la prima pagina e il secondo subito. Non è un blocco: il sito risponde, ma la ricerca è lenta. Le aste del Portale restano quelle del 21/12; il Demanio è aggiornato (10 vendite, una in più).
- **Controllo dei dati (martedì):** saltato, come dice la regola quando i dati locali non sono di oggi. Al suo posto ho guardato gli affari pubblicati (sopra).
- **Nessun cambiamento al codice e nessun agente.** Test: 555, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 21/12/2026 – Controllo della raccolta: tutto regolare; le quote scritte «½» non erano riconosciute

- **Sito pubblicato:** aggiornato. La raccolta n. 74 del 20/12 è partita alle 10:13 UTC ed è riuscita alle 11:06 UTC:
  - Portale 20.706 aste future, Demanio 9;
  - nessuna asta del giorno già iniziata, 20.715 aste scritte;
  - 1.000 dettagli letti. Il Portale ne ha rifiutato uno (HTTP 403): saltato, non aggirato, sostituito da un altro;
  - Cacciatore: 3 affari su 100 aste nuove o ribassate, tutti immobili. L'annuncio di Olbia con i tre veicoli non c'è più, perché non è né nuovo né ribassato.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Aspetto la tua risposta: faccio io il Merge?
- **Controllo della raccolta (lunedì, fatto dal capo squadra):**
  - le raccolte del 18, 19 e 20/12 sono tutte riuscite, ognuna in 53-54 minuti;
  - aste del Portale: 20.595, 20.653, 20.706. Demanio fermo a 9. Dettagli letti: 1.000 ogni giorno;
  - aste analizzate dal Cacciatore: 861, 1.239 e 100. Il calo del 20/12 è il fine settimana, come il 6 e 7/12 (35 e 30 sui dati locali);
  - Telegram non manda messaggi perché il token non c'è: aspetta te, come sempre;
  - `npm run test:futuro` (orologio avanti di 90 giorni): 555 su 555.
- **Dati locali di stamattina:** 20.788 aste da 2 fonti (Portale 20.779, Demanio 9), 300 dettagli letti senza blocchi, 351 richieste al Portale e 21 al Demanio. Cacciatore locale: 2 affari su 107 aste.
- **Trovato e corretto:** il primo affare locale (punteggio 67, sconto 36%) era la «Quota di ½ pro-indiviso» di un terreno a Barrafranca, senza il rischio «quota» (20 punti in meno).
  - Il sito riconosceva le quote scritte con le cifre («1/2»), non quelle scritte con un carattere solo («½», «¼»). Ora le legge allo stesso modo.
  - Sui dati di oggi prendono il rischio 57 aste e nessuna lo perde. Quel terreno scende a 49 e resta fuori dagli affari.
  - Dopo il Merge la scheda mostra subito il rischio. Punteggio e Cacciatore cambiano dalla raccolta successiva.
- **Revisore** (unico agente del giorno): approvato. Ha guardato tutte le 57 aste: 29 quote vere, 12 lotti con la quota solo su un bene secondario, 6 quote di sole pertinenze, 10 proprietà piene divise tra più persone («½ ciascuno»). Sono gli stessi errori che le cifre fanno già: li ho messi nella ROADMAP (punto 14). Ho aggiunto i due ritocchi che ha chiesto: «1½» è un numero, non una quota, e due test in più. 555 test, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6, oppure il tuo sì perché lo faccia io;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 20/12/2026 – Domenica: i tre veicoli di Olbia tra gli affari pubblicati; regola per i veicoli invenduti, vale sul sito dopo il Merge

- **Sito pubblicato:** aggiornato. La raccolta n. 73 del 19/12 è partita alle 10:07 UTC ed è riuscita verso le 11:00 UTC:
  - Portale 20.653 aste future, Demanio 9;
  - 4 aste del giorno già iniziate tolte, 20.658 aste scritte;
  - 1.000 dettagli letti senza blocchi, pubblicazione riuscita;
  - Cacciatore: 10 affari. Il capannone di San Giuliano Milanese non c'è più. Al n. 5 c'è invece l'annuncio di Olbia con tre veicoli (punteggio 87, sconto 77%), quello che ieri avevo messo tra le cose da guardare.
  - Alle 07:36 UTC di oggi la raccolta del 20/12 non era ancora partita.
- **Pull request #6:** ancora aperta, non unita. `main` è fermo al 28/11. Il 19/12 hai scritto «Ho fatto il Merge», ma su GitHub non è arrivato: probabilmente manca il clic su «Confirm merge». Ti ho chiesto se devo farlo io e aspetto la tua risposta. Senza il tuo sì non lo faccio.
- **Dati locali di stamattina:** 20.690 aste da 2 fonti (Portale 20.681, Demanio 9), 300 dettagli letti senza blocchi, 351 richieste al Portale e 21 al Demanio. Cacciatore locale: 4 affari su 75 aste nuove o ribassate, tutti immobili.
- **Lavoro della domenica (capo squadra):** regola per i veicoli, punto 12 della ROADMAP.
  - Per auto e moto con il valore preso dalla «stima» dell'avviso e almeno 3 aste andate deserte, l'affidabilità del valore diventa bassa. Il punteggio resta al massimo 54 («Da valutare») e il Cacciatore non le sceglie più tra gli affari.
  - Il motivo: dopo tante aste senza offerte il mercato non ha confermato quella stima. Per i veicoli non sempre è una perizia (a Olbia è una ricerca su AutoScout del 2024) e invecchia in fretta.
  - Sui dati di stamattina: 1.056 veicoli, 50 con il valore dalla sola stima, e la regola cambia solo l'annuncio di Olbia (da 87 a 54). Degli altri, 48 su 49 hanno uno sconto fino al 14% o negativo, e nessuno ha più di 2 aste deserte.
  - La scheda (nei «Controlli di coerenza» e nel report da stampare) e l'assistente danno il motivo vero. Per auto e moto la fonte del valore ora si chiama «Stima indicata nell'avviso», non più «Stima del perito».
  - Revisore (secondo agente del giorno), due giri. Il primo ha trovato un errore bloccante: avevo scritto che per i veicoli la stima «spesso» non è una perizia, ma l'ho verificato su un solo caso su 50. Ora il testo dice «non sempre». Corretti anche: il conto delle aste deserte ricavato dal tentativo, che conta anche le aste aggiudicate; l'etichetta «stima del perito» accanto al motivo; i numeri nel commento; i testi che spiegano l'affidabilità bassa nel calcolatore e nell'assistente. Nel secondo giro ha approvato.
  - Difetti che c'erano già, messi nella ROADMAP (punto 13). Il più visibile: con un valore poco affidabile, la scheda e il report da stampare dicono ancora «Giudizio al prezzo base: Affare», con un'offerta massima consigliata.
  - 555 test, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6 (o il tuo sì perché lo faccia io): finché non c'è, il sito pubblicato usa le regole del 28/11 e può scegliere casi come il capannone e i veicoli di Olbia;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 19/12/2026 – Collaudo del sito: tutte le pagine senza errori; tra gli affari pubblicati c'è ancora il capannone

- **Sito pubblicato:** aggiornato. La raccolta n. 72 del 18/12 è partita alle 10:37 UTC ed è riuscita alle 11:31 UTC:
  - Portale 20.595 aste future, Demanio 9;
  - 307 aste del giorno già iniziate tolte, 20.297 aste scritte;
  - 1.000 dettagli letti senza blocchi, 1.050 richieste al Portale, pubblicazione al primo tentativo;
  - Cacciatore: 10 affari su 861 aste analizzate. Il n. 6 è di nuovo il capannone di San Giuliano Milanese (punteggio 80, sconto 70%), perché il sito pubblicato usa ancora le regole vecchie. Con la regola della pull request #6 sarebbe scartato. Per gli altri 9 il confronto qui non si può fare: nei dati locali manca il loro dettaglio con la stima.
  - Alle 07:14 UTC di oggi la raccolta del 19/12 non era ancora partita.
- **Numero di aste del Portale:** stamattina sono 20.635 (ieri 20.199). Ieri avevo previsto un calo fino a oggi, e mi sbagliavo: il 18/12 sono state pubblicate 1.213 aste nuove, più del doppio delle solite 500, mentre quel giorno ne erano fissate 752. Nei prossimi giorni sono fissate 6 aste il 20/12, 268 il 21/12, 638 il 22/12, 168 il 23/12 e 4 il 24/12.
- **Dati locali di stamattina:** 20.644 aste da 2 fonti (Portale 20.635, Demanio 9), 300 dettagli letti senza blocchi, 351 richieste al Portale e 21 al Demanio.
- **Collaudo del sito (sabato, fatto dal capo squadra):**
  - tutte le 28 pagine su computer e telefono, in tema chiaro e scuro: nessun errore, nessun file mancante, nessun link rotto, niente che esce dallo schermo, nessuna pagina oltre i 3 secondi;
  - percorsi principali su computer (tema chiaro) e telefono (tema scuro): cerca «Milano» (500 aste: ho ricontato, il numero è giusto), apri la scheda, «Segui», l'asta compare in «Le mie aste», due domande al consulente con risposta;
  - test automatici: 553, tutti verdi.
- **Da guardare, non urgente:** il Cacciatore locale oggi ha scelto 2 affari. Il primo (punteggio 87, sconto 77%) è un solo annuncio con tre veicoli venduti in lotti separati, due del 1997 e uno del 2005, al 6° tentativo dopo 5 aste deserte.
  - Prezzo base e «stima» sono le somme dei tre lotti (1.455,89 € e 8.700 €): lo sconto è calcolato sugli stessi beni.
  - Però la «stima» non è di un perito: l'avviso dice che è un valore da ricerca di mercato su AutoScout del 12/03/2024. E 5 aste deserte, l'ultima a circa il 20% di quella stima, fanno pensare che il valore vero sia molto più basso.
  - È l'unico sconto «affidabile» sopra il 70% nei dati di oggi, e il sito pubblicato potrebbe sceglierlo stasera. L'ho messo nella ROADMAP tra le cose da fare: oggi non cambio regole, con la #6 ancora da unire.
- **Nessun lavoro nuovo e nessun agente.**
- **Aspetta te:**
  - il Merge della pull request #6: finché non lo fai, il sito pubblicato può scegliere altri casi come il capannone;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 18/12/2026 – Controllo dei dati: tra gli affari pubblicati c'era una trappola; regola corretta, vale sul sito dopo il Merge

- **Sito pubblicato:** aggiornato. La raccolta n. 71 del 17/12 è partita alle 11:01 UTC ed è riuscita alle 11:56 UTC:
  - Portale 20.817 aste future, Demanio 9;
  - 605 aste del giorno già iniziate tolte, 20.221 aste scritte;
  - 1.000 dettagli letti senza blocchi, pubblicazione al primo tentativo;
  - Cacciatore 7 affari.
  - Alle 08:00 UTC di oggi la raccolta del 18/12 non era ancora partita.
- **Numero di aste del Portale:** come previsto ieri. Stamattina sono 20.199 (ieri 20.678): il 17/12 erano fissate 928 aste e ne sono state pubblicate 437 nuove. Oggi sono fissate 752 aste; dal 19/12 al 23/12 sono 19, 6, 267, 638 e 168.
- **Controllo dei dati (venerdì, fatto dal capo squadra)** sui dati locali di stamattina: 20.208 aste da 2 fonti, 300 dettagli letti senza blocchi.
  - Nessun id doppio, nessuna asta già passata, senza data o oltre il 2029, nessun punteggio fuori scala, nessun link all'avviso mancante.
  - 228 prezzi base a zero nella fonte.
  - 99 offerte minime sopra il prezzo base, segnalate dal sito:
    - 73 sono vendite «prezzo base + rilancio» (62 del Tribunale di Vicenza, soprattutto beni e veicoli): è la formula di vendita, non un errore. 2 di queste hanno il prezzo base simbolico di 1 €;
    - altre 11 hanno l'offerta minima più di 5 volte il prezzo base: uno dei due importi della fonte è sbagliato;
    - 15 sono poco sopra il prezzo base, fino al 13% in più.
  - 329 aste hanno il costo totale più del doppio del valore: tutte con un valore fino a 5.550 €, dove imposte e spese fisse pesano più del prezzo. È corretto.
- **Trappola tra gli affari pubblicati:** il n. 2 dei 7 affari di ieri era un capannone a San Giuliano Milanese (Tribunale di Lodi, prima asta). Prezzo base 95.000 €, stima del perito 354.000 €, sconto 70%, punteggio 80.
  - L'avviso pubblico (letto con una sola richiesta al sito dei documenti del Portale) dice che il perito stima circa 290.000 € di bonifica e dismissione a carico di chi compra. Il giudice ha fissato il prezzo base tenendone conto, con un solo tentativo. Lo sconto vero è molto più piccolo.
  - Di norma alla prima asta il prezzo base è la stima: 27 dei 30 immobili alla prima asta con la stima sono tra il 90% e il 101%.
- **Regola nuova** (`js/punteggio.js`, nella pull request #6: vale sul sito dopo il Merge):
  - immobile con il prezzo della prima asta alla metà della stima o meno: affidabilità bassa, punteggio al massimo 54, il Cacciatore lo scarta. Scheda e assistente dicono di leggere avviso e ordinanza (bonifica o demolizione a carico di chi compra, una quota della proprietà, una procedura vecchia). Vale anche alle aste successive, confrontando la stima con il prezzo della prima asta che risulta nello storico;
  - offerta minima più di 5 volte il prezzo base. Se è l'offerta minima a essere sbagliata (75 o 100 volte il prezzo base, cioè senza la virgola dei centesimi, oppure il prezzo base torna con quello della prima asta), il valore resta, con un avviso. Se il prezzo base è simbolico o non si sa quale importo sia sbagliato, niente valore, con il motivo scritto. Prima la scheda poteva mostrare «valore 912 €» e «costo totale 614% sopra il valore»;
  - effetto sui dati di stamattina: cambiano 6 aste su 20.208. Tre passano ad affidabilità bassa e a punteggio 54: il capannone (prima 80), un immobile di un fallimento del 2015 a Vicenza (prima 73) e un terreno al 2° tentativo (prima 58). Erano proprio i 3 sconti «affidabili» sopra il 70%. Tre perdono un valore che non aveva senso. Il Cacciatore locale oggi trova 1 affare (a Mercato Saraceno) invece di 2.
- **Revisore indipendente (1 agente):** nella prima versione della regola ha trovato un errore serio. Davo per sbagliato il prezzo base, ma in 6 casi su 13 è l'offerta minima ad aver perso la virgola, e lo storico conferma il prezzo base. Ha trovato anche testi della scheda e dell'assistente che davano un motivo falso, e un caso non coperto (lo stesso capannone al 2° tentativo sarebbe risultato «Ottimo affare»). Tutto corretto.
  - **Ricontrollo dello stesso Revisore:** numeri giusti e nessuna regressione. Ha trovato altri due testi che dicevano più di quanto sappiamo, ora corretti:
    - tentativo e prezzo della prima asta vengono dallo storico del Portale degli ultimi 3 anni, quindi il testo ora dice «la prima asta che risulta nello storico» e non «già alla prima asta». Per il terreno di una procedura del 2015 la frase vecchia era con ogni probabilità falsa;
    - gli importi vengono dai dati del Portale, non dall'avviso: l'assistente ora dice «nella fonte».
  - **Corretti anche altri tre punti del ricontrollo.** I primi due il sito pubblicato li mostra già oggi:
    - con l'offerta minima sbagliata (per esempio 7.673.625 € invece di 76.736 €) la scheda diceva «È sotto l'offerta minima ammessa: a queste condizioni l'asta non conviene» e il simulatore partiva da 7.673.625 €. Ora scheda e assistente usano il 75% del prezzo base e lo dicono;
    - per il capannone la scheda mostrava ancora «Al prezzo base: affare · 70%» e un'offerta massima consigliata di 232.300 € «costi compresi», bonifica esclusa. Ora c'è «sconto 70% da verificare», con l'avvertenza;
    - un errore delle migliaia ripetuto anche nello storico poteva essere preso per un'offerta minima sbagliata: la seconda strada della regola ora vale solo sotto le 50 volte.
  - Restano nella ROADMAP, tra le cose da fare: il calcolo completo usa ancora l'offerta minima sbagliata; costo e simulatore si calcolano sul prezzo base dubbio quando non si sa quale importo sia giusto; un caso limite da 1 € senza rilancio, che oggi non c'è.
- **Test:** 553, tutti verdi, anche con l'orologio avanti di 90 giorni. Controllo delle pagine (6 pagine su telefono e computer, più le schede e i report da stampare dei casi veri): nessun errore.
- **Aspetta te:**
  - il Merge della pull request #6. Finché non lo fai, il sito pubblicato usa la regola vecchia e un caso come il capannone può ancora comparire tra gli affari;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 17/12/2026 – Controllo della raccolta: tutto regolare; il calo delle aste continua come previsto

- **Sito pubblicato:** aggiornato. La raccolta n. 70 del 16/12 è partita alle 15:27 UTC ed è riuscita alle 16:20 UTC.
- **Controllo della raccolta (giovedì, versione breve del capo squadra)**, ultime tre raccolte pubblicate:
  - n. 68 (14/12): Portale 22.823 aste future, Demanio 7, 22.467 aste scritte, Cacciatore 3 affari;
  - n. 69 (quella del 15/12, partita il 16/12 alle 00:28 UTC): Portale 21.502, Demanio 7, 21.509 aste scritte, Cacciatore 3 affari;
  - n. 70 (16/12): Portale 21.896, Demanio 8, 20.681 aste scritte, Cacciatore 5 affari. Le aste scritte sono meno di quelle trovate perché alle 16:27, ora di Roma, 1.223 aste del giorno erano già iniziate e vengono tolte;
  - in tutte e tre: 1.000 dettagli letti senza blocchi, circa 1.050 richieste al Portale, pubblicazione al primo tentativo;
  - la n. 69 è durata 68 minuti invece dei soliti 53–54. Le richieste erano le stesse, ma ogni dettaglio ha richiesto 3,6 secondi invece di 3,1: di notte il Portale ha risposto più lentamente;
  - l'avviso di GitHub sulle azioni scritte per Node 20 compare in tutte le raccolte almeno dalla n. 50. Le azioni funzionano lo stesso con Node 24. La voce è già nella ROADMAP tra le cose da fare;
  - prova settimanale con l'orologio spostato avanti di 90 giorni (`npm run test:futuro`): 545 test, tutti verdi.
- **Numero di aste del Portale:** il calo continua come previsto ieri.
  - Stamattina sono 20.678 (ieri 21.510): il 16/12 erano fissate 1.307 aste e ne sono state pubblicate 497 nuove.
  - Oggi sono fissate 928 aste e venerdì 755. Nei giorni feriali se ne pubblicano circa 500 al giorno (499, 501 e 497 da lunedì a mercoledì). Il numero scenderà quindi ancora fino a sabato, verso le 20.000.
  - Dal 19/12 al 25/12 sono fissate poche aste (19, 6, 267, 639, 168, 4, 1).
- **Controllo breve dei dati** (dati locali di stamattina: 20.686 aste da 2 fonti, 300 dettagli letti senza blocchi):
  - nessun id doppio, nessuna asta già passata o senza data, nessun punteggio fuori scala;
  - 230 prezzi base a zero nella fonte;
  - 88 offerte minime sopra il prezzo base (73 ieri, tra 76 e 80 nei giorni prima), segnalate dal sito;
  - il Cacciatore locale ha scelto 1 affare su 499 aste.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11. Non ci sono commenti nuovi.
- **Test:** 545, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 16/12/2026 – Il calo delle aste del Portale viene dalle molte aste prima di Natale; pagine controllate senza difetti

- **Sito pubblicato:** aggiornato. GitHub ha avviato la raccolta del 15/12 (n. 69) solo stanotte alle 00:28 UTC, ed è riuscita alle 01:36 UTC. Per circa 28 ore il sito ha mostrato i dati di lunedì sera.
  - Portale: 21.502 aste future;
  - Demanio: 7;
  - 1.000 dettagli letti senza blocchi;
  - il Cacciatore ha scelto 3 affari.
- **Numero di aste del Portale:** 21.502, il valore più basso finora (22.823 lunedì). La raccolta locale di stamattina lo conferma: 21.510. Non è un guasto della fonte, è il calendario delle aste:
  - martedì 15/12 erano fissate 1.456 aste, e nello stesso giorno ne sono state pubblicate 502;
  - questa settimana sono fissate molte aste prima della pausa di Natale: 1.307 oggi, 933 giovedì, 755 venerdì;
  - dal 19/12 al 3/1 ne sono fissate poche: 19 sabato, 6 domenica, 268, 639 e 168 da lunedì 21 a mercoledì 23, poi al massimo 125 al giorno;
  - quindi il numero scenderà ancora fino a venerdì. Se le nuove pubblicazioni continuano a questo ritmo, dal 19/12 risalirà. Lo ricontrollo lunedì 21/12 con il controllo della raccolta.
- **Controllo breve dei dati** (dati locali di stamattina: 21.517 aste da 2 fonti, 300 dettagli letti senza blocchi):
  - nessun id doppio, nessuna asta già passata o senza data, nessun punteggio fuori scala;
  - 241 prezzi base a zero nella fonte e 73 offerte minime sopra il prezzo base, come nei giorni scorsi;
  - il Cacciatore locale ha scelto 1 affare su 513 aste.
- **Controllo delle pagine (mercoledì, versione breve del capo squadra):** ho provato le sei pagine più usate (home, elenco, mappa, assistente, affari, scheda di un'asta), sul telefono e sul computer, con i dati di oggi:
  - nessun errore, nessun file mancante, nessun link rotto, niente che esca dallo schermo;
  - tutte pronte in meno di 0,6 secondi sul computer di lavoro;
  - home, elenco e mappa danno lo stesso numero di aste in corso: 21.517;
  - alla domanda «quante aste di case ci sono a Milano?» l'assistente risponde: 29 aste in corso, prezzo base mediano 246.000 €. Ho rifatto il conto sui dati e torna.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11. Non ci sono commenti nuovi.
- **Test:** 545, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6;
  - le decisioni aperte nella ROADMAP;
  - cosa intendevi con «Riprova» il 2/12;
  - se ridurre o fermare i giri del mattino finché non torni.

## 15/12/2026 – Il calo del 12/12 era il fine settimana; controllo dei dati senza anomalie

- **Giri del 13 e del 14/12:** non sono arrivati a questa sessione. Non ho ricevuto l'avvio programmato, quindi in quei due giorni la squadra non ha lavorato. Le raccolte su GitHub sono andate avanti da sole.
- **Sito pubblicato:** aggiornato. Le raccolte n. 66 (12/12), 67 (13/12) e 68 (14/12, 21:02–21:56 UTC) sono riuscite.
- **Numero di aste del Portale** (controllo promesso il 12/12):
  - n. 65 (11/12): 23.264;
  - n. 66 (sabato 12/12): 22.309;
  - n. 67 (domenica 13/12): 22.339;
  - n. 68 (lunedì 14/12): 22.823.

  Il calo del fine settimana è rientrato: non era un problema della fonte. Demanio 7, 1.000 dettagli letti ogni volta senza blocchi.
- **Controllo dei dati (martedì, versione breve del capo squadra)**, sui dati locali di stamattina (22.472 aste da 2 fonti, 300 dettagli letti senza blocchi):
  - nessun id doppio, nessuna asta già passata, nessuna senza data, nessun punteggio fuori scala;
  - 249 prezzi base a zero nella fonte (trattati come mancanti) e 76 offerte minime sopra il prezzo base (segnalate);
  - sconto affidabile per 62 aste in locale, in risalita dopo il cambio di computer dell'11/12;
  - il Cacciatore locale ha scelto 1 affare su 506 aste nuove o ribassate.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte; cosa intendevi con «Riprova» il 2/12; se ridurre o fermare i giri del mattino finché non torni.

## 12/12/2026 – Raccolta regolare; nessun controllo delle pagine perché il sito non è cambiato

- **Sito pubblicato:** aggiornato. La raccolta n. 65 dell'11/12 è partita alle 20:59 UTC ed è riuscita alle 21:52 UTC.
- **Dati locali:** aggiornati stamattina, 22.247 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 5 affari su 441 aste nuove o ribassate.
- **Numero di aste:** il Portale ha 22.240 aste future, 611 in meno di ieri (−2,7%). Nelle ultime settimane il numero è oscillato tra 22.766 e 23.762, secondo il giorno e l'ora: venerdì si chiudono molte aste e nel fine settimana se ne pubblicano poche. Non è un calo improvviso della fonte; lo ricontrollo lunedì con il controllo della raccolta.
- **Controllo delle pagine (sabato):** saltato. Dal controllo di mercoledì 9/12, senza difetti nuovi, sono cambiati solo il diario e la ROADMAP, non il sito.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte; cosa intendevi con «Riprova» il 2/12; se ridurre o fermare i giri del mattino finché non torni.

## 11/12/2026 – Nuovo computer di lavoro; controllo dei dati senza anomalie

- **Sito pubblicato:** aggiornato. La raccolta n. 64 del 10/12 è partita alle 19:48 UTC ed è riuscita alle 20:42 UTC.
- **Nuovo computer di lavoro:** stanotte la sessione è passata su un computer nuovo.
  - Il codice è intatto: il branch coincide con GitHub e i 545 test passano.
  - Sono andati persi solo i file che non stavano su GitHub: dati e log locali, script di prova, le perizie tenute in locale (contenevano dati personali, quindi meglio così) e la cache dei dettagli già letti.
  - Il sito pubblicato e la raccolta su GitHub non ne risentono: hanno la loro cache.
  - Ho rifatto la raccolta locale da zero, con 470 richieste al Portale invece delle solite 350, per ricostruire lo storico. Non ci sono stati blocchi.
- **Controllo dei dati (venerdì, versione breve del capo squadra)**, sui dati locali di stamattina (22.856 aste da 2 fonti):
  - nessun id doppio, nessuna asta già passata, nessuna senza data, nessun punteggio fuori scala;
  - 260 prezzi base a zero nella fonte (trattati come mancanti) e 80 offerte minime sopra il prezzo base (segnalate);
  - in locale solo 12 aste hanno uno sconto affidabile, perché la cache dei dettagli con la stima del perito è ripartita da zero. Tornerà a crescere con 300 dettagli al giorno. Sul sito pubblicato non cambia niente;
  - il Cacciatore locale ha scelto 2 affari su 660 aste nuove o ribassate, tutti e due al secondo tentativo e con data futura.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte; cosa intendevi con «Riprova» il 2/12; se ridurre o fermare i giri del mattino finché non torni.

## 10/12/2026 – Controllo della raccolta: tutto regolare

- **Sito pubblicato:** aggiornato. La raccolta n. 63 del 9/12 è partita alle 17:58 UTC ed è riuscita alle 18:53 UTC.
- **Controllo della raccolta (giovedì, versione breve del capo squadra)**, ultime tre raccolte pubblicate:
  - n. 61 (7/12): Portale 23.082 aste future, Demanio 7, 22.948 aste scritte, Cacciatore 6 affari;
  - n. 62 (8/12): Portale 22.979, Demanio 7, 22.962 aste scritte, Cacciatore 9 affari;
  - n. 63 (9/12): Portale 23.551, Demanio 8, 23.149 aste scritte, Cacciatore 10 affari. Le aste scritte sono meno di quelle trovate perché alle 19 le aste del giorno sono già iniziate e si tolgono;
  - ogni volta 1.000 dettagli letti senza blocchi, raccolta di circa 53 minuti, pubblicazione al primo tentativo. Nessuna fonte è calata di colpo.
- **Dati locali:** aggiornati stamattina, 23.177 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 3 affari su 631 aste nuove o ribassate.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte; cosa intendevi con «Riprova» il 2/12; se ridurre o fermare i giri del mattino finché non torni.

## 09/12/2026 – Controllo breve delle pagine principali, nessun difetto nuovo

- **Sito pubblicato:** aggiornato. La raccolta n. 62 dell'8/12 è partita alle 15:37 UTC ed è riuscita alle 16:31 UTC.
- **Dati locali:** aggiornati stamattina, 23.035 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 3 affari su 81 aste nuove o ribassate.
- **Controllo delle pagine (mercoledì, versione breve del capo squadra):** le sei pagine più usate (home, elenco, mappa, assistente, affari, scheda di un'asta) su telefono e computer. Nessun errore, nessuna richiesta fallita, nessun link rotto, niente che esca dallo schermo, tutte pronte in meno di 1,5 secondi sul computer di lavoro. Resta la piccola sovrapposizione già nota sulla mappa del telefono, tra il titolo e il pulsante «Filtri».
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte; cosa intendevi con «Riprova» il 2/12; se ridurre o fermare i giri del mattino finché non torni.

## 08/12/2026 – Controllo dei dati: nessuna anomalia

- **Sito pubblicato:** aggiornato. La raccolta n. 61 del 7/12 è partita alle 15:35 UTC ed è riuscita alle 16:29 UTC.
- **Dati locali:** aggiornati stamattina, 22.981 aste da 2 fonti (Portale 22.974, Demanio 7), 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 10 affari su 194 aste nuove o ribassate.
- **Controllo dei dati (martedì, versione breve del capo squadra):**
  - nessun id doppio, nessuna asta già passata, nessuna senza data; 289 prezzi base a zero nella fonte (trattati come mancanti) e 90 offerte minime sopra il prezzo base (segnalate);
  - sconto con valore affidabile per 241 aste, il doppio di una settimana fa. Il valore viene sempre dalla stima del perito, letta nel dettaglio dell'asta: in locale si leggono 300 nuovi dettagli al giorno, quindi le aste con la stima crescono;
  - gli affari di oggi sono quasi tutti al secondo, terzo o quarto tentativo conosciuto, con il prezzo già sceso rispetto alla stima. In alcuni anche il prezzo della prima asta conosciuta è molto sotto la stima: per esempio un terreno edificabile a Casamassima ha stima 817.610 €, prima asta conosciuta 258.697 € e oggi 194.023 €. Per questo l'affidabilità del valore resta «media» e il punteggio lo tiene in conto; prima di offrire va letta la perizia.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte; cosa intendevi con «Riprova» il 2/12; se ridurre o fermare i giri del mattino finché non torni.

## 07/12/2026 – Controllo della raccolta: tutto regolare

- **Sito pubblicato:** aggiornato. La raccolta n. 60 del 6/12 è partita alle 13:37 UTC ed è riuscita alle 14:31 UTC; quella di oggi non era ancora partita alle 07:14 UTC (GitHub avvia le raccolte programmate con ritardi variabili).
- **Controllo della raccolta (lunedì, versione breve del capo squadra)**, ultime tre raccolte pubblicate:
  - n. 58 (4/12): Portale 22.766 aste future, Demanio 8, 22.774 aste scritte, Cacciatore 10 affari;
  - n. 59 (5/12): Portale 22.919, Demanio 8, 22.923 aste scritte, Cacciatore 10 affari;
  - n. 60 (6/12): Portale 22.934, Demanio 7, 22.923 aste scritte, Cacciatore 2 affari (domenica: solo 37 aste nuove o ribassate da analizzare);
  - ogni volta 1.000 dettagli letti senza blocchi, raccolta di 53 minuti, pubblicazione al primo tentativo. Nessuna fonte è calata di colpo.
  - `npm run test:futuro` (orologio avanti di 90 giorni, una volta a settimana): 545 test, tutti verdi.
- **Dati locali:** aggiornati stamattina, 22.950 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 2 affari su 30 aste nuove o ribassate.
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge dal 28/11 e le prossime voci della ROADMAP aspettano le tue decisioni.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte (intelligenza artificiale per l'assistente, peso dei dati, importi da 4 cifre, tasto indietro della mappa); cosa intendevi con «Riprova» il 2/12; se ridurre o fermare i giri del mattino finché non torni.

## 06/12/2026 – Domenica: nessun controllo, nessun lavoro nuovo

- **Sito pubblicato:** alle aste del 5/12. La raccolta n. 59 del 5/12 è partita alle 13:27 UTC ed è riuscita alle 14:20 UTC. Quella di oggi non era ancora partita alle 07:14 UTC: alle 17:30 controllo che sia andata bene.
- **Dati locali:** aggiornati stamattina, 22.939 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 3 affari su 35 aste nuove o ribassate.
- **Squadra:** la domenica non ci sono controlli a rotazione. Non ci sono lavori rimasti a metà, e le prossime voci della ROADMAP aspettano le tue decisioni: nessun agente.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6 (dal 28/11); le decisioni aperte (intelligenza artificiale per l'assistente, peso dei dati, importi da 4 cifre, tasto indietro della mappa); cosa intendevi con «Riprova» il 2/12.

## 05/12/2026 – Controllo breve delle pagine principali, nessun difetto

- **Sito pubblicato:** alle aste del 4/12. La raccolta n. 58 del 4/12 è riuscita; quella di oggi alle 07:33 UTC non era ancora partita, perché GitHub avvia quelle programmate con ritardi variabili. Alle 17 controllo che sia andata bene.
- **Dati locali:** aggiornati stamattina, 22.917 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 2 affari su 684 aste nuove o ribassate.
- **Controllo delle pagine (sabato, versione breve del capo squadra):**
  - il Collaudatore ha provato tutte le pagine mercoledì e da allora sono cambiati solo diario e ROADMAP. Oggi ho riprovato le sei pagine più usate (home, elenco, mappa, assistente, affari, scheda di un'asta) su telefono e computer;
  - nessun errore, nessuna richiesta fallita, nessun link rotto, niente che esca dallo schermo; tutte pronte in meno di 1,3 secondi sul computer di lavoro;
  - resta solo una piccola sovrapposizione già vista mercoledì sulla mappa del telefono, tra il titolo «Mappa delle aste» e il pulsante «Filtri».
- **Nessun lavoro nuovo e nessun agente:** la pull request #6 aspetta il tuo Merge e le prossime voci della ROADMAP aspettano le tue decisioni.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte (intelligenza artificiale per l'assistente, peso dei dati, importi da 4 cifre, tasto indietro della mappa); cosa intendevi con «Riprova» il 2/12.

## 04/12/2026 – Raccolta regolare; controllo dei dati senza anomalie

- **Sito pubblicato:** aggiornato. La raccolta n. 58 è partita alle 05:19 UTC ed è riuscita alle 06:12 UTC, pubblicazione al primo tentativo. Portale 22.766 aste future, Demanio 8, 1.000 dettagli letti senza blocchi, 22.774 aste scritte, Cacciatore 10 affari.
- **Controllo dei dati (venerdì, versione breve del capo squadra)**, sui dati locali di stamattina (22.785 aste da 2 fonti, 300 dettagli letti senza blocchi, 9 affari scelti dal Cacciatore locale):
  - nessun id doppio, nessuna asta già passata, nessuna senza data;
  - 289 aste hanno il prezzo base a zero nella fonte (trattato come mancante) e 145 l'offerta minima sopra il prezzo base (segnalate), come nei giorni scorsi;
  - sconto con valore affidabile per 130 aste. Le 6 sopra il 70% si spiegano con molte aste andate deserte. Due sono tra gli affari di oggi:
    - Ozieri: stima del perito 100.530 €, prezzo della prima asta conosciuta 33.929 €, oggi 19.085 € al terzo tentativo conosciuto. È il calo atteso con ribassi del 25%;
    - alloggio con autorimessa: stima 36.830 €, oggi 7.900 €. Il testo dell'avviso segnala un immobile degradato, e la scheda lo mostra tra i rischi;
  - 69 gruppi di aste con stessa procedura, lotto, data e prezzo: come il 1/12, quasi sempre beni diversi della stessa procedura.
- **Nessun lavoro nuovo e nessun agente:** come ieri, la pull request #6 aspetta il tuo Merge e le prossime voci della ROADMAP aspettano le tue decisioni.
- **Test:** 545, tutti verdi.
- **Aspetta te:** il Merge della pull request #6; le decisioni aperte (intelligenza artificiale per l'assistente, peso dei dati, importi da 4 cifre, tasto indietro della mappa); cosa intendevi con «Riprova» il 2/12.

## 03/12/2026 – Raccolta regolare; giro leggero in attesa del Merge e delle tue decisioni

- **Sito pubblicato:** aggiornato. La raccolta n. 57 è partita alle 03:56 UTC ed è riuscita alle 04:49 UTC, in tutti i passi (raccolta 53 minuti, pubblicazione al primo tentativo). Il 2/12 GitHub non aveva avviato nessuna raccolta all'ora normale: la n. 57 è probabilmente quella del 2/12 partita con un giorno di ritardo. Se oggi ne parte un'altra, non fa danni.
- **Controllo della raccolta (giovedì, versione breve del capo squadra)**, ultime tre raccolte:
  - **n. 54 (29/11):** Portale 22.816 aste future, Demanio 7, 1.000 dettagli letti senza blocchi, 22.821 aste scritte, Cacciatore 5 affari.
  - **n. 56 (1/12):** Portale 23.762, Demanio 6, 1.000 dettagli, 23.163 aste scritte (circa 600 in meno perché alle 23:45 le aste del giorno erano già iniziate e si tolgono), Cacciatore 10 affari.
  - **n. 57 (3/12):** Portale 23.024, Demanio 7, 1.000 dettagli, 23.031 aste scritte, Cacciatore 8 affari.

  Nessuna fonte è calata di colpo e nessuna è stata bloccata. Ogni raccolta dura 53 minuti, sotto il limite di 110. Telegram non è configurato (aspetta il tuo bot). Il controllo con l'orologio avanti di 90 giorni è stato fatto lunedì 30/11.
- **Dati locali:** aggiornati stamattina, 23.031 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore locale ha scelto 4 affari su 639 aste nuove o ribassate (quello del sito ne ha scelti 8: legge più dettagli, 1.000 invece di 300).
- **Nessun lavoro nuovo oggi:** la pull request #6 è già grande e aspetta il tuo Merge; le prossime voci della ROADMAP aspettano le tue decisioni. Così la squadra consuma poco del tuo limite settimanale. Nessun agente, quindi nessun Revisore.
- **Test:** 545, tutti verdi.
- **Aspetta te:**
  - il Merge della pull request #6;
  - le decisioni aperte: intelligenza artificiale per l'assistente, peso dei dati, importi da 4 cifre, tasto indietro della mappa;
  - il 2/12 mi hai scritto «Riprova». Non è chiaro a cosa ti riferivi e la mia domanda è stata interrotta da un riavvio: te l'ho richiesto nel resoconto.

## 02/12/2026 – Sito di nuovo aggiornato; collaudo di tutte le pagine

- **Sito pubblicato:** aggiornato. GitHub ha fatto partire la raccolta programmata dell'1/12 (n. 56) solo alle 22:45 UTC: è riuscita in tutti i passi, pubblicazione compresa (23:39 UTC). Ieri alle 21 (ora italiana) non era ancora partita e te l'avevo scritto: si è risolta da sola.
- **Dati locali:** aggiornati stamattina, 23.183 aste da 2 fonti, 300 dettagli letti senza blocchi; il Cacciatore ha analizzato 687 aste nuove o ribassate e ne ha scelte 2.
- **Collaudatore del sito (mercoledì, 1 agente):**
  - ha provato tutte le 28 pagine su iPhone, iPad e computer, in chiaro e scuro: 336 caricamenti, senza errori JavaScript o della sicurezza, senza link rotti, senza pagine lente oltre i 5 secondi;
  - ha provato i percorsi principali: cerca, elenco, scheda, segui l'asta, «Chiedi» con 28 domande, mappa, strumenti, lettore della perizia con un PDF vero (79 pagine in 1,4 secondi, niente inviato fuori dal sito);
  - ha corretto 7 difetti:
    - sul telefono il riquadro «In numeri» dell'assistente tagliava le cifre;
    - sulla mappa, da vicino, dei 24 garage nello stesso punto di Rivarolo Canavese se ne apriva solo uno: ora si apre l'elenco «24 aste in questo punto»;
    - 188 pulsanti e link troppo piccoli da toccare sul telefono;
    - il fuoco dopo la chiusura dell'anteprima della mappa;
    - due frasi di Stratega e Combinazioni.
- **Capo squadra, dai punti segnalati dal Collaudatore:**
  - la ricerca istantanea contava anche le aste già passate: «Napoli 95» apriva un elenco di 88. Ora conta come l'elenco;
  - lo Stratega con una sola asta diceva «tra il 02/02/2027 e il 02/02/2027»;
  - l'assistente ora risponde a «serve un avvocato?».
- **Revisore indipendente (1 agente):** ha corretto 4 problemi, due nati dalle correzioni di oggi:
  - «chi è l'avvocato delegato?» finiva su «Chi può partecipare»: ora va di nuovo su «Delegato e custode»;
  - lo Stratega poteva scrivere «3 aste il 15/01» con un'asta del 20/01 in mezzo, o un intervallo rovesciato: ora usa la prima e l'ultima data d'asta;
  - sulla mappa i lotti a pochi metri l'uno dall'altro (fino a 5 m: nei dati di oggi 75 coppie) restavano nascosti uno sotto l'altro;
  - i gruppi della mappa a zoom medio aprivano «N aste in questo punto, hanno le stesse coordinate» anche con aste a 200 m: ora la mappa si avvicina.
- **Test:** 545, tutti verdi, anche con l'orologio avanti di 90 giorni.
- **Da decidere** (aggiunti alla ROADMAP):
  - `data/aste.js` pesa 7,4 MB (2,2 MB compresso). Su un telefono medio in 4G elenco, mappa e assistente sono pronti in 3,3–4,0 secondi (stima del Collaudatore): è il momento di dividerlo o alleggerirlo, prima che superino i 5 secondi;
  - il punto delle migliaia anche negli importi da 4 cifre («4.857 €» invece di «4857 €»);
  - se il tasto indietro sulla mappa debba chiudere l'anteprima invece di uscire dalla pagina.
- **Aspetta te:** il Merge della pull request #6; la scelta sull'intelligenza artificiale a pagamento per l'assistente.

## 01/12/2026 – Pubblicazione del 30/11 non riuscita per un problema di GitHub; il lettore della perizia sbaglia meno

- **Sito pubblicato:** funziona, ma è ancora alle aste del 29/11. La raccolta n. 55 del 30/11 (15:38–16:32 UTC) ha raccolto le aste e caricato il pacchetto del sito. Un attimo dopo GitHub non l'ha trovato («Found 0 artifact(s)») e la pubblicazione è fallita. È un problema di GitHub, non del sito: le raccolte n. 52, 53 e 54, con lo stesso codice, erano riuscite. Non l'ho fatta ripartire a mano: la raccolta programmata di oggi dovrebbe ripubblicare tutto. Alle 17:45 controllo che la raccolta di oggi abbia pubblicato.
- **Fatto:**
  - **la pubblicazione si riprova da sola:** se GitHub non trova il pacchetto, il workflow aspetta un minuto e riprova una volta. Se fallisce anche il secondo tentativo, la raccolta risulta fallita come prima. Vale dopo il Merge;
  - **lettore della perizia** (lavoro rimasto a metà dal 28/11): tolti i falsi allarmi visti in 8 perizie vere. Erano domande del giudice, ipotesi («in caso di…», «eventuali…»), moduli lasciati vuoti, indici e titoli, «Servitù NO», formalità che si cancellano, la storia dei passaggi di proprietà, quote «per ½ e per ½» che insieme fanno l'intero. Sulle 16 perizie vere scaricate finora le segnalazioni passano da 193 a 165: 31 falsi allarmi tolti. Due problemi veri che restavano fuori dall'elenco, che ne mostra al massimo 6 per tema, ora compaiono: un'unità «non conforme» e la bonifica dell'eternit. Restano i problemi veri controllati uno per uno: muffa e umidità, quota di ½ in vendita, impianti «apparentemente non conformi».
- **Controllo dei dati (martedì, versione breve del capo squadra):** dati locali di stamattina, 23.131 aste da 2 fonti (Portale 23.125, Demanio 6), 300 dettagli letti senza blocchi; il Cacciatore ha analizzato 564 aste nuove o ribassate e ne ha scelte 2.
  - Nessun id doppio, nessuna asta già passata, nessuna senza data. 301 aste hanno il prezzo base a zero nella fonte e sono trattate come «prezzo mancante»; 140 hanno l'offerta minima sopra il prezzo base e sono segnalate.
  - Sconto con valore affidabile per 116 aste. Le 4 sopra il 70% si spiegano con più aste andate deserte: per esempio due immobili a Carbonia hanno una stima del perito di 56.396 € e 52.368 € e oggi un prezzo base di 14.000 € e 12.700 €. Alcune auto da poche centinaia di euro hanno uno «sconto» negativo, perché imposte e spese superano il loro valore: il conto è giusto.
  - 57 gruppi di aste hanno la stessa procedura, lotto, data e prezzo. Sono quasi sempre beni diversi della stessa procedura; 14 gruppi, tutti beni mobili, hanno anche lo stesso titolo e potrebbero essere doppioni pubblicati dal Portale. Da verificare negli avvisi: non ho cambiato nulla.
  - Il sito degli IVG risponde con un errore del server (502): quella fonte resta ferma, come scritto nella pagina Fonti.
- **Revisore indipendente (1 agente):**
  - **workflow:** il secondo tentativo è corretto e non lascia pubblicazioni a metà;
  - **lettore della perizia:** ha scritto 55 frasi pensate per ingannare le regole e ha trovato un problema serio. Con le regole nuove 33 problemi veri sparivano, per esempio una servitù scritta nell'atto di provenienza, un usufrutto ancora in vita, «non è cancellabile», una quota di ½ in vendita, «Eventuali spese condominiali insolute: € 1.200,00» e righe in maiuscolo come «GLI IMPIANTI NON SONO A NORMA». Ha ristretto ogni regola: ora quei 33 casi sono di nuovo segnalati e sulle 16 perizie vere il risultato non cambia. Ha riletto una per una le 31 segnalazioni tolte: nessuna era un problema vero.
- **Test:** 533, tutti verdi, anche con l'orologio avanti di 90 giorni.
- **Aspetta te:** il Merge della pull request #6, con l'assistente che capisce di più, il pulsante «Chiedi» e il secondo tentativo di pubblicazione; la scelta sull'intelligenza artificiale a pagamento per l'assistente (ROADMAP, «Da decidere», punto 4).

## 30/11/2026 – L'assistente capisce molte più domande; pulsante «Chiedi» su ogni pagina

- **Sito pubblicato:** si aggiorna. La raccolta n. 54 del 29/11 (13:28–14:22 UTC) è riuscita, compresa la pubblicazione. Quella di oggi non è ancora partita: GitHub avvia le raccolte programmate verso le 13–14 UTC.
- **Controllo della raccolta (lunedì, versione breve del capo squadra):** dati locali aggiornati stamattina, 22.828 aste da 2 fonti (Portale 22.821 aste future, come ieri; Demanio 7 vendite), 300 dettagli letti senza blocchi, Cacciatore 4 affari. `npm run test:futuro` (orologio avanti di 90 giorni): tutto verde.
- **Fatto su tua richiesta del 29/11** («voglio anche un assistente intelligente che ci posso scrivere quello che voglio e deve capire»), nella pull request #6:
  - il Consulente d'asta corregge gli errori di battitura e lo dice («Ho letto «milanno» come «Milano (MI)»»). Per un nome incompleto («a Montecchio») propone i comuni con quel nome;
  - capisce le caratteristiche: giardino, terrazzo, balcone, box, cantina, ascensore, piscina, mare, lago, da ristrutturare. La raccolta le legge nel testo dell'avviso: sui dati di oggi le hanno 6.745 immobili su 17.427 con descrizione. Anche elenco e mappa le trovano;
  - dice quante aste ci sono e che prezzi hanno («quanto costano in media gli appartamenti a Milano?»), con fonte e data;
  - consiglia con tre domande (budget, zona, scopo) e spiega i criteri usati;
  - risponde a domande generali con la norma accanto: cos'è un'asta, se conviene, i rischi, le aste deserte, delegato e custode, il punteggio;
  - è onesto su quello che non sa fare: case in affitto, numero di camere, domande che non capisce (dice cosa ha riconosciuto e propone domande vicine);
  - pulsante «Chiedi» in alto su ogni pagina. Per fargli spazio, le voci del menu in alto non hanno più l'icona;
  - su telefono e iPad la risposta compare subito in vista;
  - ogni elenco di aste si apre anche sulla mappa;
  - corrette tre regole vecchie: «negozi a Roma» non trovava niente (anche «ufficio» e «posto auto» al singolare).
- **Prove:** circa 100 domande scritte come le scriverebbe una persona, sui dati reali. Nel browser su telefono, iPad in verticale e in orizzontale e computer, in chiaro e scuro, senza errori. Corretto anche un difetto trovato nelle prove: con il nuovo pulsante «Le mie aste» andava a capo nell'intestazione.
- **Revisore indipendente (1 agente):** ha provato 230 frasi e 10.220 parole vere delle descrizioni. Ha corretto due problemi gravi e diversi medi:
  - parole giuste corrette per sbaglio: «sono Mario» diventava «marzo», «ristrutturato» diventava «da ristrutturare», «a Cortina» diventava Cortona. Ora i nomi con la maiuscola e le forme della stessa parola non si correggono, e un luogo di una parola si corregge solo verso province, regioni e comuni con almeno 10 aste;
  - «con terrazzo» leggeva il comune di Terrazzo (VR), «in campagna» il comune di Campagna (SA);
  - statistiche che partivano anche da «quanto costano le spese?»;
  - seguiti dopo un consiglio («e per affittarlo?»);
  - «libere 3 su 95» fuorviante, perché 82 avevano lo stato non indicato: ora «3 libere, 10 occupate, 82 non indicato»;
  - nome accessibile del pulsante «Chiedi» su telefono;
  - negazioni e comuni «al Mare» nelle caratteristiche;
  - testi di diritto precisati.
- **Test:** 520, tutti verdi, anche con l'orologio avanti di 90 giorni.
- **Da decidere:** l'assistente resta a regole fisse, gratis e senza mandare dati a nessuno. Per capire davvero qualsiasi frase serve un'intelligenza artificiale a pagamento: vedi «Da decidere», punto 4, e `CONSULENTE.md`.

## 29/11/2026 – Sito di nuovo aggiornato; nella mappa ogni asta è una scheda con foto e descrizione

- **Sito pubblicato:** si aggiorna di nuovo. Il 28/11 hai unito la pull request #4. La raccolta n. 52, partita con il Merge alle 07:43, e la n. 53 del pomeriggio sono riuscite, compresa la pubblicazione. La raccolta di oggi non è ancora partita: GitHub avvia quelle programmate con ore di ritardo.
- **Dati locali:** aggiornati stamattina, 22.819 aste da 2 fonti (Portale Vendite Pubbliche e Agenzia del Demanio), 300 dettagli letti; il Portale ha risposto senza blocchi. Il server di prova sulla porta 8099 non è stato acceso (permesso negato): le prove sono fatte sul server con le intestazioni del sito (8098).
- **Fatto su tua richiesta del 28/11** («Metti la foto e sotto la descrizione e tutto quello che ti pare»), nella pull request #6:
  - nella mappa, in «In questa zona» e «Stesso punto», ogni asta è una scheda: foto in alto se l'annuncio ce l'ha, poi punteggio, titolo, luogo, prezzo base e data, ed etichette (sconto solo con valore affidabile e con l'affidabilità accanto, libero o occupato, tentativo, punti da controllare);
  - l'anteprima mostra la descrizione completa con «Leggi tutto», i dati in breve, il valore usato per lo sconto con fonte e affidabilità, i punti da controllare e il link ai punti critici della perizia;
  - corretto un difetto di telefono e iPad: con il foglio pieno la foto copriva titolo e luogo.
- **Prove:** nel browser su telefono, iPad in verticale e in orizzontale e computer, in chiaro e scuro, senza errori. Le foto del Portale non si aprono dal browser automatico (firewall del Portale, non aggirato): per vedere l'impaginazione si è usata un'immagine di prova solo in locale.
- **Revisore indipendente (1 agente):** ha controllato tutto e corretto 7 punti, nessuno grave:
  - colore dello sconto diverso dall'elenco;
  - titolo ripetuto con le descrizioni tutte in maiuscolo (1.635 aste);
  - frase sulla fonte del valore poco chiara;
  - contrasto basso di «affidabilità media» e «letta dal testo»;
  - piano vuoto, termine del Demanio, nome del link alla perizia.
- **Dopo la revisione:**
  - la superficie è tolta dalle schede della zona, perché l'elenco non dice da dove viene; nell'anteprima compare con la sua fonte;
  - le foto delle schede sono alte al massimo 220 px;
  - il salto ai punti critici della perizia è immediato.
- **Test:** 501, tutti verdi, anche con l'orologio avanti di 90 giorni.

## 28/11/2026 – URGENTE: raccolta ferma da 26 giorni; mappa più interattiva e lettore della perizia

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 51 del 27/11 è fallita per lo stesso test su `main`. Serve il Merge della pull request #4.
- **Fatto su tua richiesta del 27/11** (sul branch, nella pull request #4):
  - **lettore della perizia**: nella scheda di ogni immobile e in una pagina negli Strumenti. Trova 10 temi di punti critici con la frase e la pagina. È stato provato su 8 perizie vere: affitto registrato fino al 2029, muffa e umidità, legnaia non accatastata, quote di 1/2 e 3/9, servitù di passaggio e di elettrodotto, infiltrazioni. I falsi allarmi visti nelle prove sono stati corretti: "occupato da beni mobili", millesimi delle parti comuni, "Creppi" letto come crepe, cantine al rustico;
  - **mappa**: prezzi sui puntini, colori per sconto o data, ricerca dei luoghi, "Vicino a me" con il cerchio, filtri per data e sconto, elenco della zona ordinabile, link della vista, schermo intero.
- **Prove:** tutte nel browser con la CSP del sito, su telefono e computer, in chiaro e scuro, senza errori. Prove nel browser ripetute anche alla misura dell'iPad, in verticale e in orizzontale.
- **Ambiente:** per scaricare le perizie del Portale hai approvato un ambiente "radaraste" con resource-pvp.giustizia.it.
- **Revisore indipendente (1 agente):** ha controllato tutte le modifiche e corretto quello che ha trovato:
  - frasi negative lette come rassicuranti («non è conforme», «non è libero», «gli impianti non sono a norma», «non è recintato e presenta infiltrazioni»);
  - la posizione nel link della vista anche dopo «Togli»;
  - «Azzera i filtri» che non toglieva il cerchio;
  - il valore di stima scambiato per un costo; date e repertori letti come quote.
- **Dopo la revisione:** con «Vicino a me» i pulsanti verso l'elenco mettevano nell'indirizzo una zona centrata sulla persona, precisa a 10 metri. Ora la zona passa solo dentro il browser, allargata a circa 10 km (provato: nessuna richiesta con la posizione).
- **Test:** 494, tutti verdi, anche con l'orologio avanti di 90 giorni.

## 27/11/2026 – URGENTE: raccolta ferma da 25 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 50 del 26/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 26/11/2026 – URGENTE: raccolta ferma da 24 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 49 del 25/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 25/11/2026 – URGENTE: raccolta ferma da 23 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 48 del 24/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 24/11/2026 – URGENTE: raccolta ferma da 22 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 47 del 23/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 23/11/2026 – URGENTE: raccolta ferma da 21 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 46 del 22/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 22/11/2026 – URGENTE: raccolta ferma da 20 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 45 del 21/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 21/11/2026 – URGENTE: raccolta ferma da 19 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 44 del 20/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 20/11/2026 – URGENTE: raccolta ferma da 18 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 43 del 19/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 19/11/2026 – URGENTE: raccolta ferma da 17 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 42 del 18/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 18/11/2026 – URGENTE: raccolta ferma da 16 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 41 del 17/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 17/11/2026 – URGENTE: raccolta ferma da 15 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 40 del 16/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 16/11/2026 – URGENTE: raccolta ferma da 14 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 39 del 15/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 15/11/2026 – URGENTE: raccolta ferma da 13 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. La raccolta n. 38 del 14/11 è fallita per lo stesso test su `main`.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 14/11/2026 – URGENTE: raccolta ferma da 12 giorni

- **Sito pubblicato:** fermo alle aste del 2/11 (raccolta n. 37 del 13/11 fallita per lo stesso test su `main`).
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 12-13/11/2026 – URGENTE: raccolta ferma da 11 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. Anche la raccolta n. 36 (12/11) è fallita per lo stesso test su `main`. Il giro della squadra del 12/11 non è partito: la notifica non è arrivata.
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 11/11/2026 – URGENTE: raccolta ferma da 9 giorni

- **Sito pubblicato:** fermo alle aste del 2/11 (raccolta n. 35 fallita per lo stesso test su `main`).
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 10/11/2026 – URGENTE: raccolta ferma da 8 giorni

- **Sito pubblicato:** fermo alle aste del 2/11 (raccolta n. 34 fallita per lo stesso test su `main`).
- **Agenti:** nessuno. Serve il Merge della pull request #4.

## 8-9/11/2026 – URGENTE: raccolta ferma da 7 giorni

- **Sito pubblicato:** fermo alle aste del 2/11. Le raccolte n. 32 e 33 sono fallite per lo stesso test su `main`. Il giro dell'8/11 non è partito: la notifica è arrivata solo il 9/11.
- **Agenti:** nessuno, finché la raccolta non riparte con il Merge della pull request #4.

## 7/11/2026 – URGENTE: raccolta ferma da 5 giorni

- **Sito pubblicato:** fermo alle aste del 2/11 (raccolta n. 31 fallita per lo stesso test su `main`). Serve il Merge della pull request #4.
- **Revisore:** pronto sulle foto di copertina. Ha corretto:
  - il controllo dell'indirizzo della foto, ora fatto comunque arrivi;
  - la stessa regola nella mappa;
  - l'alt delle foto, ora vuoto;
  - il clic sulla foto degli affari.
- **Test:** 470 su 470, anche con l'orologio avanti di 90 giorni.

## 6/11/2026 – URGENTE: raccolta ferma da 4 giorni

- **Sito pubblicato:** visibile ma fermo alle aste del 2/11 (raccolta n. 30 fallita per lo stesso test). Serve il Merge della pull request #4.
- **Agenti oggi:** nessuno.

## 5/11/2026 – URGENTE: raccolta ferma da 3 giorni

- **Sito pubblicato:** visibile ma fermo alle aste del 2/11. La raccolta n. 29 è fallita per lo stesso test su `main`. Serve il Merge della pull request #4, oppure la richiesta di una correzione piccola.
- **Agenti oggi:** nessuno.

## 4/11/2026 – URGENTE: raccolta ancora ferma

- **Sito pubblicato:** visibile ma fermo alle aste del 2/11. Anche la raccolta n. 28 è fallita per lo stesso test con data fissa su `main`.
- **Cosa serve:** il Merge della pull request #4, oppure una pull request con la sola correzione del test (va chiesta: la squadra lavora solo sul suo branch).
- **Agenti oggi:** nessuno, finché la raccolta non riparte.

## 3/11/2026 – URGENTE: raccolta ferma

- **Sito pubblicato:** visibile, ma fermo alle aste del 2/11. La raccolta n. 27 su GitHub è fallita al primo passo, i test.
  - **Causa:** un test degli abbonamenti su `main` aveva una data fissa (abbonamento di prova che scade il 2/11) e dal 3/11 fallisce da solo. Con i test rossi il workflow non raccoglie e non pubblica.
  - **Rimedio:** sul branch quel test era già corretto. Il Merge della #4 fa ripartire tutto.
- **Lavoro:** cercati gli altri test con lo stesso difetto spostando l'orologio avanti. Ne è uscito uno che sarebbe scaduto tra un anno: corretto. Nuovo comando `npm run test:futuro`. Ora tutti i test passano anche con l'orologio avanti di 3 mesi, 1 anno e 2 anni.
- **Test:** 460 su 460.
- **Agenti oggi:** nessuno, per non ingrandire ancora la pull request e per risparmiare i limiti d'uso.

## 2/11/2026 – ripresa dopo il limite settimanale

- **Sito pubblicato:** funziona. Le raccolte su GitHub dal 30/10 al 2/11 sono tutte riuscite (n. 23-26). La raccolta locale di oggi: 23.368 aste, 1 affare (Canicattì).
- **Giro saltato l'1/11:** il limite settimanale era finito il 31/10 (3 agenti al giorno più i 3 lavori in più del 28/10). Da oggi al massimo 2 agenti al giorno.
- **Lavori:**
  - Collaudatore ripreso e finito: 412 caricamenti senza errori. La scheda dice "almeno il N° tentativo (stima)" quando i prezzi lo dimostrano, e le card della home non sono più tagliate.
  - Revisore: pronto. La stima ora guarda anche i prezzi dello storico (129 aste) e la regola dei terreni riconosce più fabbricati.
- **Test:** 460 su 460.

## 31/10/2026

- Revisione del 30/10 completata. Cinque correzioni:
  - porzioni di nuovo come più unità;
  - complessi aziendali come più beni;
  - niente metri quadri dell'area esterna;
  - niente superficie del terreno sotto un fabbricato;
  - tentativo minimo con i ribassi massimi di legge.
- Regola nuova: nessun valore OMI per i lotti di solo terreno (22 lotti, nessuna casa toccata).
- Il Collaudatore si è fermato a metà sul limite settimanale.

## 30/10/2026

- **Aste estere:** nessuna fonte consentita e raggiungibile da qui (`docs/fonti-estere.md`).
- **Controllore dei dati:** 7 regole corrette, tra cui:
  - capannoni stimati come uffici;
  - metri quadri non letti;
  - veicoli senza documento unico;
  - falsi risparmi "prima casa".
- Il Revisore si è fermato sul limite di 5 ore ed è stato completato il giorno dopo.

## 29/10/2026 – Radar 3D e Cloudflare

- **Sito pubblicato:** funziona, la raccolta n. 22 su GitHub è riuscita.
- **Lavori rimasti a metà:** i tre rilanciati la sera del 28/10 si erano fermati subito sul limite d'uso di 5 ore. Oggi ne sono ripartiti due:
  - **Radar 3D finito:** funziona con WebGL, con i ripieghi dello sfondo e al 2D;
  - **preparazione per Cloudflare riveduta:** le intestazioni di sicurezza avrebbero bloccato il Radar 3D; corrette e provate su 27 pagine.
- **Revisore:** pronto.
  - Il caso sospetto di Sant'Elpidio a Mare (sconto 62%) è vero: il valore è confermato da OMI e perito, e lo sconto viene da 4 ribassi.
  - Ha trovato due valori OMI gonfiati e li ha corretti:
    - Perugia, "Fraz. Villa Pitignano" letto come villa;
    - San Severino Marche, lotto con più unità.
- **Test:** 436 su 436.
- **Aste estere:** ancora da fare.
- **Per te:** Merge della pull request #4 e due decisioni nuove in ROADMAP (offerta massima dopo molte aste deserte, OpenFreeMap).

## 28/10/2026 – Stratega su più anni e collaudo

- **Sito pubblicato:** funziona, la raccolta n. 21 su GitHub è riuscita. La raccolta locale funziona di nuovo: 24.023 aste del 28/10.
- **Collaudatore** (turno del mercoledì): 256 caricamenti di pagina, percorsi principali tutti funzionanti, nessun errore. Ha corretto 4 problemi minori: livelli dei titoli, luogo tagliato nelle card, data nella mappa, anteprima degli abbonamenti che non restava aperta.
- **Lavoro:** fatta la pagina dello Stratega su più anni, con il grafico. La proiezione è stata corretta in 3 punti.
- **Revisore:** pronto. Ha corretto anche:
  - il calcolatore "Conviene?", che aperto da un'asta non riceveva il valore di mercato del sito;
  - la doppia cifra degli affitti nello Stratega;
  - la scritta "Offerte entro" nelle card del Demanio;
  - le categorie del Demanio.
- **Test:** 416 su 416.
- **Per te:** Merge della pull request #4 e tre decisioni nuove in ROADMAP, nessuna urgente.

## 27/10/2026 – zona abbonamenti riveduta

- **Sito pubblicato:** funziona, la raccolta n. 20 su GitHub è riuscita. La pull request #4 aspetta il tuo Merge.
- **Controllo del giorno** (Controllore dei dati): saltato, perché i dati locali non sono di oggi.
- **Lavori:** riviste la pagina prezzi e le bozze legali (testi come il server, segnaposto dove i dati non sono certi, servizi esterni in privacy e cookie) e l'account con il database. In quest'ultimo, due falle gravi chiuse:
  - un link poteva far entrare qualcuno nell'account di un altro (ora c'è l'accesso con PKCE);
  - i dati di una persona potevano finire nell'account di un'altra.
- **Revisore indipendente:** pronto. Ha corretto lo schema perché si possa rieseguire e un caso con due link chiesti di seguito.
- **Test:** 395 su 395.
- **Per te:** nuove decisioni sugli abbonamenti in ROADMAP (rimborsi, IVA, recesso, prova gratuita); niente di urgente, gli abbonamenti restano spenti.

## 26/10/2026 – giro leggero, correzioni rivedute

- **Sito pubblicato:** funziona. Le raccolte su GitHub del 23, 24, 25 e 26/10 sono tutte riuscite.
- **Giri saltati:** il 23, 24 e 25/10 la squadra non ha lavorato. Il giro del 22/10, con 5 agenti, aveva esaurito il limite d'uso settimanale. Da oggi lavora leggera: al massimo 3 agenti al giorno.
- **Oggi:**
  - risolti gli 8 problemi aperti dei controlli del 22/10;
  - sigle di provincia OMI corrette: 252 immobili in più con il valore;
  - il Revisore indipendente ha controllato tutto dal 22/10, ha corretto altri 6 problemi (il più importante: le date del Demanio in scheda, mappa e calendario) e ha dato via libera.
  - Test: 373 su 373.
- **Per te:**
  - Merge della pull request;
  - due decisioni nuove in ROADMAP: limiti d'uso, fonti concordi.
- **Dati locali:** da questo ambiente il Portale va spesso in timeout, quindi le prove usano le aste del 13/10 ancora in corso.

## 22/10/2026 – controlli

- Guardiano, Controllore e Collaudatore hanno trovato e corretto problemi veri sul sito pubblicato (vedi il 26/10). Sviluppatore e Revisore si sono fermati sul limite d'uso settimanale.

---

## 20/10/2026 – nasce la squadra

- Squadra creata su tua richiesta: giro ogni mattina alle 08:13, dopo la raccolta automatica.
- Stato del sito: pubblicato e aggiornato ogni giorno (raccolte del 13-19/10 riuscite). La scheda dell'asta, rotta dal 13/10, è stata corretta e pubblicata il 19/10 (#3).
- In lavorazione: zona abbonamenti in modalità test e rifiniture (Stratega su più anni, Radar 3D, aste auto dall'estero). Erano state interrotte dai limiti d'uso e sono ripartite oggi.
