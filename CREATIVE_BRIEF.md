# Le XV de famille · La mêlée des miniatures

**Make the family the headline.** A match should read as « Lou reprend la main ! » before it reads as another fixture. Give each person a little sticker of themselves that steps off the team sheet and onto the pitch. Keep the same face even when their assigned country changes.

Draw like a screen-printed rugby programme: big heads, tiny cleats, padded fists, one heavy espresso contour. Split the pitch diagonally in orange and turquoise, cut a lime lightning bolt through the middle. Reserve cream for the sticker edges and giant score. Punch up the typography, never punch a relative. No damage bars, injuries or humiliation. A flag belongs beside the country name, never painted on a face.

## One dressing-room decision at a time

At registration, show a complete player immediately. Tap a skin swatch, haircut, hair colour and optional detail (round specs or cheek tape); no sliders, gender gate or uploads. Shuffle for inspiration. Allow skipping and later edits in Profile. Crop to face for small lists. Keep the photo/initials fallback for legacy members. Team kit and pose are temporary, not identity.

## Choreography, not a second scoring system

- Kick-off: gloves up, eye contact, ball between them. Lock both sides in place through the match.
- A score lifts the scorer’s glove and pops a points sticker on their side. The leader holds the ball; a chaser scoring without taking the lead still gets the pop. A tie restores symmetry. On a lead swap, pass the ball across the split and call out the new leader by name.
- Full time only: both arms up for the winner, opponent salutes. Draw: both salute. Keep the actual score visible. Never infer a try from a batch of points; use event labels only with verified events. Initial load, corrections and reconnects settle directly to the current pose, no replay.
- One 300 ms spring per update, no camera shake, looping, flashing or autoplay sound. Reduced motion swaps poses instantly. Announce the score and result once in a polite live region; keep names, country and numbers as text, art decorative. Keyboard focus, 44 px targets, labelled choices and selected outlines in both themes. No colour-only status. Let people dismiss the scene without missing a score.

## Proposed contract · not enabled

`users/{uid}.avatar` is an optional map, for example `{"v":1,"skin":2,"cut":"wave","hair":"ink","detail":"specs"}`. Require exactly these keys (`hasAll` and `hasOnly`), integer v = 1, integer skin 0–5, cut ∈ {wave, curls, crop, bare}, hair ∈ {ink, chestnut, gold, silver}, detail ∈ {none, specs, tape}. Freeze palette index order. Never accept SVG, URLs or arbitrary CSS. Unknown versions render the existing fallback. Reset by deleting the field, not by writing null.

**Rules gate:** `firestore.rules` currently allows owner updates only to `prenom`, `nom`, `photoUrl`, `photoDriveId`. Add `avatar` to that diff allowlist; require absence or a valid map on create AND update, including around the admin branch. Keep UID, invite, empty country list and privilege checks intact. Validate client-side too. Ship tested rules before enabling writes. No match or points writes from the renderer.
