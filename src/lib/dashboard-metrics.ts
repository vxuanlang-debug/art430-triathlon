import type { PublicAthlete, Race, SportWeek } from "./club-types";
import { parseCsv } from "./sheet-parse";

export interface ClubWeeklyVolume {
  week: string;
  run: number;
  ride: number;
  swim: number;
}

export interface ClubYearHighlights {
  ytdKm: number;
  ytdRunKm: number;
  ytdRideKm: number;
  ytdSwimKm: number;
  completedRaces: number;
}

export interface ClubMonthlyVolume {
  month: string;
  monthIndex: number;
  run: number;
  ride: number;
  swim: number;
  total: number;
  trend: number | null;
  hasActualData: boolean;
}

export interface ClubMonthlyTrend {
  months: Array<ClubMonthlyVolume>;
  note: string;
}

type TrendSport = "run" | "ride" | "swim";
type WeeklySport = "run" | "ride" | "swim";

type WeeklyLeaderAthlete = Pick<PublicAthlete, "id" | "name" | "avatar"> &
  Record<WeeklySport, Pick<SportWeek, "thisWeek">>;

function parseTrendNumber(value: string): number {
  const trimmed = value.trim();
  if (trimmed === "") {
    return 0;
  }
  let normalized = trimmed.replaceAll(/\s/gu, "");
  const commaIndex = normalized.lastIndexOf(",");
  const dotIndex = normalized.lastIndexOf(".");
  if (commaIndex >= 0 && dotIndex >= 0) {
    normalized =
      commaIndex > dotIndex
        ? normalized.replaceAll(".", "").replace(",", ".")
        : normalized.replaceAll(",", "");
  } else if (commaIndex >= 0) {
    normalized = normalized.replace(",", ".");
  } else if (/^\d{1,3}(?:\.\d{3})+$/u.test(normalized)) {
    normalized = normalized.replaceAll(".", "");
  }
  const result = Number(normalized);
  if (!Number.isFinite(result) || result < 0) {
    throw new Error(`Giá trị quãng đường trong tab Trend không hợp lệ: ${trimmed}`);
  }
  return result;
}

function trendSport(value: string): TrendSport | null {
  const normalized = value.trim().toLocaleLowerCase("vi-VN");
  if (normalized === "run") {
    return "run";
  }
  if (normalized === "ride") {
    return "ride";
  }
  if (normalized === "swim") {
    return "swim";
  }
  return null;
}

function linearTrend(values: Array<number>): Array<number | null> {
  let lastActualIndex = -1;
  for (const [index, value] of values.entries()) {
    if (value > 0) {
      lastActualIndex = index;
    }
  }
  if (lastActualIndex < 0) {
    return Array.from({ length: 12 }, () => null);
  }
  const actualValues = values.slice(0, lastActualIndex + 1);
  const averageX = (actualValues.length - 1) / 2;
  const averageY = actualValues.reduce((total, value) => total + value, 0) / actualValues.length;
  const numerator = actualValues.reduce(
    (total, value, index) => total + (index - averageX) * (value - averageY),
    0,
  );
  const denominator = actualValues.reduce(
    (total, _value, index) => total + (index - averageX) ** 2,
    0,
  );
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = averageY - slope * averageX;

  return Array.from({ length: 12 }, (_, index) =>
    index <= lastActualIndex ? Math.max(0, intercept + slope * index) : null,
  );
}

export function parseClubMonthlyTrend(csv: string, year: number): ClubMonthlyTrend {
  const values: Record<TrendSport, Array<number>> = {
    run: Array.from({ length: 12 }, () => 0),
    ride: Array.from({ length: 12 }, () => 0),
    swim: Array.from({ length: 12 }, () => 0),
  };
  const seenSports = new Set<TrendSport>();
  for (const row of parseCsv(csv)) {
    if (Number((row[0] ?? "").trim()) !== year) {
      continue;
    }
    const sport = trendSport(row[1] ?? "");
    if (sport === null) {
      continue;
    }
    if (seenSports.has(sport)) {
      throw new Error(`Tab Trend có nhiều hơn một dòng ${sport} cho năm ${year}.`);
    }
    seenSports.add(sport);
    values[sport] = Array.from({ length: 12 }, (_, index) =>
      parseTrendNumber(row[index + 2] ?? ""),
    );
  }

  const trendTotals = Array.from({ length: 12 }, (_, index) =>
    (values.run[index] ?? 0) + (values.ride[index] ?? 0) + (values.swim[index] ?? 0),
  );
  const trend = linearTrend(trendTotals);

  return {
    months: Array.from({ length: 12 }, (_, index) => ({
      month: `T${index + 1}`,
      monthIndex: index + 1,
      run: values.run[index] ?? 0,
      ride: values.ride[index] ?? 0,
      swim: values.swim[index] ?? 0,
      total: trendTotals[index] ?? 0,
      trend: trend[index] ?? null,
      hasActualData: (trendTotals[index] ?? 0) > 0,
    })),
    note: `Dữ liệu tổng hợp thực tế theo tháng từ tab Trend — Mùa giải ${year}`,
  };
}

