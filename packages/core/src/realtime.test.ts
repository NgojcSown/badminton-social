import { describe, expect, it } from "vitest";
import { subscribeToInbox } from "./chat";
import { subscribeToNotifications } from "./safety";
import { subscribeToTournament } from "./tournaments";

/** Mimics supabase-js: same name returns the same channel; `.on()` after `subscribe()` throws. */
function fakeClient() {
  const channels = new Map<string, { subscribed: boolean; on: unknown; subscribe: unknown }>();
  const client = {
    channel(name: string) {
      let ch = channels.get(name);
      if (!ch) {
        const c = {
          subscribed: false,
          on() {
            if (c.subscribed)
              throw new Error(
                `cannot add 'postgres_changes' callbacks for realtime:${name} after 'subscribe()'.`,
              );
            return c;
          },
          subscribe() {
            c.subscribed = true;
            return c;
          },
        };
        ch = c;
        channels.set(name, ch);
      }
      return ch;
    },
    removeChannel(ch: unknown) {
      for (const [k, v] of channels) if (v === ch) channels.delete(k);
      return Promise.resolve("ok");
    },
  };
  return { client: client as never, channels };
}

describe("realtime double subscribe", () => {
  it("allows two inbox subscribers and unsubscribes only the caller's channel", () => {
    const { client, channels } = fakeClient();
    const a = subscribeToInbox(client, "u1", () => {});
    const b = subscribeToInbox(client, "u1", () => {});
    expect(channels.size).toBe(2);
    a();
    expect(channels.size).toBe(1);
    b();
    expect(channels.size).toBe(0);
  });

  it("allows two notification and tournament subscribers", () => {
    const { client } = fakeClient();
    expect(() => {
      subscribeToNotifications(client, "u1", () => {});
      subscribeToNotifications(client, "u1", () => {});
      subscribeToTournament(client, "t1", () => {});
      subscribeToTournament(client, "t1", () => {});
    }).not.toThrow();
  });
});
