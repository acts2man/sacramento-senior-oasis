ALTER POLICY "Anyone can submit a lead"
ON public.leads
WITH CHECK (
  status = 'new'
  AND assigned_to IS NULL
  AND internal_notes IS NULL
);