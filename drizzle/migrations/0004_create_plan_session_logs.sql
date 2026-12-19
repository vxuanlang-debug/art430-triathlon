CREATE TABLE public.plan_session_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.training_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week integer NOT NULL CHECK (week BETWEEN 1 AND 52),
  session_index integer NOT NULL CHECK (session_index BETWEEN 0 AND 20),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 300),
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, week, session_index)
);
CREATE INDEX plan_session_logs_user_idx ON public.plan_session_logs (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plan_session_logs TO authenticated;
GRANT ALL ON public.plan_session_logs TO service_role;
ALTER TABLE public.plan_session_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own session logs" ON public.plan_session_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Members log own sessions" ON public.plan_session_logs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.training_plans p WHERE p.id = plan_id AND p.user_id = auth.uid()));
CREATE POLICY "Members update own session logs" ON public.plan_session_logs FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members delete own session logs" ON public.plan_session_logs FOR DELETE TO authenticated USING (auth.uid() = user_id);