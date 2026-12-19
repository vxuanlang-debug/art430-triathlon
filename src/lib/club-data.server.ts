import type { Athlete, ClubData, FullClubData, PublicAthlete } from "./club-types";
import { parseAthletes, parsePrizes, parseRaces, parseRules, parseSchedule } from "./sheet-parse";
import { parseClubMonthlyTrend } from "./dashboard-metrics";
import type { ClubMonthlyTrend } from "./dashboard-metrics";
import { parseClubPrAchievements } from "./pr-achievements";
import type { ClubPrAchievement } from "./pr-achievements";
import { CLUB_METRICS_SOURCE_YEAR } from "./club-years";

// The club's public Google Sheet "ART4.30-2026"; GOOGLE_SHEET_ID overrides it.
const DEFAULT_SHEET_ID = "1x7K2WuoyVQJKc9vijMoy8GyoFY961yHZTSB0QL1YAIE";

async function fetchTab(sheetId: string, tab: string): Promise<string> {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Sheet tab ${tab} failed: ${res.status}`);
  }
  return res.text();
}

function hasSeasonData(athletes: Array<Athlete>): boolean {
  return athletes.some((athlete) => {
    const numericMetrics = [
      athlete.gpRun,
      athlete.gpBike,
      athlete.gpSwim,
      athlete.gpTotal,
      athlete.run.lastWeek,
      athlete.run.thisWeek,
      athlete.run.ytd,
      athlete.ride.lastWeek,
      athlete.ride.thisWeek,
      athlete.ride.ytd,
      athlete.swim.lastWeek,
      athlete.swim.thisWeek,
      athlete.swim.ytd,
      athlete.runDetail.workouts,
      athlete.runDetail.km,
      athlete.rideDetail.workouts,
      athlete.rideDetail.km,
      athlete.swimDetail.workouts,
      athlete.swimDetail.km,
    ];
    const personalBests = [
      athlete.pr5k,
      athlete.pr10k,
      athlete.prHm,
      athlete.prFm,
      athlete.bestSwim100,
      athlete.bestRide1k,
    ];
    const monthlyMetrics = [
      ...(athlete.run.monthly ?? []),
      ...(athlete.ride.monthly ?? []),
      ...(athlete.swim.monthly ?? []),
    ];
    return (
      numericMetrics.some((value) => value > 0) ||
      monthlyMetrics.some((value) => value !== null && value > 0) ||
      personalBests.some((value) => value !== "")
    );
  });
}

export async function loadClubData(
  selectedYear = CLUB_METRICS_SOURCE_YEAR,
): Promise<FullClubData> {
  const sheetId = process.env["GOOGLE_SHEET_ID"] ?? DEFAULT_SHEET_ID;
  try {
    const tabs = [
      "OVERVIEW",
      "GRAND PRIX x3",
      "Thống Kê tuần",
      "Bảng Tin CLB",
      "Run",
      "Ride",
      "Swim",
      "Ranking",
      "PERFORMANCE",
      "Lịch tập",
      "Prize",
      "Cơ Cấu",
      "Khối lượng tập luyện cá nhân",
    ];
    const [
      overview = "",
      grandPrix = "",
      weekly = "",
      calendar = "",
      run = "",
      ride = "",
      swim = "",
      ranking = "",
      performance = "",
      schedule = "",
      prizes = "",
      rules = "",
      monthlyVolume = "",
    ] = await Promise.all(tabs.map((t) => fetchTab(sheetId, t)));
    const athletes = parseAthletes(
      {
        overview,
        grandPrix,
        weekly,
        calendar,
        run,
        ride,
        swim,
        ranking,
        performance,
        monthlyVolume,
      },
      selectedYear,
    );
    return {
      athletes,
      races: parseRaces(calendar),
      schedule: parseSchedule(schedule),
      prizes: parsePrizes(prizes),
      rules: parseRules(rules),
      selectedYear,
      hasSeasonData: hasSeasonData(athletes),
      error: null,
    };
  } catch (error) {
    const detail =
      error instanceof Error && error.message.trim() !== ""
        ? error.message
        : "Lỗi không xác định.";
    return {
      athletes: [],
      races: [],
      schedule: [],
      prizes: [],
      rules: [],
      selectedYear,
      hasSeasonData: false,
      error: `Không tải được Google Sheet của CLB: ${detail}`,
    };
  }
}

export async function loadClubMonthlyTrend(year: number): Promise<ClubMonthlyTrend> {
  const sheetId = process.env["GOOGLE_SHEET_ID"] ?? DEFAULT_SHEET_ID;
  const csv = await fetchTab(sheetId, "Trend");
  return parseClubMonthlyTrend(csv, year);
}

export async function loadClubPrAchievements(): Promise<Array<ClubPrAchievement>> {
  const sheetId = process.env["GOOGLE_SHEET_ID"] ?? DEFAULT_SHEET_ID;
  const csv = await fetchTab(sheetId, "PR");
  return parseClubPrAchievements(csv);
}

function toPublic(a: Athlete): PublicAthlete {
  const {
    pr5k: _pr5k,
    pr10k: _pr10k,
    prHm: _prHm,
    prFm: _prFm,
    bestSwim100: _swim,
    bestRide1k: _ride,
    paces: _paces,
    category: _category,
    advice: _advice,
    acwr: _acwr,
    acwrWarning: _warn,
    ...rest
  } = a;
  return rest;
}

export async function loadPublicClubData(
  selectedYear = CLUB_METRICS_SOURCE_YEAR,
): Promise<ClubData> {
  const data = await loadClubData(selectedYear);
  return { ...data, athletes: data.athletes.map((a) => toPublic(a)) };
}
