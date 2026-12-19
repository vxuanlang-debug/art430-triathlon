import { normalizedHeader, num, parseCsv, slugify } from "./sheet-parse";

export interface ClubPrAchievement {
  id: string;
  date: string;
  athleteName: string;
  achievement: string;
  distance: string;
  event: string;
  imageUrl: string;
  previousResult: string;
  newResult: string;
  points: number;
  note: string;
}

function parseAchievementImageUrl(value: string): string {
  if (value === "") {
    return "";
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "";
  }
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "") {
    return "";
  }
  if (url.hostname === "drive.google.com") {
    const filePathId = /^\/file\/d\/([A-Za-z0-9_-]+)/u.exec(url.pathname)?.[1];
    const id = filePathId ?? url.searchParams.get("id");
    if (id !== null && /^[A-Za-z0-9_-]+$/u.test(id)) {
      return `https://drive.google.com/uc?export=view&id=${id}`;
    }
  }
  return url.toString();
}

function parseSheetDate(value: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/u.exec(value.trim());
  if (match === null) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseClubPrAchievements(text: string): Array<ClubPrAchievement> {
  const rows = parseCsv(text);
  const headerIndex = rows.findIndex((row) =>
    row.some((cell) => normalizedHeader(cell).replaceAll(/\s+/gu, "") === "vandongvien"),
  );
  const header = rows[headerIndex];
  if (header === undefined) {
    throw new Error("Tab PR không có dòng tiêu đề cột Vận động viên.");
  }

  const dateColumn = header.findIndex((cell) =>
    normalizedHeader(cell).includes("ngay thi dau"),
  );
  const athleteColumn = header.findIndex((cell) =>
    normalizedHeader(cell).replaceAll(/\s+/gu, "") === "vandongvien",
  );
  if (dateColumn < 0 || athleteColumn < 0) {
    throw new Error("Tab PR cần có cột Ngày thi đấu và Vận động viên.");
  }

  const findColumn = (matches: Array<string>): number =>
    header.findIndex((cell) => {
      const normalized = normalizedHeader(cell);
      return matches.some((match) => normalized.includes(match));
    });
  const achievementColumn = findColumn(["thu hang", "dat buc"]);
  const distanceColumn = findColumn(["cu ly"]);
  const eventColumn = findColumn(["su kien", "giai dau"]);
  const imageColumn = findColumn([
    "anh thanh tich",
    "hinh anh",
    "anh minh chung",
    "link anh",
    "url anh",
  ]);
  const previousResultColumn = findColumn(["thanh tich hien tai"]);
  const newResultColumn = findColumn(["thanh tich pr moi"]);
  const pointsColumn = findColumn(["diem cong tich luy"]);
  const noteColumn = findColumn(["ghi chu"]);
  const valueAt = (row: Array<string>, column: number): string =>
    column < 0 ? "" : (row[column] ?? "").trim();

  return rows
    .slice(headerIndex + 1)
    .flatMap((row, index) => {
      const date = parseSheetDate(valueAt(row, dateColumn));
      const athleteName = valueAt(row, athleteColumn);
      if (date === null || athleteName === "") {
        return [];
      }
      return [
        {
          id: `${date}-${slugify(athleteName)}-${index}`,
          date,
          athleteName,
          achievement: valueAt(row, achievementColumn),
          distance: valueAt(row, distanceColumn),
          event: valueAt(row, eventColumn),
          imageUrl: parseAchievementImageUrl(valueAt(row, imageColumn)),
          previousResult: valueAt(row, previousResultColumn),
          newResult: valueAt(row, newResultColumn),
          points: num(valueAt(row, pointsColumn)),
          note: valueAt(row, noteColumn),
        },
      ];
    })
    .toSorted((a, b) => b.date.localeCompare(a.date) || a.athleteName.localeCompare(b.athleteName, "vi"));
}
