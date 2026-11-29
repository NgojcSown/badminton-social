import type { ReactNode } from "react";
import { Avatar, Heading } from "@bsn/ui/web";
import type { PlayerProfile, RegionRow } from "@bsn/core";

type T = (key: never, options?: Record<string, unknown>) => string;

/** Read-only profile summary, used for your own profile and for other players. */
export function ProfileCard({
  profile,
  region,
  avatarSrc,
  t,
  vi,
  actions,
}: {
  profile: PlayerProfile;
  region: RegionRow | undefined;
  avatarSrc: string | null;
  t: T;
  vi: boolean;
  /** Primary actions (Follow, Message, ⋯) shown directly under the name. */
  actions?: ReactNode;
}) {
  const tt = t as (key: string, options?: Record<string, unknown>) => string;
  const name = profile.display_name ?? "";
  const province = region ? (vi ? region.province_name_vi : region.province_name_en) : null;
  const district = region ? (vi ? region.district_name_vi : region.district_name_en) : null;
  const detail = [
    profile.skill_level != null ? `${tt("level")}: ${profile.skill_level}` : null,
    profile.play_style ? tt(`playStyles.${profile.play_style}`) : null,
    profile.handedness ? tt(`handednesses.${profile.handedness}`) : null,
  ].filter(Boolean);
  return (
    <section
      className="flex flex-col gap-3 rounded-card border border-border bg-card p-4 shadow-e1"
      data-testid="profile-card"
    >
      <div className="flex items-center gap-4">
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={name}
            width={80}
            height={80}
            className="h-20 w-20 rounded-full object-cover"
          />
        ) : (
          <Avatar name={name} size="lg" />
        )}
        <div className="flex flex-col">
          <Heading level={1}>{name}</Heading>
          <p className="text-body text-muted" data-testid="profile-area">
            {district
              ? `${district}, ${province}`
              : province
                ? `${province} · ${tt("districtHidden")}`
                : ""}
          </p>
        </div>
      </div>
      {actions}
      {detail.length > 0 ? (
        <p className="text-body" data-testid="profile-details">
          {detail.join(" · ")}
        </p>
      ) : null}
      {profile.skill_level != null ? (
        <p className="text-caption text-muted">{tt(`levels.${profile.skill_level}`)}</p>
      ) : null}
      <p className="text-body">{profile.bio || tt("noBio")}</p>
      <p className="text-caption text-muted" data-testid="profile-counts">
        {profile.follower_count} {tt("followers")} · {profile.following_count} {tt("following")}
      </p>
    </section>
  );
}
