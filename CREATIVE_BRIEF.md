# Le XV de famille · La mêlée des miniatures

**Make the family the headline.** A match should read as « Lou reprend la main ! » before it reads as another fixture. Give each person a little sticker of themselves that steps off the team sheet and onto the pitch. Keep the same face even when their assigned country changes.

Draw like a screen-printed rugby programme: big heads, studded boots, striped socks, strong espresso contours. Keep orange and turquoise on the paper, lime for highlights and cream for sticker edges and the score. Frame a single panelled oval ball with H posts and chalk lines. In the private family prototype only, place the [local reference crest](prototype/union-logos/ATTRIBUTION.md) beside the country name, never on a face. For missing crests or outside that scope without clearance, show dashed union initials marked **Provisoire** and the country flag. Initials are plain text, not a reproduction or an official mark.

Dress Lou in France blue with white and red, Malo in Ireland green with white and orange. Resolve `{primary, secondary, accent, text, outline}` by team ID, never from the avatar. Use a brand fallback for unknown teams. Choose contrasting lettering and an ink keyline and a contrasting perimeter for white through black kits. Names and scores have their own high-contrast surfaces in either theme; always show names and countries.

## All six pools · kit review

The starting pair is a default, not a limit. **Changer de maillot** lets the reviewer select Lou or Malo and any of the 24 fixture teams. Read each strip left to right: shirt, secondary, accent, numeral, perimeter. Identical colours never replace names: compare Canada and Wales in red or Scotland and the USA in navy.

Sources: the local fixture file determines membership; `countries.js` supplies French names and flags. Colour choices are illustrative home rugby strips, not sampled artwork, licensed colour standards or confirmed 2027 designs. France and Ireland retain the original demo palette. Ink numbers distinguish England and Fiji whites, Australian gold, Romanian yellow and Argentina/Uruguay sky blues; New Zealand black uses white numbers and a cream edge. Stripes are reduced to secondary panels, notably Argentina and Japan.

Flo: check the proposed white Zimbabwe, navy Hong Kong and USA, and burgundy Georgia against the intended home editions; confirm gold versus yellow and the red-shirt trims before release. Review initials too: Chile uses CHI and Spain uses ESP. All 24 local prototype crests have been credited and browser-reviewed; production React integration and any wider usage clearance remain separate release decisions.

## One dressing-room decision at a time

At registration, show a complete player immediately. Tap a skin swatch, haircut (mèche, boucles, court, queue-de-cheval, carré or rasé), hair colour and optional detail (round specs or cheek tape); no sliders, gender gate or uploads. Shuffle for inspiration. Allow skipping and later edits in Profile. Crop to face for small lists. Keep the photo/initials fallback for legacy members. Team kit and pose are temporary, not identity.

## Choreography, not a second scoring system

- Keep each player on their side. At level scores, show a lateral pass with open hands. The leader carries the ball as a visual cue for the lead, not live possession. Credit either scorer in text, even when still behind.
- Only a verified event label may trigger a try celebration or a conversion or penalty kick towards the posts. Never infer any of these from a generic score change, even a single increment. The demo can stage fictional events; production must work without them.
- Full time: winner takes a lap with the ball, both players smiling. Draw: shared pass. Keep the score visible. Initial load, corrections and reconnects settle directly to the current pose, no replay.
- One 300 ms spring per update, no camera shake, looping, flashing or autoplay sound. Reduced motion swaps poses instantly. Announce the score and result once in a polite live region; keep names, country and numbers as text, art decorative. Keyboard focus, 44 px targets, labelled choices and selected outlines in both themes. No colour-only status. Let people dismiss the scene without missing a score.

## Contract v1 · rules enforced

`users/{uid}.avatar` is an optional map, for example `{"v":1,"skin":2,"cut":"wave","hair":"ink","detail":"specs"}`. Require exactly these keys (`hasAll` and `hasOnly`), integer v = 1, integer skin 0–5, cut ∈ {wave, curls, crop, ponytail, bob, bare}, hair ∈ {ink, chestnut, gold, silver}, detail ∈ {none, specs, tape}. Freeze palette index order and keep the original option order stable; new cuts are additive and available without a gender field. Never accept SVG, URLs or arbitrary CSS. Unknown versions render the existing fallback. Reset by deleting the field, not by writing null.

**Rules gate:** `firestore.rules` currently allows owner updates only to `prenom`, `nom`, `photoUrl`, `photoDriveId`. Add `avatar` to that diff allowlist; require absence or a valid map on create AND update, including around the admin branch. Keep UID, invite, `approved == true` on create, empty country list and privilege checks intact. Validate client-side too. Ship tested rules before enabling writes. No match or points writes from the renderer.

## Venue backdrops · all 52 fixtures

Use original, static ligne claire SVG scenery behind `DuelScene`, never photographs or remote artwork. Cover the eight fixture venues with shared pitch, seating and floodlight primitives plus distinct roof/landscape cues: Perth segmented ring; Stadium Australia sweeping trusses; Townsville low grandstand and hill; Docklands flat retractable roof; Brisbane angular trusses and bridge; Adelaide crescent roofs, city and hills; Sydney Football smooth ring and blue bowl; Newcastle cantilever, coast and lighthouse. Resolve current and historical stadium aliases without rewriting canonical fixture text. Unknown stadiums use a quiet generic ground and retain their supplied name/city. Backdrops are decorative, pointer-inert, static under reduced motion and subordinate to high-contrast names, countries, scores and status text. Never add balls, posts, people, advertising or SVG text to scenery.
