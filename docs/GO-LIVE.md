# WHITE CARRARA Luxury Tour — messa online e gestione in produzione

Guida operativa per pubblicare sito, pannello (Control Room) e servizio dei 25 agenti, tenerli accesi 24/7,
controllarli, aggiornarli e ripristinarli. Nessun passo di questa guida è stato eseguito su servizi a pagamento:
servono gli account del proprietario (sezione 3) e la sua approvazione (sezione 10).

## 1. Architettura di produzione

```
 Visitatori, clienti, staff                     Proprietario (MFA)
          │ HTTPS                                      │ HTTPS
          ▼                                            ▼
 ┌──────────────────────────── Vercel (UE) ────────────────────────────┐
 │ Sito Astro: pagine statiche in 16 lingue sulla CDN                   │
 │ Funzioni server: area clienti, moduli, API, pannello e Control Room  │
 └───────────────┬──────────────────────────────────────┬──────────────┘
                 │ TLS (sslmode=require)                 │ WebSocket firmato (HMAC, 10 min)
                 ▼                                        ▼
 ┌──────── Supabase (UE) ─────────┐        ┌──────── Fly.io, Francoforte ─────────┐
 │ PostgreSQL + RLS su ogni tabella│◄──TLS──│ Servizio agenti Python (sempre acceso)│
 │ Auth con MFA, Storage documenti │        │ coda, 25 agenti, approvazioni, report │
 │ registro modifiche concatenato  │        │ utente DB dedicato (wc_agents_runtime)│
 └──────────────┬─────────────────┘        └──────────────┬────────────────────────┘
                │ backup cifrati ogni notte                │ HTTPS
                ▼                                          ▼
     GitHub Actions (artefatti 30 gg)              API Claude (Anthropic)
     + copia esterna facoltativa (R2/S3 UE)        Resend (email approvate)
```

- **Sito e pannello**: un solo progetto Astro su Vercel. Le pagine pubbliche sono statiche (CDN), le parti
  personali e il pannello sono funzioni server con identità dell'utente sul database (RLS).
- **Database**: Supabase (Postgres, autenticazione con verifica in due passaggi, archivio documenti).
- **Servizio agenti**: container Python su Fly.io, una macchina sempre accesa in UE; legge la coda dal
  database e chiama Claude. Si collega con un utente che ha solo i permessi del ruolo `wc_agents_runtime`.
- **Segreti**: solo nei gestori dei segreti (Vercel → Environment Variables, Fly.io → secrets, GitHub →
  Environments). Nessuna chiave nel codice: lo controlla `npm run secrets:scan` a ogni push.

## 2. Ambienti

| | Sviluppo | Staging | Produzione |
|---|---|---|---|
| Sito | `npm run dev` | Vercel, pubblicazione "preview" su `staging.<dominio>` | Vercel "production" su `<dominio>` |
| Database | Postgres locale | progetto Supabase **separato** | progetto Supabase di produzione |
| Agenti | `python -m wc_agents serve` | app Fly.io `white-carrara-agents-staging` | app Fly.io `white-carrara-agents` |
| Email | cartella locale (`EMAIL_OUTBOX_DIR`) | Resend, solo indirizzi di prova | Resend, dominio verificato |
| Claude | facoltativo | chiave con limite di spesa basso | chiave di produzione |
| Pubblicazione | — | `Pubblicazione` → staging (nessuna approvazione) | `Pubblicazione` → production (**approvazione del proprietario**) |

Le pubblicazioni partono solo a mano da GitHub → Actions → **Pubblicazione** (`.github/workflows/deploy.yml`).
Ogni pubblicazione: controlli (segreti, tipi, test, dipendenze) → backup cifrato → migrazioni (prima in prova)
→ sito → agenti → verifica di `/api/health` e `/health`.

## 3. Account e configurazioni che servono dal proprietario

Nessuna credenziale è stata inventata o creata. Servono, intestati all'azienda:

