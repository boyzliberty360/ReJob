-- Create jobs table with proper schema
CREATE TABLE IF NOT EXISTS public.jobs (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title text NOT NULL,
  description text,
  requirements text,
  user_id uuid NOT NULL,
  company text,
  created_at timestamp with time zone DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Enable RLS (Row Level Security)
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

-- Policy: Allow all authenticated users to read all jobs
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.jobs;
CREATE POLICY "Enable read access for authenticated users"
ON public.jobs FOR SELECT
USING (auth.role() = 'authenticated');

-- Policy: Allow users to insert their own jobs
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.jobs;
CREATE POLICY "Enable insert for authenticated users"
ON public.jobs FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Allow users to update their own jobs
DROP POLICY IF EXISTS "Enable update for own jobs" ON public.jobs;
CREATE POLICY "Enable update for own jobs"
ON public.jobs FOR UPDATE
USING (auth.uid() = user_id);

-- Policy: Allow users to delete their own jobs
DROP POLICY IF EXISTS "Enable delete for own jobs" ON public.jobs;
CREATE POLICY "Enable delete for own jobs"
ON public.jobs FOR DELETE
USING (auth.uid() = user_id);

-- Also create applications table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.applications (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  job_id bigint NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  applicant_email text NOT NULL,
  applicant_name text,
  contact text,
  message text,
  cv text,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on applications
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Policy: Job owner can read applications for their jobs
DROP POLICY IF EXISTS "Job owner can read applications" ON public.applications;
CREATE POLICY "Job owner can read applications"
ON public.applications FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.jobs WHERE jobs.id = applications.job_id AND jobs.user_id = auth.uid()
  )
);

-- Policy: Users can read their own applications
DROP POLICY IF EXISTS "Users can read own applications" ON public.applications;
CREATE POLICY "Users can read own applications"
ON public.applications FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Users can insert their own applications
DROP POLICY IF EXISTS "Users can insert applications" ON public.applications;
CREATE POLICY "Users can insert applications"
ON public.applications FOR INSERT
WITH CHECK (auth.uid() = user_id);
