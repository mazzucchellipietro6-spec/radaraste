// Tipi e formattazione condivisi dalla sede 3D e dalla control room.
export type AgentStatus = 'offline' | 'disabled' | 'working' | 'waiting' | 'queued' | 'completed' | 'failed' | 'blocked' | 'idle';

export interface AgentView {
  id: string;
  name: string;
  department: string;
  division: string;
  team: string | null;
  title: string;
  enabled: boolean;
  model: string;
  effort: string;
  monthlyBudget: number;
  dailyLimit: number;
  objectives: string[];
  kpis: { key: string; label: string; value: number | null }[];
  status: AgentStatus;
  activity: string | null;
  currentTask: { id: string; title: string; startedAt: string } | null;
  queued: number;
  waiting: number;
  costMonth: number;
  avgTaskCost: number | null;
  last: { id: string; title: string; status: string; finishedAt: string | null; summary: string | null } | null;
}

export interface EventRow {
  id: number;
  task_id: string | null;
  agent_id: string | null;
  kind: string;
  activity: string | null;
  message: string | null;
  at: string;
  task_title: string | null;
}

export interface CompanyState {
  generatedAt: string;
  runtime: { online: boolean; llmConfigured: boolean; workers: number; lastSeen: string | null; version: string | null };
  agents: AgentView[];
  events: EventRow[];
  queue: Record<string, number>;
  costs: { today: number; month: number; dailyCap: number };
  approvalsPending: number;
  finance: { resale: number; commissions: number; gmv: number; cashIn: number; total: number; target: number; gap: number } | null;
  departments: { id: string; label: string }[];
  wsUrl: string | null;
  system: { paused: boolean; reason: string | null };
  business: {
    leads: { total: number; new7d: number; qualified: number; requestsOpen: number };
    suppliers: { active: number; unverified: number; partnersActive: number; partnersToVerify: number; offersOpen: number };
    bookings: { toConfirm: number; confirmedUpcoming: number; next: { reference: string; item_title: string | null; preferred_date: string | null; participants: number | null; status: string }[] };
    quotes: { draft: number; sent: number; sentValue: number; acceptedMonth: number };
    campaigns: { pending: number; running: number; budget: number };
    money: { toursRevenue: number; partnerCosts: number; toursMargin: number; purchaseOrders: number; aiCostUsd: number } | null;
  };
  security: { open: Record<string, number>; latest: { id: number; at: string; kind: string; severity: string; source: string; actor: string | null; message: string; resolved: boolean }[]; auditOk: boolean | null } | null;
  alerts: { id: string; at: string; severity: string; title: string; body: string; agent_id: string | null; status: string }[] | null;
  reports: { date: string; narrative: string | null; metrics: Record<string, unknown> }[];
  isAdmin: boolean;
}

export const DIVISION_LABEL: Record<string, string> = {
  executive: 'Direzione · AI CEO',
  procurement: 'Procurement e fornitori',
  marketing: 'Marketing e pubblicità',
  sales: 'Vendite e Luxury Concierge',
  operations: 'Booking e Operations',
  finance: 'Finance e Tecnologia',
};

export const STATUS_LABEL: Record<AgentStatus, string> = {
  offline: 'Non collegato',
  disabled: 'Disattivato',
  working: 'Al lavoro',
  waiting: 'In attesa dei colleghi',
  queued: 'Incarichi in coda',
  completed: 'Ha completato',
  failed: 'Errore',
  blocked: 'Bloccato',
  idle: 'Disponibile',
};

export const STATUS_COLOR: Record<AgentStatus, string> = {
  offline: '#8f8a80',
  disabled: '#b9b3a8',
  working: '#c9ac80',
  waiting: '#d9a441',
  queued: '#5b7fa6',
  completed: '#3f8f5f',
  failed: '#b5463c',
  blocked: '#b5463c',
  idle: '#9fb3a0',
};

export const ACTIVITY_LABEL: Record<string, string> = {
  research: 'Ricerca',
  analysis: 'Analisi',
  writing: 'Scrittura',
  calculation: 'Calcolo',
  coordination: 'Coordinamento',
  crm: 'CRM',
  review: 'Verifica',
  reporting: 'Rapporto',
};

export const EVENT_LABEL: Record<string, string> = {
  started: 'Inizia',
  llm: 'Ragiona',
  tool: 'Strumento',
  tool_error: 'Errore strumento',
  unauthorized_tool: 'Strumento non autorizzato',
  delegated: 'Delega',
  waiting: 'In attesa',
  resumed: 'Riprende',
  completed: 'Completato',
  failed: 'Fallito',
  blocked: 'Bloccato',
  retry: 'Nuovo tentativo',
  recovered: 'Ripreso',
  cancelled: 'Annullato',
  approval_requested: 'Chiede approvazione',
  refusal: 'Rifiuto del modello',
  error: 'Errore',
};

export const TASK_STATUS: Record<string, string> = {
  queued: 'In coda',
  running: 'In corso',
  waiting: 'In attesa dei colleghi',
  completed: 'Completato',
  failed: 'Fallito',
  cancelled: 'Annullato',
  blocked: 'Bloccato',
};

export const DATA_STATUS: Record<string, string> = { verified: 'verificato', estimated: 'stimato', assumed: 'ipotesi', unknown: 'sconosciuto' };

export const eur = (n: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
export const usd = (n: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
export const when = (s: string | null | undefined) => (s ? new Date(s).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
export const since = (s: string | null | undefined) => {
  if (!s) return '';
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 1) return 'ora';
  if (m < 60) return `${m} min fa`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h fa` : `${Math.round(h / 24)} g fa`;
};

/** Solo per l'anteprima statica (pagina dimostrativa): risposte di esempio al posto delle API del pannello. */
export interface DemoData {
  state: CompanyState;
  agents: Record<string, unknown>;
  tasks: Record<string, unknown>;
}
declare global {
  interface Window {
    __WC_DEMO__?: DemoData;
  }
}
function demoApi(demo: DemoData, url: string, init?: RequestInit): unknown {
  if (init?.method && init.method !== 'GET') throw new Error('Anteprima: qui non si assegnano incarichi. Nel pannello pubblicato l’incarico va in coda e l’agente lo esegue.');
  if (url.endsWith('/api/admin/ai/state')) return { ...demo.state, generatedAt: demo.state.generatedAt };
  const a = /\/api\/admin\/ai\/agents\/([^/?]+)/.exec(url);
  if (a) return demo.agents[a[1]] ?? { agent: {}, tasks: [], memory: [], shared: [], notes: [], usage: { usd: '0', input: '0', output: '0', calls: 0 } };
  const t = /\/api\/admin\/ai\/tasks\/([^/?]+)/.exec(url);
  if (t && demo.tasks[t[1]]) return demo.tasks[t[1]];
  throw new Error('Non disponibile nell’anteprima');
}

export async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  if (typeof window !== 'undefined' && window.__WC_DEMO__) return demoApi(window.__WC_DEMO__, url, init) as T;
  const r = await fetch(url, { credentials: 'same-origin', ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { message?: string }).message ?? `Errore ${r.status}`);
  return data as T;
}
