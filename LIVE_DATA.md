# Live rugby integration

Local implementation and verification are complete. Nothing has been pushed or deployed, and no real SportsAPI Pro key is stored in the repo.

## Architecture

- Wikipedia supplies all 52 RWC 2027 fixtures through the generated data and attribution files.
- SportsAPI Pro supplies normalized scores and incidents through the Cloudflare Worker relay.
- `worker/pages.js` serves relay routes and `env.ASSETS` on the existing app origin. Root `wrangler.toml` enables the required `fetch_redirect_error` compatibility flag.
- `src/context/LiveDataContext.jsx` owns one authenticated browser connection per approved user.
- `src/hooks/useMatches.js` merges live data over canonical Firestore fixtures. It returns both `matches` for display and `storedMatches` for admin imports, so overlay values are not persisted accidentally.

## Browser behavior

1. Set `VITE_LIVE_RELAY_URL=/` to enable the same-origin relay. If it is unset, live data is disabled and the existing manual app behavior remains.
2. The client waits for the signed-in user's Firestore profile. Pending profiles produce status `pending` and zero live-token requests. Approval changes the profile to `approved: true` and starts the connection automatically.
3. The client uses `await user.getIdToken()` as the bearer token for REST and `POST /ws-ticket`, then connects to `/ws?ticket=...` with WSS in production.
4. It subscribes to `live-scores:rugby` and to incidents for active matches. It pings every 30 seconds and reconnects with jittered exponential backoff capped at 30 seconds.
5. Provider snapshots and dotted updates go through `routeProviderFrame()` and `applyMatchFrame()`. REST responses are already normalized and never enter the raw WebSocket reducer.
6. REST loads once at startup, then only while the document is visible and the socket has been silent for 90 seconds. Fallback polls are at most five minutes apart, incident fallback covers at most two active matches, and HTTP 429 backs off for 15 minutes.

## Fixture reconciliation and scoring

- `reconcileMatch()` uses `providerId ?? sportsDbId`, then oriented fixture matching. All 36 cached pool matches now reconcile after the NZL-AUS fixture correction. Knockout placeholders remain unlinked until real teams are known.
- `mergeLiveMatch()` preserves canonical teams, kickoff, venue, and document ID. Explicit `scoreOverride` and `statusOverride` flags protect admin corrections. Legacy manual scores and `TERMINE` statuses also remain protected.
- Admin correction writes `scoreOverride: true`, `statusOverride: true`, and `manualUpdatedAt`.
- Admin reset writes null scores, `PLANIFIE`, both override flags as false, and removes `manualUpdatedAt`, allowing automatic data to resume.
- Live incidents are normalized and indexed by match and stable incident ID. No tackle identities or unsupported events are inferred.

## Manual family approval

- Registration still requires the invite code, then creates `approved: false`.
- The admin Members tab lists pending joiners and provides an Approve button. Pending users are excluded from rankings and draws through the shared users hook.
- Pending users see a waiting page with a sign-out action. Approval updates the page automatically without a refresh.
- Firestore rules allow pending users to read only their own profile. Matches, chat, rankings and live relay access require approval.
- Existing profiles without an `approved` field are treated as legacy approved profiles. New creates must explicitly set `approved: false`; self-approval is denied.
- The relay verifies Firebase Auth and reads `users/<uid>` using the same user token on every REST and ticket-issuing request, including cache hits. Approved and legacy profiles pass; pending or missing profiles fail closed. WebSocket upgrades use a 60-second ticket, and the React client closes its socket when approval is revoked. No family UID list is needed.

## Relay security

- `FIREBASE_PROJECT_ID` and `FIREBASE_WEB_API_KEY` are public Worker bindings. `SPORTSAPI_KEY` and `SESSION_SECRET` must be Worker secrets.
- WebSocket tickets are HMAC-signed, expire after 60 seconds, and gate upgrade rather than socket duration.
- Never enable URL or subrequest logging for tickets or upstream query strings.
- `FIREBASE_AUTH_BASE`, `FIRESTORE_BASE`, `SPORTSAPI_BASE`, and `SPORTSAPI_WS_URL` are optional local mock overrides only. Use dummy bindings with mocks, never production credentials.

## Verified locally

- `npm test`: 34/34 passing, including same-origin routes, pending rejection, legacy compatibility, and approval checks on cache hits.
- `npm run build`: successful. The main bundle is about 815 kB and still needs code-splitting.
- Real `workerd` with local dummy Firebase/Firestore/provider mocks: approved and legacy access, pending rejection, 36 REST matches, cached 31-6 detail, 32 incidents, three WebSocket frames, and bad-ticket rejection all passed.
- Playwright Chromium: pending status made zero token requests, the waiting page and sign-out handler rendered, approval automatically changed the provider to `live`, and 36 matches plus 32 incidents loaded with no page errors.
- Firestore emulator: pending registration, self-approval denial, missing-approval denial, wrong-invite denial, pending read/chat denial, legacy access, admin approval read-back, approved access, and revocation all passed. Existing live-score and country-draw rule tests also passed.

## Remaining production steps

1. Rotate the temporary API key when home. Configure real `SPORTSAPI_KEY` and a random `SESSION_SECRET` as Worker secrets, plus public `FIREBASE_WEB_API_KEY` and `FIREBASE_PROJECT_ID`.
2. Build with `VITE_LIVE_RELAY_URL=/` and coordinate the app, Firestore rules, and Worker release so new registrations and approval enforcement stay consistent.
3. Obtain explicit approval before pushing or deploying.
4. After deployment, verify an existing legacy member, a new pending joiner, admin approval and revocation, real upstream envelopes and heartbeat behavior, REST quota consumption, and admin score overrides.
