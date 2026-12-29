// Shared plumbing for the lead email functions: REST calls with the service
// role, and sending through Resend.

import { SITE_URL } from "./familyEmails.ts";

export const FROM_EMAIL =
  Deno.env.get("LEAD_FROM_EMAIL") ??
  "Sacramento Assisted Living Directory <care@sacramentoelderlycare.com>";

// Team recipients. Override with the LEAD_TEAM_EMAILS secret (comma-separated).
const DEFAULT_TEAM_EMAILS = [
  "care@sacramentoelderlycare.com",
  "Troy@reputationguardians.net",
];

export const teamEmails = (): string[] => {
  const raw = Deno.env.get("LEAD_TEAM_EMAILS");
  if (!raw) return DEFAULT_TEAM_EMAILS;
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
};

export const adminLeadUrl = (leadId: string) => `${SITE_URL}/admin/leads?lead=${leadId}`;

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function serviceKey(): string | null {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  // Newer projects expose secret keys as JSON: {"default": "sb_secret_..."}.
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!raw) return null;
  try {
    const keys = JSON.parse(raw) as Record<string, string>;
    return keys.default ?? Object.values(keys)[0] ?? null;
  } catch {
    return null;
  }
}

export class RestError extends Error {
  constructor(public status: number, public code: string | undefined, message: string) {
    super(message);
  }
}

/** One PostgREST call as the service role. Throws RestError on a failure. */
export async function rest<T>(
  path: string,
  init: { method?: string; body?: unknown; prefer?: string } = {},
): Promise<T> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = serviceKey();
  if (!url || !key) throw new Error("SUPABASE_URL or service key missing");
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    Prefer: init.prefer ?? "return=representation",
  };
  // Legacy service_role keys are JWTs and go in Authorization too; the newer
  // sb_secret_ keys are sent as apikey only.
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  if (!res.ok) {
    let code: string | undefined;
    try {
      code = JSON.parse(text).code;
    } catch { /* not JSON */ }
    throw new RestError(res.status, code, `${path.split("?")[0]}: ${res.status} ${text.slice(0, 300)}`);
  }
  return (text ? JSON.parse(text) : null) as T;
}

export async function sendEmail(opts: {
  to: string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  idempotencyKey?: string;
  headers?: Record<string, string>;
  ics?: string;
}): Promise<{ ok: boolean; status: number }> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) {
    console.error("RESEND_API_KEY not configured");
    return { ok: false, status: 500 };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        reply_to: opts.replyTo,
        headers: opts.headers,
        attachments: opts.ics
          ? [{
            filename: "call.ics",
            content: btoa(String.fromCharCode(...new TextEncoder().encode(opts.ics))),
            content_type: "text/calendar; charset=utf-8; method=PUBLISH",
          }]
          : undefined,
      }),
    });
    const body = await res.text();
    if (!res.ok) console.error("Resend error", res.status, body.slice(0, 300));
    return { ok: res.ok, status: res.status };
  } catch (err) {
    console.error("Resend unreachable", err);
    return { ok: false, status: 0 };
  }
}
