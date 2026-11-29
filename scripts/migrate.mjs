#!/usr/bin/env node
// Applica le migrazioni del database (supabase/migrations/*.sql) in ordine, una sola volta ciascuna,
// registrandole in public.schema_migrations con l'impronta SHA-256 del file.
//   DATABASE_URL=... node scripts/migrate.mjs            applica le migrazioni mancanti
//   DATABASE_URL=... node scripts/migrate.mjs --dry-run  elenca cosa verrebbe applicato, senza toccare nulla
//   --allow-changed  riapplica una migrazione già registrata il cui file è cambiato (le migrazioni sono rieseguibili)
// Ogni migrazione gira in una transazione: se fallisce, il database resta com'era.
// Da usare sugli ambienti staging e produzione (lo fa il flusso di pubblicazione .github/workflows/deploy.yml).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] == null) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const args = new Set(process.argv.slice(2));
const dry = args.has('--dry-run');
const allowChanged = args.has('--allow-changed');
const url = process.env.MIGRATE_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error('migrate: manca DATABASE_URL (o MIGRATE_DATABASE_URL)');
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = postgres(url, { max: 1, onnotice: () => {}, ssl: local ? false : 'require' });

const dir = join(root, 'supabase', 'migrations');
const files = readdirSync(dir).filter((f) => /^\d{14}_[a-z0-9_]+\.sql$/.test(f)).sort();
const sha = (s) => createHash('sha256').update(s).digest('hex');

try {
  await sql`create table if not exists public.schema_migrations (
    version text primary key, name text not null, checksum text not null, applied_at timestamptz not null default now())`;
  await sql`revoke all on public.schema_migrations from public`;
  const done = new Map((await sql`select version, checksum from public.schema_migrations`).map((r) => [r.version, r.checksum]));
  let applied = 0;
  for (const f of files) {
    const version = f.slice(0, 14);
    const body = readFileSync(join(dir, f), 'utf8');
    const sum = sha(body);
    const prev = done.get(version);
    if (prev === sum) continue;
    if (prev && !allowChanged) {
      console.error(`migrate: ${f} è già applicata ma il file è cambiato. Controlla la modifica e rilancia con --allow-changed.`);
      process.exitCode = 2;
      break;
    }
    console.log(`${dry ? '[prova] ' : ''}${prev ? 'riapplico' : 'applico'} ${f}`);
    if (dry) continue;
    await sql.begin(async (tx) => {
      await tx.unsafe(body);
      await tx`insert into public.schema_migrations (version, name, checksum) values (${version}, ${f}, ${sum})
               on conflict (version) do update set checksum = excluded.checksum, applied_at = now()`;
    });
    applied++;
  }
  if (!process.exitCode) console.log(dry ? 'migrate: prova completata, nessuna modifica.' : `migrate: ${applied} migrazioni applicate, database aggiornato.`);
} catch (e) {
  console.error(`migrate: errore, transazione annullata: ${e.message}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
