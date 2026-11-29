# WHITE CARRARA Luxury Tour — report di stato (fasi A–G)

Data: 29 novembre 2026. Branch: `claude/white-carrara-website-vaywdz`.
Fasi completate e verificate: **A** audit, **B** correzione vulnerabilità, **C** runtime agenti, **D** agenti
collegati a database e strumenti, **E** Control Room, **F** infrastruttura cloud (preparata, non pubblicata),
**G** test. Fasi **H** (staging), **I** (vostra approvazione) e **L** (produzione) sono ferme: servono i vostri
account e la vostra approvazione (punto 10). Nessun deploy, acquisto, attivazione a pagamento o modifica DNS
è stato fatto.

## 1. Stato complessivo

| Area | Stato | Verifica |
|---|---|---|
| Sito pubblico 16 lingue (RTL compreso), catalogo marmi, showroom, esperienze, tour, prenotazioni | funzionante | e2e pubblici desktop e mobile; build di produzione; test di carico |
| Area clienti, B2B, preventivi, documenti | funzionante | e2e flussi con database |
| Pannello con verifica in due passaggi e permessi per sezione | funzionante | e2e |
| Database: RLS su ogni tabella, registro modifiche concatenato e non alterabile, eventi di sicurezza | funzionante | `npm run test:db` (schema applicato due volte + 4 suite) |
| 25 agenti in 5 divisioni + AI CEO, coda, deleghe, memoria, approvazioni, soglie di autonomia, report giornaliero | funzionante con modello simulato | 67 test pytest su Postgres reale, ciclo completo fornitore → report CEO |
| Chiamate reali a Claude | **non verificate**: manca la chiave API | verificato solo fino all'autenticazione; prima prova reale: `python -m wc_agents smoke` |
| Control Room: stato 25 agenti, attività, approvazioni, clienti e lead, fornitori, prenotazioni, preventivi, campagne, spese/ricavi/margini, sicurezza, costi AI, report CEO, avvisi, sospensione immediata | funzionante | e2e `ai-company.spec.ts` (sospensione e ripresa comprese) |
| Pannello approvazioni centrale (operazione, agente, motivazione, importo, rischio, effetti, Approva/Rifiuta, storico) | funzionante | e2e + test database dei vincoli |
| CI/CD, backup cifrati con prova di ripristino, migrazioni registrate, rollback | CI **attiva e verde su GitHub** (6 job, end-to-end compresi); pubblicazione e backup notturno pronti ma senza account | la prima esecuzione ha trovato 3 problemi, corretti (punto 2); seconda esecuzione: tutto superato |
| Pubblicazione su staging/produzione | **non eseguita** | richiede gli account del punto 10 |

### Risultati dei test (29/11/2026, in locale e in CI)

| Suite | Risultato |
|---|---|
| Controllo dei tipi (`astro check`) | 0 errori |
| Test unitari (`npm run test:unit`) | 17/17 superati |
| Database (`npm run test:db`): RLS, AI, sicurezza, operazioni | superati |
| Servizio agenti (`pytest`): runtime, sicurezza, approvazioni, ciclo completo, carico della coda (150 incarichi, 2 worker, nessun doppione) | 67/67 superati |
| End-to-end Playwright con database (pubblico desktop e mobile, flussi cliente, prenotazione, MFA, pannello e Control Room, sicurezza) | 32 superati + 1 ripetuto (2 saltati: il pagamento Stripe di prova richiede una chiave sk_test, e il selettore lingua sul telefono sta nel menu). Un test della home in arabo è fallito una volta per un ricaricamento del server di sviluppo alla prima compilazione; rilanciato 3 volte: 3/3 superati |
| Migrazioni (`scripts/migrate.mjs`): prova, applicazione, idempotenza, blocco su file modificato | superato |
| Backup cifrato AES-256-GCM → ripristino su database temporaneo → verifica registro | superato; passphrase errata rifiutata |
| Controllo segreti | nessun segreto nei file versionati; chiavi finte piantate in una prova: rilevate |
| Carico (build di produzione locale, 50 utenti per 20 s) | 54.774 richieste, 2.738/s, 0 errori, p95 68 ms (misura locale, non della CDN) |
| Dipendenze | produzione: 0 critiche; 3 alte nell'adattatore Vercel usato solo in build (eccezione motivata, scade 28/02/2027); Python: pip-audit in CI |

## 2. Problemi di sicurezza trovati e risolti

Dettaglio in [`AUDIT.md`](AUDIT.md). Tutti corretti nelle fasi B–G:

