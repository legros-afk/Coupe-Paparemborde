# Le XV de famille — decision and rollout

Open `prototype/index.html` directly. Pick Lou’s look → **Au match** → **Malo · Pénalité +3** → **Lou · Essai +5** → **Lou · Transformation +2** → **Malo · Pénalité +3** → **Mode nuit** → **Siffler la fin**. Return via **Vestiaire** or reset via **Rejouer**. The names, teams and controls are local fixtures; the prototype never connects to Firebase. Do not port scoring buttons to the app.

**Decision before rollout:** show the duel without explaining the ball. Ask a child and an adult separately who is leading and who just scored. If they confuse the two, strengthen the scorer label before adding more motion.

1. **P0 · Contract first.** Add `src/utils/avatar.js` (v1 allowlists and fallback per CREATIVE_BRIEF.md). In `firestore.rules`, extend only the owner cosmetic diff with `avatar`, and validate optional maps on create and update including admin writes. Gate UI writes on passing emulator tests: valid own create/edit/reset, legacy without avatar, malformed types, extra keys, unknown versions, wrong UID, forbidden role or country changes, wrong invitation. Read successful documents back.
2. **P1 · Recognisable family.** Extract SVG layers into `src/components/FamilyAvatar.jsx` and controls into `AvatarEditor.jsx`. Integrate `src/pages/RegisterPage.jsx`, `src/utils/googleAuth.js`, `src/pages/ProfilePage.jsx` and `src/components/PhotoProfil.jsx`. Preserve skip and old photos. Test both sign-up paths, round-trip edits, failed saves, small face crops, keyboard-only selection, dark theme and narrow screens.
3. **P2 · Match storytelling.** Feed a pure `src/utils/duelState.js` from `src/hooks/useMatches.js` and `src/utils/buildMatch.js`. Reuse `src/components/Flag.jsx`, `CarteMatch.jsx` and `DuelIntro.jsx` with existing dismiss/once semantics. Unit-test ties, chasers, reversals, repeat snapshots, corrections, missing owners and finality. Browser-test live announcements, reduced motion, long names and dismissal; run `npm test` and `npm run build` before release.

## Match data, not player preferences

Resolve the represented country’s stable ID against an app-owned kit registry. `src/data/rugbyTeams.js` exposes `RugbyTeams.resolve(code)` to the offline page via a classic script. Keep the repository layout when opening it directly. Use fixture codes verbatim, including IRE and JAP. `node --test tests/rugbyTeams.test.js` compares both sides of every `rwc2027fixtures.js` match with the registry (24 unique teams, no NAM) and checks labels and contrast. Require `{primary, secondary, accent, text, outline}` as reviewed opaque hex colours. France: blue / white / red; Ireland: green / white / orange. Unknown or incomplete entry: orange / cream / turquoise with ink lettering and outline. Keep kit and pose out of v1 and never derive them from skin or hair.

Use ink on white and white on black, with a contrasting perimeter and ink keyline. Require ≥4.5:1 for shirt numerals and ≥3:1 for distinguishing edges. Keep names and score on independent cream/ink panels in both themes. Test country changes on the same face, white and black kits, unknown IDs, and similar kits; keep real flags next to country labels.

Score snapshots alone drive only generic lead, tie, points and final states. Never infer a try, conversion or penalty from a delta. Event-specific art requires a verified, matching, previously unseen event ID, side and explicit type. Do not assume that feed exists. Skip animation on initial load, correction or reconnect. The local buttons stage fictional labels only.

## Union crest clearance · default deny

