# Project engineering rules

- Keep external lead classification in `docs/external-supabase-lead-classification.sql` as a transactional, rerunnable script using the same trigger for new submissions and automatic backfills; this keeps installed rules and historical classifications consistent without overwriting manual choices.
- Exercise classification changes using `scripts/lead-classification.test.mjs` against a fresh local disposable PostgreSQL database through `LEAD_TEST_DATABASE_URL`; this verifies actual SQL behavior without touching live leads.
- Keep lead ordering in `src/lib/leadSorting.mjs`, with unknown values last and date tie-breaks; share one tested order across all admin lead tabs and persist the sorting choice in the URL.
- Use `src/lib/leadGrouping.mjs` for admin unique-lead counts and expandable inquiries; group only confirmed real inquiries by normalized email or phone, retain originals, use first inquiry for acquisition dates and latest for summary fields.
