# Live rugby integration

Local implementation and verification are complete. Nothing has been pushed or deployed, and no real SportsAPI Pro key is stored in the repo.

## Architecture

- Wikipedia supplies all 52 RWC 2027 fixtures through the generated data and attribution files.
- SportsAPI Pro supplies normalized scores and incidents through the Cloudflare Worker relay.
- `worker/pages.js` serves relay routes and `env.ASSETS` on the existing app origin. Root `wrangler.toml` enables the required `fetch_redirect_error` compatibility flag.
- `src/context/LiveDataContext.jsx` owns one authenticated browser connection per signed-in user.
- `src/hooks/useMatches.js` merges live data over canonical Firestore fixtures. It returns both `matches` for display and `storedMatches` for admin imports, so overlay values are not persisted accidentally.

## Browser behavior

1. Set `VITE_LIVE_RELAY_URL=/` to enable the same-origin relay. If it is unset, live data is disabled and the existing manual app behavior remains.
2. The client uses `await user.getIdToken()` as the bearer token for REST and `POST /ws-ticket`, then connects to `/ws?ticket=...` with WSS in production.
3. It subscribes to `live-scores:rugby` and to incidents for active matches. It pings every 30 seconds and reconnects with jittered exponential backoff capped at 30 seconds.
4. Provider snapshots and dotted updates go through `routeProviderFrame()` and `applyMatchFrame()`. REST responses are already normalized and never enter the raw WebSocket reducer.
5. REST loads once at startup, then only while the document is visible and the socket has been silent for 90 seconds. Fallback polls are at most five minutes apart, incident fallback covers at most two active matches, and HTTP 429 backs off for 15 minutes.

## Fixture reconciliation and scoring

- `reconcileMatch()` uses `providerId ?? sportsDbId`, then oriented fixture matching. All 36 cached pool matches now reconcile after the NZL-AUS fixture correction. Knockout placeholders remain unlinked until real teams are known.
- `mergeLiveMatch()` preserves canonical teams, kickoff, venue, and document ID. Explicit `scoreOverride` and `statusOverride` flags protect admin corrections. Legacy manual scores and `TERMINE` statuses also remain protected.
- Admin correction writes `scoreOverride: true`, `statusOverride: true`, and `manualUpdatedAt`.
- Admin reset writes null scores, `PLANIFIE`, both override flags as false, and removes `manualUpdatedAt`, allowing automatic data to resume.
- Live incidents are normalized and indexed by match and stable incident ID. No tackle identities or unsupported events are inferred.

## Relay security

- `FAMILY_UIDS` is a required comma-separated Firebase UID allowlist. A valid Firebase account outside that list is rejected. An empty allowlist fails closed.
- Firebase `accounts:lookup` checks every request, including cache hits. Disabled, missing, and non-family accounts are rejected.
- WebSocket tickets are HMAC-signed, expire after 60 seconds, and gate upgrade rather than socket duration.
- `SPORTSAPI_KEY` and `SESSION_SECRET` must be Worker secrets. Never enable URL or subrequest logging for tickets or upstream query strings.
- `FIREBASE_AUTH_BASE`, `SPORTSAPI_BASE`, and `SPORTSAPI_WS_URL` are optional local mock overrides only. Use dummy bindings with mocks, never production credentials.

## Verified locally

- `npm test`: 32/32 passing.
- `npm run build`: successful. The main bundle is about 812 kB and still needs code-splitting.
- Real `workerd` with local dummy Firebase/provider mocks: static assets, family ticket, 36 REST matches, cached 31-6 detail, 32 incidents, three WebSocket frames, and bad-ticket rejection all passed.
- Playwright Chromium against the actual React provider: status `live`, 36 matches, NZL-AUS reconciled as NZL home/AUS away, kickoff preserved, 32 incidents loaded, and no page errors.
- Firestore emulator: family read allowed; anonymous read and non-admin correction denied; admin correction and reset-to-automatic read back correctly.

## Remaining production steps

1. Rotate the temporary API key when home. Configure the real `SPORTSAPI_KEY` and a random `SESSION_SECRET` as Worker secrets, plus public `FIREBASE_WEB_API_KEY` and the real `FAMILY_UIDS` allowlist.
2. Build with `VITE_LIVE_RELAY_URL=/`.
3. Obtain explicit approval before pushing or deploying.
4. After deployment, verify real Firebase accounts, real upstream envelopes and heartbeat behavior, REST quota consumption, and admin override behavior in production.
