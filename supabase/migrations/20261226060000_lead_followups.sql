-- Automatic follow-up for new directory leads.
--
-- lead_followups holds one row per lead: the booked call, the optional quick
-- questions, which follow-up emails went out, and why they stopped. It is a
-- separate table on purpose: any UPDATE on public.leads re-runs the
-- classify_lead() trigger, and Keystone reads the same leads table.
--
-- Families never touch these tables. The lead-next-step edge function writes
-- for them with the service role. Admin and staff read and edit through RLS.
--
-- Both switches in directory_call_settings start OFF and the hours start
-- empty, so applying this file sends nothing and opens no call times.

CREATE TABLE public.lead_followups (
  lead_id          uuid PRIMARY KEY REFERENCES public.leads(id) ON DELETE CASCADE,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  call_at          timestamptz,
  call_booked_at   timestamptz,
  booking_changes  integer NOT NULL DEFAULT 0,
  assessment       jsonb,
  assessment_at    timestamptz,
  next_day_sent_at timestamptz,
  final_sent_at    timestamptz,
  stopped_at       timestamptz,
  stop_reason      text CHECK (stop_reason IN
    ('booked', 'contacted', 'replied', 'unsubscribed', 'duplicate', 'not_a_lead', 'manual'))
);

-- Two families can't hold the same call time.
CREATE UNIQUE INDEX lead_followups_call_at_key
  ON public.lead_followups (call_at) WHERE call_at IS NOT NULL;

CREATE TRIGGER lead_followups_set_updated_at
  BEFORE UPDATE ON public.lead_followups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.lead_followups ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lead_followups FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.lead_followups TO authenticated;
GRANT ALL ON public.lead_followups TO service_role;

CREATE POLICY "Team reads lead followups" ON public.lead_followups
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Team updates lead followups" ON public.lead_followups
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE TABLE public.directory_call_settings (
  id                 boolean PRIMARY KEY DEFAULT true CHECK (id),
  booking_enabled    boolean NOT NULL DEFAULT false,
  followups_enabled  boolean NOT NULL DEFAULT false,
  timezone           text    NOT NULL DEFAULT 'America/Los_Angeles',
  weekly_hours       jsonb   NOT NULL DEFAULT '{}',
  blocked_dates      date[]  NOT NULL DEFAULT '{}',
  slot_minutes       integer NOT NULL DEFAULT 30  CHECK (slot_minutes BETWEEN 15 AND 240),
  min_notice_minutes integer NOT NULL DEFAULT 120 CHECK (min_notice_minutes >= 0),
  days_ahead         integer NOT NULL DEFAULT 10  CHECK (days_ahead BETWEEN 1 AND 60),
  mailing_address    text
);
COMMENT ON COLUMN public.directory_call_settings.weekly_hours IS
  'Local time, e.g. {"mon": [["09:00","12:00"],["13:00","17:00"]]}';
COMMENT ON COLUMN public.directory_call_settings.mailing_address IS
  'Real business mailing address, printed at the foot of follow-up emails. Follow-ups do not send without it.';
INSERT INTO public.directory_call_settings DEFAULT VALUES;

ALTER TABLE public.directory_call_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.directory_call_settings FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.directory_call_settings TO authenticated;
GRANT ALL ON public.directory_call_settings TO service_role;

CREATE POLICY "Team reads call settings" ON public.directory_call_settings
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Admins update call settings" ON public.directory_call_settings
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Stop follow-ups that are no longer needed, then mark and return the emails
-- that are due now. Marking and returning happen in one transaction, so two
-- runs at once can't both send the same email.
--
-- The same person often sends several inquiries (one family sent seven in six
-- minutes), so a booking, a contact or an opt-out on one of them counts for
-- the others, and only the newest inquiry keeps its follow-ups.
CREATE FUNCTION public.claim_due_lead_followups(_now timestamptz DEFAULT now())
RETURNS TABLE (
  lead_id uuid, step text, full_name text, email text,
  inquiry_for_community text, inquiry_for_city text,
  answered boolean, mailing_address text
)
LANGUAGE plpgsql
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  cfg public.directory_call_settings;
  local_now timestamp;
