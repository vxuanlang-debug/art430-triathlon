import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadClubData } from "./club-data.server";
import { generatePlan, planAccess } from "./training-plan.server";
import type { PlanAccess } from "./training-plan.server";
import {
  athleteFacts,
  buildPlanPrompt,
  planRequestSchema,
  planSchema,
  sessionMarkSchema,
  sportSchema,
} from "./training-plan";
import type { SavedPlan, Sport } from "./training-plan";
import type { SportWeek } from "./club-types";

export interface PlansResult {
  plans: Array<SavedPlan>;
  reason: PlanAccess["reason"];
  /** The member's real weekly distance from the club sheet, when their athlete row is found. */
  actual: Record<Sport, SportWeek> | null;
}

/** The caller's own saved plans, newest first. */
export const getPlans = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PlansResult> => {
    const access = await planAccess(context.supabase, context.userId);
    if (access.reason !== "ok") {
      return { plans: [], reason: access.reason, actual: null };
    }
    const [{ data: rows, error }, { data: logRows, error: logError }, club] = await Promise.all([
      context.supabase
        .from("training_plans")
        .select("id,sport,goal,weeks,days_per_week,plan,created_at")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(10),
      context.supabase
        .from("plan_session_logs")
        .select("plan_id,week,session_index,note,completed_at")
        .eq("user_id", context.userId),
      loadClubData(),
    ]);
    if (error !== null || logError !== null) {
      throw new Error("Không tải được kế hoạch.");
    }
    const athlete = club.athletes.find((item) => item.id === access.athleteId);
    const plans = rows.flatMap((row) => {
      const sport = sportSchema.safeParse(row.sport);
      const plan = planSchema.safeParse(row.plan);
      if (!sport.success || !plan.success) {
        return [];
      }
      return [
        {
          id: row.id,
          sport: sport.data,
          goal: row.goal,
          weeks: row.weeks,
          daysPerWeek: row.days_per_week,
          createdAt: row.created_at,
          plan: plan.data,
          logs: logRows
            .filter((log) => log.plan_id === row.id)
            .map((log) => ({
              week: log.week,
              sessionIndex: log.session_index,
              note: log.note,
              completedAt: log.completed_at,
            })),
        },
      ];
    });
    const actual =
      athlete === undefined ? null : { run: athlete.run, ride: athlete.ride, swim: athlete.swim };
    return { plans, reason: "ok", actual };
  });

export const plansQuery = queryOptions({ queryKey: ["training-plans"], queryFn: () => getPlans() });

export interface CreatePlanResult {
  ok: boolean;
  error: string | null;
  basedOn: Array<string>;
}

/** Generate a plan from the caller's own athlete data and save it to their account. */
export const createPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(planRequestSchema)
  .handler(async ({ data, context }): Promise<CreatePlanResult> => {
    const access = await planAccess(context.supabase, context.userId);
    if (access.reason !== "ok") {
      return { ok: false, error: "Tài khoản chưa được phép tạo kế hoạch.", basedOn: [] };
    }
    const club = await loadClubData();
    if (club.error !== null) {
      return { ok: false, error: club.error, basedOn: [] };
    }
    const athlete = club.athletes.find((item) => item.id === access.athleteId);
    if (athlete === undefined) {
      return { ok: false, error: "Chưa tìm thấy hồ sơ của bạn trong Google Sheet.", basedOn: [] };
    }
    const basedOn = athleteFacts(athlete, data.sport);
    const generated = await generatePlan(buildPlanPrompt(athlete, data, club.races), data);
    if (generated.plan === null) {
      return { ok: false, error: generated.error, basedOn };
    }
    const { error } = await context.supabase.from("training_plans").insert({
      user_id: context.userId,
      sport: data.sport,
      goal: data.goal,
      weeks: data.weeks,
      days_per_week: data.daysPerWeek,
      plan: generated.plan,
    });
    if (error !== null) {
      return {
        ok: false,
        error: "Đã tạo kế hoạch nhưng không lưu được. Vui lòng thử lại.",
        basedOn,
      };
    }
    return { ok: true, error: null, basedOn };
  });

export const deletePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const { error } = await context.supabase
      .from("training_plans")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error !== null) {
      throw new Error("Không xóa được kế hoạch.");
    }
    return { ok: true };
  });

/** Mark one session of the caller's own plan as done (with a note) or not done. */
export const markSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(sessionMarkSchema)
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const logs = context.supabase.from("plan_session_logs");
    const { error } = data.done
      ? await logs.upsert(
          {
            plan_id: data.planId,
            user_id: context.userId,
            week: data.week,
            session_index: data.sessionIndex,
            note: data.note,
          },
          { onConflict: "plan_id,week,session_index" },
        )
      : await logs
          .delete()
          .eq("plan_id", data.planId)
          .eq("user_id", context.userId)
          .eq("week", data.week)
          .eq("session_index", data.sessionIndex);
    if (error !== null) {
      throw new Error("Không lưu được tiến độ.");
    }
    return { ok: true };
  });
