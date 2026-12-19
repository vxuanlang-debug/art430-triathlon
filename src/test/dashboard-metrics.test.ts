import { describe, expect, it } from "vitest";
import {
  grandPrixStandings,
  clubWeeklyVolumes,
  clubYearHighlights,
  parseClubMonthlyTrend,
  topWeeklyAthlete,
  totalClubWorkoutSessions,
  totalGrandPrixPoints,
} from "@/lib/dashboard-metrics";
import type { PublicAthlete, Race } from "@/lib/club-types";

const athlete = (run: number, ride: number, swim: number): Pick<PublicAthlete, "run" | "ride" | "swim"> => ({
  run: { lastWeek: run, thisWeek: run * 2, ytd: run * 10 },
  ride: { lastWeek: ride, thisWeek: ride * 2, ytd: ride * 10 },
  swim: { lastWeek: swim, thisWeek: swim * 2, ytd: swim * 10 },
});

const race = (date: string, status: string): Race => ({
  name: "Club race",
  date,
  endDate: date,
  distance: "10K",
  location: "HCMC",
  status,
  registrationUrl: "",
});

function trendRow(year: number, sport: string, months: Array<string>, total: string): string {
  return [year, sport, ...months, total]
    .map((value) => {
      const cell = String(value);
      return cell.includes(",") ? `"${cell}"` : cell;
    })
    .join(",");
}

