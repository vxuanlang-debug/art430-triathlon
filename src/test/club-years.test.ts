import { describe, expect, it } from "vitest";
import { clubYearOptions, currentClubYear } from "@/lib/club-years";

describe("club year options", () => {
  it("includes the preset years and adds years found in data", () => {
    expect(clubYearOptions([2034, 2025, 2028], new Date("2026-06-01T00:00:00Z"))).toEqual([
      2026, 2027, 2028, 2029, 2030, 2034,
    ]);
  });

  it("uses the club timezone when resolving the current year", () => {
    expect(currentClubYear(new Date("2026-12-31T17:30:00Z"))).toBe(2027);
  });
});
