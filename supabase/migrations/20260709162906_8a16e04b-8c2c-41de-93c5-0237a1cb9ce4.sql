
CREATE TABLE public.resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  offer_id uuid REFERENCES public.job_offers(id) ON DELETE SET NULL,
  application_id uuid REFERENCES public.applications(id) ON DELETE SET NULL,
  name text NOT NULL DEFAULT 'CV',
  template text NOT NULL DEFAULT 'modern',
  language text NOT NULL DEFAULT 'fr',
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  traceability jsonb NOT NULL DEFAULT '[]'::jsonb,
  ats_analysis jsonb,
  version int NOT NULL DEFAULT 1,
  parent_id uuid REFERENCES public.resumes(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.resumes TO authenticated;
GRANT ALL ON public.resumes TO service_role;

ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "resumes_select_own" ON public.resumes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "resumes_insert_own" ON public.resumes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "resumes_update_own" ON public.resumes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "resumes_delete_own" ON public.resumes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX resumes_user_id_idx ON public.resumes(user_id);
CREATE INDEX resumes_offer_id_idx ON public.resumes(offer_id);

CREATE TRIGGER resumes_touch_updated_at BEFORE UPDATE ON public.resumes
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
