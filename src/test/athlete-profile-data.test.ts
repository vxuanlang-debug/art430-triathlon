import { describe, expect, it } from "vitest";
import { createAthleteProfileData } from "@/lib/athlete-profile-data";
import type { PublicAthlete } from "@/lib/club-types";

describe("createAthleteProfileData", () => {
  const athlete: PublicAthlete = {
    id: "loc-61k",
    name: "Lộc 61K",
    gender: "Nam",
    gpRun: 120,
    gpBike: 80,
    gpSwim: 50,
    gpTotal: 250,
    run: { lastWeek: 40, thisWeek: 52, ytd: 1200 },
    ride: { lastWeek: 20, thisWeek: 25, ytd: 800 },
    swim: { lastWeek: 2, thisWeek: 3, ytd: 90 },
    avatar: "",
    runDetail: { workouts: 0, km: 0, time: 0, best: "", points: 0 },
    rideDetail: { workouts: 0, km: 0, time: 0, best: "", points: 0 },
    swimDetail: { workouts: 0, km: 0, time: 0, best: "", points: 0 },
  };

  it("combines public club stats with private ranking results", () => {
    const profile = createAthleteProfileData(
      athlete,
      3,
      "Grand Prix tổng",
      [
        {
          key: "pr5k",
          entries: [
            {
              id: athlete.id,
              name: athlete.name,
              avatar: "",
              display: "19:45",
              score: 1185,
            },
          ],
        },
        {
          key: "pr10k",
          entries: [
            { id: athlete.id, name: athlete.name, avatar: "", display: "—", score: 0 },
          ],
        },
      ],
    );

    expect(profile.rank).toBe(3);
    expect(profile.gpTotal).toBe(250);
    expect(profile.run.thisWeek).toBe(52);
    expect(profile.swim.ytd).toBe(90);
    expect(profile.pr5k).toBe("19:45");
    expect(profile.pr10k).toBe("");
  });
});
