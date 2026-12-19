import type { MemberStatus } from "./account";

export function canViewProfiles(status: MemberStatus, isAdmin: boolean): boolean {
  return isAdmin || status === "approved";
}

export function canManageMember(actorId: string, targetId: string): boolean {
  return actorId !== targetId;
}

export function comparisonIds(selfId: string, selected: Array<string>): Array<string> {
  return [selfId, ...selected.filter((id) => id !== selfId)]
    .filter((id, index, all) => all.indexOf(id) === index)
    .slice(0, 4);
}
