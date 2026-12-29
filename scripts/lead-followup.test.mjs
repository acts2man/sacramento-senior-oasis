import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanAnswers, describeAnswers, prefillFromLead } from '../supabase/functions/_shared/assessment.ts';
import { callIcs, formatCallTime, localToUtc, openSlots } from '../supabase/functions/_shared/schedule.ts';
import {
  callBookedEmail, confirmationEmail, finalEmail, firstName, nextDayEmail, topic,
} from '../supabase/functions/_shared/familyEmails.ts';

const TZ = 'America/Los_Angeles';
const settings = {
  booking_enabled: true,
  timezone: TZ,
  weekly_hours: { mon: [['09:00', '10:00']], tue: [['09:00', '09:15'], ['13:00', '14:00']] },
  blocked_dates: [],
  slot_minutes: 30,
  min_notice_minutes: 120,
  days_ahead: 7,
};
// Sunday, Dec 27 2026, noon Pacific.
const sunday = Date.parse('2026-12-27T20:00:00Z');
const lead = {
  id: '11111111-1111-4111-8111-111111111111',
  full_name: 'Dana Smith',
  phone: '(916) 555-0100',
  inquiry_for_community: 'Oak & Pine <Villa>',
  inquiry_for_city: null,
};

test('local times convert to UTC in winter, summer and on the DST change days', () => {
  const iso = (d, t) => new Date(localToUtc(d, t, TZ)).toISOString();
  assert.equal(iso('2026-12-28', '09:00'), '2026-12-28T17:00:00.000Z');
  assert.equal(iso('2026-07-01', '09:00'), '2026-07-01T16:00:00.000Z');
  assert.equal(iso('2027-03-14', '09:00'), '2027-03-14T16:00:00.000Z');
  assert.equal(iso('2026-11-01', '09:00'), '2026-11-01T17:00:00.000Z');
});

test('open slots follow the weekly hours and end before closing time', () => {
  assert.deepEqual(openSlots(settings, [], sunday), [
    { date: '2026-12-28', slots: ['2026-12-28T17:00:00.000Z', '2026-12-28T17:30:00.000Z'] },
    { date: '2026-12-29', slots: ['2026-12-29T17:00:00.000Z', '2026-12-29T21:00:00.000Z', '2026-12-29T21:30:00.000Z'] },
  ]);
});

test('taken times, blocked dates, short notice and the off switch remove slots', () => {
  const taken = openSlots(settings, ['2026-12-28T17:00:00+00:00'], sunday);
  assert.deepEqual(taken[0].slots, ['2026-12-28T17:30:00.000Z']);
  const blocked = openSlots({ ...settings, blocked_dates: ['2026-12-28'] }, [], sunday);
  assert.deepEqual(blocked.map((d) => d.date), ['2026-12-29']);
  // 7:15 AM Monday: 9:00 is inside the two-hour notice, 9:30 is not.
  const monday = openSlots(settings, [], Date.parse('2026-12-28T15:15:00Z'));
  assert.deepEqual(monday[0].slots, ['2026-12-28T17:30:00.000Z']);
  assert.deepEqual(openSlots({ ...settings, booking_enabled: false }, [], sunday), []);
});

test('late evening Pacific still starts from the Pacific day, not the UTC day', () => {
  // 10 PM Monday Pacific is already Tuesday in UTC.
  const days = openSlots(settings, [], Date.parse('2026-12-29T06:00:00Z'));
  assert.equal(days[0].date, '2026-12-29');
});

test('call time reads naturally', () => {
  assert.equal(formatCallTime('2026-12-29T18:00:00Z'), 'Tuesday, December 29 at 10:00 AM Pacific time');
});

test('calendar file escapes text, folds long lines and keeps one uid', () => {
  const ics = callIcs({
    leadId: lead.id, callAt: '2026-12-29T18:00:00Z', sequence: 2, now: sunday,
    summary: 'Call Dana, Smith; x\nBEGIN:VEVENT', description: 'é'.repeat(100),
  });
  assert.match(ics, /SUMMARY:Call Dana\\, Smith\\; x BEGIN:VEVENT\r\n/);
  assert.equal(ics.match(/^BEGIN:VEVENT/gm).length, 1);
  assert.match(ics, /DTSTART:20261229T180000Z\r\nDTEND:20261229T181500Z/);
  assert.match(ics, /SEQUENCE:2/);
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
});

