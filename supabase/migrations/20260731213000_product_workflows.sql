ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;

ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS targeting_strategy TEXT NOT NULL DEFAULT 'balanced'
    CHECK (targeting_strategy IN ('conservative', 'balanced', 'aggressive'));

CREATE TABLE IF NOT EXISTS public.resume_generation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  offer_id UUID REFERENCES public.job_offers(id) ON DELETE SET NULL,
  strategy TEXT NOT NULL CHECK (strategy IN ('conservative', 'balanced', 'aggressive')),
  before_score INTEGER NOT NULL DEFAULT 0 CHECK (before_score BETWEEN 0 AND 100),
  after_score INTEGER NOT NULL DEFAULT 0 CHECK (after_score BETWEEN 0 AND 100),
  supported_keywords TEXT[] NOT NULL DEFAULT '{}',
  developing_keywords TEXT[] NOT NULL DEFAULT '{}',
  missing_keywords TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  feature TEXT NOT NULL,
  model TEXT,
  credits INTEGER NOT NULL DEFAULT 1 CHECK (credits > 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.application_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('follow_up', 'interview', 'task')),
  title TEXT NOT NULL,
  notes TEXT,
  due_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.resume_generation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own resume generation runs" ON public.resume_generation_runs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own ai usage events" ON public.ai_usage_events
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own reminders" ON public.application_reminders
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.resume_generation_runs TO authenticated;
GRANT SELECT ON public.ai_usage_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.application_reminders TO authenticated;
GRANT ALL ON public.resume_generation_runs, public.ai_usage_events, public.application_reminders TO service_role;

CREATE INDEX IF NOT EXISTS idx_resume_runs_resume_created
  ON public.resume_generation_runs(resume_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_user_created
  ON public.ai_usage_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reminders_user_due
  ON public.application_reminders(user_id, due_at) WHERE completed_at IS NULL;

DROP TRIGGER IF EXISTS trg_application_reminders_updated ON public.application_reminders;
CREATE TRIGGER trg_application_reminders_updated
  BEFORE UPDATE ON public.application_reminders
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
