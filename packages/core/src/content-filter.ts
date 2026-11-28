/**
 * Vietnamese keyword filter. Flags content for moderator review; it never blocks posting.
 *
 * The database is authoritative (`content_flag_hits` + `flag_content_on_write` triggers create the
 * report), this is its TypeScript mirror for clients ("your post may be reviewed" hint) and tests.
 * Keep FLAG_TERMS and `contentNorm` in sync with supabase/migrations/*_feed.sql: content-filter.test.ts
 * checks that the term lists match.
 */

export interface FlagTerm {
  term: string;
  /** Ambiguous without diacritics (e.g. "lồn" vs "lớn"): only matched when typed with them. */
  strict?: boolean;
  category: "profanity" | "spam";
}

export const FLAG_TERMS: readonly FlagTerm[] = [
  { term: "địt", category: "profanity" },
  { term: "đụ", strict: true, category: "profanity" },
  { term: "đéo", strict: true, category: "profanity" },
  { term: "đm", category: "profanity" },
  { term: "dcm", category: "profanity" },
  { term: "dkm", category: "profanity" },
  { term: "vcl", category: "profanity" },
  { term: "vkl", category: "profanity" },
  { term: "clgt", category: "profanity" },
  { term: "đĩ", strict: true, category: "profanity" },
  { term: "cặc", strict: true, category: "profanity" },
  { term: "lồn", strict: true, category: "profanity" },
  { term: "buồi", strict: true, category: "profanity" },
  { term: "đụ má", strict: true, category: "profanity" },
  { term: "địt mẹ", category: "profanity" },
  { term: "con chó", strict: true, category: "profanity" },
  { term: "thằng ngu", category: "profanity" },
  { term: "óc chó", strict: true, category: "profanity" },
  { term: "cá độ", category: "spam" },
  { term: "lô đề", category: "spam" },
  { term: "nhà cái", category: "spam" },
  { term: "tín dụng đen", category: "spam" },
  { term: "vay nóng", category: "spam" },
  { term: "kiếm tiền online", category: "spam" },
  { term: "việc nhẹ lương cao", category: "spam" },
  { term: "hack", category: "spam" },
  { term: "sex", category: "spam" },
];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t" };

/**
 * Lower-case, strip diacritics (đ -> d), split on whitespace/punctuation, undo leetspeak inside mixed
 * letter+digit tokens ("d1t" -> "dit") and collapse repeated letters ("dmmmm" -> "dm").
 * `strict` keeps the diacritics (NFC) and skips the leetspeak step.
 */
export function contentNorm(text: string, strict = false): string {
  let t = text.toLowerCase();
  t = strict ? t.normalize("NFC") : t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  return t
    .split(/[\s\p{P}\p{S}]+/u)
    .filter(Boolean)
    .map((tok) => {
      if (!strict && /[a-z]/.test(tok) && /[0-9]/.test(tok)) {
        tok = tok.replace(/[013457]/g, (d) => LEET[d]!);
      }
      return tok.replace(/(.)\1+/gsu, "$1");
    })
    .join(" ");
}

const NORMALIZED = FLAG_TERMS.map((f) => ({ ...f, norm: contentNorm(f.term, f.strict) }));

/** Matched terms (sorted), empty when the text is clean. */
export function flagHits(text: string): string[] {
  const loose = ` ${contentNorm(text)} `;
  const strict = ` ${contentNorm(text, true)} `;
  return NORMALIZED.filter((f) => (f.strict ? strict : loose).includes(` ${f.norm} `))
    .map((f) => f.term)
    .sort();
}

export function isFlagged(text: string): boolean {
  return flagHits(text).length > 0;
}
