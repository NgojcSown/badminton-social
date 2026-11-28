import { describe, expect, it, vi } from "vitest";
import { buildReportCards, deleteAccount, excerptOf, type ReportRow } from "./safety";

describe("deleteAccount", () => {
  it("refuses without the exact confirmation word and makes no calls", async () => {
    const invoke = vi.fn();
    const client = { functions: { invoke }, auth: { signOut: vi.fn() } };
    expect(await deleteAccount(client as never, "delete")).toBe(false);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("invokes the function and signs out locally on success", async () => {
    const invoke = vi.fn().mockResolvedValue({ error: null });
    const signOut = vi.fn();
    const client = { functions: { invoke }, auth: { signOut } };
    expect(await deleteAccount(client as never, "DELETE")).toBe(true);
    expect(invoke).toHaveBeenCalledWith("delete-account", { body: { confirm: "DELETE" } });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the session when the function fails", async () => {
    const signOut = vi.fn();
    const client = {
      functions: { invoke: vi.fn().mockResolvedValue({ error: new Error("x") }) },
      auth: { signOut },
    };
    expect(await deleteAccount(client as never, "DELETE")).toBe(false);
    expect(signOut).not.toHaveBeenCalled();
  });
});

const rep = (over: Partial<ReportRow>): ReportRow => ({
  id: "r1",
  reporter_id: "u-rep",
  target_type: "post",
  target_id: "p1",
  target_user_id: "u-auth",
  reason: "spam",
  details: null,
  status: "open",
  handled_by: null,
  handled_at: null,
  created_at: "2026-01-01T00:00:00Z",
  ...over,
});

describe("excerptOf", () => {
  it("collapses whitespace, truncates with an ellipsis, and returns null when empty", () => {
    expect(excerptOf("  a \n b  ")).toBe("a b");
    expect(excerptOf("x".repeat(300), 10)).toBe(`${"x".repeat(10)}…`);
    expect(excerptOf("   ")).toBeNull();
    expect(excerptOf(undefined)).toBeNull();
  });
});

describe("buildReportCards", () => {
  const people = [
    { id: "u-rep", display_name: "Reporter" },
    { id: "u-auth", display_name: "Author" },
  ];

  it("joins the post, people, link and counts reports on the same item", () => {
    const cards = buildReportCards(
      [rep({}), rep({ id: "r2", reporter_id: "u-x" }), rep({ id: "r3", target_id: "p2" })],
      [{ id: "p1", body: "Buy shuttles", images: ["a.png"] }],
      [],
      people,
    );
    expect(cards[0]).toMatchObject({
      excerpt: "Buy shuttles",
      image: "a.png",
      author: { id: "u-auth", name: "Author" },
      reporter: { id: "u-rep", name: "Reporter" },
      sameItemCount: 2,
      href: "/feed",
    });
    expect(cards[2]).toMatchObject({ excerpt: null, sameItemCount: 1 });
  });

  it("uses the reported user as author and links to the profile", () => {
    const [c] = buildReportCards(
      [rep({ target_type: "user", target_id: "u-auth", target_user_id: null })],
      [],
      [],
      people,
    );
    expect(c).toMatchObject({ author: { id: "u-auth" }, href: "/players/u-auth" });
  });

  it("reads comment text", () => {
    const [c] = buildReportCards(
      [rep({ target_type: "comment", target_id: "c1" })],
      [],
      [{ id: "c1", body: "rude" }],
      people,
    );
    expect(c!.excerpt).toBe("rude");
  });
});
