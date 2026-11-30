type CountT = (
  key: "likes" | "likesOne" | "comments" | "commentsOne",
  o: { count: number },
) => string;

/** One caption line for a post: "3 likes · 1 comment", with the singular form at exactly 1. */
export function postCountsLine(t: CountT, likes: number, comments: number): string {
  return [
    t(likes === 1 ? "likesOne" : "likes", { count: likes }),
    t(comments === 1 ? "commentsOne" : "comments", { count: comments }),
  ].join(" · ");
}
