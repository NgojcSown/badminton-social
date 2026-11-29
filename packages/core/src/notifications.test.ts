// Relative import: core has no dependency on @bsn/i18n; this only checks that every key resolves.
import { en } from "../../i18n/src/locales/en";
import { vi } from "../../i18n/src/locales/vi";
import { describe, expect, it } from "vitest";
import {
  dayBucket,
  describeNotification,
  groupNotifications,
  upsertNotification,
  type NotificationItem,
} from "./notifications";

const NOW = new Date("2026-11-28T09:00:00+07:00");

function item(over: Partial<NotificationItem> & { id: string }): NotificationItem {
  return {
    user_id: "me",
    actor_id: null,
    type: "like",
    data: {},
    read_at: null,
    created_at: "2026-11-28T08:00:00+07:00",
    actor: null,
    ...over,
  };
}
const lan = { id: "a1", name: "Lan", avatarUrl: null };
const minh = { id: "a2", name: "Minh", avatarUrl: null };

type Dict = Record<string, unknown>;
function lookup(locale: Dict, key: string): unknown {
  const [ns, path] = key.split(":") as [string, string];
  return path.split(".").reduce<unknown>((o, k) => (o as Dict | undefined)?.[k], locale[ns]);
}

describe("describeNotification", () => {
  const cases: [string, Partial<NotificationItem>][] = [
    ["like", { type: "like", data: { post_id: "p1" } }],
    ["comment", { type: "comment", data: { post_id: "p1" } }],
    ["message", { type: "message", data: { conversation_id: "c1" } }],
    ["invite received", { type: "invite", data: { event: "received" } }],
    ["invite accepted", { type: "invite", data: { event: "accepted" } }],
    ["invite declined", { type: "invite", data: { event: "declined" } }],
    ["invite cancelled", { type: "invite", data: { event: "cancelled" } }],
    [
      "club request",
      { type: "invite", data: { event: "club_request", club_id: "k1", title: "CLB" } },
    ],
    [
      "session reminder",
      { type: "session_reminder", data: { event: "reminder_2h", session_id: "s1" } },
    ],
    [
      "tournament",
      { type: "session_reminder", data: { event: "tournament_started", tournament_id: "t1" } },
    ],
    [
      "booking",
      { type: "booking", data: { event: "booking_confirmed", booking_id: "b1", title: "Sân A" } },
    ],
    ["warning", { type: "warning", data: { note: "Spam" } }],
    ["warning no note", { type: "warning", data: {} }],
  ];

  it.each(cases)("%s resolves in vi and en", (_name, over) => {
    const d = describeNotification(item({ id: "n", actor: lan, ...over }));
    for (const locale of [vi, en] as unknown as Dict[]) {
      expect(typeof lookup(locale, d.textKey), `${d.textKey}`).toBe("string");
      expect(typeof lookup(locale, d.fallbackKey)).toBe("string");
    }
  });

  it.each([1, 2])("like/comment with %i other(s) resolves in vi and en", (others) => {
    for (const type of ["like", "comment"] as const) {
      const d = describeNotification(
        item({ id: "n", type, actor: lan, data: { post_id: "p" } }),
        others,
      );
      for (const locale of [vi, en] as unknown as Dict[]) {
        expect(typeof lookup(locale, d.textKey), `${d.textKey}`).toBe("string");
      }
    }
  });

  it("says '1 other' (singular) in English and 'N others' from two up", () => {
    const text = (others: number) => {
      const d = describeNotification(item({ id: "n", actor: lan, data: { post_id: "p" } }), others);
      return (lookup(en as unknown as Dict, d.textKey) as string)
        .replace("{{name}}", d.params.name ?? "")
        .replace("{{count}}", String(d.params.count));
    };
    expect(text(1)).toBe("Lan and 1 other liked your post");
    expect(text(2)).toBe("Lan and 2 others liked your post");
  });

  it("routes each type to its target", () => {
    const href = (over: Partial<NotificationItem>) =>
      describeNotification(item({ id: "n", ...over })).href;
    expect(href({ type: "like", data: { post_id: "p1" } })).toBe("/posts/p1");
    expect(href({ type: "comment", data: { post_id: "p1" } })).toBe("/posts/p1");
    expect(href({ type: "like", data: {} })).toBe("/feed");
    // Accepted / declined: the row is about the other player, so it opens their profile.
    expect(href({ type: "invite", actor: lan, data: { event: "accepted", invite_id: "i1" } })).toBe(
      "/players/a1",
    );
    expect(href({ type: "invite", actor: lan, data: { event: "declined", invite_id: "i1" } })).toBe(
      "/players/a1",
    );
    expect(href({ type: "invite", data: { event: "accepted" } })).toBe("/partners");
    expect(href({ type: "message", data: { conversation_id: "c1" } })).toBe("/messages/c1");
    expect(href({ type: "booking", data: { booking_id: "b1" } })).toBe("/bookings");
    expect(href({ type: "invite", data: { event: "received" } })).toBe("/partners");
    expect(href({ type: "invite", data: { event: "club_request", club_id: "k1" } })).toBe(
      "/clubs/k1",
    );
    expect(href({ type: "session_reminder", data: { session_id: "s1" } })).toBe("/sessions/s1");
    expect(href({ type: "session_reminder", data: { tournament_id: "t1" } })).toBe(
      "/tournaments/t1",
    );
    expect(href({ type: "warning", data: {} })).toBeNull();
  });

  it("uses the actor name, the unknown-name fallback and the many-form", () => {
    const one = describeNotification(item({ id: "n", actor: lan, data: { post_id: "p" } }));
    expect(one.textKey).toBe("notifications:text.like.one");
    expect(one.params.name).toBe("Lan");
    const many = describeNotification(item({ id: "n", actor: lan, data: { post_id: "p" } }), 4);
    expect(many.textKey).toBe("notifications:text.like.many");
    expect(many.params.count).toBe(4);
    expect(describeNotification(item({ id: "n" }), 0, "Người dùng").params.name).toBe("Người dùng");
  });

  it("exposes the title and falls back to the type label for unknown events", () => {
    const d = describeNotification(item({ id: "n", type: "booking", data: { title: "Sân A" } }));
    expect(d.title).toBe("Sân A");
    expect(d.textKey).toBe("safety:type.booking");
  });
});

