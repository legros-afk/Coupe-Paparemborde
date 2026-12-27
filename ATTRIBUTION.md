# Attribution and data provenance

## RWC 2027 fixtures

The generated files `src/data/rwc2027fixtures.js`, `src/data/placeholders.js` and `tests/fixtures/rwc2027-expected.json` are derived from these English Wikipedia pages:

- https://en.wikipedia.org/wiki/2027_Rugby_World_Cup
- https://en.wikipedia.org/wiki/2027_Men%27s_Rugby_World_Cup_Pool_A
- https://en.wikipedia.org/wiki/2027_Men%27s_Rugby_World_Cup_Pool_B
- https://en.wikipedia.org/wiki/2027_Men%27s_Rugby_World_Cup_Pool_C
- https://en.wikipedia.org/wiki/2027_Men%27s_Rugby_World_Cup_Pool_D
- https://en.wikipedia.org/wiki/2027_Men%27s_Rugby_World_Cup_Pool_E
- https://en.wikipedia.org/wiki/2027_Men%27s_Rugby_World_Cup_Pool_F

Wikipedia text is available under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**:
https://creativecommons.org/licenses/by-sa/4.0/

Changes made by this project: rugbybox template parsing, UTC timestamp conversion, team-code aliases (`JPN` to `JAP`, `TGA` to `TON`), French qualifier labels, stable qualifier identifiers, and `Lang Park` to `Brisbane Stadium` venue-name normalization. The derived fixture data remains under CC BY-SA 4.0. The app footer links to Wikipedia and the license.

The refresh workflow uses the public MediaWiki API with an identifying User-Agent. See `scripts/parse_rwc2027_wikipedia.py` and `scripts/generate_rwc2027_fixtures.py`.

## Live provider test fixtures

The sanitized files under `tests/fixtures/live/` are derived from read-only SportsAPI Pro responses cached during development. They contain no API credentials. Provider names, scores and incident data remain the provider's data and are used here to verify normalization, not redistributed as a live data feed.

## Team crests

See `prototype/union-logos/ATTRIBUTION.md` for the 24 local crest sources and family-use notes.
