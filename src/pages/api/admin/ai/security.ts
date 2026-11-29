// Gestione dalla control room: segna un evento di sicurezza come gestito oppure aggiorna un avviso
// al proprietario (visto / chiuso). Solo l'amministratore, controllato anche dalle regole RLS.
import type { APIRoute } from 'astro';
import { resolveSecurityEvent, updateOwnerAlert } from '~/lib/server/company';
import { fail, json, readBody } from '~/lib/server/http';
import { rateLimit } from '~/lib/server/rate-limit';

export const prerender = false;

export const POST: APIRoute = async (ctx) => {
  const admin = ctx.locals.admin;
  if (!admin) return fail('unauthorized');
  if (admin.profile.role !== 'admin') return fail('forbidden');
  if (!(await rateLimit(`ai-security:${admin.user.id}`, 300, 3600))) return fail('rate_limited');
  const b = await readBody(ctx.request);
  if (b.event_id !== undefined) {
    const id = Number(b.event_id);
    if (!Number.isSafeInteger(id) || id <= 0) return fail('invalid');
    return (await resolveSecurityEvent(admin.user, id)) ? json({ ok: true }) : fail('not_found');
  }
  const alert = String(b.alert_id ?? '');
  const status = String(b.status);
  if (!/^[0-9a-f-]{36}$/.test(alert) || !['seen', 'closed'].includes(status)) return fail('invalid');
  return (await updateOwnerAlert(admin.user, alert, status as 'seen' | 'closed')) ? json({ ok: true }) : fail('not_found');
};
