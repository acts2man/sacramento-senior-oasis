import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sortLeads } from '../src/lib/leadSorting.mjs';

const lead = (id, timeline, budget, day = 1) => ({ id, move_in_timeline: timeline, budget_range: budget, created_at: `2026-12-${String(day).padStart(2, '0')}T12:00:00Z` });
const ids = (rows, sort) => sortLeads(rows, sort).map((row) => row.id);
const rows = [
  lead('research', 'Just researching', '$8,000+ / mo'),
  lead('month', 'Within 30 days', '$3,000 – $4,500 / mo'),
  lead('now', 'Immediately', 'Under $3,000 / mo'),
  lead('three', '1-3 months', '$6,000 – $8,000 / mo'),
  lead('unknown', 'Not sure yet', 'Not sure yet'),
  lead('empty', null, null),
];
test('timeline sorts soonest first with unknowns last', () => {
  assert.deepEqual(ids(rows, 'timeline_asc'), ['now', 'month', 'three', 'research', 'unknown', 'empty']);
});
test('timeline sorts latest first with unknowns last', () => {
  assert.deepEqual(ids(rows, 'timeline_desc'), ['research', 'three', 'month', 'now', 'unknown', 'empty']);
});
test('budget sorts numerically lowest first including the under bracket', () => {
  assert.deepEqual(ids(rows, 'budget_asc'), ['now', 'month', 'three', 'research', 'unknown', 'empty']);
});
test('budget sorts numerically highest first with unknowns last', () => {
  assert.deepEqual(ids(rows, 'budget_desc'), ['research', 'three', 'month', 'now', 'unknown', 'empty']);
});
test('all monthly budget brackets retain their numeric order', () => {
  const brackets = ['Under $3,000 / mo', '$3,000 – $4,500 / mo', '$4,500 – $6,000 / mo', '$6,000 – $8,000 / mo', '$8,000+ / mo'];
  const input = brackets.map((budget, i) => lead(String(i), null, budget)).reverse();
  assert.deepEqual(ids(input, 'budget_asc'), ['0', '1', '2', '3', '4']);
});
test('equal ranks use newest first without mutating input', () => {
  const input = [lead('old', 'Immediately', '$8,000+ / mo', 1), lead('new', 'Immediately', '$8,000+ / mo', 2)];
  assert.deepEqual(ids(input, 'budget_asc'), ['new', 'old']);
  assert.deepEqual(ids(input, 'timeline_desc'), ['new', 'old']);
  assert.equal(input[0].id, 'old');
});
test('date sorting and invalid option preserve date defaults', () => {
  const input = [lead('old', null, null, 1), lead('new', null, null, 2)];
  assert.deepEqual(ids(input, 'date_desc'), ['new', 'old']);
  assert.deepEqual(ids(input, 'date_asc'), ['old', 'new']);
  assert.deepEqual(ids(input, 'invalid'), ['new', 'old']);
});