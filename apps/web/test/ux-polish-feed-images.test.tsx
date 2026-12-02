import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FeedPost } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => ({}) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  avatarUrl: () => null,
  postImageUrl: (_c: unknown, p: string) => `https://example.test/${p}`,
}));

import { PostCard } from "../components/feed/PostCard";

function post(images: string[]): FeedPost {
  return {
    id: "p1",
    author_id: "author",
    author_name: "Lan Phương",
    author_avatar: null,
    body: "Ảnh buổi chơi",
    images,
    like_count: 0,
    comment_count: 0,
    liked_by_me: false,
    created_at: "2026-11-30T10:00:00Z",
    updated_at: "2026-11-30T10:00:00Z",
  } as unknown as FeedPost;
}

function renderCard(images: string[]) {
  render(
    <I18nextProvider i18n={createI18n("vi")}>
      <PostCard post={post(images)} userId="viewer" onDeleted={() => {}} />
    </I18nextProvider>,
  );
  return screen.getByTestId("post-images");
}

const classes = (el: Element) => el.className.split(/\s+/);

describe("PostCard image grid (UX-033)", () => {
  it("UX-033: three images → a 2×2 grid whose first image spans both rows", () => {
    const grid = renderCard(["a.jpg", "b.jpg", "c.jpg"]);
    expect(grid.children).toHaveLength(3);
    expect(classes(grid)).toEqual(expect.arrayContaining(["grid-cols-2", "grid-rows-2"]));
    expect(classes(grid.children[0]!)).toContain("row-span-2");
    expect(classes(grid.children[1]!)).not.toContain("row-span-2");
    expect(classes(grid.children[2]!)).not.toContain("row-span-2");
  });

  it("UX-033: two images → no image spans two rows", () => {
    const grid = renderCard(["a.jpg", "b.jpg"]);
    expect(grid.children).toHaveLength(2);
    for (const child of Array.from(grid.children)) {
      expect(classes(child)).not.toContain("row-span-2");
    }
  });

  it("UX-033: one image → single-column grid", () => {
    const grid = renderCard(["a.jpg"]);
    expect(classes(grid)).toContain("grid-cols-1");
  });
});