export function totalGrandPrixPoints(
  athlete: Pick<PublicAthlete, "gpTotal" | "gpRun" | "gpBike" | "gpSwim">,
): number {
  return athlete.gpTotal > 0
    ? athlete.gpTotal
    : athlete.gpRun + athlete.gpBike + athlete.gpSwim;
}

export function grandPrixStandings<
  T extends Pick<PublicAthlete, "gpTotal" | "gpRun" | "gpBike" | "gpSwim">,
>(
  athletes: Array<T>,
): Array<T> {
  return athletes.toSorted((left, right) => totalGrandPrixPoints(right) - totalGrandPrixPoints(left));
}

export function clubWeeklyVolumes(
  athletes: Array<Pick<PublicAthlete, "run" | "ride" | "swim">>,
): Array<ClubWeeklyVolume> {
  const sum = (week: "lastWeek" | "thisWeek", sport: "run" | "ride" | "swim"): number =>
    athletes.reduce((total, athlete) => total + athlete[sport][week], 0);

  return [
    {
      week: "Tuần trước",
      run: sum("lastWeek", "run"),
      ride: sum("lastWeek", "ride"),
      swim: sum("lastWeek", "swim"),
    },
    {
      week: "Tuần này",
      run: sum("thisWeek", "run"),
      ride: sum("thisWeek", "ride"),
      swim: sum("thisWeek", "swim"),
    },
  ];
}

export function topWeeklyAthlete(
  athletes: Array<WeeklyLeaderAthlete>,
  sport: WeeklySport | "total",
): WeeklyLeaderAthlete | undefined {
  const weekDistance = (athlete: WeeklyLeaderAthlete): number =>
    sport === "total"
      ? athlete.run.thisWeek + athlete.ride.thisWeek + athlete.swim.thisWeek
      : athlete[sport].thisWeek;

  return athletes
    .filter((athlete) => weekDistance(athlete) > 0)
    .toSorted(
      (left, right) =>
        weekDistance(right) - weekDistance(left) || left.name.localeCompare(right.name, "vi"),
    )[0];
}

export function totalClubWorkoutSessions(
  athletes: Array<Pick<PublicAthlete, "runDetail" | "rideDetail" | "swimDetail">>,
): number {
  return athletes.reduce(
    (total, athlete) =>
      total +
      athlete.runDetail.workouts +
      athlete.rideDetail.workouts +
      athlete.swimDetail.workouts,
    0,
  );
}

export function clubYearHighlights(
  athletes: Array<Pick<PublicAthlete, "run" | "ride" | "swim">>,
  races: Array<Race>,
  selectedYear: number,
  hasSeasonData: boolean,
): ClubYearHighlights {
  const year = String(selectedYear);
  const ytdRunKm = hasSeasonData
    ? athletes.reduce((total, athlete) => total + athlete.run.ytd, 0)
    : 0;
  const ytdRideKm = hasSeasonData
    ? athletes.reduce((total, athlete) => total + athlete.ride.ytd, 0)
    : 0;
  const ytdSwimKm = hasSeasonData
    ? athletes.reduce((total, athlete) => total + athlete.swim.ytd, 0)
    : 0;
  const ytdKm = ytdRunKm + ytdRideKm + ytdSwimKm;
  const completedRaces = races.filter(
    (race) =>
      race.date.slice(0, 4) === year &&
      race.status.toLocaleLowerCase("vi-VN").includes("hoàn thành"),
  ).length;

  return { ytdKm, ytdRunKm, ytdRideKm, ytdSwimKm, completedRaces };
}
