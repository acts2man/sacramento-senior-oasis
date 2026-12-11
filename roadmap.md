# Lead classification roadmap

- [x] Trace every public inquiry form, the Holly voice intake, the admin Leads source, and lead notifications.
- [x] Prepare the external Supabase schema update with editable keywords, automatic classification, manual-choice protection, backfill, and notification checks.
- [x] Add classification tabs, counts, badges, row/detail actions, Undo, and bulk actions to admin Leads.
- [x] Suppress emails and placement forwarding for automatically classified solicitations.
- [x] Test classification rules, admin interactions, and the production build.
- [x] Explain missing external classification columns in the admin instead of showing a raw schema-cache error.
- [x] Apply the prepared SQL to the external Supabase project and record its initial backfill counts: 53 real leads, 3 needing review, and 0 marketing submissions (56 total).
- [x] Correct classification so clear marketing messages override care-related dropdown fields, add missed marketing phrases, send dropdown-only unclear messages to Needs Review, and verify both reported examples with 13 passing tests.
- [ ] Apply the corrected v4 SQL to the external Supabase project and review the corrected backfill counts (requires the project owner to run the updated SQL there).

- [x] Prepare and test message-first v3 SQL with mixed-message handling, outreach patterns, and blank-message relationship/budget evidence; deliver the runnable file (46 project tests pass, including 36 SQL classification tests).

- [x] Tighten business visibility/brand promotion detection and test both new screenshot examples, existing-row backfill, and genuine-family safeguards (63 project tests pass).
- [x] Add and verify timeline/budget sorting in Leads, with unknown values last and URL-persistent choices; browser checks passed on desktop/mobile with existing classification actions.
- [x] Deliver the tested v4 SQL for external activation.

- [x] Group real inquiries by matching email or phone, preserve expandable location details, and count once across Leads and dashboard.
- [x] Verify grouping rules (6 tests), selection, sorting, detail editing, desktop/mobile expansion, and dashboard counts with synthetic fixtures.
