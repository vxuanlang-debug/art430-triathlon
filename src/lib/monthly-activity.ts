import type { PublicAthlete } from "./club-types";

export interface AthleteMonthlyActivityMonth {
  monthLabel: string;
  runKm: number | null;
  rideKm: number | null;
  swimKm: number | null;
  totalKm: number | null;
  sessionsCount: null;
  totalHours: null;
}

export interface AthleteMonthlyActivity {
  months: Array<AthleteMonthlyActivityMonth>;
  yearSessionsCount: number;
  hasMonthlyData: boolean;
}

type AthleteMonthlySource = Pick<
  PublicAthlete,
  "run" | "ride" | "swim" | "runDetail" | "rideDetail" | "swimDetail"
>;

function monthValue(values: Array<number | null> | undefined, index: number): number | null {
  return values?.[index] ?? null;
}

export function aggregateAthleteMonthlyActivity(
  athlete: AthleteMonthlySource | undefined,
): AthleteMonthlyActivity {
  const months = Array.from({ length: 12 }, (_, index): AthleteMonthlyActivityMonth => {
    const runKm = monthValue(athlete?.run.monthly, index);
    const rideKm = monthValue(athlete?.ride.monthly, index);
    const swimKm = monthValue(athlete?.swim.monthly, index);
    const availableValues = [runKm, rideKm, swimKm].filter(
      (value): value is number => value !== null,
    );
    return {
      monthLabel: `T${index + 1}`,
      runKm,
      rideKm,
      swimKm,
      totalKm:
        availableValues.length === 0
          ? null
          : availableValues.reduce((total, value) => total + value, 0),
      sessionsCount: null,
      totalHours: null,
    };
  });
  const yearSessionsCount = athlete === undefined
    ? 0
    : athlete.runDetail.workouts + athlete.rideDetail.workouts + athlete.swimDetail.workouts;

  return {
    months,
    yearSessionsCount,
    hasMonthlyData: months.some(
      (month) => month.runKm !== null || month.rideKm !== null || month.swimKm !== null,
    ),
  };
}
