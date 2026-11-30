/**
 * iOS accessibility text sizes start at AX1 (body 28 pt / 17 pt ≈ 1.65x); the largest standard size
 * (xxxL) is ≈ 1.35x. From here, side-by-side rows stack so names and titles wrap instead of truncating
 * (04-accessibility.md §4, ITA-191).
 */
export const LARGE_TEXT_SCALE = 1.6;

export function isLargeText(fontScale: number): boolean {
  return fontScale >= LARGE_TEXT_SCALE;
}

/**
 * The collapsed composer prompt is a tap target, not content: at accessibility sizes it scales up to
 * 2x (32 pt), enough to read, but small enough that "badminton" fits one line and two lines stay
 * compact. At full AX5 scale (~53 pt) it wrapped mid-word into a 602 pt pill (LG-12, ITA-312).
 * The full editor it opens still scales with Dynamic Type.
 */
export const COMPOSER_PROMPT_MAX_FONT_SCALE = 2;

/**
 * Collapsed feed composer (avatar, prompt, Post). At accessibility sizes the prompt takes the full
 * card width on its own row, capped at two lines, with avatar and Post on the row below; side by
 * side it shrank to ~130 pt and showed only "S…" (LG-10, ITA-283).
 */
export function collapsedComposerLayout(fontScale: number): {
  stacked: boolean;
  promptLines: number;
  promptMaxFontScale: number | undefined;
} {
  const stacked = isLargeText(fontScale);
  return {
    stacked,
    promptLines: stacked ? 2 : 1,
    promptMaxFontScale: stacked ? COMPOSER_PROMPT_MAX_FONT_SCALE : undefined,
  };
}

/**
 * The feed "+" FAB scrolls back to the composer, so it only shows once the whole composer
 * (its bottom edge, where the Post button sits) has scrolled away; it can then never cover Post.
 * composerBottom is 0 until measured.
 */
export function feedFabVisible(scrollY: number, composerBottom: number): boolean {
  return composerBottom > 0 && scrollY >= composerBottom;
}

/**
 * Court detail hero (R2-10, ITA-389). The court-line artwork shows at every text size and in both
 * schemes. At accessibility sizes the rating and open chips would cover the lines, so they move
 * below the name in the sheet; they are never dropped.
 */
export function courtHeroLayout(fontScale: number): {
  chipsInHero: boolean;
  chipsInSheet: boolean;
} {
  const large = isLargeText(fontScale);
  return { chipsInHero: !large, chipsInSheet: large };
}

/**
 * Court detail title (R3-1, ITA-425). Uncapped it scaled ~3x and a long name filled the first screen,
 * pushing address, chips and Call/Zalo below the fold. Capped at the same 1.6x as the court cards.
 */
export const COURT_TITLE_MAX_FONT_SCALE = 1.6;

/**
 * Booking slot rows peek the next chip at the right edge. At accessibility sizes the chips are wide and the
 * peek shows ~40 pt of cut text, which reads as a clipping error, so the fade cue is dropped there (R3-4).
 */
export function slotRowFade(fontScale: number): boolean {
  return !isLargeText(fontScale);
}

/**
 * Booking slot rows at accessibility sizes (R4-5, ITA-432). A scrolling row always peeks a half-cut chip,
 * which cuts the price mid-text. There the slots wrap onto further lines instead, so no chip text is cut.
 */
export function slotRowWraps(fontScale: number): boolean {
  return isLargeText(fontScale);
}

/**
 * Court detail address and court count (R4-1, ITA-432). Uncapped they scaled ~3x, above the capped title.
 * They share the title's cap, so the hierarchy holds at every size.
 */
export const COURT_DETAIL_TEXT_MAX_FONT_SCALE = COURT_TITLE_MAX_FONT_SCALE;