describe("groupNotifications", () => {
  it("collapses likes on one post into a single row with a count", () => {
    const likes = ["a", "b", "c", "d", "e"].map((x, i) =>
      item({
        id: `n${i}`,
        actor: i === 0 ? lan : { id: x, name: x, avatarUrl: null },
        data: { post_id: "p1" },
        created_at: `2026-11-28T08:0${5 - i}:00+07:00`,
      }),
    );
    const days = groupNotifications(likes, NOW);
    expect(days).toHaveLength(1);
    expect(days[0]!.groups).toHaveLength(1);
    const g = days[0]!.groups[0]!;
    expect(g.ids).toHaveLength(5);
    expect(g.others).toBe(4);
    expect(g.display.textKey).toBe("notifications:text.like.many");
    expect(g.display.params).toMatchObject({ name: "Lan", count: 4 });
  });

  it("keeps different posts, types and days apart", () => {
    const days = groupNotifications(
      [
        item({ id: "1", actor: lan, data: { post_id: "p1" } }),
        item({ id: "2", actor: minh, data: { post_id: "p2" } }),
        item({ id: "3", type: "comment", actor: minh, data: { post_id: "p1" } }),
        item({
          id: "4",
          actor: minh,
          data: { post_id: "p1" },
          created_at: "2026-11-27T20:00:00+07:00",
        }),
      ],
      NOW,
    );
    expect(days.map((d) => [d.bucket, d.groups.length])).toEqual([
      ["today", 3],
      ["yesterday", 1],
    ]);
  });

  it("the same actor liking twice stays one row without 'and others'", () => {
    const g = groupNotifications(
      [
        item({ id: "1", actor: lan, data: { post_id: "p1" } }),
        item({ id: "2", actor: lan, data: { post_id: "p1" } }),
      ],
      NOW,
    )[0]!.groups[0]!;
    expect(g.ids).toEqual(["1", "2"]);
    expect(g.others).toBe(0);
    expect(g.display.textKey).toBe("notifications:text.like.one");
  });

  it("tracks unread across the group", () => {
    const g = groupNotifications(
      [
        item({ id: "1", actor: lan, data: { post_id: "p" }, read_at: "2026-11-28T08:30:00Z" }),
        item({ id: "2", actor: minh, data: { post_id: "p" } }),
      ],
      NOW,
    )[0]!.groups[0]!;
    expect(g.unread).toBe(true);
    expect(g.unreadIds).toEqual(["2"]);
    const allRead = groupNotifications([item({ id: "3", read_at: "2026-11-28T08:30:00Z" })], NOW);
    expect(allRead[0]!.groups[0]!.unread).toBe(false);
  });

  it("never groups other types", () => {
    const days = groupNotifications(
      [item({ id: "1", type: "message" }), item({ id: "2", type: "message" })],
      NOW,
    );
    expect(days[0]!.groups).toHaveLength(2);
  });
});

describe("dayBucket", () => {
  it("uses Asia/Ho_Chi_Minh midnight, not UTC", () => {
    // 2026-11-27T18:00Z is already 28 Nov 01:00 in Vietnam.
    const days = groupNotifications([item({ id: "1", created_at: "2026-11-27T18:00:00Z" })], NOW);
    expect(days[0]!.day).toBe("2026-11-28");
    expect(days[0]!.bucket).toBe("today");
    expect(dayBucket("2026-11-26", NOW)).toBe("earlier");
  });
});

describe("upsertNotification", () => {
  it("inserts newest first and replaces a row with the same id", () => {
    const a = item({ id: "a", created_at: "2026-11-28T08:00:00Z" });
    const b = item({ id: "b", created_at: "2026-11-28T09:00:00Z" });
    expect(upsertNotification([a], b).map((n) => n.id)).toEqual(["b", "a"]);
    const read = { ...a, read_at: "x" };
    const next = upsertNotification([b, a], read);
    expect(next).toHaveLength(2);
    expect(next.find((n) => n.id === "a")!.read_at).toBe("x");
  });
});
