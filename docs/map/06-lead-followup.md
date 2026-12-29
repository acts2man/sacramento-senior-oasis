# 06 — Automatic follow-up for new leads

What a family gets after sending an inquiry, and how it turns itself off.

| When | What | Code |
|---|---|---|
| Right away | Thank-you message + confirmation email: book a 15-minute call, or answer the quick questions | `InquiryForm.tsx`, `notify-lead` |
| Any time | `/next-steps/:leadId`: pick or change a call time, six optional questions, stop emails (`?step=stop`) | `NextSteps.tsx`, `lead-next-step` |
| Next day, 9 to 5 Pacific | Follow-up email | `lead-followups` (hourly cron) |
| Day four, 9 to 5 Pacific | Last email | `lead-followups` (hourly cron) |

Shared wording, questions, and call-time logic live in `supabase/functions/_shared/`.
The website and admin import the questions and time formatting from there too.

Family-facing copy says "a senior advisor". Never use Troy's name in it (Troy,
2026-12-26).

## Status

Troy approved the launch on 2026-12-29: call booking and the new confirmation email are
on, Monday to Friday, 9 to 5 Pacific. The next-day and day-four emails are **off** until
there is a mailing address (step 5 below; `lead-followups` is not deployed yet).

## Data

- `lead_followups`: one row per lead (call time, answers, emails sent, why it stopped).
  Separate from `leads` because every update to `leads` re-runs `classify_lead()`, and
  Keystone reads that table.
- `directory_call_settings`: one row. `booking_enabled`, `followups_enabled`, bookable
  `weekly_hours` (local time), `blocked_dates`, `mailing_address`. Both switches start off.

The public never reads either table. The lead id (a random UUID) is the key to the
next-steps page, which never shows the email, phone number, or message.

## Stop rules

`claim_due_lead_followups()` applies these on every run, matching the same person by
email or phone across recent inquiries: booked a call; status is no longer `new`; the team
pressed "They replied by email" or "Stop emails"; the family opted out; marked as
marketing; a newer inquiry from the same person took over.

**Replies are not detected automatically.** They go to the care@ mailbox (Titan), so
someone has to press the button in the admin.

Follow-ups also do not send while `mailing_address` is empty: US rules for commercial
email (CAN-SPAM) require a valid postal address.

## Turning it on (production, needs Troy's OK)

Order matters: emails must not link to a page that isn't live.

1. Apply `20261226060000_lead_followups.sql`. Sends nothing.
2. Deploy `lead-next-step` (`verify_jwt = false`).
3. Merge, and wait for Netlify to publish.
4. Set hours and turn on booking, then deploy `notify-lead`:
   ```sql
   UPDATE public.directory_call_settings SET booking_enabled = true,
     weekly_hours = '{"mon": [["09:00","17:00"]], "tue": [["09:00","17:00"]], "wed": [["09:00","17:00"]], "thu": [["09:00","17:00"]], "fri": [["09:00","17:00"]]}';
   ```
5. Deploy `lead-followups` (`verify_jwt = false`), apply
   `20261226061000_lead_followups_cron.sql`, then set `mailing_address` and
   `followups_enabled = true`.

Only leads sent after step 4 get follow-ups; older leads have no `lead_followups` row.

To pause: set `booking_enabled` or `followups_enabled` to false. To block a day off, add
it to `blocked_dates`.
