-- Superseded by supabase/migrations/20261216231000_restrict_public_submissions.sql,
-- which was applied to the live project on 2026-12-16 and also covers
-- notified_at, classified_by and claim_requests.
ALTER POLICY "Anyone can submit a lead"
ON public.leads
WITH CHECK (
  status = 'new'
  AND assigned_to IS NULL
  AND internal_notes IS NULL
  AND notified_at IS NULL
  AND classified_by = 'auto'
);
