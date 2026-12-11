-- Sacramento ElderCare Directory: message-first lead classification v4
-- Copy ALL contents into the same SQL Editor used for the previous setup.
-- Run once, then reload Admin > Leads. Safe to run again.
BEGIN;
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
  ('payment processing', 'solicitation'),
  ('top of search results', 'solicitation'),
  ('putting businesses', 'solicitation'),
  ('new customers', 'solicitation'),
  ('more customers', 'solicitation'),
  ('businesses like yours', 'solicitation'),
  ('business like yours', 'solicitation'),
  ('synergy', 'solicitation'),
  ('backing of businesses', 'solicitation'),
  ('right person to talk', 'solicitation'),
  ('book a call', 'solicitation'),
  ('decision maker', 'solicitation'),
  ('virtual team', 'solicitation'),
  ('virtual teams', 'solicitation'),
  ('customer acquisition', 'solicitation'),
  ('generate customers', 'solicitation'),
  ('outsourcing', 'solicitation'),
  ('reply yes', 'solicitation'),
  ('reply stop', 'solicitation'),
  ('respond yes', 'solicitation'),
  ('unsubscribe', 'solicitation'),
  ('position your brand', 'solicitation'),
  ('your brand above competitors', 'solicitation'),
  ('your business should show up first', 'solicitation')
ON CONFLICT (keyword) DO NOTHING;

COMMENT ON TABLE public.lead_classification_keywords IS
  'Message-first rules: explicit sales pitches beat care terms; conflicting care requests need review. Blank messages use family relationship, care type and budget as supporting evidence.';

-- 3) One classifier used by inserts, permitted auto updates, and the backfill
CREATE OR REPLACE FUNCTION public.classify_lead()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  msg text;
  business_context text;
  relationship_value text;
  care_value text;
  budget_value text;
  care_matches text[];
  sales_matches text[];
  context_matches text[];
  care_request boolean;
  explicit_pitch boolean;
  weak_outreach boolean;
  visibility_pitch boolean;
  low_budget boolean;
  family_relationship boolean;
