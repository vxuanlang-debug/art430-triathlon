import type { Athlete, PublicAthlete, SportWeek } from "./club-types";
import type { RankingEntry, RankingKey } from "./rankings";

export type AthleteProfileRosterEntry = Pick<
  PublicAthlete,
  | "id"
  | "name"
  | "gender"
  | "avatar"
  | "gpTotal"
  | "gpRun"
  | "gpBike"
  | "gpSwim"
  | "run"
  | "ride"
  | "swim"
> &
  Partial<
    Pick<Athlete, "pr5k" | "pr10k" | "prHm" | "prFm" | "bestSwim100" | "bestRide1k">
  >;

export interface AthleteProfileRankings {
  key: RankingKey;
  entries: Array<RankingEntry>;
}

export interface AthleteProfileData {
  id: string;
  name: string;
  gender: string;
  avatar: string;
  rank: number;
  rankLabel: string;
  gpTotal: number;
  gpRun: number;
  gpBike: number;
  gpSwim: number;
  run: SportWeek;
  ride: SportWeek;
  swim: SportWeek;
  pr5k: string;
  pr10k: string;
  prHm: string;
  prFm: string;
  bestSwim100: string;
  bestRide1k: string;
}

export function createAthleteProfileData(
  athlete: AthleteProfileRosterEntry,
  rank: number,
  rankLabel: string,
  rankings?: Array<AthleteProfileRankings>,
): AthleteProfileData {
  const result = (key: RankingKey): string => {
    const directValue = athlete[key];
    if (
      directValue !== undefined &&
      directValue.trim() !== "" &&
      !/^[0:.,\s]*$/u.test(directValue)
    ) {
      return directValue;
    }
    const entry = rankings
      ?.find((board) => board.key === key)
      ?.entries.find((item) => item.id === athlete.id);
    return entry === undefined || entry.display === "—" ? "" : entry.display;
  };
  return {
    id: athlete.id,
    name: athlete.name,
    gender: athlete.gender,
    avatar: athlete.avatar,
    rank,
    rankLabel,
    gpTotal: athlete.gpTotal,
    gpRun: athlete.gpRun,
    gpBike: athlete.gpBike,
    gpSwim: athlete.gpSwim,
    run: athlete.run,
    ride: athlete.ride,
    swim: athlete.swim,
    pr5k: result("pr5k"),
    pr10k: result("pr10k"),
    prHm: result("prHm"),
    prFm: result("prFm"),
    bestSwim100: result("bestSwim100"),
    bestRide1k: result("bestRide1k"),
  };
}
