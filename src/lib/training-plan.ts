import { z } from "zod";
import type { Athlete, Race, SportDetail, SportWeek } from "./club-types";

export const sportSchema = z.enum(["run", "ride", "swim"]);
export type Sport = z.infer<typeof sportSchema>;

export const SPORT_LABELS: Record<Sport, string> = { run: "Chạy", ride: "Đạp xe", swim: "Bơi" };

export const planRequestSchema = z.object({
  sport: sportSchema,
  goal: z.string().trim().min(10).max(500),
  weeks: z.int().min(2).max(8),
  daysPerWeek: z.int().min(2).max(6),
});
export type PlanRequest = z.infer<typeof planRequestSchema>;

export const planSchema = z.object({
  summary: z.string(),
  weeks: z.array(
    z.object({
      week: z.number(),
      focus: z.string(),
      sessions: z.array(
        z.object({
          day: z.string(),
          title: z.string(),
          detail: z.string(),
          distance: z.string(),
          intensity: z.string(),
        }),
      ),
    }),
  ),
  notes: z.array(z.string()),
});
export type TrainingPlan = z.infer<typeof planSchema>;

export function planMatchesRequest(plan: TrainingPlan, request: PlanRequest): boolean {
  return (
    plan.weeks.length === request.weeks &&
    plan.weeks.every(
      (week, index) =>
        week.week === index + 1 &&
        week.focus.trim() !== "" &&
        week.sessions.length === request.daysPerWeek &&
        week.sessions.every(
          (session) =>
            session.day.trim() !== "" &&
            session.title.trim() !== "" &&
            session.detail.trim() !== "" &&
            session.distance.trim() !== "" &&
            session.intensity.trim() !== "",
        ),
    )
  );
}

export interface SavedPlan {
  id: string;
  sport: Sport;
  goal: string;
  weeks: number;
  daysPerWeek: number;
  createdAt: string;
  plan: TrainingPlan;
  logs: Array<SessionLog>;
}

/** One finished session of a plan; week counts from 1, sessionIndex from 0. */
export interface SessionLog {
  week: number;
  sessionIndex: number;
  note: string;
  completedAt: string;
}

export const sessionMarkSchema = z.object({
  planId: z.uuid(),
  week: z.int().min(1).max(52),
  sessionIndex: z.int().min(0).max(20),
  done: z.boolean(),
  note: z.string().trim().max(300),
});
export type SessionMark = z.infer<typeof sessionMarkSchema>;

export interface WeekProgress {
  week: number;
  done: number;
  total: number;
}

export interface PlanProgress {
  done: number;
  total: number;
  percent: number;
  weeks: Array<WeekProgress>;
}

/**
 * How much of a plan is finished; a log for a session the plan does not have is ignored.
 * @param plan the saved plan
 * @param logs the sessions the member marked as done
 * @returns finished and total sessions, overall and per week
 */
export function planProgress(plan: TrainingPlan, logs: Array<SessionLog>): PlanProgress {
  const weeks = plan.weeks.map((item, index) => {
    const week = index + 1;
    const finished = new Set(
      logs.flatMap((log) =>
        log.week === week && log.sessionIndex < item.sessions.length ? [log.sessionIndex] : [],
      ),
    );
    return { week, done: finished.size, total: item.sessions.length };
  });
  const done = weeks.reduce((sum, item) => sum + item.done, 0);
  const total = weeks.reduce((sum, item) => sum + item.total, 0);
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100), weeks };
}

function known(value: string): string {
  return value.trim() === "" ? "chưa có" : value;
}

function volume(label: string, week: SportWeek, detail: SportDetail): Array<string> {
  return [
    `${label}: tuần trước ${week.lastWeek} km, tuần này ${week.thisWeek} km, từ đầu năm ${week.ytd} km`,
    `${label} (tổng): ${detail.workouts} buổi, ${detail.km} km, thành tích tốt nhất ${known(detail.best)}`,
  ];
}

function sportFacts(athlete: Athlete, sport: Sport): Array<string> {
  if (sport === "run") {
    return [
      `PR chạy: 5K ${known(athlete.pr5k)}, 10K ${known(athlete.pr10k)}, HM ${known(athlete.prHm)}, FM ${known(athlete.prFm)}`,
      `Pace tập: interval ${known(athlete.paces.interval)}, tempo ${known(athlete.paces.tempo)}, easy ${known(athlete.paces.easy)}, recovery ${known(athlete.paces.recovery)}`,
      `Dự đoán HM: ${known(athlete.paces.hmPrediction)} (pace ${known(athlete.paces.hmRacePace)})`,
      ...volume("Chạy", athlete.run, athlete.runDetail),
    ];
  }
  if (sport === "ride") {
    return [
      `Đạp nhanh nhất 1 km: ${known(athlete.bestRide1k)}`,
      ...volume("Đạp", athlete.ride, athlete.rideDetail),
    ];
  }
  return [
    `Bơi nhanh nhất 100 m: ${known(athlete.bestSwim100)}`,
    ...volume("Bơi", athlete.swim, athlete.swimDetail),
  ];
}

/**
 * The member's own results and training history, as the lines the plan is based on.
 * @param athlete the member's athlete row
 * @param sport the sport the plan is for
 * @returns one line per fact
 */
export function athleteFacts(athlete: Athlete, sport: Sport): Array<string> {
  return [
    `VĐV: ${athlete.name} (${known(athlete.gender)}), nhóm ${known(athlete.category)}`,
    ...sportFacts(athlete, sport),
    `Khối lượng tuần này ở cả ba môn: chạy ${athlete.run.thisWeek} km, đạp ${athlete.ride.thisWeek} km, bơi ${athlete.swim.thisWeek} km`,
    `Tỉ lệ tải ACWR: ${athlete.acwr} ${athlete.acwrWarning}`.trim(),
    `Nhận xét của HLV: ${known(athlete.advice)}`,
  ];
}

/**
 * The request sent to the model: the member's goal plus their own data.
 * @param athlete the member's athlete row
 * @param request the goal, sport and length the member asked for
 * @param races the club's upcoming races
 * @returns the prompt text
 */
export function buildPlanPrompt(
  athlete: Athlete,
  request: PlanRequest,
  races: Array<Race>,
): string {
  const upcoming = races
    .slice(0, 5)
    .map((race) => `- ${race.name} (${race.distance}), ${race.date}, ${race.location}`);
  return [
    `Môn: ${SPORT_LABELS[request.sport]}`,
    `Mục tiêu của VĐV: ${request.goal}`,
    `Thời lượng: ${request.weeks} tuần, ${request.daysPerWeek} buổi mỗi tuần`,
    "",
    "Thành tích và lịch sử tập luyện:",
    ...athleteFacts(athlete, request.sport).map((line) => `- ${line}`),
    "",
    "Yêu cầu cá nhân hóa:",
    "- Dùng PR, pace và khối lượng gần đây của chính VĐV để chọn mức bắt đầu và cường độ; không tạo giáo án chung.",
    "- Với chạy, chỉ kê pace theo dữ liệu pace/PR đã cung cấp. Với đạp và bơi, dùng RPE nếu không có dữ liệu cường độ đủ tin cậy.",
    "- Không coi PR cự ly ngắn là tốc độ có thể duy trì trong cả buổi; tính cả tải hiện tại của các môn khác.",
    "",
    "Giải sắp tới của CLB:",
    ...(upcoming.length === 0 ? ["- chưa có"] : upcoming),
  ].join("\n");
}
