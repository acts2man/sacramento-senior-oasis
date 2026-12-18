-- The public lead and claim forms may only create brand-new, unhandled rows.
--
-- Before this, the leads INSERT policy was WITH CHECK (true): anyone with the
-- site's public key could create a lead already marked placed, assigned to an
-- advisor, carrying internal notes, hand-classified as a real lead (skipping
-- the spam classifier), or marked as already emailed. The repo's
-- drizzle/migrations/0000_restrict_public_lead_submissions.sql covered part of
-- this but was never applied to the live project.
--
-- Admin and staff edits use UPDATE policies and are not affected.
-- Applied to the live project (egkijquraggcubnhwfho) on 2026-12-16.
ALTER POLICY "Anyone can submit a lead" ON public.leads
WITH CHECK (
  status = 'new'
  AND assigned_to IS NULL
  AND internal_notes IS NULL
  AND notified_at IS NULL
  AND classified_by = 'auto'
);

ALTER POLICY "Anyone can submit a claim request" ON public.claim_requests
WITH CHECK (
  status = 'new'
  AND internal_notes IS NULL
  AND notified_at IS NULL
);
