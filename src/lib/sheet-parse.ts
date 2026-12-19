import type { Athlete, Prize, Race, ScheduleItem, SportDetail, SportWeek } from "./club-types";
import { CLUB_METRICS_SOURCE_YEAR } from "./club-years";

/**
 * Minimal CSV parser supporting quoted fields.
 * @param text CSV text
 * @returns rows of cells
 */
export function parseCsv(text: string): Array<Array<string>> {
  const rows: Array<Array<string>> = [];
  let row: Array<string> = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/**
 * Turns CSV text into header-keyed records (headers trimmed and lowercased).
 * @param text CSV text
 * @returns one record per data row
 */
export function toRecords(text: string): Array<Record<string, string>> {
  return recordsFromRows(parseCsv(text));
}

function headerRowIndex(rows: Array<Array<string>>): number {
  const index = rows.findIndex((row) =>
    row.some((cell) => {
      const key = normalizedHeader(cell).replaceAll(/\s+/gu, "");
      return ["runnername", "vandongvien", "tenvdv", "athlete"].includes(key);
    }),
  );
  return index < 0 ? 0 : index;
}

function recordsFromRows(rows: Array<Array<string>>): Array<Record<string, string>> {
  const headerIndex = headerRowIndex(rows);
  const header = rows[headerIndex];
  if (header === undefined) {
    return [];
  }
  const keys = header.map((h) => h.trim().toLowerCase());
  return rows
    .slice(headerIndex + 1)
    .map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

/**
 * Parses sheet numbers in Vietnamese format: "1.086" = 1086, "5,5" = 5.5.
 * @param v cell text
 * @returns the number, 0 when empty or invalid
 */
export function num(v: string | undefined): number {
  const n = Number((v ?? "").replaceAll(".", "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/**
 * A PR cell of zero ("00:00:00") means no result.
 * @param v cell text
 * @returns the time, or "" when there is none
 */
export function prTime(v: string | undefined): string {
  const t = (v ?? "").trim();
  return /^[0:]*$/u.test(t) ? "" : t;
}

export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/gu, "")
    .replaceAll(/đ/giu, "d")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/(?:^-|-$)/gu, "");
}

type MonthlySport = "run" | "ride" | "swim";
type AthleteMonthlyDistances = Partial<Record<MonthlySport, Array<number>>>;

export function parseAthleteMonthlyDistances(
  text: string,
  athleteName: string,
  selectedYear: number,
): AthleteMonthlyDistances {
  const athleteId = slugify(athleteName);
  const rows = parseCsv(text);
  const hasAnyYearRows = rows.some(
    (row) => slugify(row[2] ?? "") === athleteId && Number(row[1]) > 0,
  );
  const matchingRows = rows.filter(
    (row) => slugify(row[2] ?? "") === athleteId && Number(row[1]) === selectedYear,
  );
  if (!hasAnyYearRows) {
    return {};
  }

  const distances: Record<MonthlySport, Array<number>> = {
    run: Array.from({ length: 12 }, () => 0),
    ride: Array.from({ length: 12 }, () => 0),
    swim: Array.from({ length: 12 }, () => 0),
  };
  for (const row of matchingRows) {
    const sport = normalizedHeader(row[3] ?? "").trim();
    const key: MonthlySport | null =
      sport === "run" || sport === "chay"
        ? "run"
        : sport === "ride" || sport === "bike" || sport === "dap"
          ? "ride"
          : sport === "swim" || sport === "boi"
            ? "swim"
            : null;
    if (key === null) {
      continue;
    }
    distances[key] = Array.from({ length: 12 }, (_, month) => num(row[month + 4]));
  }
  return distances;
}

const pick = (r: Record<string, string>, part: string): string | undefined => {
  const key = Object.keys(r).find((k) => k.includes(part));
  return key === undefined ? undefined : r[key];
};

export function normalizedHeader(value: string): string {
  return value
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/gu, "")
    .replaceAll(/đ/giu, "d")
    .toLowerCase();
}

export function recordsForYear(
  text: string,
  year: number,
  sourceYear = CLUB_METRICS_SOURCE_YEAR,
): Array<Record<string, string>> {
  const rows = parseCsv(text);
  const header = rows[headerRowIndex(rows)];
  const yearHeader = header?.find((value) => {
    const headerWords = normalizedHeader(value).trim().split(/\s+/u);
    return headerWords.includes("nam") || headerWords.includes("year");
  });
  const records = recordsFromRows(rows);
  if (yearHeader === undefined) {
    return year === sourceYear ? records : [];
  }

  const yearKey = yearHeader.trim().toLowerCase();
  return records.filter((record) => Number(record[yearKey]) === year);
}

function monthlyValues(
  record: Record<string, string>,
  sport?: "run" | "ride" | "swim",
): Array<number | null> | undefined {
  const values: Array<number | null> = Array.from({ length: 12 }, () => null);
  const sportAliases: Record<"run" | "ride" | "swim", Array<string>> = {
    run: ["run", "chay"],
    ride: ["ride", "bike", "dap"],
    swim: ["swim", "boi"],
  };
  let hasMonthlyColumns = false;

  for (const [header, value] of Object.entries(record)) {
    const normalized = normalizedHeader(header);
    const match = /(?:^|[^a-z0-9])(?:t|thang)\s*0?(\d{1,2})(?=$|[^0-9])/u.exec(normalized);
    if (match === null) {
      continue;
    }
    const month = Number(match[1]);
    if (
      month < 1 ||
      month > 12 ||
      (sport !== undefined &&
        !sportAliases[sport].some((alias) => normalized.includes(alias)))
    ) {
      continue;
    }
    values[month - 1] = num(value);
    hasMonthlyColumns = true;
  }

  return hasMonthlyColumns ? values : undefined;
}

const detail = (
  r: Record<string, string>,
  workouts: string,
  km: string,
  time: string,
  best: string,
  fallback: Record<string, string> = {},
): SportDetail => {
  const field = (part: string): string | undefined => {
    const value = pick(r, part);
    return value !== undefined && value !== "" ? value : pick(fallback, part);
  };
  return {
    workouts: num(field(workouts)),
    km: num(field(km)),
    time: num(field(time)),
    best: field(best) ?? "",
    points: num(field("tổng điểm grand prix")),
  };
};

export interface SheetTabs {
  overview: string;
  grandPrix: string;
  weekly: string;
  calendar: string;
  run: string;
  ride: string;
  swim: string;
  ranking: string;
  performance: string;
  monthlyVolume?: string;
}

/**
 * Joins the club sheet tabs by athlete name. The OVERVIEW tab is the roster:
 * anyone added there shows up on the site.
 * @param tabs CSV text of each tab
 * @returns athletes in roster order
 */
export function parseAthletes(
  tabs: SheetTabs,
  selectedYear = CLUB_METRICS_SOURCE_YEAR,
): Array<Athlete> {
  const overviewRecords = toRecords(tabs.overview);
  const rosterByName = new Map<string, Record<string, string>>();
  for (const record of overviewRecords) {
    const id = slugify(record["runner name"] ?? "");
    if (id !== "" && !rosterByName.has(id)) {
      rosterByName.set(id, record);
    }
  }
  const overviewByName = new Map<string, Record<string, string>>();
  for (const record of recordsForYear(tabs.overview, selectedYear)) {
    overviewByName.set(slugify(record["runner name"] ?? ""), record);
  }
  const rosterRecords = [...rosterByName.values()];
  const byName = (text: string): Map<string, Record<string, string>> => {
    const records = new Map<string, Record<string, string>>();
    for (const record of recordsForYear(text, selectedYear)) {
      records.set(slugify(record["vận động viên"] ?? ""), record);
    }
    return records;
  };
  const gp = byName(tabs.grandPrix);
  const wk = byName(tabs.weekly);
  const runs = byName(tabs.run);
  const rides = byName(tabs.ride);
  const swims = byName(tabs.swim);
  const rank = byName(tabs.ranking);
  const perf = byName(tabs.performance);
  return rosterRecords.map((rosterRecord) => {
      const name = rosterRecord["runner name"] ?? "";
      const id = slugify(name);
      const r = overviewByName.get(id) ?? {};
      const g = gp.get(id) ?? {};
      const w = wk.get(id) ?? {};
      const runRecord = runs.get(id) ?? {};
      const rideRecord = rides.get(id) ?? {};
      const swimRecord = swims.get(id) ?? {};
      const rk = rank.get(id) ?? {};
      const pf = perf.get(id) ?? {};
      const personalMonthly = parseAthleteMonthlyDistances(
        tabs.monthlyVolume ?? "",
        name,
        selectedYear,
      );
      const gpRun = num(pick(g, "grand prix - running"));
      const gpBike = num(pick(g, "grand prix - bike"));
      const gpSwim = num(pick(g, "grand prix - swim"));
      const gpTotal = num(g["tổng điểm grand prix"]);
      const sport = (
        label: "run" | "ride" | "swim",
        detailRecord: Record<string, string>,
      ): SportWeek => {
        const weeklyMonths = monthlyValues(w, label);
        const monthly =
          personalMonthly[label] ??
          weeklyMonths ??
          monthlyValues(detailRecord) ??
          monthlyValues(r, label);
        const ytdColumns: Record<"run" | "ride" | "swim", Array<string>> = {
          run: ["ytd run", "tổng km chạy thực tế", "tổng km chạy"],
          ride: ["ytd ride", "tổng km đạp thực tế", "tổng km đạp"],
          swim: ["ytd swim", "tổng km bơi thực tế", "tổng km bơi"],
        };
        const ytdValue = ytdColumns[label]
          .flatMap((column) => [pick(w, column), pick(r, column)])
          .find((value) => value !== undefined && value !== "");
        return {
          lastWeek: num(w[`tuần trước ${label}`]),
          thisWeek: num(w[`tuần này ${label}`]),
          ytd: num(ytdValue),
          monthly,
        };
      };
      return {
        id,
        name,
        gender: g["giới tính"] ?? "",
        gpRun,
        gpBike,
        gpSwim,
        gpTotal: gpTotal > 0 ? gpTotal : gpRun + gpBike + gpSwim,
        pr5k: prTime(pick(r, "best 5km") ?? pick(r, "best 5k")),
        pr10k: prTime(pick(r, "best 10km") ?? pick(r, "best 10k")),
        prHm: prTime(pick(r, "best half marathon") ?? pick(r, "half marathon")),
        prFm: prTime(pick(r, "best full marathon") ?? pick(r, "full marathon")),
        run: sport("run", runRecord),
        ride: sport("ride", rideRecord),
        swim: sport("swim", swimRecord),
        avatar: rk["avatar"] ?? "",
        bestSwim100: pick(r, "best bơi") ?? pick(r, "bơi") ?? "",
        bestRide1k: pick(r, "best đạp") ?? pick(r, "đạp") ?? "",
        runDetail: detail(
          runRecord,
          "tổng số bài chạy",
          "tổng km chạy",
          "tổng số giờ chạy",
          "nhanh nhất trên 1km",
          r,
        ),
        rideDetail: detail(
          rideRecord,
          "tổng số bài đạp",
          "tổng km đạp",
          "tổng số phút đạp",
          "nhanh nhất trên 1km",
          r,
        ),
        swimDetail: detail(
          swimRecord,
          "tổng số bài bơi",
          "tổng km bơi",
          "tổng số giờ bơi",
          "tốc độ bơi trên 100m",
          r,
        ),
        paces: {
          target10k: prTime(pick(pf, "mục tiêu pace 10km")).replace(/^00:/u, ""),
          interval: pick(pf, "pace interval") ?? "",
          tempo: pick(pf, "pace tempo") ?? "",
          easy: pick(pf, "pace easy") ?? "",
          recovery: pick(pf, "recovery") ?? "",
          hmRacePace: pick(pf, "pace trung bình race hm") ?? "",
          hmPrediction: prTime(pick(pf, "dự đoán hm")),
        },
        category: pick(rk, "phân loại") ?? "",
        advice: pick(rk, "đánh giá chuyên môn") ?? "",
        acwr: num(pick(rk, "tỷ lệ acwr")),
        acwrWarning: pick(rk, "cảnh báo chấn thương") ?? "",
      };
    });
}

/**
 * Reads the race calendar from the "Bảng Tin CLB" tab (dates dd/mm/yyyy, Vietnam time).
 * @param text CSV text of the tab
 * @returns races with ISO dates
 */
export function parseRaces(text: string): Array<Race> {
  return toRecords(text).flatMap((r) => {
    const startDateValue = pick(r, "ngày bắt đầu") || pick(r, "ngày thi đấu") || "";
    const parsedDate = parseRaceDate(startDateValue);
    const name = pick(r, "sự kiện / giải đấu") || pick(r, "giải đấu") || pick(r, "tên giải") || "";
    if (parsedDate === null || name === "") {
      return [];
    }
    const dateRange = /\((\d{1,2})(?:\/(\d{1,2}))?\s*[-–]\s*(\d{1,2})(?:\/(\d{1,2}))?\)/u.exec(
      name,
    );
    let date = parsedDate;
    let endDate = parsedDate;
    if (dateRange !== null) {
      const startDay = Number(dateRange[1]);
      const endDay = Number(dateRange[3]);
      const startMonth = Number(dateRange[2] ?? dateRange[4] ?? parsedDate.slice(5, 7));
      const endMonth = Number(dateRange[4] ?? dateRange[2] ?? parsedDate.slice(5, 7));
      const startYear = Number(parsedDate.slice(0, 4));
      const endYear = endMonth < startMonth ? startYear + 1 : startYear;
      const rangedStart = makeRaceDate(startYear, startMonth, startDay);
      const rangedEnd = makeRaceDate(endYear, endMonth, endDay);
      if (rangedStart === null || rangedEnd === null) {
        return [];
      }
      date = rangedStart;
      endDate = rangedEnd;
    }
    const endDateValue = pick(r, "ngày kết thúc");
    if (endDateValue !== undefined && endDateValue !== "") {
      const parsedEndDate = parseRaceDate(endDateValue);
      if (parsedEndDate === null) {
        return [];
      }
      endDate = parsedEndDate;
    }
    return [
      {
        name,
        date,
        endDate,
        distance: pick(r, "cự ly") ?? "",
        location: pick(r, "địa điểm") || pick(r, "ghi chú") || "",
        status: pick(r, "trạng thái") ?? "",
        registrationUrl:
          pick(r, "link đăng ký") ||
          pick(r, "link chi tiết") ||
          pick(r, "url") ||
          "",
      },
    ];
  });
}

function parseRaceDate(value: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/u.exec(value);
  if (match === null) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  return makeRaceDate(year, month, day);
}

function makeRaceDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T05:00:00+07:00`;
}

function vietnamDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

export function activeRaces(races: Array<Race>, now: Date): Array<Race> {
  const today = vietnamDateKey(now);
  return races
    .filter((race) => race.endDate.slice(0, 10) >= today)
    .toSorted((a, b) => a.date.localeCompare(b.date));
}

export function raceIsOngoing(race: Race, now: Date): boolean {
  const today = vietnamDateKey(now);
  return race.date.slice(0, 10) <= today && race.endDate.slice(0, 10) >= today;
}

export function daysUntilRace(race: Race, now: Date): number {
  const today = vietnamDateKey(now);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  const startMs = Date.parse(`${race.date.slice(0, 10)}T00:00:00Z`);
  return Math.max(0, Math.ceil((startMs - todayMs) / 86_400_000));
}

/**
 * Next race whose start is still in the future.
 * @param races all races
 * @param now current time
 * @returns the nearest upcoming race or null
 */
export function nextRace(races: Array<Race>, now: Date): Race | null {
  const upcoming = races
    .filter((r) => new Date(r.date).getTime() > now.getTime())
    .toSorted((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return upcoming[0] ?? null;
}

/**
 * Weekly plan from the "Lịch tập" tab.
 * @param text CSV text of the tab
 * @returns one item per day
 */
export function parseSchedule(text: string): Array<ScheduleItem> {
  return toRecords(text)
    .filter((r) => (pick(r, "loại hoạt động") ?? "") !== "")
    .map((r) => ({
      day: pick(r, "thứ") ?? "",
      activity: pick(r, "loại hoạt động") ?? "",
      start: pick(r, "bắt đầu") ?? "",
      end: pick(r, "kết thúc") ?? "",
      location: pick(r, "vị trí") ?? "",
      plan: pick(r, "pace và cự ly") ?? "",
      note: pick(r, "ghi chú") ?? "",
    }));
}

/**
 * Prize list from the "Prize" tab.
 * @param text CSV text of the tab
 * @returns prizes that have a category name
 */
export function parsePrizes(text: string): Array<Prize> {
  return toRecords(text)
    .filter((r) => (pick(r, "hạng mục") ?? "") !== "")
    .map((r) => ({
      ref: pick(r, "mã giải") ?? "",
      group: pick(r, "phân nhóm") ?? "",
      title: pick(r, "hạng mục") ?? "",
      target: pick(r, "đối tượng") ?? "",
      quantity: pick(r, "số lượng") ?? "",
      criteria: pick(r, "tiêu chí") ?? "",
      budget: pick(r, "kinh phí") ?? "",
      reward: pick(r, "hình thức") ?? "",
    }));
}

/**
 * Scoring rules from the free-form "Cơ Cấu" tab: each row keeps only its filled cells.
 * @param text CSV text of the tab
 * @returns rows of non-empty cells
 */
export function parseRules(text: string): Array<Array<string>> {
  return parseCsv(text)
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.some((cell) => cell !== ""));
}
