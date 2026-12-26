// Public edge function behind the family's "next steps" page
// (/next-steps/:leadId): see open call times, book or change the call, answer
// the quick questions, and stop follow-up emails.
//
// The lead id is the key. It is a random UUID that only the family's own
// browser and emails (and the admin) hold. A caller who has it can see a first
// name, what the inquiry was about and the booked time, never the email,
// phone number or message.

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import {
  type AssessmentAnswers,
  cleanAnswers,
  describeAnswers,
  prefillFromLead,
} from "../_shared/assessment.ts";
import { callBookedEmail, esc, firstName, topic } from "../_shared/familyEmails.ts";
import { type CallSettings, callIcs, formatCallTime, openSlots } from "../_shared/schedule.ts";
import { adminLeadUrl, rest, RestError, sendEmail, teamEmails, UUID_RE } from "../_shared/server.ts";

const LINK_DAYS = 60;
const MAX_BOOKING_CHANGES = 5;

interface Lead {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  lead_type: string;
  relationship: string | null;
  move_in_timeline: string | null;
  budget_range: string | null;
  inquiry_for_community: string | null;
  inquiry_for_city: string | null;
  message: string | null;
}

interface Followup {
  call_at: string | null;
  booking_changes: number;
  assessment: AssessmentAnswers | null;
  stop_reason: string | null;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Expected problems answer 200 with { ok: false, error }, so the page can read
// the reason; supabase-js hides the body of a non-2xx response.
const problem = (error: string, extra: Record<string, unknown> = {}) =>
  json({ ok: false, error, ...extra });

async function loadLead(id: string): Promise<Lead | null> {
  const since = new Date(Date.now() - LINK_DAYS * 86_400_000).toISOString();
  const rows = await rest<Lead[]>(
    `leads?id=eq.${id}&created_at=gte.${encodeURIComponent(since)}` +
      "&select=id,full_name,email,phone,lead_type,relationship,move_in_timeline," +
      "budget_range,inquiry_for_community,inquiry_for_city,message",
  );
  return rows[0] ?? null;
}

/** The follow-up row, created here if notify-lead did not get to it. */
async function loadFollowup(leadId: string): Promise<Followup> {
  await rest("lead_followups?on_conflict=lead_id", {
    method: "POST",
    body: { lead_id: leadId },
    prefer: "resolution=ignore-duplicates,return=minimal",
  });
  const [row] = await rest<Followup[]>(
    `lead_followups?lead_id=eq.${leadId}&select=call_at,booking_changes,assessment,stop_reason`,
  );
  return row;
}

async function loadSlots(lead: Lead) {
  // Pitches caught by the classifier don't get to take call times.
  if (lead.lead_type === "solicitation") return [];
  const [settings] = await rest<CallSettings[]>("directory_call_settings?select=*");
  if (!settings) return [];
  const taken = await rest<Array<{ call_at: string }>>(
    `lead_followups?call_at=gte.${encodeURIComponent(new Date().toISOString())}&select=call_at`,
  );
  return openSlots(settings, taken.map((t) => t.call_at));
}

function teamEmailHtml(title: string, lead: Lead, answers: AssessmentAnswers | null, intro: string) {
  const rows: Array<[string, string]> = [
    ["Name", lead.full_name],
    ["Phone", lead.phone],
    ["Email", lead.email],
    ["Asked about", lead.inquiry_for_community || lead.inquiry_for_city || "General"],
    ...describeAnswers(answers),
    ...(lead.message ? [["Message", lead.message] as [string, string]] : []),
  ];
  return `<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2d2d;padding:20px;">
<h2 style="margin:0 0 8px;font-size:20px;">${esc(title)}</h2>
<p style="margin:0 0 16px;">${esc(intro)}</p>
<table style="border-collapse:collapse;font-size:15px;">${
    rows.map(([k, v]) =>
      `<tr><td style="padding:5px 14px 5px 0;color:#526060;vertical-align:top;white-space:nowrap;">${esc(k)}</td><td style="padding:5px 0;white-space:pre-wrap;">${esc(v)}</td></tr>`
    ).join("")
  }</table>
<p style="margin:18px 0 0;"><a href="${adminLeadUrl(lead.id)}" style="color:#0A5C5C;font-weight:600;">Open this lead in the admin</a></p>
</body></html>`;
}

async function book(lead: Lead, followup: Followup, slot: unknown) {
  const slots = await loadSlots(lead);
  const callAt = typeof slot === "string" && !Number.isNaN(Date.parse(slot))
    ? new Date(slot).toISOString()
    : null;
  const current = followup.call_at && new Date(followup.call_at).toISOString();
  if (callAt && callAt === current) return json({ ok: true, call_at: callAt, emailed: true });
  if (followup.booking_changes >= MAX_BOOKING_CHANGES) return problem("too_many_changes");
  if (!callAt || !slots.some((d) => d.slots.includes(callAt))) return problem("slot_taken", { days: slots });

  let updated: unknown[];
  try {
    // The booking_changes filter makes a double click a no-op.
    updated = await rest<unknown[]>(
      `lead_followups?lead_id=eq.${lead.id}&booking_changes=eq.${followup.booking_changes}`,
      {
        method: "PATCH",
        body: {
          call_at: callAt,
          call_booked_at: new Date().toISOString(),
          booking_changes: followup.booking_changes + 1,
          stopped_at: new Date().toISOString(),
          // An opt-out stays an opt-out, also for this person's later inquiries.
          stop_reason: followup.stop_reason === "unsubscribed" ? "unsubscribed" : "booked",
        },
      },
    );
  } catch (err) {
    // 23505: someone else booked this time a moment ago.
    if (err instanceof RestError && err.code === "23505") {
      return problem("slot_taken", { days: await loadSlots(lead) });
    }
    throw err;
  }
  if (!updated.length) return problem("try_again");

  const changed = current !== null;
  const when = formatCallTime(callAt);
  const sequence = followup.booking_changes;
  const [family, team] = await Promise.all([
    sendEmail({
      to: [lead.email],
      ...callBookedEmail(lead, callAt, changed),
      idempotencyKey: `lead-${lead.id}-call-${sequence}-family`,
      ics: callIcs({
        leadId: lead.id,
        callAt,
        sequence,
        summary: "Call with Sacramento Assisted Living Directory",
        description: "A senior advisor will call you to talk about senior care options.",
      }),
    }),
    sendEmail({
      to: teamEmails(),
      subject: `Call ${changed ? "moved" : "booked"}: ${lead.full_name}, ${when}`,
      html: teamEmailHtml(
        changed ? "Call moved" : "Call booked",
        lead,
        followup.assessment,
        `Call ${lead.full_name} on ${when}. A calendar file is attached.`,
      ),
      replyTo: lead.email,
      idempotencyKey: `lead-${lead.id}-call-${sequence}-team`,
      ics: callIcs({
        leadId: lead.id,
        callAt,
        sequence,
        summary: `Call ${lead.full_name} ${lead.phone}`,
        description: `Asked about ${lead.inquiry_for_community || lead.inquiry_for_city || "senior care"}. ${adminLeadUrl(lead.id)}`,
      }),
    }),
  ]);
  if (!team.ok) console.error("lead-next-step: team was NOT emailed about booking", lead.id, callAt);
  return json({ ok: true, call_at: callAt, emailed: family.ok });
}

async function saveAnswers(lead: Lead, followup: Followup, raw: unknown) {
  const answers = cleanAnswers(raw);
  if (!answers) return problem("no_answers");
  await rest(`lead_followups?lead_id=eq.${lead.id}`, {
    method: "PATCH",
    body: { assessment: answers, assessment_at: new Date().toISOString() },
    prefer: "return=minimal",
  });
  // One team email per lead, on the first answers; later edits show in the admin.
  if (!followup.assessment && lead.lead_type !== "solicitation") {
    await sendEmail({
      to: teamEmails(),
      subject: `Quick questions answered: ${lead.full_name}`,
      html: teamEmailHtml("Quick questions answered", lead, answers, "They told us a little more before the call."),
      replyTo: lead.email,
      idempotencyKey: `lead-${lead.id}-answers-team`,
    });
  }
  return json({ ok: true });
}

async function stop(leadId: string) {
  // Always recorded as an opt-out, so it also covers this person's other inquiries.
  await rest(`lead_followups?lead_id=eq.${leadId}`, {
    method: "PATCH",
    body: { stopped_at: new Date().toISOString(), stop_reason: "unsubscribed" },
    prefer: "return=minimal",
  });
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const query = new URL(req.url).searchParams;
    // Mail apps' one-click unsubscribe posts a form to the List-Unsubscribe URL.
    const body = query.get("action") === "stop"
      ? { action: "stop", lead: query.get("lead") }
      : ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;

    if (typeof body.lead !== "string" || !UUID_RE.test(body.lead)) return problem("not_found");
    const lead = await loadLead(body.lead);
    if (!lead) return problem("not_found");
    const followup = await loadFollowup(lead.id);

    switch (body.action) {
      case "state":
        return json({
          ok: true,
          first_name: firstName(lead),
          topic: topic(lead),
          call_at: followup.call_at,
          answers: followup.assessment ?? prefillFromLead(lead),
          answered: followup.assessment !== null,
          days: await loadSlots(lead),
        });
      case "book":
        return await book(lead, followup, body.slot);
      case "answers":
        return await saveAnswers(lead, followup, body.answers);
      case "stop":
        return await stop(lead.id);
      default:
        return json({ error: "unknown action" }, 400);
    }
  } catch (err) {
    console.error("lead-next-step error", err);
    return json({ error: "server_error" }, 500);
  }
});