describe("dashboard metrics", () => {
  it("aggregates the two available weeks by sport", () => {
    expect(clubWeeklyVolumes([athlete(10, 4, 2), athlete(5, 6, 1)])).toEqual([
      { week: "Tuần trước", run: 15, ride: 10, swim: 3 },
      { week: "Tuần này", run: 30, ride: 20, swim: 6 },
    ]);
  });

  it("finds the highest positive weekly result per sport and excludes zero activity", () => {
    const athletes = [
      {
        id: "run-leader",
        name: "Run Leader",
        avatar: "",
        run: { lastWeek: 0, thisWeek: 10, ytd: 0 },
        ride: { lastWeek: 0, thisWeek: 2, ytd: 0 },
        swim: { lastWeek: 0, thisWeek: 1, ytd: 0 },
      },
      {
        id: "ride-swim-leader",
        name: "Ride Swim Leader",
        avatar: "",
        run: { lastWeek: 0, thisWeek: 4, ytd: 0 },
        ride: { lastWeek: 0, thisWeek: 8, ytd: 0 },
        swim: { lastWeek: 0, thisWeek: 3, ytd: 0 },
      },
    ];

    expect(topWeeklyAthlete(athletes, "ride")?.id).toBe("ride-swim-leader");
    expect(topWeeklyAthlete(athletes, "swim")?.id).toBe("ride-swim-leader");
    expect(topWeeklyAthlete(athletes, "total")?.id).toBe("ride-swim-leader");
    const inactiveAthletes = athletes.map((item) => ({
      ...item,
      run: { ...item.run, thisWeek: 0 },
      ride: { ...item.ride, thisWeek: 0 },
      swim: { ...item.swim, thisWeek: 0 },
    }));

    expect(topWeeklyAthlete(inactiveAthletes, "ride")).toBeUndefined();
  });

  it("sums all recorded training sessions across the club", () => {
    expect(
      totalClubWorkoutSessions([
        {
          runDetail: { workouts: 10, km: 0, time: 0, best: "", points: 0 },
          rideDetail: { workouts: 5, km: 0, time: 0, best: "", points: 0 },
          swimDetail: { workouts: 2, km: 0, time: 0, best: "", points: 0 },
        },
        {
          runDetail: { workouts: 3, km: 0, time: 0, best: "", points: 0 },
          rideDetail: { workouts: 4, km: 0, time: 0, best: "", points: 0 },
          swimDetail: { workouts: 1, km: 0, time: 0, best: "", points: 0 },
        },
      ]),
    ).toBe(25);
  });

  it("limits YTD mileage to the source year and counts completed races for the selected year", () => {
    const athletes = [athlete(10, 4, 2)];
    const races = [
      race("2026-02-01T05:00:00+07:00", "Hoàn thành"),
      race("2026-05-01T05:00:00+07:00", "Sắp diễn ra"),
      race("2027-02-01T05:00:00+07:00", "Hoàn thành"),
    ];

    expect(clubYearHighlights(athletes, races, 2026, true)).toEqual({
      ytdKm: 160,
      ytdRunKm: 100,
      ytdRideKm: 40,
      ytdSwimKm: 20,
      completedRaces: 1,
    });
    expect(clubYearHighlights(athletes, races, 2027, false)).toEqual({
      ytdKm: 0,
      ytdRunKm: 0,
      ytdRideKm: 0,
      ytdSwimKm: 0,
      completedRaces: 1,
    });
  });

  it("reads actual monthly figures from the selected year in the Trend tab", () => {
    const emptyMonths = Array.from({ length: 12 }, () => "0");
    const csv = [
      "ART 4.30",
      "Dữ liệu theo năm",
      "Năm,Môn tập,Tháng 1,Tháng 2,Tháng 3,Tháng 4,Tháng 5,Tháng 6,Tháng 7,Tháng 8,Tháng 9,Tháng 10,Tháng 11,Tháng 12,Tổng năm",
      trendRow(2026, "Run", ["2.740,57", "200", ...Array.from({ length: 10 }, () => "0")], "2940.57"),
      trendRow(2026, "Ride", ["1,25", "0,5", ...Array.from({ length: 10 }, () => "0")], "1.75"),
      trendRow(2026, "Swim", ["0,75", ...Array.from({ length: 11 }, () => "0")], "0.75"),
      trendRow(2026, "Tổng cộng", ["9999", ...Array.from({ length: 11 }, () => "0")], "9999"),
      trendRow(2027, "Run", emptyMonths, "0"),
      trendRow(2027, "Ride", emptyMonths, "0"),
      trendRow(2027, "Swim", emptyMonths, "0"),
    ].join("\n");
    const trend = parseClubMonthlyTrend(csv, 2026);

    expect(trend.months).toHaveLength(12);
    expect(trend.months[0]).toMatchObject({
      month: "T1",
      run: 2740.57,
      ride: 1.25,
      swim: 0.75,
      total: 2742.57,
      hasActualData: true,
    });
    expect(trend.months[1]).toMatchObject({ run: 200, ride: 0.5, total: 200.5 });
    expect(trend.months[2]).toMatchObject({ total: 0, trend: null, hasActualData: false });
    expect(trend.months[0]?.trend).toBeGreaterThan(trend.months[1]?.trend ?? 0);
    expect(trend.note).toBe(
      "Dữ liệu tổng hợp thực tế theo tháng từ tab Trend — Mùa giải 2026",
    );

    const emptySeason = parseClubMonthlyTrend(csv, 2027);
    expect(emptySeason.months).toHaveLength(12);
    expect(emptySeason.months.every((month) => month.total === 0 && month.trend === null)).toBe(
      true,
    );
  });

  it("shows twelve zero months when the selected season has no trend data", () => {
    const csv = [
      "Year,Sport,January,February",
      trendRow(2026, "Run", ["100", ...Array.from({ length: 11 }, () => "0")], "100"),
    ].join("\n");
    const trend = parseClubMonthlyTrend(csv, 2028);

    expect(trend.months).toHaveLength(12);
    expect(trend.months.every((month) => month.total === 0 && month.trend === null)).toBe(true);
    expect(trend.note).toBe(
      "Dữ liệu tổng hợp thực tế theo tháng từ tab Trend — Mùa giải 2028",
    );
  });

  it("orders the dashboard podium by the same Grand Prix total points", () => {
    const standings = grandPrixStandings([
      { id: "third", gpTotal: 0, gpRun: 40, gpBike: 15, gpSwim: 10 },
      { id: "first", gpTotal: 84, gpRun: 50, gpBike: 20, gpSwim: 14 },
      { id: "second", gpTotal: 72, gpRun: 40, gpBike: 20, gpSwim: 12 },
    ]);

    expect(standings.map((athlete) => [athlete.id, athlete.gpTotal])).toEqual([
      ["first", 84],
      ["second", 72],
      ["third", 0],
    ]);
    expect(totalGrandPrixPoints({ gpTotal: 0, gpRun: 40, gpBike: 15, gpSwim: 10 })).toBe(65);
  });
});
