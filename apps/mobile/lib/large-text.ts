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
 * Collapsed feed composer (avatar, prompt, Post). At accessibility sizes Post moves under the
 * avatar + prompt row and the prompt wraps; side by side it shrank to ~130 pt and showed only
 * "S…" (LG-10, ITA-283).
 */
export function collapsedComposerLayout(fontScale: number): {
  stacked: boolean;
  promptLines: number | undefined;
} {
  const stacked = isLargeText(fontScale);
  return { stacked, promptLines: stacked ? undefined : 1 };
}

/**
 * The feed "+" FAB scrolls back to the composer, so it only shows once the whole composer
 * (its bottom edge, where the Post button sits) has scrolled away; it can then never cover Post.
 * composerBottom is 0 until measured.
 */
export function feedFabVisible(scrollY: number, composerBottom: number): boolean {
  return composerBottom > 0 && scrollY >= composerBottom;
}
