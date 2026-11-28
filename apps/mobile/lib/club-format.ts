import type { ClubMember, ClubRole } from "@bsn/core";

const ROLE_ORDER: Record<ClubRole, number> = { owner: 0, admin: 1, member: 2 };

/** Active members only (pending requests are a management matter), owner first, then admins. */
export function activeMembersByRole(members: ClubMember[]): ClubMember[] {
  return members
    .filter((m) => m.status === "active")
    .map((m, i) => ({ m, i }))
    .sort((a, b) => ROLE_ORDER[a.m.role] - ROLE_ORDER[b.m.role] || a.i - b.i)
    .map(({ m }) => m);
}

export type ClubViewerAction = "join" | "leave" | "pending" | "none";

/** What the viewer is offered; owners cannot leave from here (ownership is managed on web). */
export function clubViewerAction(
  status: "active" | "pending" | null,
  role: ClubRole | null,
): ClubViewerAction {
  if (status === "pending") return "pending";
  if (status === "active") return role === "owner" ? "none" : "leave";
  return "join";
}

interface RegionLike {
  province_code: string;
  province_name_vi: string;
  province_name_en: string;
  district_code: string;
  district_name_vi: string;
  district_name_en: string;
}

/** "District, Province" in the given language; empty when the region is unknown. */
export function regionLabel(
  regions: RegionLike[],
  province: string,
  district: string,
  lang: string,
): string {
  const r = regions.find((x) => x.province_code === province && x.district_code === district);
  if (!r) return "";
  const vi = lang === "vi";
  return `${vi ? r.district_name_vi : r.district_name_en}, ${vi ? r.province_name_vi : r.province_name_en}`;
}