BEGIN
  SELECT * INTO cfg FROM public.directory_call_settings;
  IF NOT coalesce(cfg.followups_enabled, false) OR coalesce(trim(cfg.mailing_address), '') = '' THEN
    RETURN;
  END IF;

  WITH person AS (
    SELECT l.id, l.created_at, l.status, l.lead_type,
           lower(trim(l.email)) AS email_key,
           CASE WHEN length(regexp_replace(l.phone, '\D', '', 'g')) >= 10
                THEN right(regexp_replace(l.phone, '\D', '', 'g'), 10) END AS phone_key
    FROM public.leads l
    WHERE l.created_at > _now - interval '400 days'
  ), verdict AS (
    SELECT f.lead_id, CASE
      WHEN me.lead_type = 'solicitation' THEN 'not_a_lead'
      WHEN f.call_at IS NOT NULL OR EXISTS (
        SELECT 1 FROM person o JOIN public.lead_followups fo ON fo.lead_id = o.id
        WHERE (o.email_key = me.email_key OR o.phone_key = me.phone_key)
          AND fo.call_booked_at > me.created_at - interval '7 days') THEN 'booked'
      WHEN me.status <> 'new' OR EXISTS (
        SELECT 1 FROM person o
        WHERE (o.email_key = me.email_key OR o.phone_key = me.phone_key)
          AND o.lead_type <> 'solicitation' AND o.status <> 'new'
          AND o.created_at > me.created_at - interval '7 days') THEN 'contacted'
      WHEN EXISTS (
        SELECT 1 FROM person o JOIN public.lead_followups fo ON fo.lead_id = o.id
        WHERE o.email_key = me.email_key AND fo.stop_reason = 'unsubscribed') THEN 'unsubscribed'
      WHEN EXISTS (
        SELECT 1 FROM person o JOIN public.lead_followups fo ON fo.lead_id = o.id
        WHERE (o.email_key = me.email_key OR o.phone_key = me.phone_key)
          AND fo.stop_reason IN ('replied', 'manual')
          AND o.created_at > me.created_at - interval '7 days') THEN 'manual'
      WHEN EXISTS (
        SELECT 1 FROM person o JOIN public.lead_followups fo ON fo.lead_id = o.id
        WHERE (o.email_key = me.email_key OR o.phone_key = me.phone_key)
          AND o.lead_type <> 'solicitation'
          AND (o.created_at, o.id) > (me.created_at, me.id)) THEN 'duplicate'
      END AS reason
    FROM public.lead_followups f
    JOIN person me ON me.id = f.lead_id
    WHERE f.stopped_at IS NULL AND f.final_sent_at IS NULL
  )
  UPDATE public.lead_followups f
  SET stopped_at = _now, stop_reason = v.reason
  FROM verdict v
  WHERE v.lead_id = f.lead_id AND v.reason IS NOT NULL
    AND f.stopped_at IS NULL;

  -- Email families in the daytime only.
  local_now := _now AT TIME ZONE cfg.timezone;
  IF local_now::time < time '09:00' OR local_now::time >= time '17:00' THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH due AS (
    SELECT f.lead_id,
      CASE
        WHEN f.next_day_sent_at IS NULL AND l.created_at <= _now - interval '12 hours'
          AND local_now::date - (l.created_at AT TIME ZONE cfg.timezone)::date BETWEEN 1 AND 3
          THEN 'next_day'
        WHEN f.next_day_sent_at <= _now - interval '2 days'
          AND local_now::date - (l.created_at AT TIME ZONE cfg.timezone)::date BETWEEN 4 AND 8
          THEN 'final'
      END AS step
    FROM public.lead_followups f
    JOIN public.leads l ON l.id = f.lead_id
    WHERE f.stopped_at IS NULL AND f.final_sent_at IS NULL AND f.call_at IS NULL
    ORDER BY l.created_at
    FOR UPDATE OF f SKIP LOCKED
  ), marked AS (
    UPDATE public.lead_followups f
    SET next_day_sent_at = CASE WHEN d.step = 'next_day' THEN _now ELSE f.next_day_sent_at END,
        final_sent_at    = CASE WHEN d.step = 'final'    THEN _now ELSE f.final_sent_at END
    FROM due d
    WHERE d.lead_id = f.lead_id AND d.step IS NOT NULL
    RETURNING f.lead_id, d.step, f.assessment_at
  )
  SELECT m.lead_id, m.step, l.full_name, l.email, l.inquiry_for_community,
         l.inquiry_for_city, m.assessment_at IS NOT NULL, cfg.mailing_address
  FROM marked m JOIN public.leads l ON l.id = m.lead_id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_due_lead_followups(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_due_lead_followups(timestamptz) TO service_role;
