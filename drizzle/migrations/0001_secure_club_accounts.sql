ALTER TABLE public.profiles ADD COLUMN avatar_path text NOT NULL DEFAULT '';
CREATE UNIQUE INDEX profiles_athlete_link ON public.profiles(athlete_id) WHERE athlete_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 INSERT INTO public.profiles(id,email,display_name,status) VALUES(new.id,coalesce(new.email,''),coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name',split_part(coalesce(new.email,''),'@',1)),'pending');
 INSERT INTO public.user_roles(user_id,role) VALUES(new.id,'athlete');
 IF lower(new.email) = 'vxuan.lang@gmail.com' AND new.email_confirmed_at IS NOT NULL THEN
  INSERT INTO public.user_roles(user_id,role) VALUES(new.id,'admin') ON CONFLICT DO NOTHING;
  UPDATE public.profiles SET status='approved' WHERE id=new.id;
 END IF;
 RETURN new;
END $$;
CREATE OR REPLACE FUNCTION public.confirm_club_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF lower(new.email) = 'vxuan.lang@gmail.com' AND new.email_confirmed_at IS NOT NULL AND old.email_confirmed_at IS NULL THEN
  INSERT INTO public.user_roles(user_id,role) VALUES(new.id,'admin') ON CONFLICT DO NOTHING;
  UPDATE public.profiles SET status='approved' WHERE id=new.id;
 END IF;
 RETURN new;
END $$;
CREATE TRIGGER club_admin_email_confirmed AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.confirm_club_admin();
CREATE OR REPLACE FUNCTION public.protect_profile_fields() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF current_user NOT IN ('postgres','supabase_admin') AND coalesce(auth.role(),'') <> 'service_role' AND NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
  IF new.status IS DISTINCT FROM old.status OR new.athlete_id IS DISTINCT FROM old.athlete_id OR new.email IS DISTINCT FROM old.email THEN RAISE EXCEPTION 'Only admins can change status or athlete link'; END IF;
 END IF;
 IF new.avatar_path <> '' AND new.avatar_path NOT LIKE new.id::text || '/%' THEN RAISE EXCEPTION 'Invalid avatar owner'; END IF;
 RETURN new;
END $$;
CREATE POLICY "Members upload own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='avatars' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY "Members read own avatar files" ON storage.objects FOR SELECT TO authenticated USING(bucket_id='avatars' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY "Members delete own avatar" ON storage.objects FOR DELETE TO authenticated USING(bucket_id='avatars' AND (storage.foldername(name))[1]=auth.uid()::text);
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.confirm_club_admin() FROM public,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_profile_fields() FROM public,anon,authenticated;