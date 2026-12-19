const FIRST_CLUB_YEAR = 2026;
const LAST_PRESET_YEAR = 2030;
export const CLUB_METRICS_SOURCE_YEAR = 2026;

export function currentClubYear(now: Date = new Date()): number {
  const year = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
  }).format(now);
  return Number(year);
}

export function clubYearOptions(
  dataYears: Array<number>,
  now: Date = new Date(),
): Array<number> {
  const years = new Set<number>();
  const currentYear = currentClubYear(now);

  for (let year = FIRST_CLUB_YEAR; year <= LAST_PRESET_YEAR; year += 1) {
    years.add(year);
  }
  if (currentYear >= FIRST_CLUB_YEAR) {
    years.add(currentYear);
  }
  for (const year of dataYears) {
    if (Number.isInteger(year) && year >= FIRST_CLUB_YEAR) {
      years.add(year);
    }
  }

  return [...years].toSorted((a, b) => a - b);
}
