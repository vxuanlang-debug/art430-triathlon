/*
# Club media library + base account tables

1. Plain-English summary
   - The hosted database was empty, so this migration first recreates the app's
     base account tables (`profiles`, `user_roles`, helper `has_role`) exactly as
     defined by the project's existing local migrations, then adds a new
     `club_media` table for the club photo gallery and home-page hero banner.
   - Adds three sample photos (running, cycling, swimming) so the hero banner
     and gallery show content immediately.
2. New Tables
   - `profiles`: per-member profile (email, display name, approval status, athlete link).
   - `user_roles`: role rows per user (admin / athlete).
   - `club_media`
     - `id` (uuid, primary key)
     - `title` (text, not null) - photo title shown in the gallery/lightbox
     - `description` (text) - caption
     - `url` (text, not null) - public URL of the photo
     - `category` (text, not null, default 'moment') - one of: race / training / moment
     - `show_on_banner` (boolean, default false) - true = appears in the hero carousel
     - `sort_order` (integer, default 0) - ordering within the banner/gallery
     - `created_at` (timestamptz, default now())
3. Security
   - RLS enabled on all three tables.
   - `profiles` / `user_roles` policies match the existing app migrations.
   - `club_media`: everyone (including signed-out visitors, since the home page
     preview skips login) can read photos — the data is intentionally public.
     Writes are restricted to signed-in admins via `has_role`.
   - Grants: SELECT on club_media for anon + authenticated; writes for authenticated.
4. Notes
   - All statements are idempotent; sample rows use fixed UUIDs.
   - Role type uses text with a check to stay compatible with the enum-based
     local migrations when they are replayed (enum creation is skipped if exists).
*/

DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'athlete');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.member_status AS ENUM ('pending', 'approved', 'locked');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  display_name text NOT NULL DEFAULT '',
  athlete_id text,
  status public.member_status NOT NULL DEFAULT 'pending',
  avatar_path text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

DROP POLICY IF EXISTS "Own profile readable" ON public.profiles;
DROP POLICY IF EXISTS "Admins read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Own profile editable" ON public.profiles;
DROP POLICY IF EXISTS "Admins edit profiles" ON public.profiles;
DROP POLICY IF EXISTS "Own roles readable" ON public.user_roles;
DROP POLICY IF EXISTS "Admins read roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins grant roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins revoke roles" ON public.user_roles;

CREATE POLICY "Own profile readable" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Admins read all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own profile editable" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Admins edit profiles" ON public.profiles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own roles readable" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins read roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins grant roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins revoke roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin') AND user_id <> auth.uid());

CREATE TABLE IF NOT EXISTS public.club_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  url text NOT NULL,
  category text NOT NULL DEFAULT 'moment' CHECK (category IN ('race', 'training', 'moment')),
  show_on_banner boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.club_media ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.club_media TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.club_media TO authenticated;

DROP POLICY IF EXISTS "Anyone can view club media" ON public.club_media;
CREATE POLICY "Anyone can view club media"
ON public.club_media FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can add club media" ON public.club_media;
CREATE POLICY "Admins can add club media"
ON public.club_media FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can edit club media" ON public.club_media;
CREATE POLICY "Admins can edit club media"
ON public.club_media FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete club media" ON public.club_media;
CREATE POLICY "Admins can delete club media"
ON public.club_media FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.club_media (id, title, description, url, category, show_on_banner, sort_order) VALUES
  ('11111111-1111-4111-8111-111111111111',
   'Bứt phá trên đường chạy',
   'Các VĐV ART 4.30 trong một giải marathon sớm sương mù',
   'https://images.pexels.com/photos/29840320/pexels-photo-29840320.jpeg?auto=compress&cs=tinysrgb&w=1600',
   'race', true, 0),
  ('22222222-2222-4222-8222-222222222222',
   'Quãng đường dài cuối tuần',
   'Đoàn đạp xe của câu lạc bộ trên SupplydSupplyXXXnhsaxxxx',
   'https://images.pexels.com/photos/5807683/pexels-photo-5807683.jpeg?auto=compress&cs=tinysrgb&w=1600',
   'training', true, 1),
  ('33333333-3333-4333-8333-333333333333',
   'Vắt mình qua sóng nước',
   'Khoảnh khắc bơi trong giải 3 môn phối hợp',
   'https://images.pexels.com/photos/32351530/pexels-photo-32351530.jpeg?auto=compress&cs=tinysrgb&w=1600',
   'moment', true, 2)
ON CONFLICT (id) DO NOTHING;
