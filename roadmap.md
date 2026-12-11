# Lead classification roadmap

- [x] Trace every public inquiry form, the Holly voice intake, the admin Leads source, and lead notifications.
- [x] Prepare the external Supabase schema update with editable keywords, automatic classification, manual-choice protection, backfill, and notification checks.
- [x] Add classification tabs, counts, badges, row/detail actions, Undo, and bulk actions to admin Leads.
- [x] Suppress emails and placement forwarding for automatically classified solicitations.
- [x] Test classification rules, admin interactions, and the production build.
- [x] Explain missing external classification columns in the admin instead of showing a raw schema-cache error.
- [x] Apply the prepared SQL to the external Supabase project and record its initial backfill counts: 53 real leads, 3 needing review, and 0 marketing submissions (56 total).
- [x] Correct classification so clear marketing messages override care-related dropdown fields, add missed marketing phrases, send dropdown-only unclear messages to Needs Review, and verify both reported examples with 13 passing tests.
- [ ] Apply the corrected v3 SQL to the external Supabase project and review the corrected backfill counts (requires the project owner to run the updated SQL there).

- [x] Prepare and test message-first v3 SQL with mixed-message handling, outreach patterns, and blank-message relationship/budget evidence; deliver the runnable file (46 project tests pass, including 36 SQL classification tests).