| # | Servizio | Cosa creare | Cosa fornire (nei gestori dei segreti, non in chat) |
|---|---|---|---|
| 1 | **Dominio** (registrar a scelta) | il dominio, es. `whitecarrara.com` | accesso al pannello DNS |
| 2 | **GitHub** | Settings → Environments: `staging`, `production` (con *Required reviewers* = proprietario), `backup` | i segreti elencati sotto |
| 3 | **Supabase** | 2 progetti in regione UE (staging, produzione), piano Pro per produzione | `DATABASE_URL` (Session pooler, porta 5432), `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| 4 | **Vercel** | progetto collegato al repository, team Pro | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (GitHub); variabili d'ambiente del sito (Vercel) |
| 5 | **Fly.io** | 2 app (`white-carrara-agents-staging`, `white-carrara-agents`), carta per la fatturazione | `FLY_API_TOKEN` (GitHub, token limitato alle due app) |
| 6 | **Anthropic** | organizzazione con limite di spesa mensile | `ANTHROPIC_API_KEY` (Fly.io secrets) |
| 7 | **Resend** | dominio di invio verificato (record DNS) | `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` |
| 8 | **Cloudflare Turnstile** (anti-bot, gratuito) | un sito | `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` |
| 9 | **Stripe** (se si incassano acconti online) | account verificato | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| 10 | **Monitoraggio uptime** (Better Stack o UptimeRobot, piano gratuito) | 3 controlli (sezione 8) | email/telefono per gli avvisi |
| 11 | Facoltativo: **archivio backup esterno** (Cloudflare R2 o S3 in UE) | un bucket privato | `BACKUP_S3_ENDPOINT`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY` |
| 12 | **Frase di cifratura dei backup** | generata dal proprietario (almeno 20 caratteri), copia offline in luogo sicuro | `BACKUP_PASSPHRASE` (GitHub: `production`, `backup`) |

Segreti generati da voi (stringhe casuali lunghe, es. `openssl rand -hex 32`): `AGENTS_API_TOKEN`,
`AGENTS_WS_SECRET` (uguale su Vercel e Fly.io), `SECURITY_HASH_SALT`, password dell'utente database degli agenti.

## 4. Costi dell'infrastruttura

Prezzi in USD, IVA esclusa. **Verificato** = letto sui listini ufficiali il 29/11/2026; **stima** = dipende
dall'uso reale e va confermato dopo il primo mese.

