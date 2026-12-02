import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ReviewWithAuthor } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => ({}) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  reviewPhotoUrl: () => "https://example.test/p.jpg",
  saveReview: vi.fn(async () => true),
  deleteReview: vi.fn(async () => true),
  reportContent: vi.fn(async () => true),
  uploadReviewPhoto: vi.fn(async () => null),
}));

import { ReviewSection } from "../components/courts/ReviewSection";

const others: ReviewWithAuthor[] = [
  {
    id: "r1",
    court_id: "court",
    user_id: "u2",
    author_name: "Lan",
    rating: 4,
    body: "Sân đẹp",
    photos: [],
    created_at: "2026-11-20T03:00:00Z",
    updated_at: "2026-11-20T03:00:00Z",
  },
  {
    id: "r2",
    court_id: "court",
    user_id: "u3",
    author_name: "Hùng",
    rating: 5,
    body: null,
    photos: [],
    created_at: "2026-11-21T03:00:00Z",
    updated_at: "2026-11-21T03:00:00Z",
  },
];

function renderSection(
  userId: string | null,
  reviews: ReviewWithAuthor[] = others,
  locale: "vi" | "en" = "vi",
) {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <ReviewSection courtId="court" userId={userId} reviews={reviews} />
    </I18nextProvider>,
  );
}

const follows = (a: Node, b: Node) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("ReviewSection write-review disclosure (UX-028)", () => {
  it("UX-028: a signed-in user without a review sees Viết đánh giá, not the form", () => {
    renderSection("me");
    expect(screen.queryByTestId("review-form")).toBeNull();
    expect(screen.getByTestId("write-review")).toHaveTextContent("Viết đánh giá");
  });

  it("UX-028: the button reads Write a review in English", () => {
    renderSection("me", others, "en");
    expect(screen.getByTestId("write-review")).toHaveTextContent("Write a review");
  });

  it("UX-028: clicking Viết đánh giá opens the review form", async () => {
    renderSection("me");
    await userEvent.click(screen.getByTestId("write-review"));
    expect(screen.getByTestId("review-form")).toBeInTheDocument();
  });

  it("UX-028: nothing is focused on first render", () => {
    renderSection("me");
    expect(document.body).toHaveFocus();
  });

  it("UX-028: focus moves into the form when it opens and back to the button on cancel", async () => {
    renderSection("me");
    await userEvent.click(screen.getByTestId("write-review"));
    expect(screen.getByTestId("review-form")).toHaveFocus();
    await userEvent.type(screen.getByTestId("review-body"), "Nháp");
    await userEvent.click(screen.getByTestId("review-cancel"));
    expect(screen.queryByTestId("review-form")).toBeNull();
    expect(screen.getByTestId("write-review")).toHaveFocus();
    // Cancel drops the draft: reopening starts empty.
    await userEvent.click(screen.getByTestId("write-review"));
    expect(screen.getByTestId("review-body")).toHaveValue("");
  });

  it("UX-028: the review list comes before the write button and the form", async () => {
    renderSection("me");
    const list = screen.getByTestId("review-list");
    const button = screen.getByTestId("write-review");
    expect(follows(list, button)).toBe(true);
    await userEvent.click(button);
    expect(follows(list, screen.getByTestId("review-form"))).toBe(true);
  });

  it("UX-028: with no reviews yet the write button is still offered and the form stays closed", () => {
    renderSection("me", []);
    expect(screen.queryByTestId("review-form")).toBeNull();
    expect(screen.getByTestId("write-review")).toBeInTheDocument();
  });

  it("UX-028: signed-out visitors get no write button and no form", () => {
    renderSection(null);
    expect(screen.queryByTestId("write-review")).toBeNull();
    expect(screen.queryByTestId("review-form")).toBeNull();
  });

  it("UX-028: each report button keeps the 44 px touch target", () => {
    renderSection("me");
    const buttons = screen.getAllByTestId("report-review");
    expect(buttons).toHaveLength(2);
    for (const b of buttons) expect(b.className).toContain("min-h-touch");
  });
});
