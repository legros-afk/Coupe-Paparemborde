# Le XV de famille — decision and rollout

Open `prototype/index.html` directly. Pick Lou’s look → **Au match** → **Malo · Pénalité +3** → **Lou · Essai +5** → **Lou · Transformation +2** → **Malo · Pénalité +3** → **Mode nuit** → **Siffler la fin**. Return via **Vestiaire** or reset via **Rejouer**. The names, teams and controls are local fixtures; the prototype never connects to Firebase. Do not port scoring buttons to the app.

**Decision before rollout:** show the duel without explaining the ball. Ask a child and an adult separately who is leading and who just scored. If they confuse the two, strengthen the scorer label before adding more motion.

1. **P0 · Contract first.** Add `src/utils/avatar.js` (v1 allowlists and fallback per CREATIVE_BRIEF.md). In `firestore.rules`, extend only the owner cosmetic diff with `avatar`, and validate optional maps on create and update including admin writes. Gate UI writes on passing emulator tests: valid own create/edit/reset, legacy without avatar, malformed types, extra keys, unknown versions, wrong UID, forbidden role or country changes, wrong invitation. Read successful documents back.
2. **P1 · Recognisable family.** Extract SVG layers into `src/components/FamilyAvatar.jsx` and controls into `AvatarEditor.jsx`. Integrate `src/pages/RegisterPage.jsx`, `src/utils/googleAuth.js`, `src/pages/ProfilePage.jsx` and `src/components/PhotoProfil.jsx`. Preserve skip and old photos. Test both sign-up paths, round-trip edits, failed saves, small face crops, keyboard-only selection, dark theme and narrow screens.
3. **P2 · Match storytelling.** Feed a pure `src/utils/duelState.js` from `src/hooks/useMatches.js` and `src/utils/buildMatch.js`. Reuse `src/components/Flag.jsx`, `CarteMatch.jsx` and `DuelIntro.jsx` with existing dismiss/once semantics. Unit-test ties, chasers, reversals, repeat snapshots, corrections, missing owners and finality. Browser-test live announcements, reduced motion, long names and dismissal; run `npm test` and `npm run build` before release.

## Match data, not player preferences

Resolve the represented country’s stable ID against an app-owned kit registry. Map the demo keys FRA and IRL to canonical IDs at integration. Require `{primary, secondary, accent, text, outline}` as reviewed opaque hex colours. France: blue / white / red; Ireland: green / white / orange. Unknown or incomplete entry: orange / cream / turquoise with ink lettering and outline. Keep kit and pose out of v1 and never derive them from skin or hair.

Use ink on white and cream on black, with a contrasting perimeter and ink keyline. Require ≥4.5:1 for shirt numerals and ≥3:1 for distinguishing edges. Keep names and score on independent cream/ink panels in both themes. Test country changes on the same face, white and black kits, unknown IDs, and similar kits; keep real flags next to country labels.

Score snapshots alone drive only generic lead, tie, points and final states. Never infer a try, conversion or penalty from a delta. Event-specific art requires a verified, matching, previously unseen event ID, side and explicit type. Do not assume that feed exists. Skip animation on initial load, correction or reconnect. The local buttons stage fictional labels only.

## Review captures (local only)

`C:/Users/flo_t/AppData/Local/hermes/cache/scratch/` — `coupe-creative-rugby-{mobile,desktop}-{creator,duel,kick,win}.png`. Wins show dark mode. No rules or app changes in this consultation.
