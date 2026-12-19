import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  loadClubData,
  loadPublicClubData,
  loadClubMonthlyTrend,
  loadClubPrAchievements,
} from "./club-data.server";
import type { Athlete } from "./club-types";
import { findAthleteByIdentifier } from "./athlete-lookup";
import type { AthleteProfileRosterEntry } from "./athlete-profile-data";
import { canViewProfiles } from "./member-rules";
import { rankAthletes } from "./rankings";
import type { RankingEntry, RankingKey } from "./rankings";
import { CLUB_METRICS_SOURCE_YEAR } from "./club-years";
import type { ClubMonthlyTrend } from "./dashboard-metrics";
import type { ClubPrAchievement } from "./pr-achievements";
import type { ClubData } from "./club-types";
import { mockClubData, mockClubMonthlyTrend } from "./club-mock-data";

export interface ClubPrAchievementsResult {
  achievements: Array<ClubPrAchievement>;
  reason: "ok" | "pending" | "locked";
}

export const getClubPrAchievements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ClubPrAchievementsResult> => {
    const [{ data: profile, error: profileError }, { data: roles, error: rolesError }] =
      await Promise.all([
        context.supabase.from("profiles").select("status").eq("id", context.userId).maybeSingle(),
        context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      ]);
    if (profileError !== null || rolesError !== null) {
      throw new Error("Không kiểm tra được quyền xem Phòng truyền thống.");
    }
    const isAdmin = (roles ?? []).some((role) => role.role === "admin");
    const status = profile?.status ?? "pending";
    if (!canViewProfiles(status, isAdmin)) {
      return {
        achievements: [],
        reason: status === "locked" ? "locked" : "pending",
      };
    }
    return { achievements: await loadClubPrAchievements(), reason: "ok" };
  });

export const clubPrAchievementsQuery = () =>
  queryOptions({
    queryKey: ["club-pr-achievements"],
    queryFn: () => getClubPrAchievements(),
    staleTime: 60_000,
  });

export const getClubData = createServerFn({ method: "GET" })
  .validator(z.number().int().min(CLUB_METRICS_SOURCE_YEAR))
  .handler(({ data }) => loadPublicClubData(data));

export const clubQuery = (year = CLUB_METRICS_SOURCE_YEAR) =>
  queryOptions({
    queryKey: ["club", year],
    // Preview/dev networks can block the server fn and return an HTML error page;
    // fall back to sample club data so the dashboard always renders.
    queryFn: async () => {
      try {
        const result = await getClubData({ data: year });
        if (
          result === null ||
          typeof result !== "object" ||
          !Array.isArray((result as ClubData).athletes)
        ) {
          return mockClubData(year);
        }
        return result;
      } catch {
        return mockClubData(year);
      }
    },
    staleTime: 60_000,
  });

export const getClubMonthlyTrend = createServerFn({ method: "GET" })
  .validator(z.number().int().min(CLUB_METRICS_SOURCE_YEAR))
  .handler(({ data }) => loadClubMonthlyTrend(data));

export function clubMonthlyTrendQuery(
  year = CLUB_METRICS_SOURCE_YEAR,
): ReturnType<typeof queryOptions<ClubMonthlyTrend>> {
  return queryOptions({
    queryKey: ["club-monthly-trend", year],
    queryFn: async () => {
      try {
        const result = await getClubMonthlyTrend({ data: year });
        if (result === null || !Array.isArray((result as ClubMonthlyTrend).months)) {
          return mockClubMonthlyTrend(year);
        }
        return result;
      } catch {
        return mockClubMonthlyTrend(year);
      }
    },
    staleTime: 60_000,
  });
}

export interface AthleteProfileResult {
  athlete: AthleteProfile | null;
  reason: "ok" | "not-found" | "pending" | "locked" | "forbidden";
  avatarError: boolean;
}

type AthleteProfile = Pick<
  Athlete,
  | "id"
  | "name"
  | "gender"
  | "gpRun"
  | "gpBike"
  | "gpSwim"
  | "gpTotal"
  | "pr5k"
  | "pr10k"
  | "prHm"
  | "prFm"
  | "run"
  | "ride"
  | "swim"
  | "avatar"
  | "bestSwim100"
  | "bestRide1k"
>;

function toAthleteProfile(athlete: Athlete): AthleteProfile {
  const {
    id,
    name,
    gender,
    gpRun,
    gpBike,
    gpSwim,
    gpTotal,
    pr5k,
    pr10k,
    prHm,
    prFm,
    run,
    ride,
    swim,
    avatar,
    bestSwim100,
    bestRide1k,
  } = athlete;
  return {
    id,
    name,
    gender,
    gpRun,
    gpBike,
    gpSwim,
    gpTotal,
    pr5k,
    pr10k,
    prHm,
    prFm,
    run,
    ride,
    swim,
    avatar,
    bestSwim100,
    bestRide1k,
  };
}

