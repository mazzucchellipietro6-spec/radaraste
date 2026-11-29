#!/usr/bin/env node
// Controllo dei segreti: cerca chiavi, token, password e chiavi private nei file versionati (git ls-files).
// Fallisce (codice 1) se trova qualcosa. Gira in CI a ogni push. Uso: node scripts/secrets-scan.mjs
// Le chiavi vere stanno solo nel gestore dei segreti (Vercel, Fly.io, GitHub Environments), mai nel codice.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const RULES = [
  ['chiave Anthropic', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['chiave Stripe', /\b(?:sk|rk)_live_[0-9A-Za-z]{16,}/],
  ['segreto webhook Stripe', /\bwhsec_[A-Za-z0-9]{24,}/],
  ['chiave AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['token GitHub', /\bgh[pousr]_[A-Za-z0-9]{30,}/],
  ['token Slack', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['chiave Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['chiave Resend', /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/],
  ['chiave privata', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/],
  ['token JWT (es. chiave di servizio Supabase)', /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}/],
  ['password in una stringa di connessione', /\b(?:postgres(?:ql)?|mysql|redis|amqp|mongodb(?:\+srv)?):\/\/[^:\s/'"`]+:([^@\s'"`]{6,})@/],
];
// segnaposto ammessi nella documentazione e negli esempi
const PLACEHOLDER = /(PASSWORD|password|\[.*\]|<.*>|\$\{|xxx|XXX|example|esempio|changeme|\.\.\.|your-|YOUR-|segreto|SEGRETO)/;
const SKIP = [/^package-lock\.json$/, /\.(png|jpe?g|webp|avif|gif|ico|woff2?|ttf|otf|glb|gltf|mp4|pdf|zip|gz)$/i, /^scripts\/secrets-scan\.mjs$/];

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const found = [];
for (const f of files) {
  if (SKIP.some((r) => r.test(f))) continue;
  let text;
  try {
    if (statSync(f).size > 2_000_000) continue;
    text = readFileSync(f, 'utf8');
  } catch {
    continue;
  }
  if (f === '.env' || /^\.env\.(?!example$)/.test(f)) found.push([f, 0, 'file di ambiente versionato (deve stare in .gitignore)']);
  text.split('\n').forEach((line, i) => {
    for (const [label, re] of RULES) {
      const m = re.exec(line);
      if (!m) continue;
      if (label.startsWith('password') && PLACEHOLDER.test(m[1] ?? '')) continue;
      if (!label.startsWith('password') && PLACEHOLDER.test(m[0])) continue;
      found.push([f, i + 1, label]);
    }
  });
}
if (found.length) {
  console.error('secrets-scan: possibili segreti nel codice:');
  for (const [f, l, label] of found) console.error(`  ${f}:${l}  ${label}`);
  console.error('Sposta il valore nel gestore dei segreti, ruotalo (consideralo compromesso) e rimuovilo dalla cronologia.');
  process.exit(1);
}
console.log(`secrets-scan: nessun segreto trovato in ${files.length} file versionati.`);