1. Flo or the rights holder must supply the original web-ready file and written permission. Flo must verify the rights holder, permitted web/PWA distribution and caching, geography, expiry, attribution and modification terms. Record these, the source, approval date and proof reference per code in the release asset register; display required credits verbatim before enabling. A public image URL is not clearance. Never fetch, trace or imitate a logo.
2. After clearance, the maintainer reviews a self-contained transparent SVG, 256 × 256 artboard (`viewBox="0 0 256 256"`), original proportions and mandated clear space, no scripts, external references or embedded fonts. Request a compliant export rather than altering protected art. Store as `prototype/union-logos/{CODE}.svg` (uppercase fixture code, e.g. `IRE.svg`), displayed at 48 × 48 CSS px with contain sizing. Check both themes.
3. Only then set the final `team(...)` argument to `'approved'` for that code. The slot replaces initials and flag only after successful local image load. Missing, broken, unapproved or revoked: retain or restore `'placeholder'`, remove revoked files and clear caches. Test a missing file and a cleared file separately. No assets supplied yet. The demo retains inline French and Irish flags and uses country emoji elsewhere; Windows may render regional letters instead. Keep the country name visible and use locally cleared flag assets for cross-platform release.

### Reference inventory only · FootyLogos.com

Flo supplied the [2027 collection](https://www.footylogos.com/competition/rugby-world-cup-2027). The catalogue review found 21 records for 24 fixture teams. Portugal (POR), Samoa (SAM) and Zimbabwe (ZIM) are absent and their individual pages returned “Not found”. `crest.referenceSlug` is null for these gaps. The other slugs identify **records, not images**; the renderer never requests them.

[Usage terms](https://www.footylogos.com/logo-usage-right): a listing or download grants no trademark, copyright or other permission. Owners retain rights. Identification/editorial treatment may differ from commercial use under applicable law; confirm lawfulness for the intended use. Credit **FootyLogos.com** and link the relevant record where practical if referenced; credit is not permission. Flo’s decision on private reference use is pending. All 24 remain provisional. Any later authorised private use must be local and credited; deployment needs separate approval and clearance.

| Code | FootyLogos.com record |
| --- | --- |
| ARG | [argentina-rugby](https://www.footylogos.com/logos/argentina-rugby) |
| AUS | [australia-rugby](https://www.footylogos.com/logos/australia-rugby) |
| CAN | [canada-rugby](https://www.footylogos.com/logos/canada-rugby) |
| CHI | [chile-rugby](https://www.footylogos.com/logos/chile-rugby) |
| ENG | [england-rugby](https://www.footylogos.com/logos/england-rugby) |
| FIJ | [fiji-rugby](https://www.footylogos.com/logos/fiji-rugby) |
| FRA | [france-rugby](https://www.footylogos.com/logos/france-rugby) |
| GEO | [georgia-rugby](https://www.footylogos.com/logos/georgia-rugby) |
| HKG | [hong-kong-china-rugby](https://www.footylogos.com/logos/hong-kong-china-rugby) |
| IRE | [ireland-rugby](https://www.footylogos.com/logos/ireland-rugby) |
| ITA | [italy-rugby](https://www.footylogos.com/logos/italy-rugby) |
| JAP | [japan-rugby](https://www.footylogos.com/logos/japan-rugby) |
| NZL | [new-zealand-rugby](https://www.footylogos.com/logos/new-zealand-rugby) |
| ROM | [romania-rugby](https://www.footylogos.com/logos/romania-rugby) |
| SCO | [scotland-rugby](https://www.footylogos.com/logos/scotland-rugby) |
| RSA | [south-africa-rugby](https://www.footylogos.com/logos/south-africa-rugby) |
| ESP | [spain-rugby](https://www.footylogos.com/logos/spain-rugby) |
| TON | [tonga-rugby](https://www.footylogos.com/logos/tonga-rugby) |
| USA | [united-states-rugby](https://www.footylogos.com/logos/united-states-rugby) |
| URU | [uruguay-rugby](https://www.footylogos.com/logos/uruguay-rugby) |
| WAL | [wales-rugby](https://www.footylogos.com/logos/wales-rugby) |

## Review captures (local only)

`C:/Users/flo_t/AppData/Local/hermes/cache/scratch/` — `coupe-creative-rugby-{mobile,desktop}-{creator,duel,kick,win}.png`. Wins show dark mode. New offline review: `coupe-creative-teams-selector.png` (all teams), `coupe-creative-teams-white-black.png` (England and New Zealand) and `coupe-creative-teams-night-kick.png` (mobile). No rules or live app wiring changed.
