/** Minimum height of the court photo hero (min-h-56); it grows with the safe-area inset and the buttons. */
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

/** Above this text scale the sticky bar stacks the price above the Book button instead of side by side. */
export const STICKY_STACK_SCALE = 1.5;

export function stickyBarStacked(fontScale: number): boolean {
  return fontScale > STICKY_STACK_SCALE;
}
