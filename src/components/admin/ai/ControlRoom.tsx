/** @jsxImportSource react */
// Control room privata: stato del sistema e sospensione immediata, agenti per divisione, attività,
// approvazioni, clienti e lead, fornitori, prenotazioni, preventivi, campagne, spese, ricavi e margini,
// sicurezza, costi AI, report dell'AI CEO e avvisi al proprietario. Funziona anche senza grafica 3D.
import { useMemo, useState, type ReactNode } from 'react';
import { EVENT_LABEL, STATUS_COLOR, STATUS_LABEL, api, eur, since, usd, type CompanyState } from './types';

const SEVERITY: Record<string, { label: string; color: string }> = {
  critical: { label: 'Critico', color: '#9b3b33' },
  high: { label: 'Alto', color: '#b5463c' },
  medium: { label: 'Medio', color: '#d9a441' },
  low: { label: 'Basso', color: '#5b7fa6' },
  info: { label: 'Info', color: '#8f8a80' },
};

function Tile({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  return (
    <div className="rounded border border-stone bg-marble p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[0.72rem] uppercase tracking-[0.18em] text-ash">{title}</p>
        {href && <a href={href} className="text-[0.75rem] text-brass-deep">Apri →</a>}
      </div>
      <div className="mt-2 text-[0.88rem]">{children}</div>
    </div>
  );
}

const Num = ({ v, label }: { v: ReactNode; label: string }) => (
  <div>
    <dd className="font-display text-xl leading-tight">{v}</dd>
    <dt className="text-[0.75rem] text-ash">{label}</dt>
  </div>
);

export default function ControlRoom({ state, live, onSelect, onOpenTask, onChanged }: {
  state: CompanyState; live: string; onSelect: (id: string) => void; onOpenTask: (id: string) => void; onChanged: () => void;
}) {
  const byId = useMemo(() => Object.fromEntries(state.agents.map((a) => [a.id, a])), [state.agents]);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const f = state.finance;
  const b = state.business;
  const pct = f ? Math.min(100, Math.round((f.total / (f.target || 1)) * 100)) : 0;
  const capPct = Math.min(100, Math.round((state.costs.today / (state.costs.dailyCap || 1)) * 100));
  const counts = useMemo(() => {
    const c = { active: 0, idle: 0, error: 0, offline: 0 };
    for (const a of state.agents) {
      if (a.status === 'working' || a.status === 'waiting' || a.status === 'queued') c.active++;
      else if (a.status === 'failed' || a.status === 'blocked') c.error++;
      else if (a.status === 'offline' || a.status === 'disabled') c.offline++;
      else c.idle++;
    }
    return c;
  }, [state.agents]);

  async function system(action: 'pause' | 'resume') {
    setMsg(null);
    try {
      await api('/api/admin/ai/system', { method: 'POST', body: JSON.stringify({ action, reason }) });
      setReason('');
      setMsg(action === 'pause' ? 'Sistema sospeso: nessun agente prende nuovi incarichi e quelli in corso si fermano al passo successivo.' : 'Sistema ripreso.');
      onChanged();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  async function act(body: Record<string, unknown>) {
    try {
      await api('/api/admin/ai/security', { method: 'POST', body: JSON.stringify(body) });
      onChanged();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <section aria-label="Control room" className="space-y-4">
      <h2 className="font-display text-2xl">Control room</h2>

      {state.isAdmin && (
        <div className={`flex flex-wrap items-center gap-3 rounded border p-4 ${state.system.paused ? 'border-danger bg-danger/10' : 'border-stone bg-marble'}`}>
          <p className="min-w-[14rem] flex-1 text-[0.9rem]">
            {state.system.paused ? (
              <><strong className="text-danger">Sistema degli agenti SOSPESO.</strong> {state.system.reason ? `Motivo: ${state.system.reason}.` : ''} Nessun agente lavora finché non lo riprendi.</>
            ) : (
              <><strong>Sistema degli agenti attivo.</strong> Per fermare subito tutti gli agenti indica il motivo e premi Sospendi tutto.</>
            )}
          </p>
          {state.system.paused ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => system('resume')}>Riprendi gli agenti</button>
          ) : (
            <>
              <label className="sr-only" htmlFor="pause-reason">Motivo della sospensione</label>
              <input id="pause-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo (obbligatorio)" maxLength={500}
                className="w-full rounded border border-stone bg-white px-3 py-1.5 text-[0.88rem] sm:w-72" />
              <button type="button" className="btn btn-outline btn-sm border-danger text-danger" disabled={!reason.trim()} onClick={() => system('pause')}>Sospendi tutto</button>
            </>
          )}
          {msg && <p className="w-full text-[0.82rem]" role="status">{msg}</p>}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile title="Agenti">
          <dl className="grid grid-cols-4 gap-2">
            <Num v={counts.active} label="attivi" />
            <Num v={counts.idle} label="disponibili" />
            <Num v={counts.error} label="in errore" />
            <Num v={counts.offline} label="non operativi" />
          </dl>
          <p className="mt-2 text-[0.78rem] text-ash">
            Servizio {state.runtime.online ? 'acceso' : 'spento'} · Claude {state.runtime.llmConfigured ? 'collegato' : 'non configurato'}
            {state.runtime.lastSeen && <> · segnale {since(state.runtime.lastSeen)}</>} · {live === 'ws' ? 'tempo reale' : 'aggiornamento periodico'}
          </p>
        </Tile>
        <Tile title="Attività">
          <dl className="grid grid-cols-3 gap-2">
            <Num v={state.queue.running ?? 0} label="in corso" />
            <Num v={state.queue.queued ?? 0} label="in coda" />
            <Num v={state.queue.waiting ?? 0} label="in attesa" />
          </dl>
          <p className="mt-2 text-[0.78rem] text-ash">{state.queue.blocked ?? 0} bloccati · {state.queue.failed ?? 0} falliti</p>
        </Tile>
        <Tile title="Costi AI">
          <p className="font-display text-xl">{usd(state.costs.today)} oggi</p>
          <div className="mt-1 h-1.5 rounded bg-stone"><div className="h-1.5 rounded bg-brass" style={{ width: `${capPct}%` }} /></div>
          <p className="mt-1 text-[0.78rem] text-ash">Tetto giornaliero {usd(state.costs.dailyCap)} · mese {usd(state.costs.month)}</p>
        </Tile>
        <Tile title="Approvazioni" href="/admin/approvals/">
          <p className="font-display text-xl">{state.approvalsPending} in attesa</p>
          <p className="text-[0.78rem] text-ash">Pagamenti, contratti, prenotazioni, campagne, prezzi fuori soglia, email: nulla parte senza la tua decisione.</p>
        </Tile>
      </div>

      {f && (
        <div className="rounded border border-stone bg-marble p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[0.72rem] uppercase tracking-[0.18em] text-ash">Ricavi del mese (dal gestionale)</p>
            <p className="text-[0.78rem] text-ash">Obiettivo {eur(f.target)} al mese: è un obiettivo, non una previsione</p>
          </div>
          <p className="mt-1 font-display text-2xl">{eur(f.total + (b.money?.toursRevenue ?? 0))} <span className="text-[0.9rem] text-ash">({Math.min(100, Math.round(((f.total + (b.money?.toursRevenue ?? 0)) / (f.target || 1)) * 100))}% dell'obiettivo)</span></p>
          <div className="mt-2 h-2 rounded bg-stone"><div className="h-2 rounded bg-success" style={{ width: `${Math.max(pct, Math.min(100, Math.round(((f.total + (b.money?.toursRevenue ?? 0)) / (f.target || 1)) * 100)))}%` }} /></div>
          <dl className="mt-3 grid gap-3 text-[0.85rem] sm:grid-cols-3 xl:grid-cols-6">
            <div><dt className="text-ash">RESALE (vendite)</dt><dd>{eur(f.resale)}</dd></div>
            <div><dt className="text-ash">BROKERAGE (commissioni)</dt><dd>{eur(f.commissions)}</dd></div>
            <div><dt className="text-ash">Tour ed esperienze</dt><dd>{eur(b.money?.toursRevenue ?? 0)}</dd></div>
            <div><dt className="text-ash">Costi dei partner</dt><dd>{eur(b.money?.partnerCosts ?? 0)}</dd></div>
            <div><dt className="text-ash">Margine dei tour</dt><dd>{eur(b.money?.toursMargin ?? 0)}</dd></div>
            <div><dt className="text-ash">Ordini ai fornitori approvati</dt><dd>{eur(b.money?.purchaseOrders ?? 0)}</dd></div>
            <div><dt className="text-ash">Valore intermediato (non è ricavo)</dt><dd>{eur(f.gmv)}</dd></div>
            <div><dt className="text-ash">Incassato</dt><dd>{eur(f.cashIn)}</dd></div>
            <div><dt className="text-ash">Costi AI del mese</dt><dd>{usd(b.money?.aiCostUsd ?? 0)}</dd></div>
          </dl>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Tile title="Clienti e lead" href="/admin/leads/">
          <dl className="grid grid-cols-2 gap-2">
            <Num v={b.leads.total} label="lead nel CRM" />
            <Num v={b.leads.new7d} label="nuovi in 7 giorni" />
            <Num v={b.leads.qualified} label="qualificati" />
            <Num v={b.leads.requestsOpen} label="richieste dei clienti aperte" />
          </dl>
        </Tile>
        <Tile title="Fornitori e partner" href="/admin/suppliers/">
          <dl className="grid grid-cols-2 gap-2">
            <Num v={b.suppliers.active} label={`fornitori (${b.suppliers.unverified} da verificare)`} />
            <Num v={b.suppliers.partnersActive} label={`partner attivi (${b.suppliers.partnersToVerify} da verificare)`} />
            <Num v={b.suppliers.offersOpen} label="offerte da decidere" />
          </dl>
        </Tile>
        <Tile title="Prenotazioni" href="/admin/bookings/">
          <dl className="grid grid-cols-2 gap-2">
            <Num v={b.bookings.toConfirm} label="da confermare" />
            <Num v={b.bookings.confirmedUpcoming} label="confermate in arrivo" />
          </dl>
          {b.bookings.next.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-[0.8rem]">
              {b.bookings.next.map((x) => (
                <li key={x.reference} className="truncate">{x.preferred_date ?? 'data da fissare'} · {x.item_title ?? x.reference} · {x.participants ?? '?'} pers. · {x.status}</li>
              ))}
            </ul>
          )}
        </Tile>
        <Tile title="Preventivi" href="/admin/quotes/">
          <dl className="grid grid-cols-2 gap-2">
            <Num v={b.quotes.draft} label="in bozza" />
            <Num v={b.quotes.sent} label={`inviati (${eur(b.quotes.sentValue)})`} />
            <Num v={b.quotes.acceptedMonth} label="accettati nel mese" />
          </dl>
        </Tile>
        <Tile title="Campagne pubblicitarie" href="/admin/campaigns/">
          <dl className="grid grid-cols-2 gap-2">
            <Num v={b.campaigns.pending} label="da approvare" />
            <Num v={b.campaigns.running} label="approvate o attive" />
            <Num v={eur(b.campaigns.budget)} label="budget autorizzato" />
          </dl>
        </Tile>
        <Tile title="Report dell'AI CEO" href="/admin/dailyReports/">
          {!state.reports.length && <p className="text-ash">Nessun report ancora: il report giornaliero parte quando gli agenti sono collegati.</p>}
          {state.reports.slice(0, 1).map((r) => (
            <div key={r.date}>
              <p className="font-medium">{r.date}</p>
              <p className="mt-1 line-clamp-6 whitespace-pre-line text-[0.82rem]">{r.narrative ?? 'Misure del giorno registrate; sintesi del CEO non ancora scritta.'}</p>
            </div>
          ))}
        </Tile>
      </div>

      {state.isAdmin && state.security && (
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="rounded border border-stone bg-marble p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[0.72rem] uppercase tracking-[0.18em] text-ash">Sicurezza</p>
              <p className="text-[0.78rem]">
                Registro delle modifiche: {state.security.auditOk === null ? '—' : state.security.auditOk ? <span className="text-success">integro</span> : <strong className="text-danger">ALTERATO</strong>}
              </p>
            </div>
            <p className="mt-2 flex flex-wrap gap-2 text-[0.8rem]">
              {Object.keys(state.security.open).length === 0 && <span className="text-ash">Nessun evento aperto.</span>}
              {Object.entries(state.security.open).map(([s, n]) => (
                <span key={s} className="rounded-full px-2 py-0.5 text-white" style={{ background: SEVERITY[s]?.color ?? '#8f8a80' }}>{SEVERITY[s]?.label ?? s}: {n}</span>
              ))}
            </p>
            <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1 text-[0.82rem]">
              {state.security.latest.map((e) => (
                <li key={e.id} className="flex items-start gap-2 border-b border-stone/60 pb-1.5">
                  <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: SEVERITY[e.severity]?.color }} />
                  <span className="min-w-0 flex-1">
                    <span className="text-ash">{since(e.at)} · {e.source === 'agents' ? 'agenti' : 'sito'}{e.actor ? ` · ${e.actor}` : ''}</span>
                    <span className="block">{e.message}</span>
                  </span>
                  {!e.resolved ? (
                    <button type="button" className="shrink-0 text-[0.75rem] underline" onClick={() => act({ event_id: e.id })}>Gestito</button>
                  ) : (
                    <span className="shrink-0 text-[0.75rem] text-ash">gestito</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded border border-stone bg-marble p-4">
            <p className="text-[0.72rem] uppercase tracking-[0.18em] text-ash">Avvisi per te</p>
            {!state.alerts?.length && <p className="mt-2 text-[0.85rem] text-ash">Nessun avviso. Qui arrivano le decisioni che l'AI CEO o gli agenti ti segnalano.</p>}
            <ul className="mt-2 space-y-2">
              {state.alerts?.map((a) => (
                <li key={a.id} className="rounded border border-stone bg-white/60 p-3 text-[0.85rem]">
                  <p className="flex items-center gap-2">
                    <span className="rounded-full px-2 py-0.5 text-[0.72rem] text-white" style={{ background: SEVERITY[a.severity]?.color }}>{SEVERITY[a.severity]?.label}</span>
                    <strong className="min-w-0 truncate">{a.title}</strong>
                  </p>
                  <p className="mt-1 whitespace-pre-line">{a.body}</p>
                  <p className="mt-1 text-[0.75rem] text-ash">
                    {since(a.at)}{a.agent_id ? ` · ${byId[a.agent_id]?.name ?? a.agent_id}` : ''} ·{' '}
                    {a.status === 'open' && <button type="button" className="underline" onClick={() => act({ alert_id: a.id, status: 'seen' })}>Visto</button>}{' '}
                    <button type="button" className="underline" onClick={() => act({ alert_id: a.id, status: 'closed' })}>Chiudi</button>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <div className="rounded border border-stone bg-marble p-4">
          <p className="text-[0.72rem] uppercase tracking-[0.18em] text-ash">Divisioni e dipendenti</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {state.departments.map((d) => (
              <div key={d.id}>
                <p className="text-[0.8rem] font-medium">{d.label}</p>
                <ul className="mt-1 space-y-0.5">
                  {state.agents.filter((a) => a.division === d.id).map((a) => (
                    <li key={a.id}>
                      <button type="button" className="flex w-full items-center gap-2 text-left text-[0.83rem] hover:underline" onClick={() => onSelect(a.id)}>
                        <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[a.status] }} />
                        <span className="truncate">{a.name}</span>
                        <span className="ml-auto shrink-0 text-[0.72rem] text-ash">{STATUS_LABEL[a.status]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded border border-stone bg-marble p-4">
          <p className="text-[0.72rem] uppercase tracking-[0.18em] text-ash">Attività in tempo reale</p>
          <ol className="mt-3 max-h-[26rem] space-y-1.5 overflow-y-auto pr-1 text-[0.83rem]">
            {!state.events.length && <li className="text-ash">Nessuna attività registrata.</li>}
            {state.events.map((e) => (
              <li key={e.id} className="border-b border-stone/60 pb-1.5">
                <button type="button" className="w-full text-left" onClick={() => e.task_id && onOpenTask(e.task_id)}>
                  <span className="text-ash">{since(e.at)} · </span>
                  <strong>{(e.agent_id && byId[e.agent_id]?.name) || 'Sistema'}</strong> · {EVENT_LABEL[e.kind] ?? e.kind}
                  {e.message && <span className="block truncate text-ash">{e.message}</span>}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
