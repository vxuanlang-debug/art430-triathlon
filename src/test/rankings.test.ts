import { describe, expect, it } from "vitest";
import { rankAthletes, swimToSeconds, timeToSeconds } from "@/lib/rankings";
import type { RankingKey } from "@/lib/rankings";
import type { Athlete } from "@/lib/club-types";

function athlete(
  id: string,
  pr5k: string,
  swim: string,
  ride: string,
  avatar = "",
): Pick<Athlete, "id" | "name" | "avatar" | RankingKey> {
  return {
    id,
    name: id,
    avatar,
    pr5k,
    pr10k: "",
    prHm: "",
    prFm: "",
    bestSwim100: swim,
    bestRide1k: ride,
  };
}

describe("rankings", () => {
  it("parses times", () => {
    expect(timeToSeconds("01:43:55")).toBe(6235);
    expect(timeToSeconds("22:48")).toBe(1368);
    expect(swimToSeconds("1,56")).toBe(116);
  });
  it("ranks results first and keeps athletes without results at the bottom", () => {
    const list = [
      athlete("a", "23:00", "2,10", "12,3"),
      athlete("b", "19:51", "0,00", "19,9"),
      athlete("c", "", "1,15", "0,0"),
    ];
    const run = rankAthletes(list, "pr5k");
    expect(run.map((e) => e.id)).toEqual(["b", "a", "c"]);
    expect(run[2]?.display).toBe("—");
    expect(rankAthletes(list, "bestSwim100").map((e) => e.id)).toEqual(["c", "a", "b"]);
    expect(rankAthletes(list, "bestRide1k").map((e) => e.id)).toEqual(["b", "a", "c"]);
  });

  it("returns every ranked athlete without a ten-person cap", () => {
    const list = Array.from({ length: 12 }, (_, index) =>
      athlete(`runner-${index}`, "20:00", "", ""),
    );
    expect(rankAthletes(list, "pr5k")).toHaveLength(12);
  });

  it("preserves athlete avatar URLs in ranking entries", () => {
    const list = [athlete("runner", "20:00", "", "", "https://example.com/avatar.png")];
    expect(rankAthletes(list, "pr5k")[0]?.avatar).toBe("https://example.com/avatar.png");
  });
});