BEGIN
  IF NEW.classified_by = 'manual' THEN
    RETURN NEW;
  END IF;
  NEW.classified_by := 'auto';
  msg := trim(regexp_replace(lower(coalesce(NEW.message, '')), '[^a-z0-9]+', ' ', 'g'));
  relationship_value := lower(trim(coalesce(NEW.relationship, '')));
  care_value := lower(trim(coalesce(NEW.care_type, '')));
  budget_value := lower(trim(coalesce(NEW.budget_range, '')));
  -- Do not scan URLs, city/community names or dropdowns for marketing words.
  business_context := regexp_replace(lower(concat_ws(' ',
    to_jsonb(NEW)->>'company_name', to_jsonb(NEW)->>'business_name'
  )), '[^a-z0-9]+', ' ', 'g');

  SELECT array_agg(keyword ORDER BY keyword) INTO care_matches
  FROM public.lead_classification_keywords
  WHERE category = 'care' AND strpos(' ' || msg || ' ',
    ' ' || regexp_replace(lower(keyword), '[^a-z0-9]+', ' ', 'g') || ' ') > 0;
  SELECT array_agg(keyword ORDER BY keyword) INTO sales_matches
  FROM public.lead_classification_keywords
  WHERE category = 'solicitation' AND strpos(' ' || msg || ' ',
    ' ' || regexp_replace(lower(keyword), '[^a-z0-9]+', ' ', 'g') || ' ') > 0;
  SELECT array_agg(keyword ORDER BY keyword) INTO context_matches
  FROM public.lead_classification_keywords
  WHERE category = 'solicitation' AND strpos(' ' || business_context || ' ',
    ' ' || regexp_replace(lower(keyword), '[^a-z0-9]+', ' ', 'g') || ' ') > 0;

  -- A care word is not care intent. Require a personal care statement or
  -- an actual question/request concerning care, pricing, tours or availability.
  care_request :=
    msg ~ '\m(my (mom|mother|dad|father|parent|parents|grandmother|grandfather|husband|wife)|our (mother|father|parent|parents)|i|we)\M.{0,100}\m(need|needs|looking|seeking|has|have|requires|require|help|find)\M'
      AND coalesce(cardinality(care_matches), 0) > 0
    OR msg ~ '\m(looking for|seeking|need|needs|interested in|information about|pricing for|cost of|cost for|availability for|tour of)\M.{0,65}\m(assisted living|memory care|senior care|care home|board and care|board care|rcfe|respite)\M'
    OR msg ~ '\m(can|could|would|want|like|schedule|arrange|book)\M.{0,35}\mtour\M'
    OR msg ~ '\m(do you have|is there|what is|what are|how much|any)\M.{0,60}\m(availability|available rooms|available beds|openings|cost per month|monthly cost|assisted living|memory care)\M';

  -- Commercial visibility promises are sales intent, not care requests.
  -- Require a business/brand target plus an offer or ranking promise, not
  -- standalone words like customers or competitors in a family inquiry.
  visibility_pitch :=
    msg ~ '\m(we can|we will|we could|i can|i will|let us|our team)\M.{0,80}\m(position|rank|promote|boost|put|place|get|make)\M.{0,60}\m(your brand|your business|your website|your company|your facility)\M.{0,100}\m(above competitors|ahead of competitors|above your competitors|ahead of your competitors|show up first|appear first|rank first|top of|search results|search rankings|search visibility|online visibility)\M'
    OR msg ~ '\m(your business|your brand|your website|your company|your facility)\M.{0,45}\m(should|could|will|can)\M.{0,35}\m(show up first|appear first|rank first|outrank competitors)\M';

  -- These are explicit commercial pitches, even if they mention senior care.
  explicit_pitch := msg ~ '\m(we specialize in|we help businesses|our agency|our team can|grow your business|businesses like yours|business like yours|top of search results|putting businesses|new customers|more customers|customer acquisition|generate customers|virtual assistant|virtual team|virtual teams|outsourcing|backing of businesses|synergy|reply yes|reply stop|respond yes|unsubscribe)\M'
    OR msg ~ '\m(we offer|i offer|we provide|i provide|we sell|our services)\M.{0,100}\m(seo|marketing|website|web design|funding|loan|customers|virtual|lead generation)\M';
  weak_outreach := msg ~ '\m(good day|quick question|quick questions|customers|offers)\M';
  family_relationship := relationship_value IN ('parent', 'spouse', 'other relative');
  low_budget := budget_value ~ '^(under|below|less than)' OR budget_value ~ '^\$?3,?000( / mo| per month)?$';

  IF visibility_pitch THEN
    NEW.lead_type := 'solicitation';
    NEW.classification_reason := 'Marketing: message offers business/brand promotion or promises first-place search visibility';
  ELSIF explicit_pitch THEN
    NEW.lead_type := 'solicitation';
    NEW.classification_reason := 'Marketing: explicit business pitch or reply/stop outreach in message'
      || CASE WHEN coalesce(cardinality(sales_matches), 0) > 0 THEN ': ' || array_to_string(sales_matches[1:5], ', ') ELSE '' END;
  ELSIF care_request AND coalesce(cardinality(sales_matches), 0) > 0 THEN
    NEW.lead_type := 'needs_review';
    NEW.classification_reason := 'Needs review: care request and possible marketing language both appear in message: ' || array_to_string(sales_matches[1:5], ', ');
  ELSIF care_request THEN
    NEW.lead_type := 'real_lead';
    NEW.classification_reason := 'Real lead: care request in message'
      || CASE WHEN coalesce(cardinality(care_matches), 0) > 0 THEN ': ' || array_to_string(care_matches[1:5], ', ') ELSE '' END
      || '; relationship and budget do not override it';
  ELSIF coalesce(cardinality(sales_matches), 0) > 0 THEN
    NEW.lead_type := 'solicitation';
    NEW.classification_reason := 'Marketing: solicitation language without a care request in message: ' || array_to_string(sales_matches[1:5], ', ');
  ELSIF coalesce(cardinality(context_matches), 0) > 0 THEN
    NEW.lead_type := 'needs_review';
    NEW.classification_reason := 'Needs review: possible business-related submission details, but no clear care request';
  ELSIF msg = '' AND family_relationship
    AND care_value IN ('assisted living', 'memory care', 'board & care home', 'board and care', 'board & care')
    AND budget_value ~ '[0-9]' AND NOT low_budget THEN
    NEW.lead_type := 'real_lead';
    NEW.classification_reason := 'Likely family inquiry: blank message, family relationship, care type and stated monthly budget';
  ELSE
    NEW.lead_type := 'needs_review';
    NEW.classification_reason := 'Needs review: ' ||
      CASE WHEN msg = '' THEN 'blank message; insufficient supporting family/care/budget evidence'
           WHEN weak_outreach THEN 'generic outreach wording without a clear care request or proven sales pitch'
           WHEN coalesce(cardinality(care_matches), 0) > 0 THEN 'care terms appear but no clear care request'
           ELSE 'no clear care request or sales pitch in message; care-related form fields alone are insufficient' END
      || CASE WHEN relationship_value = 'self' THEN '; Self is a caution signal, not proof of marketing' ELSE '' END
      || CASE WHEN low_budget THEN '; lowest budget is a caution signal, not proof of marketing' ELSE '' END;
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

COMMIT;

-- The SQL Editor returns the existing-lead totals after the backfill.
SELECT lead_type, count(*) AS lead_count
FROM public.leads
GROUP BY lead_type
ORDER BY lead_type;