| N. | Problema | Correzione |
|---|---|---|
| S1 | XSS memorizzato da Markdown e traduzioni modificabili | filtro HTML con elenco di tag ammessi (`src/lib/safe-html.ts`) |
| S2 | JSON-LD chiudibile con `</script>` | escape dedicato |
| S3 | `zod` vulnerabile | aggiornato |
| S4 | vulnerabilità negli adattatori di build | tracciate, controllo in CI con eccezioni a scadenza |
| S5 | `pytest` vulnerabile | aggiornato |
| S6 | registro modifiche alterabile da chi ha accesso al database | solo in aggiunta, catena SHA-256, `audit_verify()`, redazione GDPR controllata |
| S7 | agenti collegati come proprietario del database | ruolo `wc_agents_runtime` con accesso solo alle tabelle necessarie; niente profili clienti né credenziali |
| S8 | nessun registro di sicurezza | `security_events` (IP cifrato con hash, email mascherata), sezione nella Control Room |
| S9 | prompt injection | rilevamento, segnalazione, testi marcati come dati, memoria sospetta non salvata |
| S10 | nessun arresto immediato | sospensione di tutto il sistema e del singolo agente, controllata a ogni passo |
| S11 | API del pannello senza limiti | limiti di frequenza |
| S12 | TLS non obbligatorio verso il database | `sslmode=require` fuori dallo sviluppo |
| S13 | backup in chiaro, nessuna prova di ripristino | cifratura AES-256-GCM, prova di ripristino automatica notturna |
| S14 | nessuna CI | GitHub Actions: segreti, tipi, test, database, agenti, dipendenze, build, e2e |
| S15 | nessun endpoint di salute | `/api/health` (sito) e `/health` (agenti), 503 se il database non risponde |
| N1 (29/11) | nuovi avvisi XSS su `sanitize-html` (SVG/SMIL, textarea, noscript, meta refresh) | aggiornato a 2.18.2 + test di regressione |
| N2 (29/11) | la CI reale ha rilevato password finte nei file della CI, accesso di test rifiutato, ripristino incompatibile con pg_dump 17 | database di test senza password nei contenitori usa e getta; ripristino compatibile |

Protezioni attive: MFA obbligatoria per il pannello; ruoli e permessi per sezione e per agente; separazione
amministratori/staff/agenti/clienti (RLS); query parametrizzate (SQL injection); filtro HTML (XSS); controllo
dell'origine (CSRF); nessuna richiesta server verso indirizzi forniti dagli utenti (SSRF); limiti di frequenza;
TLS; segreti solo nei gestori; dati in UE; consenso e lista di esclusione per le email; diritto all'oblio
(`audit_redact`).

## 3. I 25 agenti e cosa sanno fare davvero

