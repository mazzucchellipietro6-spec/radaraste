#!/usr/bin/env node
// Copia di sicurezza del database (Supabase/PostgreSQL) con pg_dump, compressa e CIFRATA.
//   npm run backup                       -> backups/white-carrara-AAAAMMGG-HHMM.sql.gz.enc
//   BACKUP_DIR=/percorso npm run backup  -> altra cartella
//   BACKUP_KEEP=30                       -> quante copie tenere (le più vecchie create da questo script vengono tolte)
//   BACKUP_PASSPHRASE=...                -> frase segreta per la cifratura (dal gestore dei segreti, MAI nel codice)
//   --require-encryption                 -> rifiuta di salvare una copia in chiaro (usato dal backup automatico)
// Cifratura: AES-256-GCM, chiave derivata con scrypt (N=2^15) da BACKUP_PASSPHRASE e da un sale casuale.
// Formato: "WCBK1" | sale (16) | iv (12) | dati cifrati | tag (16). La prova di ripristino è scripts/restore-test.mjs.
// Serve DATABASE_URL (la stringa di connessione "Session pooler" o diretta di Supabase) e pg_dump installato.
// Supabase fa già copie giornaliere sui piani a pagamento: questa è una copia in più, sotto il vostro controllo.
import { spawn } from 'node:child_process';
import { createCipheriv, randomBytes, scryptSync } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] == null) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const MAGIC = Buffer.from('WCBK1');
const deriveKey = (passphrase, salt) => scryptSync(passphrase, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });

const url = process.env.BACKUP_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error('backup: manca DATABASE_URL (vedi .env.example)');
  process.exit(1);
}
const passphrase = process.env.BACKUP_PASSPHRASE ?? '';
if (!passphrase && process.argv.includes('--require-encryption')) {
  console.error('backup: BACKUP_PASSPHRASE mancante e la cifratura è obbligatoria: nessuna copia salvata');
  process.exit(1);
}
if (passphrase && passphrase.length < 20) {
  console.error('backup: BACKUP_PASSPHRASE troppo corta (almeno 20 caratteri)');
  process.exit(1);
}
const dir = process.env.BACKUP_DIR ?? join(root, 'backups');
const keep = Number(process.env.BACKUP_KEEP ?? 30);
mkdirSync(dir, { recursive: true, mode: 0o700 });
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 13);
const file = join(dir, `white-carrara-${stamp}.sql.gz${passphrase ? '.enc' : ''}`);
const tmp = `${file}.part`;

// solo gli schemi dei dati del sito; utenti e file sono gestiti da Supabase (vedi DATABASE.md)
const dump = spawn('pg_dump', ['--no-owner', '--no-privileges', '--schema=public', '--format=plain', url], { stdio: ['ignore', 'pipe', 'inherit'] });
const closed = new Promise((resolve) => dump.on('close', resolve));
const fail = (msg) => {
  console.error(`backup: ${msg}`);
  for (const f of [tmp, file]) if (existsSync(f)) unlinkSync(f);
  process.exit(1);
};
dump.on('error', (e) => fail(`impossibile avviare pg_dump (${e.message}). Installate i client PostgreSQL.`));

const stages = [dump.stdout, createGzip({ level: 9 })];
if (passphrase) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
  let head = true;
  stages.push(
    new Transform({
      transform(chunk, _enc, cb) {
        const out = cipher.update(chunk);
        if (head) {
          head = false;
          return cb(null, Buffer.concat([MAGIC, salt, iv, out]));
        }
        cb(null, out);
      },
      flush(cb) {
        const fin = cipher.final();
        cb(null, Buffer.concat([head ? Buffer.concat([MAGIC, salt, iv]) : Buffer.alloc(0), fin, cipher.getAuthTag()]));
      },
    }),
  );
} else {
  console.warn('backup: ATTENZIONE, BACKUP_PASSPHRASE non impostata: la copia è compressa ma NON cifrata (solo per uso locale).');
}
await pipeline(...stages, createWriteStream(tmp, { mode: 0o600 }));
const code = await closed;
if (code !== 0) fail(`pg_dump è terminato con errore (${code}): nessuna copia salvata`);
renameSync(tmp, file);
console.log(`backup: creato ${file} (${(statSync(file).size / 1024).toFixed(0)} KB${passphrase ? ', cifrato AES-256-GCM' : ''})`);

const mine = readdirSync(dir).filter((f) => /^white-carrara-\d{8}-\d{4}\.sql\.gz(\.enc)?$/.test(f)).sort();
for (const f of mine.slice(0, Math.max(0, mine.length - keep))) {
  unlinkSync(join(dir, f));
  console.log(`backup: tolta la copia vecchia ${f}`);
}
