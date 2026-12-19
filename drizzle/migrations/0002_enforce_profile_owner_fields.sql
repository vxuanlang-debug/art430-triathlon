CREATE OR REPLACE FUNCTION public.protect_profile_fields() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.uid() IS NOT NULL AND coalesce(auth.role(),'') <> 'service_role' AND NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
  IF new.status IS DISTINCT FROM old.status OR new.athlete_id IS DISTINCT FROM old.athlete_id OR new.email IS DISTINCT FROM old.email THEN RAISE EXCEPTION 'Only admins can change status or athlete link'; END IF;
 END IF;
 IF new.avatar_path <> '' AND new.avatar_path NOT LIKE new.id::text || '/%' THEN RAISE EXCEPTION 'Invalid avatar owner'; END IF;
 RETURN new;
END $$;