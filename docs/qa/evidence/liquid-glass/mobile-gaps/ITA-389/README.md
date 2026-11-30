# ITA-389 court detail hero at largest text (R2-10, R2-11, R2-24)

Captures (iPhone 17 simulator, iOS 26.2, Expo Go, Metro 8082): `court-en-{light,dark}.png` (default) and
`court-en-{light,dark}-DTmax.png` (accessibility-extra-extra-extra-large), opened by deep link.

Changes: court lines render at every size in both schemes; the two flat bands under the status bar are gone (the
status-bar scrim only draws over a photo); at fontScale >= 1.6 the rating/open chips move from the hero into the sheet
under the address (`courtHeroLayout`, never dropped); review stars start at the text edge (x=38 pt); the hours row
no longer adds a 44 pt box (hit slop instead); "Opening hours", "Photos" and "Reviews" use the same heading style as
"Book a court".

Pending board check at final verification: vi captures (app language is an in-app setting, so it needs a tap:
Profile > Language > Tiếng Việt, then open the court), and scroll the DTmax court down one screen to see the chips
under the address.
