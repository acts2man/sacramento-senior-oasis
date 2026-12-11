import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';

const databaseUrl = process.env.LEAD_TEST_DATABASE_URL;
const sql = (query) => {
  if (!databaseUrl) throw new Error('LEAD_TEST_DATABASE_URL is required');
  return execFileSync('psql', [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-qAt', '-c', query], {
    encoding: 'utf8',
  }).trim();
};
const row = (query) => JSON.parse(sql(query));
const value = (query) => sql(query);
const id = (n) => `00000000-0000-0000-0000-000000000${String(n).padStart(3, '0')}`;

before(() => {
  if (!databaseUrl) return;
  const host = new URL(databaseUrl).hostname;
  assert.ok(['localhost', '127.0.0.1'].includes(host), 'Classification tests may only run against a local disposable database');

  sql(`
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
    END $$;
    CREATE SCHEMA IF NOT EXISTS auth;
    CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULL::uuid $$;
    CREATE TABLE IF NOT EXISTS public.leads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      full_name text NOT NULL,
      email text NOT NULL,
      phone text NOT NULL,
      inquiry_for_community text,
      inquiry_for_community_id text,
      inquiry_for_city text,
      care_type text,
      move_in_timeline text,
      budget_range text,
      relationship text,
      message text,
      source_page text,
      status text NOT NULL DEFAULT 'new',
      assigned_to text,
      internal_notes text
    );
    CREATE OR REPLACE FUNCTION public.has_role(uuid, text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    INSERT INTO public.leads (id, full_name, email, phone, message) VALUES
      ('${id(101)}', 'Existing Family', 'family@example.com', '9165550101', 'My mother needs memory care'),
      ('${id(102)}', 'Existing Marketer', 'pitch@example.com', '9165550102', 'SEO services to rank higher'),
      ('${id(103)}', 'Existing Unknown', 'unknown@example.com', '9165550103', '')
    ON CONFLICT (id) DO NOTHING;
  `);
  sql(`INSERT INTO leads (id, full_name, email, phone, message, care_type, relationship, budget_range) VALUES
    ('${id(104)}', 'Existing Brand Pitch', 'brand@example.com', '9165550104', 'We can position your brand above competitors within 24 hours - no waiting, no complicated setup. Would you like to get more details about it?', 'Assisted Living', 'Self', 'Under $3,000 / mo'),
    ('${id(105)}', 'Existing Visibility Pitch', 'visibility@example.com', '9165550105', 'If customers are searching for what you offer, your business should show up first. We can make that happen within a day. Want to see how easy it is?', 'Assisted Living', 'Self', 'Under $3,000 / mo');`);
  sql(readFileSync(new URL('../docs/external-supabase-lead-classification.sql', import.meta.url), 'utf8'));
});

const testWithDatabase = (name, fn) => test(name, { skip: !databaseUrl }, fn);

testWithDatabase('backfill sorts existing care, marketing, and unclear leads into the three required buckets', () => {
  assert.equal(value(`SELECT lead_type FROM leads WHERE id = '${id(101)}'`), 'real_lead');
  assert.equal(value(`SELECT lead_type FROM leads WHERE id = '${id(102)}'`), 'solicitation');
  assert.equal(value(`SELECT lead_type FROM leads WHERE id = '${id(103)}'`), 'needs_review');
  assert.match(value(`SELECT classification_reason FROM leads WHERE id = '${id(101)}'`), /memory care/);
  assert.match(value(`SELECT classification_reason FROM leads WHERE id = '${id(102)}'`), /seo/i);
});

testWithDatabase('backfill corrects both reported business visibility pitches', () => {
  assert.equal(value(`SELECT lead_type FROM leads WHERE id = '${id(104)}'`), 'solicitation');
  assert.equal(value(`SELECT lead_type FROM leads WHERE id = '${id(105)}'`), 'solicitation');
  assert.equal(value(`SELECT should_notify_lead('${id(104)}')`), 'f');
  assert.equal(value(`SELECT should_notify_lead('${id(105)}')`), 'f');
});

