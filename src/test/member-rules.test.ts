import { describe, expect, it } from "vitest";
import { canManageMember, canViewProfiles, comparisonIds } from "@/lib/member-rules";

describe("member permissions", () => {
  it("requires approval before a member can view any athlete profile", () => {
    expect(canViewProfiles("pending", false)).toBe(false);
    expect(canViewProfiles("approved", false)).toBe(true);
  });
  it("blocks locked members from athlete profiles", () => {
    expect(canViewProfiles("locked", false)).toBe(false);
  });
  it("allows admins to view profiles", () => {
    expect(canViewProfiles("pending", true)).toBe(true);
  });
  it("prevents admins from deleting or demoting themselves", () => {
    expect(canManageMember("owner", "owner")).toBe(false);
    expect(canManageMember("owner", "member")).toBe(true);
  });
  it("always compares the account-linked self first without duplicate athletes", () => {
    expect(comparisonIds("lang", ["thuy", "lang", "thuy"])).toEqual(["lang", "thuy"]);
  });
});
