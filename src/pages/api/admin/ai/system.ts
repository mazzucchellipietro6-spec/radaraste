// Sospensione immediata dell'intero sistema degli agenti (e ripresa). Solo l'amministratore; ogni
// decisione finisce nel registro delle modifiche e tra gli eventi di sicurezza.
import type { APIRoute } from 'astro';
import { setSystemPaused } from '~/lib/server/company';
import { clientIp, fail, json, readBody } from '~/lib/server/http';
import { rateLimit } from '~/lib/server/rate-limit';
import { maskEmail, securityEvent } from '~/lib/server/security';

export const prerender = false;

export const POST: APIRoute = async (ctx) => {
  const admin = ctx.locals.admin;
  if (!admin) return fail('unauthorized');
  if (admin.profile.role !== 'admin') return fail('forbidden');
  if (!(await rateLimit(`ai-system:${admin.user.id}`, 60, 3600))) return fail('rate_limited');
  const b = await readBody(ctx.request);
  const action = String(b.action);
  if (!['pause', 'resume'].includes(action)) return fail('invalid');
  const reason = String(b.reason ?? '').trim().slice(0, 500);
  if (action === 'pause' && !reason) return fail('invalid', { message: 'Indica il motivo della sospensione' });
  const done = await setSystemPaused(admin.user, action === 'pause', reason);
  if (!done) return fail('forbidden');
  await securityEvent({ kind: 'kill_switch', severity: action === 'pause' ? 'high' : 'info',
    message: action === 'pause' ? `Sistema degli agenti sospeso: ${reason}` : 'Sistema degli agenti ripreso',
    actor: maskEmail(admin.user.email), userId: admin.user.id, ip: clientIp(ctx.request, ctx.clientAddress), path: '/api/admin/ai/system' });
  return json({ ok: true, paused: action === 'pause' });
};
