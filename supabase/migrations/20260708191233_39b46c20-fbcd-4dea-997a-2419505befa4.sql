
-- Application statuses
CREATE TYPE public.application_status AS ENUM (
  'to_prepare', 'ready', 'sent', 'interview_hr', 'interview_tech', 'offer', 'rejected', 'accepted', 'withdrawn'
);

-- Profiles (basic user info)
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name TEXT,
  headline TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Master profile: single source of truth per user, structured sections in JSONB
CREATE TABLE public.master_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default',
  is_default BOOLEAN NOT NULL DEFAULT true,
  personal JSONB NOT NULL DEFAULT '{}'::jsonb,
  education JSONB NOT NULL DEFAULT '[]'::jsonb,
  experiences JSONB NOT NULL DEFAULT '[]'::jsonb,
  projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  languages JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  publications JSONB NOT NULL DEFAULT '[]'::jsonb,
  awards JSONB NOT NULL DEFAULT '[]'::jsonb,
  links JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.master_profiles TO authenticated;
GRANT ALL ON public.master_profiles TO service_role;
ALTER TABLE public.master_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own master select" ON public.master_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own master insert" ON public.master_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own master update" ON public.master_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own master delete" ON public.master_profiles FOR DELETE USING (auth.uid() = user_id);

-- Job offers analyzed
CREATE TABLE public.job_offers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  source_url TEXT,
  raw_content TEXT,
  seniority TEXT,
  degree TEXT,
  languages TEXT[] DEFAULT '{}',
  required_skills TEXT[] DEFAULT '{}',
  optional_skills TEXT[] DEFAULT '{}',
  technologies TEXT[] DEFAULT '{}',
  soft_skills TEXT[] DEFAULT '{}',
  responsibilities TEXT[] DEFAULT '{}',
  match_score INTEGER,
  match_details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_offers TO authenticated;
GRANT ALL ON public.job_offers TO service_role;
ALTER TABLE public.job_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own offer select" ON public.job_offers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own offer insert" ON public.job_offers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own offer update" ON public.job_offers FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own offer delete" ON public.job_offers FOR DELETE USING (auth.uid() = user_id);

-- Applications (CRM)
CREATE TABLE public.applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  offer_id UUID REFERENCES public.job_offers(id) ON DELETE SET NULL,
  status public.application_status NOT NULL DEFAULT 'to_prepare',
  notes TEXT,
  contacts JSONB DEFAULT '[]'::jsonb,
  timeline JSONB DEFAULT '[]'::jsonb,
  sent_at TIMESTAMPTZ,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.applications TO authenticated;
GRANT ALL ON public.applications TO service_role;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own app select" ON public.applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own app insert" ON public.applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own app update" ON public.applications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own app delete" ON public.applications FOR DELETE USING (auth.uid() = user_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.tg_touch_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER t_profiles_upd BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
CREATE TRIGGER t_master_upd BEFORE UPDATE ON public.master_profiles FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
CREATE TRIGGER t_offers_upd BEFORE UPDATE ON public.job_offers FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
CREATE TRIGGER t_apps_upd BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- Auto-create profile + default master on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  INSERT INTO public.master_profiles (user_id, name, is_default)
    VALUES (NEW.id, 'Default', true);
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
