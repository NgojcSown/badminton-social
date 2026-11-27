export const featureFlags = {
  /** Placeholder flag, proves flags are shared by web and mobile. */
  sharedFlagsDemo: true,
} as const;

export type FeatureFlag = keyof typeof featureFlags;

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return featureFlags[flag];
}
