import { describe, expect, it } from "vitest";
import { calculateRacePace } from "@/lib/pace-calculator";

describe("race pace calculator", () => {
  it("calculates average pace and cumulative five-kilometer splits", () => {
    const result = calculateRacePace(21.1, 90 * 60);
    expect(result?.averagePaceSeconds).toBeCloseTo(90 * 60 / 21.1);
    expect(result?.splits.map((split) => split.distanceKm)).toEqual([5, 10, 15, 20, 21.1]);
    expect(result?.splits[0]?.cumulativeSeconds).toBe(Math.round((90 * 60 * 5) / 21.1));
    expect(result?.splits.at(-1)?.cumulativeSeconds).toBe(5400);
  });

  it("rejects nonpositive distance or target time", () => {
    expect(calculateRacePace(0, 1200)).toBeNull();
    expect(calculateRacePace(5, 0)).toBeNull();
  });
});