| Voce | Piano | Costo mensile | Stato |
|---|---|---|---|
| Vercel | Pro, 1 membro (include 20 $ di consumo) | 20 $ | verificato ([vercel.com/pricing](https://vercel.com/pricing)) |
| Supabase produzione | Pro + istanza Micro (coperta dal credito di 10 $) | 25 $ | verificato ([supabase.com/pricing](https://supabase.com/pricing)) |
| Supabase staging | progetto aggiuntivo Micro nella stessa organizzazione | 10 $ | verificato (calcolo del billing FAQ di Supabase) |
| Fly.io agenti produzione | shared-cpu-1x, 1 GB, Francoforte, sempre accesa | 7,73 $ | verificato ([fly.io/docs/about/pricing](https://fly.io/docs/about/pricing)) |
| Fly.io agenti staging | stessa macchina (si può spegnere quando non serve) | fino a 7,73 $ | verificato (prezzo); uso: stima |
| Resend | Free (3.000 email/mese, 100/giorno) → Pro se serve (50.000) | 0 $ → 20 $ | verificato ([resend.com/pricing](https://resend.com/pricing)) |
| Turnstile, uptime monitor, GitHub Actions (repository privato: minuti inclusi nel piano) | gratuiti | 0 $ | verificato per Turnstile; minuti Actions: stima |
| Dominio | .com | circa 1–2 $ (12–20 $/anno) | stima (dipende dal registrar) |
| **Claude (25 agenti)** | a consumo, Opus 5.5: 4 $ / 20 $ per milione di token in ingresso/uscita | **stima 150–400 $** con uso regolare; **tetto rigido 25 $/giorno** (≈ 750 $/mese) e budget per agente (totale 480 $/mese) | prezzi: listino al momento dello sviluppo, da riconfermare; consumo: stima |
| **Totale fisso** | | **circa 70–100 $ al mese** | in parte verificato |
| **Totale con agenti** | | **circa 220–500 $ al mese** | stima |

Il tetto giornaliero e i budget per agente si cambiano dal pannello (Azienda AI). Con il budget esaurito
l'agente si ferma e lo segnala; nessuna spesa oltre i tetti.

## 5. Dominio e DNS (da fare solo con la vostra approvazione)

Nessuna modifica DNS è stata fatta. Quando approvate:

1. **Sito** — Vercel → Project → Settings → Domains: aggiungete `<dominio>` e `www.<dominio>`. Vercel mostra
   i record da creare (di norma un record A per il dominio principale e un CNAME per `www`): copiateli
   esattamente dal pannello di Vercel nel DNS del registrar. HTTPS si attiva da solo.
2. **Staging** — `staging.<dominio>` come dominio del progetto Vercel per le preview, con *Deployment
   Protection* (password) attiva perché non sia pubblico.
3. **Agenti** — `flyctl certs add agents.<dominio> --app white-carrara-agents` e il CNAME indicato da Fly.io
   (verso `white-carrara-agents.fly.dev`). Poi `AGENTS_PUBLIC_URL=https://agents.<dominio>` su Vercel.
4. **Email** — Resend → Domains → Add: create i record SPF, DKIM e (consigliato) DMARC indicati da Resend.
   Senza, le email finiscono nello spam.
5. Dopo la propagazione: `PUBLIC_SITE_URL=https://<dominio>` su Vercel e nuova pubblicazione (serve per
   canonical, hreflang, sitemap e link nelle email).

## 6. Pubblicare il sito e la Control Room

Ordine consigliato, prima su **staging**, poi su **produzione** dopo la vostra verifica.

1. **Database Supabase** (per ciascun progetto):
   - Authentication → Providers → Email: conferma obbligatoria; Authentication → MFA: TOTP attivo.
   - Migrazioni: dal vostro computer `DATABASE_URL=<stringa session pooler> npm run migrate -- --dry-run`,
     poi `npm run migrate` (oppure la prima pubblicazione dal flusso GitHub lo fa da sola).
   - Utente del servizio agenti (SQL Editor):
     `create role wc_agents login password '<casuale>' in role wc_agents_runtime;`
     la sua stringa di connessione diventa `AGENTS_DATABASE_URL` (con `sslmode=require`).
   - Utente per i backup in sola lettura (SQL Editor): `create role wc_backup login password '<casuale>';`
     `grant pg_read_all_data to wc_backup;` — se Supabase non permette il ruolo `pg_read_all_data`, usate
     la stringa di connessione standard nell'ambiente GitHub `backup` (solo lì).
2. **Vercel**: importate il repository; Framework Astro; variabili d'ambiente (Production e Preview separati):
   `PUBLIC_SITE_URL`, `DATABASE_URL`, `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS` (il vostro indirizzo), `ADMIN_NOTIFY_EMAIL`, `RESEND_API_KEY`,
   `EMAIL_FROM`, `EMAIL_REPLY_TO`, `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `SECURITY_HASH_SALT`,
   `AGENTS_PUBLIC_URL`, `AGENTS_WS_SECRET`, eventualmente `STRIPE_*`. Disattivate le pubblicazioni
   automatiche di Vercel da git (Settings → Git → Ignored Build Step: `exit 0`) così pubblica solo il flusso
   GitHub con i controlli.
3. **GitHub** → Settings → Environments: `staging` e `production` con i segreti `DATABASE_URL`,
   `BACKUP_PASSPHRASE`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `FLY_API_TOKEN` e le
   variabili `SITE_URL`, `AGENTS_URL`, `FLY_APP`. Su `production`: *Required reviewers* = voi.
4. **Pubblicazione**: Actions → Pubblicazione → Run workflow → `staging`, `tutto`. Controllate il sito di
   staging, l'area clienti e il pannello (sezione 9). Poi lo stesso con `production`: GitHub vi chiede di
   approvare prima di ogni passo di produzione.
5. **Primo accesso**: registratevi con l'indirizzo in `ADMIN_EMAILS`, confermate l'email, attivate la
   verifica in due passaggi: diventate amministratori. La Control Room è in `/admin/ai/`.

## 7. Avviare e controllare i 25 agenti

1. **Segreti su Fly.io** (una volta per app):
   `flyctl secrets set --app white-carrara-agents AGENTS_DATABASE_URL=... ANTHROPIC_API_KEY=... AGENTS_API_TOKEN=... AGENTS_WS_SECRET=... RESEND_API_KEY=... EMAIL_FROM=...`
2. **Pubblicazione**: flusso Pubblicazione con `solo-agenti` (o `tutto`). La macchina resta accesa
   (`auto_stop_machines = "off"`, `min_machines_running = 1` in `agents/fly.toml`); Fly.io la riavvia se cade
   e controlla `/health` ogni 30 secondi.
3. **Verifica**: `flyctl ssh console --app white-carrara-agents -C "python -m wc_agents check"` (database,
   ruolo, chiave, registro), poi `python -m wc_agents smoke`: primo incarico reale a Claude, massimo 4 passi e
   0,50 $, mostra esito e costo. **Questa è la prima verifica reale delle chiamate a Claude** (in sviluppo non
   c'era una chiave).
4. **Control Room** (`/admin/ai/`): con servizio e chiave attivi gli agenti risultano «Disponibile». Lì vedete
   stato di ogni agente, attività in tempo reale, approvazioni, clienti e lead, fornitori e offerte,
   prenotazioni, preventivi, campagne, ricavi/costi/margini, costi AI, sicurezza, avvisi e report del CEO.
5. **Attività ricorrenti**: attivo di default solo il report giornaliero dell'AI CEO; le altre 9 si accendono
   da Azienda AI → Attività ricorrenti quando volete.
6. **Arresto immediato**: Control Room → «Sospendi tutto» (con motivo): nessun agente prende nuovi incarichi e
   quelli in corso si fermano al passo successivo. Per un solo agente: scheda dell'agente → «Sospendi agente».
   Emergenza totale: `flyctl scale count 0 --app white-carrara-agents`.
7. **Autonomia e soglie**: `ai_settings.autonomy_policy` (margini minimi e massimi, variazione massima dei
   prezzi, sconto massimo, follow-up automatici, budget campagne e prenotazioni senza approvazione: 0 = sempre
   approvazione). Le soglie sono applicate anche dal database, non solo dagli agenti.

## 8. Monitoraggio

| Cosa | Come | Dove arriva l'avviso |
|---|---|---|
| Sito e database | controllo uptime su `https://<dominio>/api/health` ogni minuto (503 se il database non risponde) | email/SMS dal servizio uptime |
| Servizio agenti | controllo uptime su `https://agents.<dominio>/health` (503 se il database non risponde) + controlli di Fly.io | email/SMS; Fly.io riavvia la macchina |
| Pagina pubblica | controllo di parola chiave su `https://<dominio>/it/` | email/SMS |
| Errori e prestazioni | Vercel → Logs e Observability; `flyctl logs --app ...` | pannelli dei fornitori |
| Sicurezza | Control Room → Sicurezza: accessi e MFA falliti, accessi negati, injection, sospensioni, integrità del registro | Control Room; il report del CEO riporta gli eventi aperti |
| Costi AI | Control Room → Costi AI (oggi, mese, tetto) e scheda di ogni agente | Control Room e report giornaliero |
| Backup | flusso «Backup notturno»: fallisce se backup o prova di ripristino non riescono | email di GitHub in caso di errore |

Un servizio di tracciamento errori (es. Sentry) **non è integrato**: è un'aggiunta facoltativa.

## 9. Controlli dopo ogni pubblicazione

- `https://<dominio>/api/health` → `{"ok":true,"db":"ok"}`; agenti `/health` → `"ok": true`.
- Home, catalogo, scheda di un marmo, esperienze, tour, una lingua RTL (`/ar/`), modulo di contatto.
- Registrazione e accesso cliente; pannello con verifica in due passaggi; Control Room con 25 agenti.
- Un incarico di prova a un agente e la sua comparsa nell'attività in tempo reale.
- Approvazioni: una richiesta di prova approvata e una rifiutata (con motivo).

## 10. Backup, ripristino e continuità

- **Copie**: Supabase Pro fa backup giornalieri (7 giorni). In più, ogni notte il flusso «Backup notturno»
  fa una copia **cifrata AES-256-GCM** (`scripts/backup.mjs`), la **ripristina davvero** su un database
  temporaneo e controlla tabelle e catena del registro (`scripts/restore-test.mjs`), poi la conserva 30 giorni
  (e facoltativamente in un bucket esterno). Prima di ogni pubblicazione con migrazioni se ne fa un'altra.
- **Obiettivi**: perdita massima di dati 24 ore (RPO; scende a minuti con l'add-on Point-in-Time Recovery di
  Supabase, a pagamento); tempo di ripristino circa 1 ora (RTO).
- **Ripristino** (su vostra decisione): scaricate l'artefatto del backup, poi
  `BACKUP_PASSPHRASE=... RESTORE_TEST_URL=<postgres di prova> npm run restore-test -- <file>` per provarlo; per
  ripristinare in produzione si decifra lo stesso file e lo si carica con `psql` su un progetto Supabase nuovo,
  poi si aggiornano `DATABASE_URL` e `AGENTS_DATABASE_URL`. Senza la frase di cifratura i backup non si leggono:
  conservatene una copia offline.
- **Ritorno alla versione precedente**: Actions → Rollback (sito: URL di una pubblicazione Vercel precedente;
  agenti: immagine precedente da `flyctl releases --app ... --image`). Le migrazioni sono additive: il codice
  precedente funziona sullo schema nuovo.

## 11. Aggiornamenti

- Ogni modifica passa dalla CI (`.github/workflows/ci.yml`): segreti, tipi, test unitari, database (RLS,
  sicurezza, operazioni), migrazioni, backup e ripristino, test degli agenti, dipendenze, build, end-to-end.
- Dipendenze: `npm run audit:prod` fallisce per vulnerabilità alte o critiche in produzione, salvo eccezioni
  motivate e a scadenza in `security/audit-allowlist.json`; `pip-audit` per il servizio agenti.
- Ordine: staging → verifica → produzione (con approvazione) → controlli della sezione 9.
