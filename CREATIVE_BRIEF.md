# Le XV de famille · La mêlée des miniatures

**Make the family the headline.** A match should read as « Lou reprend la main ! » before it reads as another fixture. Give each person a little sticker of themselves that steps off the team sheet and onto the pitch. Keep the same face even when their assigned country changes.

Draw like a screen-printed rugby programme: big heads, studded boots, striped socks, strong espresso contours. Keep orange and turquoise on the paper, lime for highlights and cream for sticker edges and the score. Frame a single panelled oval ball with H posts and chalk lines. Flags sit beside country names, never on faces.

Dress Lou in France blue with white and red, Malo in Ireland green with white and orange. Resolve `{primary, secondary, accent, text, outline}` by team ID, never from the avatar. Use a brand fallback for unknown teams. Choose contrasting lettering and a double edge (ink and cream) for white through black kits. Names and scores have their own high-contrast surfaces in either theme; always show names and countries.

## One dressing-room decision at a time

At registration, show a complete player immediately. Tap a skin swatch, haircut, hair colour and optional detail (round specs or cheek tape); no sliders, gender gate or uploads. Shuffle for inspiration. Allow skipping and later edits in Profile. Crop to face for small lists. Keep the photo/initials fallback for legacy members. Team kit and pose are temporary, not identity.

## Choreography, not a second scoring system

- Keep each player on their side. At level scores, show a lateral pass with open hands. The leader carries the ball as a visual cue for the lead, not live possession. Credit either scorer in text, even when still behind.
- Only a verified event label may trigger a try celebration or a conversion or penalty kick towards the posts. Never infer any of these from a generic score change, even a single increment. The demo can stage fictional events; production must work without them.
- Full time: winner takes a lap with the ball, both players smiling. Draw: shared pass. Keep the score visible. Initial load, corrections and reconnects settle directly to the current pose, no replay.
- One 300 ms spring per update, no camera shake, looping, flashing or autoplay sound. Reduced motion swaps poses instantly. Announce the score and result once in a polite live region; keep names, country and numbers as text, art decorative. Keyboard focus, 44 px targets, labelled choices and selected outlines in both themes. No colour-only status. Let people dismiss the scene without missing a score.

## Proposed contract · not enabled

`users/{uid}.avatar` is an optional map, for example `{"v":1,"skin":2,"cut":"wave","hair":"ink","detail":"specs"}`. Require exactly these keys (`hasAll` and `hasOnly`), integer v = 1, integer skin 0–5, cut ∈ {wave, curls, crop, bare}, hair ∈ {ink, chestnut, gold, silver}, detail ∈ {none, specs, tape}. Freeze palette index order. Never accept SVG, URLs or arbitrary CSS. Unknown versions render the existing fallback. Reset by deleting the field, not by writing null.

**Rules gate:** `firestore.rules` currently allows owner updates only to `prenom`, `nom`, `photoUrl`, `photoDriveId`. Add `avatar` to that diff allowlist; require absence or a valid map on create AND update, including around the admin branch. Keep UID, invite, empty country list and privilege checks intact. Validate client-side too. Ship tested rules before enabling writes. No match or points writes from the renderer.
