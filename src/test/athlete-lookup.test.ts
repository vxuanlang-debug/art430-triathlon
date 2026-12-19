import { describe, expect, it } from "vitest";
import { findAthleteByIdentifier } from "@/lib/athlete-lookup";

describe("findAthleteByIdentifier", () => {
  const athletes = [
    { id: "loc-61k", name: "Lộc 61K" },
    { id: "dang-van-a", name: "Đặng Văn A" },
  ];

  it("finds athletes by slug and accent-insensitive name", () => {
    expect(findAthleteByIdentifier(athletes, "loc-61k")?.name).toBe("Lộc 61K");
    expect(findAthleteByIdentifier(athletes, "LỘC 61K")?.id).toBe("loc-61k");
    expect(findAthleteByIdentifier(athletes, "Dang Van A")?.id).toBe("dang-van-a");
  });

  it("matches UUID identifiers directly and returns no match for unknown values", () => {
    const id = "550e8400-e29b-41d4-a716-446655440000";
    const withUuid = [{ id, name: "VĐV UUID" }];
    expect(findAthleteByIdentifier(withUuid, id)?.id).toBe(id);
    expect(findAthleteByIdentifier(athletes, "unknown")).toBeUndefined();
  });
});
