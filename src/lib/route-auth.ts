import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export async function requireSignedInUser(): Promise<void> {
  const { data } = await supabase.auth.getUser();
  if (data.user === null) {
    throw redirect({ to: "/auth" });
  }
}