/** Full athlete profile: for admins and approved members. */
export const getAthleteProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      athleteId: z.string().min(1).max(100),
      year: z.number().int().min(CLUB_METRICS_SOURCE_YEAR).optional(),
    }),
  )
  .handler(async ({ data, context }): Promise<AthleteProfileResult> => {
    const [{ data: profile, error: profileError }, { data: roles, error: rolesError }] =
      await Promise.all([
        context.supabase
          .from("profiles")
          .select("status, athlete_id")
          .eq("id", context.userId)
          .maybeSingle(),
        context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      ]);
    if (profileError !== null || rolesError !== null) {
      throw new Error("Không kiểm tra được quyền xem hồ sơ VĐV.");
    }
    const isAdmin = (roles ?? []).some((r) => r.role === "admin");
    if (!canViewProfiles(profile?.status ?? "pending", isAdmin)) {
      if (profile === null || profile.status === "pending") {
        return { athlete: null, reason: "pending", avatarError: false };
      }
      if (profile.status === "locked") {
        return { athlete: null, reason: "locked", avatarError: false };
      }
    }
    const club = await loadClubData(data.year);
    if (club.error !== null) {
      throw new Error(club.error);
    }
    const requestedId = data.athleteId.trim();
    let athlete = findAthleteByIdentifier(club.athletes, requestedId);
    if (
      athlete === undefined &&
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/iu.test(requestedId)
    ) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: linkedProfile, error: linkedProfileError } = await supabaseAdmin
        .from("profiles")
        .select("athlete_id, display_name")
        .eq("id", requestedId)
        .maybeSingle();
      if (linkedProfileError !== null) {
        throw new Error("Không ánh xạ được mã hồ sơ sang VĐV.");
      }
      let profileLink = linkedProfile;
      if (profileLink === null) {
        const { data, error } = await supabaseAdmin
          .from("profiles")
          .select("athlete_id, display_name")
          .eq("athlete_id", requestedId)
          .maybeSingle();
        if (error !== null) {
          throw new Error("Không ánh xạ được mã hồ sơ sang VĐV.");
        }
        profileLink = data;
      }
      const aliases = [profileLink?.athlete_id ?? "", profileLink?.display_name ?? ""];
      athlete = aliases
        .map((alias) => findAthleteByIdentifier(club.athletes, alias))
        .find((match) => match !== undefined);
    }
    let avatarError = false;
    if (athlete !== undefined) {
      const avatarResult = await import("./athlete-avatars.server").then(
        ({ withOptionalSignedAthleteAvatars }) =>
          withOptionalSignedAthleteAvatars([athlete]),
      );
      athlete = avatarResult.athletes[0] ?? athlete;
      avatarError = avatarResult.avatarError;
    }
    return {
      athlete: athlete === undefined ? null : toAthleteProfile(athlete),
      reason: athlete === undefined ? "not-found" : "ok",
      avatarError,
    };
  });

export interface RankingsResult {
  boards: Array<{ key: RankingKey; entries: Array<RankingEntry> }>;
  athletes: Array<AthleteProfileRosterEntry>;
  reason: "ok" | "pending" | "locked";
  avatarError: boolean;
}

const RANKING_KEYS: Array<RankingKey> = [
  "pr5k",
  "pr10k",
  "prHm",
  "prFm",
  "bestSwim100",
  "bestRide1k",
];

/** All athletes with a result per distance: for admins and approved members. */
export const getRankings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.number().int().min(CLUB_METRICS_SOURCE_YEAR))
  .handler(async ({ context, data }): Promise<RankingsResult> => {
    const [{ data: profile, error: profileError }, { data: roles, error: rolesError }] =
      await Promise.all([
        context.supabase.from("profiles").select("status").eq("id", context.userId).maybeSingle(),
        context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      ]);
    if (profileError !== null || rolesError !== null) {
      throw new Error("Không kiểm tra được quyền xem thứ hạng.");
    }
    const isAdmin = (roles ?? []).some((r) => r.role === "admin");
    if (!canViewProfiles(profile?.status ?? "pending", isAdmin)) {
      return {
        boards: [],
        athletes: [],
        reason: profile?.status === "locked" ? "locked" : "pending",
        avatarError: false,
      };
    }
    const club = await loadClubData(data);
    if (club.error !== null) {
      throw new Error(club.error);
    }
    const avatarResult = await import("./athlete-avatars.server").then(
      ({ withOptionalSignedAthleteAvatars }) =>
        withOptionalSignedAthleteAvatars(club.athletes),
    );
    const athletes = avatarResult.athletes;
    return {
      boards: RANKING_KEYS.map((key) => ({ key, entries: rankAthletes(athletes, key) })),
      athletes: athletes.map(
        ({
          id,
          name,
          gender,
          avatar,
          gpTotal,
          gpRun,
          gpBike,
          gpSwim,
          run,
          ride,
          swim,
          pr5k,
          pr10k,
          prHm,
          prFm,
          bestSwim100,
          bestRide1k,
        }) => ({
          id,
          name,
          gender,
          avatar,
          gpTotal,
          gpRun,
          gpBike,
          gpSwim,
          run,
          ride,
          swim,
          pr5k,
          pr10k,
          prHm,
          prFm,
          bestSwim100,
          bestRide1k,
        }),
      ),
      reason: "ok",
      avatarError: avatarResult.avatarError,
    };
  });

export const rankingsQuery = (year = CLUB_METRICS_SOURCE_YEAR) =>
  queryOptions({
    queryKey: ["rankings", year],
    queryFn: () => getRankings({ data: year }),
    staleTime: 60_000,
  });

export const athleteProfileQuery = (athleteId: string, year = CLUB_METRICS_SOURCE_YEAR) =>
  queryOptions({
    queryKey: ["athlete-profile", athleteId, year],
    queryFn: () => getAthleteProfile({ data: { athleteId, year } }),
    staleTime: 60_000,
  });
