import { describe, expect, it } from "vitest";
import type { Athlete } from "@/lib/club-types";
import type { SessionLog } from "@/lib/training-plan";
import {
  buildPlanPrompt,
  planMatchesRequest,
  planProgress,
  planRequestSchema,
} from "@/lib/training-plan";
import type { PlanRequest } from "@/lib/training-plan";

const runWeek = { lastWeek: 30, thisWeek: 42, ytd: 900 };
const detail = { workouts: 80, km: 900, time: 0, best: "19:51", points: 10 };
const athlete: Athlete = {
  id: "thanh-thuy",
  name: "Thanh Thuy",
  gender: "Nữ",
  gpRun: 1,
  gpBike: 2,
  gpSwim: 3,
  gpTotal: 6,
  pr5k: "23:10",
  pr10k: "48:30",
  prHm: "1:50:00",
  prFm: "",
  run: runWeek,
  ride: { lastWeek: 60, thisWeek: 75, ytd: 2000 },
  swim: { lastWeek: 2, thisWeek: 3, ytd: 90 },
  avatar: "",
  bestSwim100: "2,10",
  bestRide1k: "31,5",
  runDetail: detail,
  rideDetail: detail,
  swimDetail: detail,
  paces: {
    target10k: "4:50",
    interval: "4:30",
    tempo: "4:55",
    easy: "6:00",
    recovery: "6:30",
    hmRacePace: "5:10",
    hmPrediction: "1:49:00",
  },
  category: "A",
  advice: "Giữ nhịp",
  acwr: 1.2,
  acwrWarning: "",
};

describe("training plan request", () => {
  it("builds the request from the member's goal and their own results for the chosen sport", () => {
    const run = buildPlanPrompt(
      athlete,
      { sport: "run", goal: "Chạy 10K dưới 45 phút", weeks: 4, daysPerWeek: 4 },
      [],
    );
    expect(run).toContain("Chạy 10K dưới 45 phút");
    expect(run).toContain("10K 48:30");
    expect(run).toContain("tuần này 42 km");
    expect(run).toContain("interval 4:30");
    expect(run).toContain("Tỉ lệ tải ACWR: 1.2");
    expect(run).toContain("Dùng PR, pace và khối lượng gần đây");
    expect(run).toContain("FM chưa có");
    const swim = buildPlanPrompt(
      athlete,
      { sport: "swim", goal: "Bơi 100 m dưới 2 phút", weeks: 4, daysPerWeek: 3 },
      [],
    );
    expect(swim).toContain("Bơi nhanh nhất 100 m: 2,10");
    expect(swim).not.toContain("10K 48:30");
  });

  it("requires the generated plan to match the requested weeks and sessions", () => {
    const request: PlanRequest = {
      sport: "run",
      goal: "Chạy 10K dưới 45 phút",
      weeks: 2,
      daysPerWeek: 2,
    };
    const plan = {
      summary: "Kế hoạch cá nhân",
      notes: [],
      weeks: [1, 2].map((week) => ({
        week,
        focus: "Tăng sức bền vừa phải",
        sessions: [1, 2].map((session) => ({
          day: `Thứ ${session + 1}`,
          title: "Chạy nhẹ",
          detail: "Giữ nhịp thoải mái",
          distance: "6 km",
          intensity: "Easy",
        })),
      })),
    };

    expect(planMatchesRequest(plan, request)).toBe(true);
    expect(planMatchesRequest({ ...plan, weeks: plan.weeks.slice(0, 1) }, request)).toBe(false);
    expect(
      planMatchesRequest(
        {
          ...plan,
          weeks: plan.weeks.map((week, index) =>
            index === 1 ? { ...week, sessions: week.sessions.slice(0, 1) } : week,
          ),
        },
        request,
      ),
    ).toBe(false);
  });

  it("accepts only run, ride or swim with a real goal", () => {
    const base = { goal: "Chạy 10K dưới 45 phút", weeks: 4, daysPerWeek: 4 };
    expect(planRequestSchema.safeParse({ ...base, sport: "ride" }).success).toBe(true);
    expect(planRequestSchema.safeParse({ ...base, sport: "yoga" }).success).toBe(false);
    expect(planRequestSchema.safeParse({ ...base, sport: "run", goal: "nhanh" }).success).toBe(
      false,
    );
  });
});

function log(week: number, sessionIndex: number): SessionLog {
  return { week, sessionIndex, note: "", completedAt: "2026-12-09T00:00:00Z" };
}

describe("training plan progress", () => {
  const session = { day: "Thứ 2", title: "Easy", detail: "", distance: "8 km", intensity: "6:00" };
  const plan = {
    summary: "",
    notes: [],
    weeks: [
      { week: 1, focus: "", sessions: [session, session] },
      { week: 2, focus: "", sessions: [session, session] },
    ],
  };
  it("counts finished sessions per week and overall", () => {
    const progress = planProgress(plan, [log(1, 0), log(1, 1), log(2, 0)]);
    expect(progress.done).toBe(3);
    expect(progress.total).toBe(4);
    expect(progress.percent).toBe(75);
    expect(progress.weeks).toEqual([
      { week: 1, done: 2, total: 2 },
      { week: 2, done: 1, total: 2 },
    ]);
  });

  it("ignores a mark for a session the plan does not have", () => {
    expect(planProgress(plan, [log(3, 0), log(1, 5)]).done).toBe(0);
  });
});
