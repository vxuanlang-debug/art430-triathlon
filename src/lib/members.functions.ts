import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadClubData } from "./club-data.server";
import { canManageMember, canViewProfiles, comparisonIds } from "./member-rules";
import type { Athlete } from "./club-types";
import { CLUB_METRICS_SOURCE_YEAR } from "./club-years";

export const listMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError !== null || !(admin ?? false)) {
      throw new Error("Bạn không có quyền quản trị.");
    }
    const [{ data: members, error }, { data: roles, error: rolesError }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id,email,display_name,athlete_id,status")
        .order("created_at"),
      context.supabase.from("user_roles").select("user_id,role"),
    ]);
    if (error !== null || rolesError !== null) {
      throw new Error("Không tải được danh sách thành viên.");
    }
    return (members ?? []).map((member) =>
      Object.assign(member, {
        isAdmin: (roles ?? []).some((role) => role.user_id === member.id && role.role === "admin"),
      }),
    );
  });

export const membersQuery = queryOptions({ queryKey: ["members"], queryFn: () => listMembers() });

export const manageMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      userId: z.uuid(),
      action: z.enum(["approve", "lock", "promote", "demote", "link", "delete"]),
      athleteId: z.string().max(100).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (
      roleError !== null ||
      !(admin ?? false) ||
      (!canManageMember(context.userId, data.userId) && data.action !== "link")
    ) {
      throw new Error("Không thể thực hiện thao tác này.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.action === "delete") {
      const { data: files } = await supabaseAdmin.storage.from("avatars").list(data.userId);
      if (files !== null && files.length > 0) {
        const { error } = await supabaseAdmin.storage
          .from("avatars")
          .remove(files.map((file) => `${data.userId}/${file.name}`));
        if (error !== null) {
          throw new Error("Không xóa được ảnh đại diện.");
        }
      }
      const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
      if (error !== null) {
        throw new Error("Không xóa được tài khoản.");
      }
    } else if (data.action === "promote" || data.action === "demote") {
      const result =
        data.action === "promote"
          ? await context.supabase
              .from("user_roles")
              .upsert(
                { user_id: data.userId, role: "admin" },
                { onConflict: "user_id,role", ignoreDuplicates: true },
              )
          : await context.supabase
              .from("user_roles")
              .delete()
              .eq("user_id", data.userId)
              .eq("role", "admin");
      if (result.error !== null) {
        throw new Error("Không cập nhật được quyền.");
      }
      if (data.action === "promote") {
        const { error } = await context.supabase
          .from("profiles")
          .update({ status: "approved" })
          .eq("id", data.userId);
        if (error !== null) {
          throw new Error("Không duyệt được tài khoản.");
        }
      }
    } else {
      const athleteId = data.athleteId ?? "";
      if (data.action === "link" && athleteId !== "") {
        const club = await loadClubData();
        if (!club.athletes.some((athlete) => athlete.id === athleteId)) {
          throw new Error("Không tìm thấy VĐV.");
        }
      }
      const result =
        data.action === "link"
          ? await context.supabase
              .from("profiles")
              .update({ athlete_id: athleteId === "" ? null : athleteId })
              .eq("id", data.userId)
          : await context.supabase
              .from("profiles")
              .update({ status: data.action === "approve" ? "approved" : "locked" })
              .eq("id", data.userId);
      const { error } = result;
      if (error !== null) {
        throw new Error(
          "Không cập nhật được thành viên. VĐV có thể đã được gán cho tài khoản khác.",
        );
      }
    }
    return { ok: true };
  });

export interface ComparisonResult {
  athletes: Array<Athlete>;
  selfId: string | null;
  hasSeasonData: boolean;
  reason: "ok" | "pending" | "locked" | "unlinked" | "missing";
  avatarError: boolean;
}

export const getComparison = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      selected: z.array(z.string().min(1).max(100)).max(3),
      year: z.number().int().min(CLUB_METRICS_SOURCE_YEAR),
    }),
  )
  .handler(async ({ data, context }): Promise<ComparisonResult> => {
    const [{ data: profile, error }, { data: admin, error: roleError }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("status,athlete_id")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    ]);
    if (error !== null || roleError !== null) {
      throw new Error("Không tải được tài khoản.");
    }
    if (!canViewProfiles(profile?.status ?? "pending", admin ?? false)) {
      return {
        athletes: [],
        selfId: null,
        hasSeasonData: false,
        reason: profile?.status === "locked" ? "locked" : "pending",
        avatarError: false,
      };
    }
    const selfId = profile?.athlete_id ?? null;
    if (selfId === null) {
      return { athletes: [], selfId, hasSeasonData: false, reason: "unlinked", avatarError: false };
    }
    const club = await loadClubData(data.year);
    if (club.error !== null) {
      throw new Error(club.error);
    }
    const ids = comparisonIds(selfId, data.selected);
    const selectedAthletes = ids.flatMap((id) => {
      const athlete = club.athletes.find((item) => item.id === id);
      return athlete === undefined ? [] : [athlete];
    });
    const avatarResult = await import("./athlete-avatars.server").then(
      ({ withOptionalSignedAthleteAvatars }) =>
        withOptionalSignedAthleteAvatars(selectedAthletes),
    );
    const athletes = avatarResult.athletes;
    return {
      athletes,
      selfId,
      hasSeasonData: club.hasSeasonData,
      reason: athletes.some((athlete) => athlete.id === selfId) ? "ok" : "missing",
      avatarError: avatarResult.avatarError,
    };
  });

const comparisonOptions = (
  selected: Array<string>,
  year = CLUB_METRICS_SOURCE_YEAR,
) =>
  queryOptions({
    queryKey: ["comparison", year, ...selected],
    queryFn: () => getComparison({ data: { selected, year } }),
    staleTime: 30_000,
  });

export const comparisonQuery: typeof comparisonOptions = comparisonOptions;
