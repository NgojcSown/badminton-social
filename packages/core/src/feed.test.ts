import { describe, expect, it } from "vitest";
import {
  MAX_COMMENT_BODY,
  MAX_POST_BODY,
  threadComments,
  timeAgo,
  validateComment,
  validatePost,
  validatePostImageFile,
  type CommentWithAuthor,
} from "./feed";

describe("validatePost", () => {
  it("accepts text, images, or both", () => {
    expect(validatePost({ body: "hi", images: [] })).toBeNull();
    expect(validatePost({ body: "", images: ["a"] })).toBeNull();
    expect(
      validatePost({ body: "x".repeat(MAX_POST_BODY), images: ["a", "b", "c", "d"] }),
    ).toBeNull();
  });
  it("rejects empty, too long, and more than 4 images", () => {
    expect(validatePost({ body: "  ", images: [] })).toBe("empty");
    expect(validatePost({ body: "x".repeat(MAX_POST_BODY + 1), images: [] })).toBe("body");
    expect(validatePost({ body: "x", images: ["1", "2", "3", "4", "5"] })).toBe("images");
  });
});

describe("validateComment / image files", () => {
  it("checks comment length", () => {
    expect(validateComment(" ")).toBe("empty");
    expect(validateComment("x".repeat(MAX_COMMENT_BODY + 1))).toBe("body");
    expect(validateComment("ok")).toBeNull();
  });
  it("checks image type and size", () => {
    expect(validatePostImageFile({ type: "image/gif", size: 10 })).toBe("type");
    expect(validatePostImageFile({ type: "image/png", size: 6 * 1024 * 1024 })).toBe("size");
    expect(validatePostImageFile({ type: "image/webp", size: 1024 })).toBeNull();
  });
});

describe("threadComments", () => {
  const c = (id: string, parent_id: string | null): CommentWithAuthor =>
    ({ id, parent_id, author_name: null }) as CommentWithAuthor;
  it("groups replies under their parent, keeping order", () => {
    const t = threadComments([c("1", null), c("2", null), c("3", "1"), c("4", "1")]);
    expect(t.map((x) => x.comment.id)).toEqual(["1", "2"]);
    expect(t[0]!.replies.map((r) => r.id)).toEqual(["3", "4"]);
    expect(t[1]!.replies).toEqual([]);
  });
});

describe("timeAgo", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  it("formats in both languages", () => {
    expect(timeAgo("2026-11-28T11:59:30Z", "vi", now)).toBe("vừa xong");
    expect(timeAgo("2026-11-28T11:55:00Z", "vi", now)).toBe("5 phút trước");
    expect(timeAgo("2026-11-28T09:00:00Z", "en", now)).toBe("3h ago");
    expect(timeAgo("2026-11-26T12:00:00Z", "en", now)).toBe("2d ago");
  });
});
