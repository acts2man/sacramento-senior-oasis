#!/usr/bin/env node
/**
 * Refresh assisted-living-sacramento-area.csv from the state's weekly export.
 *
 * 1. On https://www.ccld.dss.ca.gov/carefacilitysearch/ choose "Download Data",
 *    then "Residential Care Facilities for the Elderly". The CHHS open data copy
 *    of this file can lag by more than a year, so use the state site.
 * 2. node scripts/refresh-roster.mjs path/to/ResidentialElderCareFacilityMMDDYYYY.csv
 * 3. node scripts/import-cdss.mjs
 *
 * Keeps our four counties and only the columns the importer and the licence
 * gate read. Administrator names and phone numbers are dropped on purpose.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assisted-living-sacramento-area.csv');
const COUNTIES = new Set(['SACRAMENTO', 'PLACER', 'EL DORADO', 'YOLO']);
const COLUMNS = {
  facility_type: 'Facility Type',
  facility_number: 'Facility Number',
  facility_name: 'Facility Name',
  licensee: 'Licensee',
  facility_address: 'Facility Address',
  facility_city: 'Facility City',
  facility_state: 'Facility State',
  facility_zip: 'Facility Zip',
  county_name: 'County Name',
  regional_office: 'Regional Office',
  facility_capacity: 'Facility Capacity',
  facility_status: 'Facility Status',
  license_first_date: 'License First Date',
  closed_date: 'Closed Date',
};

const source = process.argv[2];
if (!source) {
  console.error('Usage: node scripts/refresh-roster.mjs <state export.csv>');
  process.exit(1);
}
// Every field is quoted, but quotes inside a field are not escaped, so a normal
// CSV parser silently merges rows. Split on the delimiter between fields instead.
const [header, ...rows] = fs
  .readFileSync(source, 'utf8')
  .replace(/^\uFEFF/, '')
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => line.replace(/^"|"$/g, '').split('","'));
const broken = rows.filter((r) => !/^\d{9}$/.test(r[1]));
if (broken.length) throw new Error(`${broken.length} rows did not parse, starting with: ${broken[0].slice(0, 4)}`);
const at = Object.values(COLUMNS).map((name) => {
  const i = header.indexOf(name);
  if (i < 0) throw new Error(`Column "${name}" is missing; the state may have changed its export.`);
  return i;
});
const county = header.indexOf('County Name');
const number = header.indexOf('Facility Number');
const kept = rows
  .filter((r) => r.length >= at.length && COUNTIES.has(r[county].trim().toUpperCase()))
  .sort((a, b) => a[number].localeCompare(b[number]));
if (kept.length < 900) throw new Error(`Only ${kept.length} rows in our counties; refusing to overwrite.`);

const cell = (v) => {
  const t = (v ?? '').trim().replace(/\s+/g, ' ');
  return /[",]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const lines = [Object.keys(COLUMNS).join(','), ...kept.map((r) => at.map((i) => cell(r[i])).join(','))];
fs.writeFileSync(OUT, lines.join('\n') + '\n', 'utf8');
console.log(`Wrote ${kept.length} rows to ${OUT}`);
