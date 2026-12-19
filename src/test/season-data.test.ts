import { describe, expect, it } from "vitest";
import type { Athlete } from "@/lib/club-types";
import { selfYearSnapshotComparisonMetrics } from "@/lib/compare-metrics";

const athlete: Athlete = {
  id: "athlete-1",
  name: "Runner",
  gender: "",
  gpRun: 50,
  gpBike: 30,
  gpSwim: 20,
  gpTotal: 100,
  pr5k: "20:00",
  pr10k: "42:00",
  prHm: "1:35:00",
  prFm: "3:20:00",
  run: { lastWeek: 10, thisWeek: 20, ytd: 1200 },
  ride: { lastWeek: 20, thisWeek: 30, ytd: 500 },
  swim: { lastWeek: 1, thisWeek: 2, ytd: 20 },
  avatar: "",
  bestSwim100: "1,56",
  bestRide1k: "40,2",
  runDetail: { workouts: 2, km: 20, time: 100, best: "", points: 50 },
  rideDetail: { workouts: 2, km: 30, time: 100, best: "", points: 30 },
  swimDetail: { workouts: 1, km: 2, time: 50, best: "", points: 20 },
  paces: {
    target10k: "",
    interval: "",
    tempo: "",
    easy: "",
    recovery: "",
    hmRacePace: "",
    hmPrediction: "",
  },
  category: "",
  advice: "",
  acwr: 0,
  acwrWarning: "",
};

describe("year-scoped self-comparison", () => {
  it("compares year snapshots including sport totals, workouts and PR progress", () => {
    const yearB: Athlete = {
      ...athlete,
      gpTotal: 120,
      gpRun: 60,
      run: { ...athlete.run, ytd: 1300 },
      runDetail: { ...athlete.runDetail, workouts: 3 },
      pr5k: "19:30",
    };
    const metrics = selfYearSnapshotComparisonMetrics(athlete, yearB);
    const points = metrics.find((metric) => metric.label === "Tổng điểm");
    const ytdRun = metrics.find(
      (metric) => metric.category === "Lũy kế Năm (YTD)" && metric.label === "Chạy",
    );
    const workouts = metrics.find(
      (metric) => metric.category === "Số bài tập" && metric.label === "Tổng",
    );
    const pr5k = metrics.find((metric) => metric.label === "5K");

    expect(points).toMatchObject({
      second: "120 đ",
      status: "ahead",
      difference: "▲ Tiến bộ hơn · 20 đ",
    });
    expect(ytdRun).toMatchObject({
      second: "1.300 km",
      status: "ahead",
      difference: "▲ Tiến bộ hơn · 100 km",
    });
    expect(workouts).toMatchObject({
      first: "5 bài",
      second: "6 bài",
      status: "ahead",
      difference: "▲ Tiến bộ hơn · 1 bài",
    });
    expect(pr5k).toMatchObject({
      second: "19:30",
      status: "ahead",
      difference: "▲ Tiến bộ hơn · 00:30",
    });
    expect(metrics.some((metric) => metric.category === "Khối lượng Tuần này")).toBe(false);
  });
});
