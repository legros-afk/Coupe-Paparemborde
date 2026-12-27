# Le XV de famille — decision and rollout

Open `prototype/index.html` directly. Pick Lou’s look → **Au match** → **Malo +3** → **Lou +5** → **Malo +3** → **Siffler la fin**. Try **Mode nuit** and **Rejouer**. The names, teams and controls are local fixtures; the prototype never connects to Firebase. Do not port scoring buttons to the app.

**Decision before rollout:** show the duel without explaining the ball. Ask a child and an adult separately who is leading and who just scored. If they confuse the two, strengthen the scorer label before adding more motion.

1. **P0 · Contract first.** Add `src/utils/avatar.js` (v1 allowlists and fallback per CREATIVE_BRIEF.md). In `firestore.rules`, extend only the owner cosmetic diff with `avatar`, and validate optional maps on create and update including admin writes. Gate UI writes on passing emulator tests: valid own create/edit/reset, legacy without avatar, malformed types, extra keys, unknown versions, wrong UID, forbidden role or country changes, wrong invitation. Read successful documents back.
2. **P1 · Recognisable family.** Extract SVG layers into `src/components/FamilyAvatar.jsx` and controls into `AvatarEditor.jsx`. Integrate `src/pages/RegisterPage.jsx`, `src/utils/googleAuth.js`, `src/pages/ProfilePage.jsx` and `src/components/PhotoProfil.jsx`. Preserve skip and old photos. Test both sign-up paths, round-trip edits, failed saves, small face crops, keyboard-only selection, dark theme and narrow screens.
3. **P2 · Match storytelling.** Feed a pure `src/utils/duelState.js` from `src/hooks/useMatches.js` and `src/utils/buildMatch.js`. Reuse `src/components/Flag.jsx`, `CarteMatch.jsx` and `DuelIntro.jsx` with existing dismiss/once semantics. Unit-test ties, chasers, reversals, repeat snapshots, corrections, missing owners and finality. Browser-test live announcements, reduced motion, long names and dismissal; run `npm test` and `npm run build` before release.

## Review captures (local only)

`C:/Users/flo_t/AppData/Local/hermes/cache/scratch/` — `coupe-creative-mobile-creator.png`, `coupe-creative-mobile-duel.png`, `coupe-creative-mobile-win.png`, `coupe-creative-desktop-creator.png`, `coupe-creative-desktop-duel.png`, `coupe-creative-desktop-win.png`. Wins show dark mode. No rules or app changes in this consultation.
