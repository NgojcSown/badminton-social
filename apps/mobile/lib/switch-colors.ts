/** The token triplets ("R G B") a switch needs; pass `colors[scheme]` from @bsn/ui. */
export interface SwitchPalette {
  control: string;
  primary: string;
  card: string;
}

/**
 * Switch colours from tokens so iOS never draws its default white thumb and grey track in dark mode:
 * off track and iOS background = control (3:1 on every surface), on track = primary, thumb = card.
 */
export function switchColors(c: SwitchPalette) {
  return {
    trackColor: { false: `rgb(${c.control})`, true: `rgb(${c.primary})` },
    thumbColor: `rgb(${c.card})`,
    ios_backgroundColor: `rgb(${c.control})`,
  };
}
