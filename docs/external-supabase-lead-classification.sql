-- Sacramento ElderCare Directory: automatic lead classification
-- Run this entire file in the SQL Editor of the EXTERNAL Supabase project
-- used by src/integrations/supabase/client.ts.
-- It is additive: no leads, statuses, notes, or assignments are deleted or changed.

-- 1) Classification fields
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS lead_type text NOT NULL DEFAULT 'needs_review',
  ADD COLUMN IF NOT EXISTS classified_by text NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS classification_reason text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'leads_lead_type_check' AND conrelid = 'public.leads'::regclass
  ) THEN
    ALTER TABLE public.leads ADD CONSTRAINT leads_lead_type_check
      CHECK (lead_type IN ('real_lead', 'solicitation', 'needs_review'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'leads_classified_by_check' AND conrelid = 'public.leads'::regclass
  ) THEN
    ALTER TABLE public.leads ADD CONSTRAINT leads_classified_by_check
      CHECK (classified_by IN ('auto', 'manual'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_leads_lead_type ON public.leads(lead_type);

-- 2) Editable keyword settings
-- Add, edit, or remove rows here later; no function changes or redeploy are needed.
CREATE TABLE IF NOT EXISTS public.lead_classification_keywords (
  keyword text PRIMARY KEY,
  category text NOT NULL CHECK (category IN ('care', 'solicitation')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lead_classification_keywords TO authenticated;
GRANT ALL ON public.lead_classification_keywords TO service_role;

ALTER TABLE public.lead_classification_keywords ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lead_classification_keywords' AND policyname = 'Admins can view classification keywords') THEN
    CREATE POLICY "Admins can view classification keywords"
      ON public.lead_classification_keywords FOR SELECT TO authenticated
      USING ((select public.has_role((select auth.uid()), 'admin')));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lead_classification_keywords' AND policyname = 'Admins can add classification keywords') THEN
    CREATE POLICY "Admins can add classification keywords"
      ON public.lead_classification_keywords FOR INSERT TO authenticated
      WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lead_classification_keywords' AND policyname = 'Admins can edit classification keywords') THEN
    CREATE POLICY "Admins can edit classification keywords"
      ON public.lead_classification_keywords FOR UPDATE TO authenticated
      USING ((select public.has_role((select auth.uid()), 'admin')))
      WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lead_classification_keywords' AND policyname = 'Admins can delete classification keywords') THEN
    CREATE POLICY "Admins can delete classification keywords"
      ON public.lead_classification_keywords FOR DELETE TO authenticated
      USING ((select public.has_role((select auth.uid()), 'admin')));
  END IF;
END $$;

INSERT INTO public.lead_classification_keywords (keyword, category) VALUES
  ('assisted living', 'care'),
  ('memory care', 'care'),
  ('senior care', 'care'),
  ('care home', 'care'),
  ('board and care', 'care'),
  ('board & care', 'care'),
  ('rcfe', 'care'),
  ('placement', 'care'),
  ('my mom', 'care'),
  ('my mother', 'care'),
  ('my dad', 'care'),
  ('my father', 'care'),
  ('my parent', 'care'),
  ('my parents', 'care'),
  ('my grandmother', 'care'),
  ('my grandfather', 'care'),
  ('my husband', 'care'),
  ('my wife', 'care'),
  ('loved one', 'care'),
  ('dementia', 'care'),
  ('alzheimer', 'care'),
  ('alzheimers', 'care'),
  ('alzheimer''s', 'care'),
  ('move in', 'care'),
  ('move-in', 'care'),
  ('tour', 'care'),
  ('respite', 'care'),
  ('cost per month', 'care'),
  ('availability', 'care'),
  ('bed', 'care'),
  ('resident', 'care'),
  ('seo', 'solicitation'),
  ('search engine', 'solicitation'),
  ('rank', 'solicitation'),
  ('ranking', 'solicitation'),
  ('top of google', 'solicitation'),
  ('first page', 'solicitation'),
  ('website design', 'solicitation'),
  ('website redesign', 'solicitation'),
  ('web development', 'solicitation'),
  ('marketing services', 'solicitation'),
  ('lead generation', 'solicitation'),
  ('social media management', 'solicitation'),
  ('backlinks', 'solicitation'),
  ('guest post', 'solicitation'),
  ('we specialize in', 'solicitation'),
  ('we help businesses', 'solicitation'),
  ('our agency', 'solicitation'),
  ('our team can', 'solicitation'),
  ('grow your business', 'solicitation'),
  ('free audit', 'solicitation'),
  ('free quote for your website', 'solicitation'),
  ('cold outreach', 'solicitation'),
  ('partnership', 'solicitation'),
  ('collaboration', 'solicitation'),
  ('i came across your website', 'solicitation'),
  ('crypto', 'solicitation'),
  ('loan', 'solicitation'),
  ('funding', 'solicitation'),
  ('app development', 'solicitation'),
  ('hosting', 'solicitation'),
  ('link building', 'solicitation'),
  ('virtual assistant', 'solicitation'),
  ('payment processing', 'solicitation')
ON CONFLICT (keyword) DO NOTHING;

COMMENT ON TABLE public.lead_classification_keywords IS
  'Edit keyword and category rows to tune automatic lead classification. Care matches always win over solicitation matches.';

-- 3) One classifier used by inserts, permitted auto updates, and the backfill
CREATE OR REPLACE FUNCTION public.classify_lead()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_text text;
  normalized_message text;
  care_matches text[];
  solicitation_matches text[];
BEGIN
  -- A person's manual classification is locked against every automatic rule.
  IF NEW.classified_by = 'manual' THEN
    RETURN NEW;
  END IF;

  NEW.classified_by := 'auto';

  -- Include every family-supplied text field. company_name and business_name
  -- are read defensively so this also works if either column is added later.
  normalized_text := regexp_replace(
    lower(concat_ws(' ',
      NEW.full_name,
      NEW.email,
      NEW.message,
      NEW.relationship,
      NEW.care_type,
      NEW.move_in_timeline,
      NEW.budget_range,
      NEW.inquiry_for_community,
      NEW.inquiry_for_city,
      NEW.source_page,
      to_jsonb(NEW)->>'company_name',
      to_jsonb(NEW)->>'business_name'
    )),
    '[^a-z0-9]+', ' ', 'g'
  );
  normalized_message := regexp_replace(lower(coalesce(NEW.message, '')), '[^a-z0-9]+', ' ', 'g');

  SELECT array_agg(k.keyword ORDER BY k.keyword)
    INTO care_matches
  FROM public.lead_classification_keywords AS k
  WHERE k.category = 'care'
    AND strpos(
      ' ' || normalized_text || ' ',
      ' ' || regexp_replace(lower(k.keyword), '[^a-z0-9]+', ' ', 'g') || ' '
    ) > 0;

  SELECT array_agg(k.keyword ORDER BY k.keyword)
    INTO solicitation_matches
  FROM public.lead_classification_keywords AS k
  WHERE k.category = 'solicitation'
    AND strpos(
      ' ' || normalized_text || ' ',
      ' ' || regexp_replace(lower(k.keyword), '[^a-z0-9]+', ' ', 'g') || ' '
    ) > 0;

  -- Care always wins, even when marketing language is also present.
  IF coalesce(array_length(care_matches, 1), 0) > 0 THEN
    NEW.lead_type := 'real_lead';
    NEW.classification_reason := 'Matched care: ' || array_to_string(care_matches[1:5], ', ');
  ELSIF coalesce(array_length(solicitation_matches, 1), 0) > 0 THEN
    NEW.lead_type := 'solicitation';
    NEW.classification_reason := 'Matched solicitation: ' || array_to_string(solicitation_matches[1:5], ', ');
  ELSE
    NEW.lead_type := 'needs_review';
    IF length(trim(normalized_message)) < 12 THEN
      NEW.classification_reason := 'Needs review: empty or very short message, with no keyword match';
    ELSE
      NEW.classification_reason := 'Needs review: no care or solicitation keywords matched';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.classify_lead() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS leads_classify_before_write ON public.leads;
CREATE TRIGGER leads_classify_before_write
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.classify_lead();

-- 4) Let the notification function check the saved, trigger-assigned type.
-- Only a boolean is exposed; no lead contents or contact details are returned.
CREATE OR REPLACE FUNCTION public.should_notify_lead(_lead_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (SELECT lead_type <> 'solicitation' FROM public.leads WHERE id = _lead_id),
    true
  );
$$;

REVOKE ALL ON FUNCTION public.should_notify_lead(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.should_notify_lead(uuid) TO anon, authenticated, service_role;

-- 5) Backfill existing automatic rows through the exact same trigger rules.
UPDATE public.leads
SET lead_type = lead_type
WHERE classified_by <> 'manual';

-- The SQL Editor returns the existing-lead totals after the backfill.
SELECT lead_type, count(*) AS lead_count
FROM public.leads
GROUP BY lead_type
ORDER BY lead_type;
