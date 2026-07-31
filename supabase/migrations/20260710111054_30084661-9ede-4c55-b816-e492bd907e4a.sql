
-- ============ COVER LETTERS ============
CREATE TABLE public.cover_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  offer_id UUID REFERENCES public.job_offers(id) ON DELETE SET NULL,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  name TEXT NOT NULL DEFAULT 'Lettre',
  template TEXT NOT NULL DEFAULT 'modern',
  tone TEXT NOT NULL DEFAULT 'professional',
  language TEXT NOT NULL DEFAULT 'fr',
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  traceability JSONB NOT NULL DEFAULT '[]'::jsonb,
  version INT NOT NULL DEFAULT 1,
  parent_id UUID REFERENCES public.cover_letters(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cover_letters TO authenticated;
GRANT ALL ON public.cover_letters TO service_role;
ALTER TABLE public.cover_letters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own cover_letters" ON public.cover_letters FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_cover_letters_updated BEFORE UPDATE ON public.cover_letters FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- ============ IMPORTED DOCUMENTS (CV upload) ============
CREATE TABLE public.imported_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  kind TEXT NOT NULL DEFAULT 'resume',
  filename TEXT NOT NULL,
  raw_text TEXT,
  extracted JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending',
  merged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.imported_documents TO authenticated;
GRANT ALL ON public.imported_documents TO service_role;
ALTER TABLE public.imported_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own imported_documents" ON public.imported_documents FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_imported_docs_updated BEFORE UPDATE ON public.imported_documents FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- ============ ATS REPORTS ============
CREATE TABLE public.ats_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  offer_id UUID REFERENCES public.job_offers(id) ON DELETE SET NULL,
  score INT NOT NULL DEFAULT 0,
  keyword_coverage JSONB NOT NULL DEFAULT '{}'::jsonb,
  missing_keywords TEXT[] NOT NULL DEFAULT '{}',
  formatting JSONB NOT NULL DEFAULT '{}'::jsonb,
  readability JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ats_reports TO authenticated;
GRANT ALL ON public.ats_reports TO service_role;
ALTER TABLE public.ats_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ats_reports" ON public.ats_reports FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_ats_reports_updated BEFORE UPDATE ON public.ats_reports FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- ============ RECRUITER REVIEWS ============
CREATE TABLE public.recruiter_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  offer_id UUID REFERENCES public.job_offers(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  interview_probability INT NOT NULL DEFAULT 0,
  recommendation TEXT,
  strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
  weaknesses JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  resume_feedback JSONB NOT NULL DEFAULT '[]'::jsonb,
  concerns JSONB NOT NULL DEFAULT '[]'::jsonb,
  improvements JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recruiter_reviews TO authenticated;
GRANT ALL ON public.recruiter_reviews TO service_role;
ALTER TABLE public.recruiter_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own recruiter_reviews" ON public.recruiter_reviews FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_recruiter_reviews_updated BEFORE UPDATE ON public.recruiter_reviews FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- ============ INTERVIEW PREP ============
CREATE TABLE public.interview_prep (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  offer_id UUID REFERENCES public.job_offers(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  study_plan JSONB NOT NULL DEFAULT '[]'::jsonb,
  checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.interview_prep TO authenticated;
GRANT ALL ON public.interview_prep TO service_role;
ALTER TABLE public.interview_prep ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own interview_prep" ON public.interview_prep FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_interview_prep_updated BEFORE UPDATE ON public.interview_prep FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- ============ COMPANY INTEL ============
CREATE TABLE public.company_intel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  company TEXT NOT NULL,
  offer_id UUID REFERENCES public.job_offers(id) ON DELETE SET NULL,
  overview TEXT,
  industry TEXT,
  products JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  culture JSONB NOT NULL DEFAULT '{}'::jsonb,
  values JSONB NOT NULL DEFAULT '[]'::jsonb,
  hiring_insights JSONB NOT NULL DEFAULT '[]'::jsonb,
  news JSONB NOT NULL DEFAULT '[]'::jsonb,
  talking_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_intel TO authenticated;
GRANT ALL ON public.company_intel TO service_role;
ALTER TABLE public.company_intel ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own company_intel" ON public.company_intel FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_company_intel_updated BEFORE UPDATE ON public.company_intel FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- ============ CAREER ADVICE ============
CREATE TABLE public.career_advice (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  skills_to_learn JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  portfolio JSONB NOT NULL DEFAULT '[]'::jsonb,
  github JSONB NOT NULL DEFAULT '[]'::jsonb,
  linkedin JSONB NOT NULL DEFAULT '[]'::jsonb,
  roadmap JSONB NOT NULL DEFAULT '[]'::jsonb,
  networking JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.career_advice TO authenticated;
GRANT ALL ON public.career_advice TO service_role;
ALTER TABLE public.career_advice ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own career_advice" ON public.career_advice FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_career_advice_updated BEFORE UPDATE ON public.career_advice FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- ============ NOTIFICATIONS ============
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX idx_notifications_user_created ON public.notifications(user_id, created_at DESC);

-- ============ APPLICATIONS extensions ============
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS interview_dates JSONB NOT NULL DEFAULT '[]'::jsonb;
