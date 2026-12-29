-- Run the follow-up sender every hour. Sending still depends on
-- directory_call_settings.followups_enabled, the daytime window, and the stop
-- rules in claim_due_lead_followups().
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'directory-lead-followups',
  '10 * * * *',
  $$SELECT net.http_post(
      url := 'https://egkijquraggcubnhwfho.supabase.co/functions/v1/lead-followups',
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    )$$
);
