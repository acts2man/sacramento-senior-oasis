-- One-time email marker for the public notify-lead and notify-claim functions.
--
-- Both functions are public (the site's forms call them without a login), so
-- they must not trust what the browser sends. Each function now:
--   1. sets notified_at on the saved row, only if it is still NULL and the row
--      was created in the last 15 minutes (one atomic UPDATE with the service
--      role key), and
--   2. sends emails using the row it got back, never the request body.
-- A second call for the same row, a call for a row that does not exist, or a
-- call with made-up details sends nothing.
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS notified_at timestamptz;
ALTER TABLE public.claim_requests ADD COLUMN IF NOT EXISTS notified_at timestamptz;

COMMENT ON COLUMN public.leads.notified_at IS
  'When notify-lead sent (or deliberately skipped) the team and family emails. NULL = not yet.';
COMMENT ON COLUMN public.claim_requests.notified_at IS
  'When notify-claim sent the team and claimant emails. NULL = not yet.';
