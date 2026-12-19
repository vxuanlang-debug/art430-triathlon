CREATE TABLE public.training_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sport text NOT NULL CHECK (sport IN ('run', 'ride', 'swim')),
  goal text NOT NULL CHECK (char_length(goal) BETWEEN 1 AND 500),
  weeks integer NOT NULL CHECK (weeks BETWEEN 1 AND 12),
  days_per_week integer NOT NULL CHECK (days_per_week BETWEEN 1 AND 7),
  plan jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX training_plans_user_created_idx ON public.training_plans (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.training_plans TO authenticated;
GRANT ALL ON public.training_plans TO service_role;
ALTER TABLE public.training_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own plans" ON public.training_plans FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Members create own plans" ON public.training_plans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members delete own plans" ON public.training_plans FOR DELETE TO authenticated USING (auth.uid() = user_id);