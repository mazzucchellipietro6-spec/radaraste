#!/usr/bin/env node
// Prova di ripristino di una copia di sicurezza: decifra, decomprime e ripristina la copia in un database
// TEMPORANEO su un Postgres di prova, verifica le tabelle principali e la catena del registro delle modifiche,
// poi cancella il database temporaneo. Non tocca mai il database di produzione.
//   RESTORE_TEST_URL=postgres://postgres@localhost:5432/postgres BACKUP_PASSPHRASE=... node scripts/restore-test.mjs [file]
// Senza [file] usa la copia più recente in BACKUP_DIR (predefinito: backups/).
// La copia contiene lo schema public; utenti e password restano in Supabase (auth). Per questo, solo nella prova,
// i vincoli verso auth.users sono creati NOT VALID: i dati vengono ripristinati e controllati comunque.
import { execFileSync, spawnSync } from 'node:child_process';
import { createDecipheriv, scryptSync } from 'node:crypto';
import { closeSync, createReadStream, createWriteStream, existsSync, openSync, readdirSync, readFileSync, readSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createGunzip } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] == null) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const base = process.env.RESTORE_TEST_URL;
if (!base) {
  console.error('restore-test: imposta RESTORE_TEST_URL (un Postgres di prova, MAI quello di produzione)');
  process.exit(1);
}
if (process.env.DATABASE_URL && new URL(base).host === new URL(process.env.DATABASE_URL).host && !/localhost|127\.0\.0\.1/.test(base)) {
  console.error('restore-test: RESTORE_TEST_URL punta allo stesso server del database del sito: rifiutato');
  process.exit(1);
}
const dir = process.env.BACKUP_DIR ?? join(root, 'backups');
const file =
  process.argv[2] ??
  (existsSync(dir)
    ? readdirSync(dir).filter((f) => /^white-carrara-\d{8}-\d{4}\.sql\.gz(\.enc)?$/.test(f)).sort().map((f) => join(dir, f)).pop()
    : undefined);
if (!file || !existsSync(file)) {
  console.error('restore-test: nessuna copia trovata');
  process.exit(1);
}

const MAGIC = Buffer.from('WCBK1');
const HEAD = MAGIC.length + 16 + 12;
const plain = join(tmpdir(), `wc-restore-${process.pid}.sql`);
const name = `wc_restore_${Date.now()}`;
const u = new URL(base);
const at = (db) => {
  const x = new URL(u);
  x.pathname = `/${db}`;
  return x.toString();
};
const psql = (db, args, opts = {}) => execFileSync('psql', [at(db), '-q', '-v', 'ON_ERROR_STOP=1', ...args], { stdio: ['ignore', 'pipe', 'inherit'], ...opts }).toString();
const admin = u.pathname.slice(1) || 'postgres';
let created = false;

try {
  // 1. decifratura (AES-256-GCM, il tag verifica che la copia non sia stata alterata) e decompressione
  const size = statSync(file).size;
  if (file.endsWith('.enc')) {
    const pass = process.env.BACKUP_PASSPHRASE;
    if (!pass) throw new Error('la copia è cifrata: serve BACKUP_PASSPHRASE');
    const fd = openSync(file, 'r');
    const head = Buffer.alloc(HEAD);
    const tag = Buffer.alloc(16);
    readSync(fd, head, 0, HEAD, 0);
    readSync(fd, tag, 0, 16, size - 16);
    closeSync(fd);
    if (!head.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('formato della copia non riconosciuto');
    const salt = head.subarray(MAGIC.length, MAGIC.length + 16);
    const iv = head.subarray(MAGIC.length + 16, HEAD);
    const key = scryptSync(pass, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    await pipeline(createReadStream(file, { start: HEAD, end: size - 17 }), decipher, createGunzip(), createWriteStream(plain, { mode: 0o600 }));
  } else {
    console.warn('restore-test: copia NON cifrata');
    await pipeline(createReadStream(file), createGunzip(), createWriteStream(plain, { mode: 0o600 }));
  }
  // le estensioni (pgcrypto, citext) non sono nello schema public della copia: si ricreano prima delle tabelle
  const dump = readFileSync(plain, 'utf8')
    .replace(/^CREATE SCHEMA public;$/m, 'CREATE SCHEMA public;\nCREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;\nCREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA public;')
    .replace(/(REFERENCES auth\.users\(id\)[^;]*);/g, '$1 NOT VALID;')
    // impostazione emessa da pg_dump 17+ e sconosciuta ai server precedenti: innocua da togliere
    .replace(/^SET transaction_timeout = 0;$/m, '');
  writeFileSync(plain, dump, { mode: 0o600 });
  console.log(`restore-test: copia ${file} decifrata e decompressa (${(dump.length / 1024).toFixed(0)} KB di SQL)`);

  // 2. ripristino in un database temporaneo
  psql(admin, ['-c', `create database ${name}`]);
  created = true;
  psql(name, ['-f', join(root, 'supabase/tests/local-auth-stub.sql')], { stdio: ['ignore', 'pipe', 'pipe'] });
  psql(name, ['-c', "drop schema public cascade; do $$ begin create role wc_agents_runtime nologin; exception when duplicate_object then null; end $$;"]);
  const r = spawnSync('psql', [at(name), '-q', '-v', 'ON_ERROR_STOP=1', '-f', plain], { stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.status !== 0) throw new Error(`ripristino fallito: ${r.stderr.toString().split('\n').filter(Boolean).slice(-3).join(' | ')}`);

  // 3. verifiche
  const tables = ['profiles', 'requests', 'quotes', 'bookings', 'ai_agents', 'ai_tasks', 'approvals', 'audit_log', 'security_events', 'service_catalog', 'daily_reports'];
  const counts = psql(name, ['-At', '-c', tables.map((t) => `select '${t}', count(*) from public.${t}`).join(' union all ')]);
  console.log('restore-test: righe ripristinate');
  for (const line of counts.trim().split('\n')) console.log(`  ${line.replace('|', ': ')}`);
  const chain = psql(name, ['-At', '-c', 'select ok, checked from public.audit_verify()']).trim();
  const [ok, checked] = chain.split('|');
  if (ok !== 't') throw new Error(`catena del registro delle modifiche NON integra dopo il ripristino (${chain})`);
  console.log(`restore-test: registro delle modifiche integro (${checked} voci verificate)`);
  console.log('restore-test: RIUSCITO');
} catch (e) {
  console.error(`restore-test: FALLITO: ${e.message}`);
  process.exitCode = 1;
} finally {
  if (existsSync(plain)) unlinkSync(plain);
  if (created) psql(admin, ['-c', `drop database if exists ${name}`]);
}
