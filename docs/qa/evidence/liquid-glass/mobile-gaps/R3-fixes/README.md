# ITA-425 review D round 3 fixes (R3-1 to R3-9)

iPhone 17 simulator, iOS 26.2, Expo Go, Metro 8085, accessibility-extra-extra-extra-large ("DTmax"), en, signed in as Player Two.

| Item | Status | Capture |
|---|---|---|
| R3-1 court title | fixed here: title capped at 1.6x (`COURT_TITLE_MAX_FONT_SCALE`), tighter leading; address, chips start on the first screen | `court-en-light-DTmax`, `court-en-dark-DTmax` |
| R3-2 back/share on court lines | fixed here: lines start below the 44 pt button row in both modes | `court-en-dark-DTmax`, `court-en-light-DTmax` |
| R3-3 bell badge, title centring | badge moved off the bell (fixed here); title centring: native header centres the title in the free space, no change | `feed-en-light-DTmax` |
| R3-4 peeking slot chip | fixed here: fade hidden at large text (`slotRowFade`); peek is not guaranteed < 24 pt | pending board check (booking section needs a scroll) |
| R3-5 wrapped pill | fixed here: `rounded-2xl px-5 py-2` at large text | `find-en-light-DTmax` |
| R3-6 tab bar labels | fixed here: no autoshrink, all labels the same size (scale capped at 1.0 at large text), one line | `feed-en-light-DTmax`, `find-en-light-DTmax` |
| R3-7 dark back double ring | fixed here: own ring removed, native ring only | `notifications-en-dark-DTmax`, `profile-districts-en-dark-DTmax` |
| R3-8 district search | fixed here: search icon and placeholder | pending board check (field is below the fold) |
| R3-9 ITA-402 captures | feed with "· edited" at DTmax en light in `ITA-402/`; rest pending | `ITA-402/feed-edited-en-light-DTmax` |

## Pending board check at final verification (needs a tap or scroll the agent cannot do)
- Court detail at DTmax, scrolled one screen down (chips in the sheet), en light and dark; the first screen already shows the chips partly.
- Profile > scroll to District: search field with icon and placeholder.
- Court > Booking slots at DTmax: peeking chip, no fade.
- ITA-402: feed edited post at default size, and vi dark (Profile > Language > Tiếng Việt); composer row, image placeholder, Comment icon (scroll feed).
- R2-15: Messages row without a preview (needs a conversation with no messages). R2-17: Find > open a player, the "..." button.
- vi light for every item.

## Scope change (board, comment on ITA-425)
The board takes the R3-9 captures itself on the final code after approval: ITA-402 feed (edited post, en light and vi dark, default and largest text), composer row, image placeholder, Comment icon, R2-15, R2-17 and vi light for every item. The one ITA-402 capture taken here (`ITA-402/feed-edited-en-light-DTmax`) is a bonus.

Own-fix captures not taken (no scroll or tap available to the agent), for the board task: court detail at largest text scrolled one screen (en light, dark), profile district field (R3-8), booking slot peek (R3-4).
