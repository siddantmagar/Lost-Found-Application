-- Move pg_cron and pg_net extensions to their proper schema
DROP EXTENSION IF EXISTS pg_cron;
DROP EXTENSION IF EXISTS pg_net;

-- Install extensions in their proper schema (not public)
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Recreate the cron job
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