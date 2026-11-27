# @bsn/ui

Design tokens + base components shared by web (Tailwind) and mobile (NativeWind).

- `src/tokens.ts` — single source for colors (light/dark), spacing, radius, type scale.
- `@bsn/ui/tailwind-preset` — used by both `apps/web/tailwind.config.ts` and `apps/mobile/tailwind.config.ts`. Colors are CSS variables on `:root` (switched by `prefers-color-scheme`), so editing a token updates both apps.
- `@bsn/ui/web`, `@bsn/ui/native` — Button, TextInput, Text, Heading, Screen, Avatar, EmptyState with identical prop names (`onPress`, `loading`, `label`, `error`, ...).
- Web gallery: `/dev/ui` (404 in production builds).

## Accessibility

- Touch targets: interactive components use `min-h-touch min-w-touch` (44).
- Inputs always render a label (`<label for>` on web, `accessibilityLabel` on native); errors use `role="alert"` + `aria-describedby`.
- Contrast: `test/tokens.test.ts` computes WCAG contrast for every text/background token pair in light and dark and fails below 4.5:1. Run `pnpm --filter @bsn/ui test`.

Mobile note: Metro caches the Tailwind config; after editing tokens restart with `expo start --clear`.
