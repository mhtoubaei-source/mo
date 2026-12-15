-- 002_rls_and_storage.sql
-- Server-enforced PostgreSQL Row Level Security (RLS) & Storage Bucket Policies

-- Helper security-definer function to check user roles without RLS recursion
CREATE OR REPLACE FUNCTION public.has_role(target_role TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role_slug = target_role
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(target_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role_slug = ANY(target_roles)
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.people_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_identity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appearance_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_stage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scientific_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Users & Roles Policies
CREATE POLICY users_select_self_or_admin ON public.users
  FOR SELECT USING (
    id = auth.uid() OR public.has_any_role(ARRAY['system_admin', 'super_admin'])
  );

CREATE POLICY user_roles_select ON public.user_roles
  FOR SELECT USING (
    user_id = auth.uid() OR public.has_any_role(ARRAY['system_admin', 'super_admin', 'research_admin'])
  );

-- Prevent self-escalation: only super_admin/system_admin can assign roles, and never to themselves
CREATE POLICY user_roles_mutate_admin_only ON public.user_roles
  FOR ALL USING (
    public.has_any_role(ARRAY['system_admin', 'super_admin']) AND user_id <> auth.uid()
  )
  WITH CHECK (
    public.has_any_role(ARRAY['system_admin', 'super_admin']) AND user_id <> auth.uid()
  );

-- Public CMS tables: public read for active/published content, content_manager/super_admin write
CREATE POLICY cms_identity_public_read ON public.cms_identity FOR SELECT USING (TRUE);
CREATE POLICY cms_identity_admin_write ON public.cms_identity
  FOR ALL USING (public.has_any_role(ARRAY['content_manager', 'super_admin']));

CREATE POLICY site_sections_public_read ON public.site_sections FOR SELECT USING (is_enabled = TRUE OR public.has_any_role(ARRAY['content_manager', 'super_admin']));
CREATE POLICY site_sections_admin_write ON public.site_sections
  FOR ALL USING (public.has_any_role(ARRAY['content_manager', 'super_admin']));

CREATE POLICY people_public_read ON public.people_profiles FOR SELECT USING (is_active = TRUE OR public.has_any_role(ARRAY['content_manager', 'super_admin']));
CREATE POLICY people_admin_write ON public.people_profiles
  FOR ALL USING (public.has_any_role(ARRAY['content_manager', 'super_admin']));

CREATE POLICY announcements_public_read ON public.announcements FOR SELECT USING (status = 'published' OR public.has_any_role(ARRAY['content_manager', 'super_admin']));
CREATE POLICY announcements_admin_write ON public.announcements
  FOR ALL USING (public.has_any_role(ARRAY['content_manager', 'super_admin']));

-- Confidential Research Submissions: Strict Isolation (Content Manager CANNOT read!)
CREATE POLICY submissions_read_scoped ON public.research_submissions
  FOR SELECT USING (
    author_user_id = auth.uid()
    OR supervisor_user_id = auth.uid()
    OR public.has_any_role(ARRAY['research_admin', 'super_admin'])
    OR EXISTS (
      SELECT 1 FROM public.submission_assignments sa
      WHERE sa.submission_id = research_submissions.id AND sa.reviewer_user_id = auth.uid()
    )
  );

CREATE POLICY submissions_insert_researcher ON public.research_submissions
  FOR INSERT WITH CHECK (
    author_user_id = auth.uid() AND public.has_any_role(ARRAY['researcher', 'academic_supervisor', 'research_admin', 'super_admin'])
  );

-- Evaluations: Reviewers see their own, Admins see all, Researchers NEVER read confidential evaluations table directly
CREATE POLICY evaluations_scoped_select ON public.submission_evaluations
  FOR SELECT USING (
    reviewer_user_id = auth.uid()
    OR public.has_any_role(ARRAY['research_admin', 'super_admin'])
  );

CREATE POLICY evaluations_insert_assigned_reviewer ON public.submission_evaluations
  FOR INSERT WITH CHECK (
    reviewer_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.submission_assignments sa
      WHERE sa.id = assignment_id AND sa.reviewer_user_id = auth.uid()
    )
  );

-- Notifications: User sees only own notifications
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE USING (user_id = auth.uid());

-- Audit Logs: Read-only for system_admin / super_admin; NO UPDATE OR DELETE policies exist
CREATE POLICY audit_logs_read_admin ON public.audit_logs
  FOR SELECT USING (public.has_any_role(ARRAY['system_admin', 'super_admin']));

-- Storage Buckets & Policies
INSERT INTO storage.buckets (id, name, public)
VALUES ('public-media', 'public-media', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('private-documents', 'private-documents', false)
ON CONFLICT (id) DO NOTHING;
