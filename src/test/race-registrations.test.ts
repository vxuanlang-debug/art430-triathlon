import { describe, expect, it } from "vitest";
import {
  getRaceDistances,
  getRaceId,
  mergeRaceRegistrations,
  pendingRaceRegistrations,
} from "@/lib/race-registrations";

describe("race registrations", () => {
  it("creates stable race IDs and extracts available distances", () => {
    const race = {
      name: "Giải chạy ART 4.30",
      date: "2027-03-14T05:00:00+07:00",
      endDate: "2027-03-14T05:00:00+07:00",
      distance: "5km, 21.1km, 42km, 70.3",
      location: "",
      status: "",
      registrationUrl: "",
    };
    expect(getRaceId(race)).toBe("giai-chay-art-4-30-2027-03-14");
    expect(getRaceDistances(race.distance)).toEqual(["5km", "21.1km", "42km", "70.3"]);
    expect(getRaceDistances("")).toEqual(["Không yêu cầu cự ly"]);
  });

  it("merges by race and user, preferring local updates", () => {
    const remote = {
      raceId: "race",
      userId: "user",
      athleteName: "Remote",
      avatarUrl: "",
      distance: "21km",
      targetTime: "",
      registeredAt: "2026-01-01",
    };
    const local = { ...remote, athleteName: "Local", distance: "42km" };
    expect(mergeRaceRegistrations([local], [remote])).toEqual([local]);
    const newerRemote = { ...remote, athleteName: "Remote update", registeredAt: "2026-01-02" };
    expect(mergeRaceRegistrations([local], [newerRemote])).toEqual([newerRemote]);
  });

  it("only syncs missing or newer registrations owned by the signed-in user", () => {
    const local = [
      {
        raceId: "new-race",
        userId: "me",
        athleteName: "Me",
        avatarUrl: "",
        distance: "21km",
        targetTime: "",
        registeredAt: "2026-01-03",
      },
      {
        raceId: "old-race",
        userId: "me",
        athleteName: "Me",
        avatarUrl: "",
        distance: "42km",
        targetTime: "",
        registeredAt: "2026-01-01",
      },
      {
        raceId: "other-user-race",
        userId: "someone-else",
        athleteName: "Someone else",
        avatarUrl: "",
        distance: "10km",
        targetTime: "",
        registeredAt: "2026-01-04",
      },
    ];
    const remote = [
      {
        raceId: "old-race",
        userId: "me",
        athleteName: "Remote",
        avatarUrl: "",
        distance: "42km",
        targetTime: "",
        registeredAt: "2026-01-02",
      },
    ];

    expect(pendingRaceRegistrations(local, remote, "me").map((item) => item.raceId)).toEqual([
      "new-race",
    ]);
  });
});
