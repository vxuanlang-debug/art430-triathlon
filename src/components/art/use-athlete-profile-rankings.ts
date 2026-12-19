import { useQuery } from "@tanstack/react-query";
import { accountQuery } from "@/lib/account";
import { rankingsQuery } from "@/lib/club.functions";
import type {
  AthleteProfileRankings,
  AthleteProfileRosterEntry,
} from "@/lib/athlete-profile-data";

export interface AthleteProfileRankingsState {
  rankings: Array<AthleteProfileRankings> | undefined;
  profileAthletes: Array<AthleteProfileRosterEntry> | undefined;
  canViewFullProfile: boolean;
  rankingsError: boolean;
  avatarError: boolean;
}

export function useAthleteProfileRankings(year: number): AthleteProfileRankingsState {
  const account = useQuery(accountQuery);
  const canLoadRankings =
    account.data !== undefined &&
    account.data !== null &&
    (account.data.isAdmin || account.data.status === "approved");
  const rankings = useQuery({ ...rankingsQuery(year), enabled: canLoadRankings });
  return {
    rankings:
      canLoadRankings && rankings.data?.reason === "ok" ? rankings.data.boards : undefined,
    profileAthletes:
      canLoadRankings && rankings.data?.reason === "ok" ? rankings.data.athletes : undefined,
    canViewFullProfile: canLoadRankings,
    rankingsError: canLoadRankings && rankings.isError,
    avatarError:
      canLoadRankings && rankings.data?.reason === "ok" && rankings.data.avatarError,
  };
}
