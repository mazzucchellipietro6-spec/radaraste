#!/usr/bin/env node
// Controllo delle vulnerabilità delle dipendenze di PRODUZIONE (npm audit --omit=dev).
// Fallisce per ogni avviso alto o critico, salvo le eccezioni motivate e a scadenza in security/audit-allowlist.json.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let raw;
try {
  raw = execFileSync('npm', ['audit', '--omit=dev', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
} catch (e) {
  raw = e.stdout; // npm audit esce con 1 quando trova vulnerabilità
}
const report = JSON.parse(raw);
const allow = JSON.parse(readFileSync(new URL('../security/audit-allowlist.json', import.meta.url), 'utf8')).advisories;
const today = new Date().toISOString().slice(0, 10);
const problems = [];
const accepted = [];
for (const [name, v] of Object.entries(report.vulnerabilities ?? {})) {
  for (const via of v.via) {
    if (typeof via !== 'object' || !['high', 'critical'].includes(via.severity)) continue;
    const ok = allow.find((a) => a.url === via.url);
    if (ok && ok.expires >= today) accepted.push(`${name}: ${via.title} (accettata fino al ${ok.expires})`);
    else problems.push(`${name} [${via.severity}]: ${via.title} ${via.url}${ok ? ` — eccezione SCADUTA il ${ok.expires}` : ''}`);
  }
}
for (const a of accepted) console.log(`audit-check: eccezione documentata · ${a}`);
const m = report.metadata?.vulnerabilities ?? {};
console.log(`audit-check: dipendenze di produzione · critiche ${m.critical ?? 0}, alte ${m.high ?? 0}, medie ${m.moderate ?? 0}, basse ${m.low ?? 0}`);
if (problems.length) {
  console.error('audit-check: vulnerabilità alte o critiche da correggere:');
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('audit-check: superato');
