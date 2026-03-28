-- Enable required extensions for cron jobs
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule the auto-archive function to run daily at midnight
SELECT cron.schedule(
  'auto-archive-old-items',
  '0 0 * * *', -- Daily at midnight
  $$
  SELECT net.http_post(
    url := 'https://ojikicstwezsfymyjpsz.supabase.co/functions/v1/auto-archive',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9qaWtpY3N0d2V6c2Z5bXlqcHN6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgyNjAzOTksImV4cCI6MjA3MzgzNjM5OX0.m-NbMafhyrGMS7alyFIeukAiqgd4FxUTCDGvHe2PQrg"}'::jsonb,
    body := '{"scheduled": true}'::jsonb
  );
  $$
);