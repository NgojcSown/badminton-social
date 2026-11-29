/**
 * ScrollView props for the auth screens. "automatic" lets iOS inset the content by the safe area,
 * which includes the navigation header on iOS 26 (content would otherwise start under it) and the
 * status bar on the header-less reset-password and confirm screens. No-op on Android.
 */
export const authScreenScrollProps = {
  contentInsetAdjustmentBehavior: "automatic",
  keyboardShouldPersistTaps: "handled",
} as const;
