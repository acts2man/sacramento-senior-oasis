-- Applied to the live project egkijquraggcubnhwfho on 2026-12-16 as migration
-- "directory_claim_requests". The earlier 20260523073432_claim_requests.sql only
-- ever ran on the old Lovable Cloud project, so "Claim this listing" failed on
-- the live site. Same shape, with a tighter public insert check: a public
-- submission can't set its own status or internal notes.

CREATE TABLE IF NOT EXISTS public.claim_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  community_name text NOT NULL,
  community_id   text,
  full_name text NOT NULL,
  role      text NOT NULL CHECK (role IN ('owner', 'administrator', 'manager', 'other')),
  email     text NOT NULL,
  phone     text NOT NULL,
  message   text,
  status         text NOT NULL DEFAULT 'new',
  internal_notes text,
  source_page    text
);

ALTER TABLE public.claim_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit a claim request"
  ON public.claim_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new' AND internal_notes IS NULL);

CREATE POLICY "Admins can view claim requests"
  ON public.claim_requests FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update claim requests"
  ON public.claim_requests FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete claim requests"
  ON public.claim_requests FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER claim_requests_set_updated_at
  BEFORE UPDATE ON public.claim_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_claim_requests_status     ON public.claim_requests(status);
CREATE INDEX idx_claim_requests_created_at ON public.claim_requests(created_at DESC);
CREATE INDEX idx_claim_requests_community  ON public.claim_requests(community_id);

REVOKE ALL ON public.claim_requests FROM anon;
GRANT INSERT ON public.claim_requests TO anon;
GRANT INSERT, SELECT, UPDATE, DELETE ON public.claim_requests TO authenticated;
