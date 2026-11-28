# Court map, court page, reviews and suggestions (R1/M5)

Local only, no external accounts or API keys.

## Map provider (decision)

| Platform | Library                                      | Tiles                                          |
| -------- | -------------------------------------------- | ---------------------------------------------- |
| Web      | `maplibre-gl` (raster style, DOM markers)    | keyless OpenStreetMap `tile.openstreetmap.org` |
| Mobile   | `react-native-maps` with `<UrlTile>` overlay | same tile URL                                  |

Why `react-native-maps` on mobile: `@maplibre/maplibre-react-native` needs native code, so it only runs in a
development build, not Expo Go. The owner tests through Expo Go, and `react-native-maps` is bundled in Expo Go.
Android hides Google's base map (`mapType="none"`); on iOS the OSM layer is drawn over Apple's base map.
Marker pins use the platform's default pin (teal; the selected court is red).

OSM's tile policy allows light local/dev use with attribution (shown in the corner of both maps). It is not for
production traffic: swap the provider before launch.

### Configuring the provider

Both apps read the same two optional variables (see `resolveMapConfig` in `packages/core/src/court-discovery.ts`):

| Web (`apps/web/.env.local`)   | Mobile (`apps/mobile/.env.local`) | Meaning                                 |
| ----------------------------- | --------------------------------- | --------------------------------------- |
| `NEXT_PUBLIC_MAP_TILE_URL`    | `EXPO_PUBLIC_MAP_TILE_URL`        | Raster tile template with `{z}/{x}/{y}` |
| `NEXT_PUBLIC_MAP_ATTRIBUTION` | `EXPO_PUBLIC_MAP_ATTRIBUTION`     | Attribution text (default: OSM)         |

Unset = OpenStreetMap. A keyed provider (Goong, Vietmap, MapTiler raster URL) needs no code change. If the map
cannot load (for example no WebGL), the web page shows a message and the list keeps working.

## Data

Migration `supabase/migrations/20261128000600_court_reviews_submissions.sql`:

- `court_reviews`: 1 to 5 stars, text (max 2000), up to 3 photos, `unique (court_id, user_id)` = one review per user
  per court (edit instead of adding). Users can only insert/update/delete their own, only on published courts.
- `courts.rating_avg` / `rating_count`: kept in sync by a trigger on insert/update/delete of reviews.
- Reviews hidden or removed through moderation (`moderated_content`, `target_type = 'review'`) disappear for
  everyone except the author. "Report review" writes a normal row to `reports` (`target_type = 'review'`), so it
  shows up in `/admin/reports`.
- `court_submissions`: "Suggest a court". Readable only by admins and by the submitter (nobody else, anonymous
  included). `review_court_submission(id, approve)` is admin-only; approving creates a **draft** court that an admin
  still publishes in `/admin/courts`.
- Storage bucket `review-photos` (public read; upload only into `<user id>/...`).

pgTAP: `supabase/tests/court_reviews.test.sql`. Seed: `seed_courts.sql` adds two sample reviews and one pending
sample submission.

## Where things are

- Web: `/courts` (list + map + filters), `/courts/[id]`, `/courts/suggest`, `/admin/court-submissions`.
- Mobile: Courts tab, `court/[id]`, `court/suggest`.
- Shared logic and tests: `packages/core/src/court-discovery.ts` (filters, open-now in Vietnam time, `tel:` and Zalo
  links, map config) and `court-reviews.ts`.
- Filters: text, province, district, price ("up to X VND/hour", compared with the cheapest price) and open now.
- Call opens `tel:<number>`; Zalo opens `https://zalo.me/<number>` (hands over to the Zalo app on phones). Zalo uses
  the court's Zalo number, or its phone when none is set.

## Mobile: pending manual check (Expo Go, iOS Simulator or device)

The iOS Simulator stops at the "Open in Expo Go?" dialog, which agents cannot tap, so these were not run by an
agent. The iOS bundle compiles (`expo export --platform ios`), and typecheck/lint pass.

Setup: `pnpm db:reset`, `pnpm --filter mobile dev`, open in Expo Go, sign in as `player1@test.local` / `Password123!`.

1. Courts tab: 68 courts listed. Tap **Map**: OSM tiles appear with teal pins and the OpenStreetMap attribution; no
   key or error.
2. Choose province **Hà Nội**, then a district: list and pins shrink to that district. Pick a price chip and turn
   **Open now** on: the count changes. Search `sân` filters by name.
3. Open a court. Tap **Call**: the dialer opens with the number (Simulator: shows "tel:" prompt or nothing; use a device).
   Tap **Zalo**: opens `zalo.me/<number>` (Zalo app if installed, else the browser).
4. Write a review (stars, text, add up to 3 photos from the library): the rating summary updates. Edit it (the
   form is replaced by **Edit review**), change the stars, the average changes. Delete it: back to "No reviews yet".
5. Open the alphabetically first court: it has a seeded review from Player Two. Tap **Report**: "Report sent". As
   `admin@test.local`, `/admin/reports` on web lists it.
6. Courts tab, **Suggest a court**: fill name, address, a district, lat/lng, send. Sign in on web as
   `admin@test.local`, open `/admin/court-submissions`: the suggestion is there; **Approve** creates a draft court.