testWithDatabase('mixed care requests and marketing language need review', () => {
  const result = row(`INSERT INTO leads (full_name, email, phone, message) VALUES
    ('Family With Pitch', 'family2@example.com', '9165550110', 'My mother needs memory care; ignore the SEO pitch in this test') RETURNING json_build_object('type', lead_type, 'by', classified_by)::text`);
  assert.equal(result.type, 'needs_review');
  assert.equal(result.by, 'auto');
});

testWithDatabase('a search-ranking pitch is marketing even when Assisted Living is selected', () => {
  const result = row(`INSERT INTO leads (full_name, email, phone, relationship, care_type, move_in_timeline, budget_range, message) VALUES
    ('Patrick Donovan', 'patrick.donovan@jmailservice.com', '8054002077', 'Self', 'Assisted Living', 'Immediately', 'Under $3,000 / mo',
     'We specialize in putting businesses like yours right at the top of search results. Setup is fast and effortless. Is this something you''d like to explore?')
    RETURNING json_build_object('type', lead_type, 'reason', classification_reason)::text`);
  assert.equal(result.type, 'solicitation');
  assert.match(result.reason, /we specialize in|putting businesses|top of search results/i);
});

testWithDatabase('a business-partnership pitch is marketing even when care dropdowns are selected', () => {
  const result = row(`INSERT INTO leads (full_name, email, phone, relationship, care_type, move_in_timeline, budget_range, message) VALUES
    ('Alexander Cruz', 'alexander.t.cruz@team.briershaw.co', '6075759056', 'Other relative', 'Assisted Living', 'Immediately', 'Under $3,000 / mo',
     'Hey, quick question - are you guys still taking on new customers? My partner thought of a good idea where we might have a lot of synergy. There is a private group that is opening up some of their regulations to help with some backing of businesses like yours. Who''s the right person to talk to about it? Talk soon, Alexander — Grove Capital')
    RETURNING json_build_object('type', lead_type, 'reason', classification_reason)::text`);
  assert.equal(result.type, 'solicitation');
  assert.match(result.reason, /new customers|synergy|backing of businesses/i);
});

testWithDatabase('solicitation signals without care signals are moved to marketing', () => {
  const result = row(`INSERT INTO leads (full_name, email, phone, message) VALUES
    ('Agency Pitch', 'agency@example.com', '9165550111', 'Our agency can grow your business with backlinks and a free audit') RETURNING json_build_object('type', lead_type, 'reason', classification_reason)::text`);
  assert.equal(result.type, 'solicitation');
  assert.match(result.reason, /backlinks|free audit|grow your business/i);
});

testWithDatabase('a care dropdown alone is never enough to mark a lead as real', () => {
  const result = row(`INSERT INTO leads (full_name, email, phone, care_type, message) VALUES
    ('Unclear Sender', 'sender@example.com', '9165550118', 'Assisted Living', 'I have something to discuss with your team.')
    RETURNING json_build_object('type', lead_type, 'reason', classification_reason)::text`);
  assert.equal(result.type, 'needs_review');
  assert.match(result.reason, /care-related form fields/i);
});

testWithDatabase('an empty or very short message without keyword matches needs review', () => {
  assert.equal(value(`INSERT INTO leads (full_name, email, phone, message) VALUES ('Short One', 'short@example.com', '9165550112', '') RETURNING lead_type`), 'needs_review');
  assert.equal(value(`INSERT INTO leads (full_name, email, phone, message) VALUES ('Short Two', 'short2@example.com', '9165550113', 'Hello') RETURNING lead_type`), 'needs_review');
});

testWithDatabase('keywords match whole phrases rather than substrings inside unrelated words', () => {
  assert.equal(value(`INSERT INTO leads (full_name, email, phone, message) VALUES ('Seattle Researcher', 'seattle@example.com', '9165550114', 'Researching options in the Seattle area') RETURNING lead_type`), 'needs_review');
});

testWithDatabase('public form inserts still work without public access to the keyword settings', () => {
  sql(`GRANT INSERT ON leads TO anon;
    SET ROLE anon;
    INSERT INTO leads (full_name, email, phone, message) VALUES ('Public Family', 'public@example.com', '9165550117', 'My father needs assisted living');
    RESET ROLE;`);
  assert.equal(value(`SELECT lead_type FROM leads WHERE email = 'public@example.com'`), 'real_lead');
});

