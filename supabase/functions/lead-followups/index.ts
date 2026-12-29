// Sends the next-day and day-four follow-up emails. pg_cron calls it hourly.
//
// Safe to call at any time by anyone: it takes no input. The database function
// claim_due_lead_followups() decides who is due, applies the stop rules, and
// marks each email before it is returned, so extra calls send nothing extra.

import { finalEmail, nextDayEmail } from "../_shared/familyEmails.ts";
import { rest, sendEmail } from "../_shared/server.ts";

interface Due {
  lead_id: string;
  step: "next_day" | "final";
  full_name: string;
  email: string;
  inquiry_for_community: string | null;
  inquiry_for_city: string | null;
  answered: boolean;
  mailing_address: string;
}

Deno.serve(async () => {
  try {
    const due = await rest<Due[]>("rpc/claim_due_lead_followups", { method: "POST", body: {} });
    let sent = 0;
    for (const row of due) {
      const lead = { ...row, id: row.lead_id };
      const opts = { answered: row.answered, mailingAddress: row.mailing_address };
      const email = row.step === "next_day" ? nextDayEmail(lead, opts) : finalEmail(lead, opts);
      const stopEndpoint =
        `${Deno.env.get("SUPABASE_URL")}/functions/v1/lead-next-step?action=stop&lead=${row.lead_id}`;
      const result = await sendEmail({
        to: [row.email],
        ...email,
        idempotencyKey: `lead-${row.lead_id}-${row.step}`,
        headers: {
          "List-Unsubscribe": `<${stopEndpoint}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });
      if (result.ok) {
        sent++;
        continue;
      }
      // Unmark it so the next hourly run tries again. Resend's idempotency key
      // stops a double send if this one did go out after all.
      const column = row.step === "next_day" ? "next_day_sent_at" : "final_sent_at";
      await rest(`lead_followups?lead_id=eq.${row.lead_id}`, {
        method: "PATCH",
        body: { [column]: null },
        prefer: "return=minimal",
      }).catch((err) => console.error("could not unmark", row.lead_id, err));
    }
    console.log("lead-followups", { due: due.length, sent });
    return Response.json({ ok: true, due: due.length, sent });
  } catch (err) {
    console.error("lead-followups error", err);
    return Response.json({ error: "server_error" }, { status: 500 });
  }
});
