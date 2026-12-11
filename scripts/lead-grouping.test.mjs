import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupLeads } from '../src/lib/leadGrouping.mjs';
const lead = (id, email, phone, type = 'real_lead', day = 1) => ({ id, email, phone, lead_type: type, created_at: `2026-12-0${day}T12:00:00Z`, message: `Message ${id}`, inquiry_for_community: `Location ${id}` });
test('four locations with same email count as one and preserve messages', () => {
  const input = [1,2,3,4].map((n) => lead(String(n), n === 1 ? ' Family@Example.com ' : 'family@example.com', String(n), 'real_lead', n));
  const groups = groupLeads(input);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].inquiries.length, 4);
  assert.equal(groups[0].id, '4');
  assert.equal(groups[0].first_inquiry_at, input[0].created_at);
  assert.deepEqual(groups[0].inquiries.map((l) => l.message), ['Message 4','Message 3','Message 2','Message 1']);
  assert.equal(input[0].id, '1');
});
test('same normalized phone groups different emails', () => {
  assert.equal(groupLeads([lead('1','a@example.com','+1 (916) 555-0100'),lead('2','b@example.com','9165550100')]).length, 1);
});
test('email or phone links remain consistent across chained matches', () => {
  assert.equal(groupLeads([lead('1','a@example.com','111'),lead('2','b@example.com','222'),lead('3','a@example.com','222')]).length, 1);
});
test('missing contacts and different contacts never group together', () => {
  assert.equal(groupLeads([lead('1','',''),lead('2',null,null),lead('3','a@example.com','111'),lead('4','b@example.com','222')]).length, 4);
});
test('marketing and review records never merge with real inquiries or each other', () => {
  const input = ['real_lead','solicitation','needs_review','solicitation'].map((type,i) => lead(String(i),'same@example.com','111',type));
  assert.equal(groupLeads(input).length, 4);
});
test('identical names without matching contact details stay separate', () => {
  assert.equal(groupLeads([ {...lead('1','a@example.com','111'),full_name:'Alex'}, {...lead('2','b@example.com','222'),full_name:'Alex'}]).length, 2);
});
