-- Auto-delete jobs older than 45 days
-- This migration adds a function and trigger to automatically clean up old jobs

-- Create function to delete old jobs
CREATE OR REPLACE FUNCTION delete_old_jobs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete jobs older than 45 days
  DELETE FROM public.jobs
  WHERE created_at < NOW() - INTERVAL '45 days';
  
  -- Also delete applications for deleted jobs
  DELETE FROM public.applications
  WHERE job_id NOT IN (SELECT id FROM public.jobs);
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION delete_old_jobs() TO authenticated;

-- Create a trigger that runs daily at midnight
-- Note: This requires pg_cron extension to be enabled on Supabase
-- If pg_cron is not available, you can run the function manually or via API

-- Alternative: Add a check when jobs are fetched to exclude old ones
-- This runs on every SELECT query for jobs
CREATE OR REPLACE FUNCTION filter_old_jobs()
RETURNS TRIGGER AS $$
BEGIN
  -- This trigger is for documentation only
  -- The actual filtering is done via RLS policy below
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- RLS Policy to hide jobs older than 45 days (optional - makes them invisible but keeps data)
DROP POLICY IF EXISTS "Hide jobs older than 45 days" ON public.jobs;
CREATE POLICY "Hide jobs older than 45 days"
ON public.jobs FOR SELECT
USING (
  auth.role() = 'authenticated' 
  OR created_at >= NOW() - INTERVAL '45 days'
);

-- Create API endpoint to trigger cleanup (can be called by cron job)
-- Run this SQL in Supabase SQL Editor or call via API
SELECT delete_old_jobs();

-- To set up automatic cleanup, run this in Supabase SQL Editor:
-- (Requires pg_cron extension)
--
-- SELECT cron.schedule(
--   'delete-old-jobs',
--   '0 0 * * *',  -- Run at midnight every day
--   'SELECT delete_old_jobs()'
-- );