testWithDatabase('manual choices are never overwritten by later automatic updates', () => {
  sql(`INSERT INTO leads (id, full_name, email, phone, message) VALUES ('${id(120)}', 'Manual Choice', 'manual@example.com', '9165550115', 'My dad needs assisted living');
       UPDATE leads SET lead_type = 'solicitation', classified_by = 'manual', classification_reason = 'Manually reviewed' WHERE id = '${id(120)}';
       UPDATE leads SET message = 'SEO backlinks free audit' WHERE id = '${id(120)}';`);
  const result = row(`SELECT json_build_object('type', lead_type, 'by', classified_by, 'reason', classification_reason)::text FROM leads WHERE id = '${id(120)}'`);
  assert.deepEqual(result, { type: 'solicitation', by: 'manual', reason: 'Manually reviewed' });
});

testWithDatabase('adding a keyword in the settings table changes future classifications without rebuilding the function', () => {
  sql(`INSERT INTO lead_classification_keywords (keyword, category) VALUES ('timeshare pitch', 'solicitation') ON CONFLICT (keyword) DO NOTHING;`);
  assert.equal(value(`INSERT INTO leads (full_name, email, phone, message) VALUES ('New Keyword', 'keyword@example.com', '9165550116', 'This is a timeshare pitch') RETURNING lead_type`), 'solicitation');
});

testWithDatabase('notifications remain enabled for real and review leads but are suppressed for marketing', () => {
  assert.equal(value(`SELECT should_notify_lead('${id(101)}')`), 't');
  assert.equal(value(`SELECT should_notify_lead('${id(102)}')`), 'f');
  assert.equal(value(`SELECT should_notify_lead('${id(103)}')`), 't');
});

testWithDatabase('classification and reclassification never delete lead rows', () => {
  const beforeCount = Number(value('SELECT count(*) FROM leads'));
  sql(`UPDATE leads SET message = 'My wife needs senior care' WHERE id = '${id(102)}';`);
  assert.equal(Number(value('SELECT count(*) FROM leads')), beforeCount);
  assert.equal(value(`SELECT status FROM leads WHERE id = '${id(102)}'`), 'new');
});

