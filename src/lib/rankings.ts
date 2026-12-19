import type { Athlete } from "./club-types";

export type RankingKey = "pr5k" | "pr10k" | "prHm" | "prFm" | "bestSwim100" | "bestRide1k";

export interface RankingEntry {
  id: string;
  name: string;
  avatar: string;
  display: string;
  score: number;
}

/**
 * "mm:ss" or "hh:mm:ss" → seconds; 0 when empty or zero.
 * @param value time text
 * @returns seconds
 */
export function timeToSeconds(value: string): number {
  const parts = value.trim().split(":").map(Number);
  if (parts.length < 2 || parts.some((p) => Number.isNaN(p))) {
    return 0;
  }
  return parts.reduce((total, part) => total * 60 + part, 0);
}

/**
 * Swim "1,56" = 1 min 56 s per 100 m → seconds.
 * @param value swim time text
 * @returns seconds
 */
export function swimToSeconds(value: string): number {
  const [min = "", sec = ""] = value.trim().split(/[,.:]/u);
  const total = Number(min) * 60 + Number(sec.padEnd(2, "0"));
  return Number.isNaN(total) ? 0 : total;
}

function score(key: RankingKey, value: string): number {
  if (key === "bestRide1k") {
    const n = Number(value.replace(",", "."));
    return Number.isNaN(n) ? 0 : n;
  }
  return key === "bestSwim100" ? swimToSeconds(value) : timeToSeconds(value);
}

/**
 * Best first: fastest time, or highest ride speed. Athletes without a result appear last.
 * @param athletes athletes to rank
 * @param key result to rank by
 * @returns ranked entries
 */
export function rankAthletes(
  athletes: Array<Pick<Athlete, "id" | "name" | "avatar" | RankingKey>>,
  key: RankingKey,
): Array<RankingEntry> {
  const higherBetter = key === "bestRide1k";
  return athletes
    .map((a) => {
      const value = score(key, a[key]);
      return {
        id: a.id,
        name: a.name,
        avatar: a.avatar,
        display: value > 0 ? a[key] : "—",
        score: value,
      };
    })
    .toSorted((a, b) => {
      const aHasResult = a.score > 0;
      const bHasResult = b.score > 0;
      if (aHasResult !== bHasResult) {
        return aHasResult ? -1 : 1;
      }
      if (!aHasResult) {
        return a.name.localeCompare(b.name, "vi");
      }
      return higherBetter ? b.score - a.score : a.score - b.score;
    });
}