test('answers keep only known questions and offered options', () => {
  assert.deepEqual(
    cleanAnswers({
      who: 'My mom', help: ['Taking medicine', '<script>', 'Bathing or dressing'], memory: 'made up',
      area: `  near \n Roseville ${'x'.repeat(300)}`, extra: 'no',
    }),
    {
      who: 'My mom', help: ['Bathing or dressing', 'Taking medicine'],
      area: `near Roseville ${'x'.repeat(300)}`.slice(0, 200),
    },
  );
  for (const bad of [null, 'x', [], {}, { who: 5, help: 'Taking medicine' }]) assert.equal(cleanAnswers(bad), null);
});

test('answers describe themselves in order and prefill from the inquiry', () => {
  assert.deepEqual(describeAnswers({ budget: 'Not sure yet', who: 'My dad' }), [['Who needs care', 'My dad'], ['Budget', 'Not sure yet']]);
  assert.deepEqual(
    prefillFromLead({ relationship: 'Spouse', move_in_timeline: 'Within 30 days', budget_range: '$3,000 – $4,500 / mo', inquiry_for_city: 'Roseville' }),
    { who: 'My spouse or partner', timing: 'Within 30 days', area: 'Roseville', budget: '$3,000 – $4,500 / mo' },
  );
  // "Parent" doesn't say which parent, so it is left for the family to pick.
  assert.deepEqual(prefillFromLead({ relationship: 'Parent' }), {});
});

test('emails never carry a link or message typed into the name or place fields', () => {
  assert.equal(firstName({ full_name: 'http://evil.com now' }), null);
  assert.equal(firstName({ full_name: 'evil.com Smith' }), null);
  assert.equal(firstName({ full_name: 'José O’Neil' }), 'José');
  assert.equal(topic({ ...lead, inquiry_for_community: 'Win at www.evil.com' }), null);
  assert.equal(topic({ ...lead, inquiry_for_community: null, inquiry_for_city: 'Roseville' }), 'senior care in Roseville');
});

test('family emails escape HTML and link to this lead', () => {
  const all = [
    confirmationEmail(lead, true), nextDayEmail(lead, { answered: false, mailingAddress: 'PO Box 1' }),
    finalEmail(lead, { mailingAddress: 'PO Box 1' }), callBookedEmail(lead, '2026-12-29T18:00:00Z', false),
  ];
  // The place name has angle brackets, so it is treated as not a real name.
  const amp = confirmationEmail({ ...lead, inquiry_for_community: 'Oak & Pine' }, true);
  assert.match(amp.html, /about Oak &amp; Pine\./);
  assert.match(amp.text, /about Oak & Pine\./);
  for (const e of all) {
    assert.doesNotMatch(e.html, /<Villa>/);
    assert.match(e.html, new RegExp(`/next-steps/${lead.id}`));
    assert.match(e.text, new RegExp(`/next-steps/${lead.id}`));
    assert.doesNotMatch(e.html + e.text + e.subject, /troy/i);
    assert.doesNotMatch(e.html + e.text + e.subject, /undefined|null|\[city\]/);
  }
});

test('only follow-ups carry the stop link and mailing address', () => {
  const opts = { answered: false, mailingAddress: 'PO Box 1, Sacramento' };
  for (const e of [nextDayEmail(lead, opts), finalEmail(lead, opts)]) {
    assert.match(e.html, /step=stop/);
    assert.match(e.text, /PO Box 1, Sacramento/);
  }
  assert.doesNotMatch(confirmationEmail(lead, true).html, /step=stop/);
});

test('confirmation offers booking only when call times are open', () => {
  assert.match(confirmationEmail(lead, true).text, /Pick a time for a 15-minute call/);
  const closed = confirmationEmail(lead, false);
  assert.doesNotMatch(closed.text, /Pick a time/);
  assert.match(closed.text, /A senior advisor will call you as soon as possible/);
});

test('next-day email drops the questions link once they are answered', () => {
  assert.match(nextDayEmail(lead, { answered: false }).text, /step=questions/);
  assert.doesNotMatch(nextDayEmail(lead, { answered: true }).text, /step=questions/);
});
