# Project engineering rules

- Keep external lead classification in `docs/external-supabase-lead-classification.sql` as a transactional, rerunnable script using the same trigger for new submissions and automatic backfills; this keeps installed rules and historical classifications consistent without overwriting manual choices.
- Exercise classification changes using `scripts/lead-classification.test.mjs` against a fresh local disposable PostgreSQL database through `LEAD_TEST_DATABASE_URL`; this verifies actual SQL behavior without touching live leads.