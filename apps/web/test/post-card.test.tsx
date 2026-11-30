import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { FeedPost } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => ({}) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const reportPost = vi.fn(async () => true);
vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  avatarUrl: () => null,
  reportPost: (...args: unknown[]) => reportPost(...(args as [])),
}));

import { PostCard } from "../components/feed/PostCard";

const post = {
  id: "p1",
  author_id: "author",
  author_name: "Lan Phương",
  author_avatar: null,
  body: "Tối nay còn thiếu 2 người",
  images: [],
  like_count: 24,
  comment_count: 6,
  liked_by_me: false,
  created_at: "2026-11-30T10:00:00Z",
  updated_at: "2026-11-30T10:00:00Z",
} as unknown as FeedPost;

function renderCard(userId: string) {
  render(
    <I18nextProvider i18n={createI18n("vi")}>
      <PostCard post={post} userId={userId} onDeleted={() => {}} />
    </I18nextProvider>,
  );
}

describe("PostCard actions (Liquid Glass G4)", () => {
  it("Thích and Bình luận are two full-width 44 px secondary pills with icons and 16 px labels", () => {
    renderCard("viewer");
    for (const id of ["like-button", "comments-toggle"]) {
      const btn = screen.getByTestId(id);
      expect(btn.className).toContain("min-h-touch");
      expect(btn.className).toContain("flex-1");
      expect(btn.className).toContain("rounded-full");
      expect(btn.className).toContain("bg-secondary");
      expect(btn.className).toContain("text-body");
      expect(btn.querySelector("svg")).not.toBeNull();
    }
    expect(screen.getByTestId("like-button")).toHaveTextContent("Thích");
    expect(screen.getByTestId("comments-toggle")).toHaveTextContent("Bình luận");
  });

  it("counts are 14 px text, not caption", () => {
    renderCard("viewer");
    for (const id of ["like-count", "comment-count"]) {
      const el = screen.getByTestId(id);
      expect(el.closest(".text-label")).not.toBeNull();
      expect(el.className).not.toContain("text-caption");
    }
    expect(screen.getByTestId("like-count")).toHaveTextContent("24 lượt thích");
    expect(screen.getByTestId("comment-count")).toHaveTextContent("6 bình luận");
  });

  it("Báo cáo lives in the ⋯ menu and opens the reason picker", async () => {
    renderCard("viewer");
    expect(screen.queryByTestId("report-post")).toBeNull();
    await userEvent.click(screen.getByTestId("post-menu"));
    expect(screen.queryByTestId("edit-post")).toBeNull();
    await userEvent.click(screen.getByTestId("report-post"));
    await userEvent.selectOptions(screen.getByTestId("report-post-reason"), "spam");
    expect(await screen.findByTestId("report-post-sent")).toBeInTheDocument();
    expect(reportPost).toHaveBeenCalledOnce();
  });

  it("the author's ⋯ menu has Sửa and Xóa, no Báo cáo", async () => {
    renderCard("author");
    const trigger = screen.getByTestId("post-menu");
    expect(trigger).toHaveAccessibleName(/Lan Phương/);
    await userEvent.click(trigger);
    const menu = screen.getByRole("menu");
    expect(within(menu).getByTestId("edit-post")).toHaveTextContent("Sửa");
    expect(within(menu).getByTestId("delete-post")).toHaveTextContent("Xóa");
    expect(within(menu).queryByTestId("report-post")).toBeNull();
  });
});