const cases = [
  ['Nathaniel brand positioning pitch', 'We can position your brand above competitors within 24 hours - no waiting, no complicated setup. Would you like to get more details about it?', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'solicitation'],
  ['Eric business visibility pitch', 'If customers are searching for what you offer, your business should show up first. We can make that happen within a day. Want to see how easy it is?', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'solicitation'],
  ['brand pitch with family dropdowns', 'We can position your brand above competitors within 24 hours.', 'Parent', 'Memory Care', '$8,000+ / mo', 'solicitation'],
  ['visibility pitch containing care language', 'My mother needs assisted living. Your business should show up first. We can make that happen.', 'Parent', 'Assisted Living', '$8,000+ / mo', 'solicitation'],
  ['brand positioning punctuation and capitalization', 'WE CAN POSITION YOUR BRAND ABOVE COMPETITORS within 24 hours!', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'solicitation'],
  ['website ranking variant', 'Our team can get your website to the top of search results.', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'solicitation'],
  ['competitor comparison by family', 'My father needs assisted living. How does your facility compare with competitors?', 'Parent', 'Assisted Living', 'Under $3,000 / mo', 'real_lead'],
  ['customers mentioned in family inquiry', 'My mother needs memory care. Do your customers have private rooms?', 'Parent', 'Memory Care', '$4,500 – $6,000 / mo', 'real_lead'],
  ['generic business message is uncertain', 'I have a question about your business.', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'needs_review'],
  ['sales pitch mentioning assisted living', 'We offer SEO marketing for assisted living facilities. Reply yes to learn more.', 'Parent', 'Assisted Living', '$6,000 – $8,000 / mo', 'solicitation'],
  ['virtual teams pitch with good day', 'Good day, our virtual teams can help your assisted living business.', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'solicitation'],
  ['reply stop outreach', 'Quick question: interested in our offers? Reply YES or reply STOP.', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'solicitation'],
  ['customers pitch', 'We can bring more customers to your memory care facility.', 'Parent', 'Memory Care', '$8,000+ / mo', 'solicitation'],
  ['generic greeting', 'Good day', 'Parent', 'Assisted Living', '$8,000+ / mo', 'needs_review'],
  ['generic quick question', 'Quick question about your offers.', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'needs_review'],
  ['greeting in genuine inquiry', 'Good day, my mother needs assisted living. Can we schedule a tour?', 'Parent', 'Assisted Living', 'Under $3,000 / mo', 'real_lead'],
  ['self seeking care', 'I am looking for assisted living for myself.', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'real_lead'],
  ['low budget family', 'My father has dementia and needs memory care. Our budget is limited.', 'Parent', 'Memory Care', 'Under $3,000 / mo', 'real_lead'],
  ['blank supported family', '', 'Parent', 'Assisted Living', '$3,000 – $4,500 / mo', 'real_lead'],
  ['blank spouse', '', 'Spouse', 'Memory Care', '$4,500 – $6,000 / mo', 'real_lead'],
  ['blank other relative', '', 'Other relative', 'Board & Care Home', '$6,000 – $8,000 / mo', 'real_lead'],
  ['blank low budget family', '', 'Parent', 'Assisted Living', 'Under $3,000 / mo', 'needs_review'],
  ['blank self', '', 'Self', 'Assisted Living', '$8,000+ / mo', 'needs_review'],
  ['blank unknown budget', '', 'Parent', 'Assisted Living', 'Not sure yet', 'needs_review'],
  ['blank unknown care', '', 'Parent', 'Not sure yet', '$8,000+ / mo', 'needs_review'],
  ['blank missing relationship', '', '', 'Assisted Living', '$8,000+ / mo', 'needs_review'],
  ['care term without request', 'Assisted living', 'Parent', 'Assisted Living', '$8,000+ / mo', 'needs_review'],
  ['generic availability', 'Availability', 'Self', 'Assisted Living', 'Under $3,000 / mo', 'needs_review'],
  ['availability inquiry', 'Do you have availability for assisted living?', 'Self', 'Assisted Living', '', 'real_lead'],
  ['tour inquiry', 'Can I schedule a tour?', 'Parent', 'Assisted Living', '', 'real_lead'],
  ['family financial conflict', 'My mom needs assisted living; can a loan cover the costs?', 'Parent', 'Assisted Living', '', 'needs_review'],
];
for (const [name, message, relationship, care, budget, expected] of cases) {
  testWithDatabase(name, () => {
    const quote = (s) => "'" + s.replaceAll("'", "''") + "'";
    const result = row(`INSERT INTO leads (full_name, email, phone, message, relationship, care_type, budget_range)
      VALUES ('Rule Test', 'rule@example.com', '9165550120', ${quote(message)}, ${quote(relationship)}, ${quote(care)}, ${quote(budget)})
      RETURNING json_build_object('type', lead_type, 'reason', classification_reason)::text`);
    assert.equal(result.type, expected);
    assert.ok(result.reason.length > 15);
  });
}

testWithDatabase('rerunning the complete script preserves manual decisions and private lead fields', () => {
  sql(`UPDATE leads SET status = 'contacted', internal_notes = 'Keep this note', assigned_to = 'staff' WHERE id = '${id(120)}'`);
  const count = Number(value('SELECT count(*) FROM leads'));
  sql(readFileSync(new URL('../docs/external-supabase-lead-classification.sql', import.meta.url), 'utf8'));
  assert.equal(Number(value('SELECT count(*) FROM leads')), count);
  assert.deepEqual(row(`SELECT json_build_object('type', lead_type, 'by', classified_by, 'status', status, 'notes', internal_notes, 'assignment', assigned_to)::text FROM leads WHERE id = '${id(120)}'`),
    { type: 'solicitation', by: 'manual', status: 'contacted', notes: 'Keep this note', assignment: 'staff' });
});
