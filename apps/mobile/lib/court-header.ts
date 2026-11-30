/** Height of the court photo hero (h-56). */
export const COURT_HERO_HEIGHT = 224;
/** Row height of the pinned header (one 44 pt touch target). */
export const COURT_HEADER_ROW = 44;

/**
 * The pinned glass header appears once the hero has scrolled under where the bar would sit,
 * so the back/share buttons never vanish and content never runs under the status bar.
 */
export function courtHeaderPinned(scrollY: number, insetTop: number): boolean {
  return scrollY >= COURT_HERO_HEIGHT - insetTop - COURT_HEADER_ROW;
}
