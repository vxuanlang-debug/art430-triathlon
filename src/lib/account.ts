import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type MemberStatus = Database["public"]["Enums"]["member_status"];

export interface Account {
  userId: string;
  email: string;
  displayName: string;
  athleteId: string | null;
  status: MemberStatus;
  isAdmin: boolean;
  avatarPath: string;
  avatarUrl: string;
}

/** The signed-in member's profile and roles, or null for guests (browser only). */
export const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: async (): Promise<Account | null> => {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (user === null) {
      return null;
    }
    const [{ data: profile, error: profileError }, { data: roles, error: rolesError }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
    if (profileError !== null || rolesError !== null) {
      throw new Error("Không tải được tài khoản.");
    }
    const avatarPath = profile?.avatar_path ?? "";
    const avatar =
      avatarPath === ""
        ? null
        : await supabase.storage.from("avatars").createSignedUrl(avatarPath, 3600);
    return {
      userId: user.id,
      email: user.email ?? "",
      displayName: profile?.display_name ?? "",
      athleteId: profile?.athlete_id ?? null,
      status: profile?.status ?? "pending",
      isAdmin: (roles ?? []).some((r) => r.role === "admin"),
      avatarPath,
      avatarUrl: avatar?.data?.signedUrl ?? "",
    };
  },
  staleTime: 30_000,
});