Elenco completo con strumenti, deleghe, budget e KPI: [`AI-COMPANY.md`, sezione 4](AI-COMPANY.md#4-i-25-agenti-in-5-divisioni-più-la-direzione).

| Divisione | Agenti | Cosa fanno in autonomia (verificato con modello simulato) |
|---|---|---|
| Direzione | 01 AI CEO | assegna e coordina incarichi, controlla scadenze e risultati, cruscotto aziendale, report giornaliero automatico, avvisi al proprietario |
| Procurement e fornitori | 10 Product Manager, 11 Supplier Manager, 12 Quality Control, 13 Pricing Manager, 17 Sample Kit Manager | cercano fornitori e partner turistici, registrano e analizzano offerte, aggiornano il catalogo servizi, calcolano prezzi entro le soglie |
| Marketing e pubblicità | 06 Marketing Director, 07 Content Creator, 08 SEO & Website, 09 Advertising | preparano contenuti e campagne con budget; l'attivazione oltre soglia richiede approvazione |
| Vendite e Luxury Concierge | 02 Chief Sales Officer, 03 Lead Generation, 04 Export Manager, 05 CRM & Follow-up, 16 Luxury Concierge | qualificano lead, gestiscono richieste, itinerari su misura, preventivi in bozza, follow-up entro i limiti (max 20 al giorno, 3 giorni tra due contatti) |
| Booking e Operations | 14 Logistics, 15 Order Manager, 21 Operations Manager, 22 Business Process Engineer | verificano disponibilità sui dati interni, preparano prenotazioni (conferma con impegno economico solo con approvazione), misurano i processi |
| Finance e Tecnologia | 18 CFO, 19 Business Intelligence, 20 Compliance & Risk, 23 Business Analyst, 24 Legal Counsel, 25 Tax & Accounting | margini, ricavi e costi, previsioni, analisi di redditività, sicurezza, bozze legali e fiscali da far rivedere a professionisti |

Non possono, per costruzione (nessuno strumento e vincoli nel database): pagare o trasferire denaro, firmare
contratti, accettare condizioni vincolanti, confermare prenotazioni con impegni economici, attivare campagne
oltre soglia, cambiare prezzi oltre i limiti, leggere credenziali o profili dei clienti, cancellare dati.
Tutto questo diventa una richiesta nel pannello Approvazioni.

## 4. Integrazioni mancanti

| Integrazione | Stato | Cosa serve |
|---|---|---|
| Claude (Anthropic) | codice pronto, **mai provato dal vivo** | `ANTHROPIC_API_KEY` |
| Email in uscita (Resend) | codice pronto, provato con cartella locale | account e dominio verificato |
| Disponibilità e prenotazioni presso partner esterni (hotel, guide, transfer, cave) | **non integrate**: gli agenti verificano sui dati interni e preparano la richiesta; la conferma al partner è manuale | API o accordi con i partner, da valutare uno per uno |
| Piattaforme pubblicitarie (Google Ads, Meta) | **non integrate**: le campagne si preparano e si approvano nel pannello, la pubblicazione è manuale | account pubblicitari e decisione su automatismi e budget |
| Pagamenti | Stripe Checkout per acconti già nel sito; nessun pagamento eseguito dagli agenti (per scelta) | account Stripe verificato |
| Firma elettronica dei contratti | non integrata | servizio di firma (facoltativo) |
| Posta in arrivo (lettura automatica delle email dei clienti) | non integrata: le richieste arrivano dai moduli del sito | casella dedicata e decisione sulla privacy |
| Software di contabilità / fatturazione elettronica | non integrato | gestionale del commercialista |
| Tracciamento errori (Sentry o simili) | non integrato; ci sono i log di Vercel e Fly.io | facoltativo |
| Archivio esterno dei backup (R2/S3) | supportato dal flusso, non configurato | bucket privato in UE |

## 5. Architettura di produzione

Vedi [`GO-LIVE.md`, sezione 1](GO-LIVE.md#1-architettura-di-produzione): Vercel (sito e pannello) · Supabase in
UE (database, autenticazione, archivio) · Fly.io a Francoforte (servizio agenti sempre acceso) · GitHub Actions
(CI, pubblicazione con approvazione, backup notturni cifrati) · Anthropic, Resend, Turnstile, Stripe.
Ambienti separati sviluppo / staging / produzione (sezione 2).

## 6. Costi dell'infrastruttura

Vedi [`GO-LIVE.md`, sezione 4](GO-LIVE.md#4-costi-dellinfrastruttura). In sintesi:
- **verificati** sui listini ufficiali il 29/11/2026: Vercel Pro 20 $/mese; Supabase Pro 25 $/mese (+10 $ per
  il progetto di staging); Fly.io 1 GB a Francoforte 7,73 $/mese; Resend gratuito fino a 3.000 email (Pro 20 $);
- **stime**: dominio 1–2 $/mese; Claude per 25 agenti 150–400 $/mese con uso regolare, con **tetti rigidi**
  di 25 $/giorno e 480 $/mese di budget complessivo degli agenti (modificabili dal pannello).
- Totale fisso circa 70–100 $/mese; con gli agenti circa 220–500 $/mese.

## 7. Dominio, hosting e configurazioni da fornire

Vedi [`GO-LIVE.md`, sezioni 3 e 5](GO-LIVE.md#3-account-e-configurazioni-che-servono-dal-proprietario): elenco
esatto di account, segreti e record DNS. Nessuna credenziale è stata inventata.

## 8. Procedura per pubblicare sito e Control Room

Vedi [`GO-LIVE.md`, sezione 6](GO-LIVE.md#6-pubblicare-il-sito-e-la-control-room): database e utenti dedicati,
variabili su Vercel, ambienti GitHub con approvazione, flusso «Pubblicazione» prima su staging poi su
produzione, primo accesso con MFA. Controlli dopo la pubblicazione: sezione 9.

## 9. Procedura per avviare e monitorare i 25 agenti

Vedi [`GO-LIVE.md`, sezioni 7 e 8](GO-LIVE.md#7-avviare-e-controllare-i-25-agenti): segreti su Fly.io,
pubblicazione, `check` e `smoke` (prima prova reale con Claude, max 0,50 $), Control Room, attività ricorrenti,
sospensione immediata, soglie di autonomia, monitoraggio uptime, sicurezza e costi.

## 10. Approvazioni e configurazioni ancora necessarie

- [ ] Scelta e acquisto del **dominio** (o conferma di uno esistente) e accesso al DNS
- [ ] Creazione degli account **Supabase** (2 progetti UE), **Vercel** Pro, **Fly.io**, **Anthropic** (con limite di spesa), **Resend**, **Turnstile**; Stripe se si incassano acconti
- [ ] **Ambienti GitHub** `staging`, `production` (con voi come revisori obbligatori), `backup`, e i relativi segreti
- [ ] **Frase di cifratura dei backup** generata da voi e conservata offline
- [ ] Approvazione dei **costi** mensili (punto 6) e dei **budget AI** (tetto giornaliero, budget per agente)
- [ ] Approvazione delle **soglie di autonomia** (margini 15–70 %, variazione prezzi 10 %, sconto 5 %, follow-up automatici sì, campagne e prenotazioni senza approvazione: 0 €)
- [ ] Fase **H**: avvio della pubblicazione su staging e vostra verifica (sito, area clienti, pannello, Control Room, primo incarico reale)
- [ ] Fase **I**: vostra approvazione finale
- [ ] Fase **L**: pubblicazione in produzione (approvata da voi su GitHub) e modifica DNS
- [ ] Revisione legale di privacy, cookie e condizioni, e dei documenti del reparto advisory, da parte di un avvocato e di un commercialista abilitati
- [ ] Accordi con i partner turistici (guide, transfer, cave, laboratori) prima di vendere i tour
