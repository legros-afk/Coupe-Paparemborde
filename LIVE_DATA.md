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
2. The client waits for the signed-in user's Firestore profile. New family-code registrations are immediately approved. Legacy profiles marked `approved: false` produce status `pending` and zero live-token requests; an admin moderation change to `approved: true` starts the connection automatically.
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

## Family-code registration

- Registration requires the invite code and creates `approved: true`, so valid new members can enter immediately.
- Email and Google registration share `buildRegistrationProfile()`; unit tests enforce the approved, non-admin, empty-country payload.
- The admin Members tab no longer contains a pending-joiners or approval workflow.
- Legacy profiles explicitly marked `approved: false` remain blocked and can still be moderated by an admin through Firestore. They are never silently approved by this change.
- Firestore rules reject new creates with `approved: false`, a missing approval field, a wrong invite code or elevated privileges. Owner self-approval remains denied.
- Existing profiles without an `approved` field are treated as legacy approved profiles.
- The relay verifies Firebase Auth and reads `users/<uid>` using the same user token on every REST and ticket-issuing request, including cache hits. Approved and legacy profiles pass; legacy pending or missing profiles fail closed. WebSocket upgrades use a 60-second ticket, and the React client closes its socket when access is revoked. No family UID list is needed.

## Relay security

- `FIREBASE_PROJECT_ID` and `FIREBASE_WEB_API_KEY` are public Worker bindings. `SPORTSAPI_KEY` and `SESSION_SECRET` must be Worker secrets.
- WebSocket tickets are HMAC-signed, expire after 60 seconds, and gate upgrade rather than socket duration.
- Never enable URL or subrequest logging for tickets or upstream query strings.
- `FIREBASE_AUTH_BASE`, `FIRESTORE_BASE`, `SPORTSAPI_BASE`, and `SPORTSAPI_WS_URL` are optional local mock overrides only. Use dummy bindings with mocks, never production credentials.

## Previous live-data verification

- `npm test`: 34/34 passing, including same-origin routes, pending rejection, legacy compatibility, and approval checks on cache hits.
- `npm run build`: successful. The main bundle is about 815 kB and still needs code-splitting.
- Real `workerd` with local dummy Firebase/Firestore/provider mocks: approved and legacy access, pending rejection, 36 REST matches, cached 31-6 detail, 32 incidents, three WebSocket frames, and bad-ticket rejection all passed.
- Playwright Chromium: pending status made zero token requests, the waiting page and sign-out handler rendered, approval automatically changed the provider to `live`, and 36 matches plus 32 incidents loaded with no page errors.
- Firestore emulator: pending registration, self-approval denial, missing-approval denial, wrong-invite denial, pending read/chat denial, legacy access, admin approval read-back, approved access, and revocation all passed. Existing live-score and country-draw rule tests also passed.

## Family-code milestone verification

- `npm test`: 65/65 passing, including the shared registration payload contract.
- `npm run build`: successful; the existing bundle-size and Browserslist warnings remain.
- Firestore emulator: valid invite creates an approved profile with immediate match, users and chat access; pending or missing approval, wrong invite and privilege escalation are denied. Legacy blocked profiles remain blocked, while admin moderation and revocation still work.
- Clean emulator regressions: avatar, live-score and country-draw suites all pass.
- Playwright Chromium: email and Google payloads are immediately approved, admin approval UI is absent, legacy pending copy remains clear, and all avatar, inclusive-avatar, duel, venue, kit and release-browser suites pass without page errors.
- axe-core: zero violations across the scanned routes, themes and dialogs. SVG contrast remainders are covered by unit tests and visual review.

## Release candidate verification (2026-12-28)

- `npm test`: 71/71 passing. Production build has no chunk-size or Browserslist warnings. Lazy routes reduce the entry bundle to 23.70 kB; the largest chunk is Firestore at 384.94 kB.
- Production QA with dummy values confirmed that Login and Register load only their own route chunks. A second build used the real public Firebase web config with external requests blocked.
- Firebase CLI read-only access confirmed active project `gy2026` and the documented web app. Its public config is stored only in gitignored `.env.local` and `.dev.vars`. A local `SESSION_SECRET` and rotated `SPORTSAPI_KEY` are stored without printing them. `.env.local` leaves the relay commented; the release candidate was built separately with `VITE_LIVE_RELAY_URL=/`.
- The emulator rules file is byte-identical to `firestore.rules`. Clean family-code, avatar, live-score and country-draw suites pass. The older manual-approval suite is superseded because it expects new pending registrations, now intentionally forbidden.
- All 24 local crests are integrated with fallbacks and attribution. Their private-family-use restriction still requires separate approval before any deployment.
- Release audit: https://rwc.figaroprojects.com returns 200. Cloudflare OAuth has been reauthenticated; the Worker secret list was empty before the approved configuration.
- The rotated SportsAPI Pro key passed one read-only Rugby V2 status request with HTTP 200 on the Free plan, 100 requests/day. The exact key is absent from tracked files, `.env.local`, `dist` and `prod-dist`.
- After explicit approval, production Worker secrets `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY`, `SPORTSAPI_KEY` and `SESSION_SECRET` were configured. `wrangler secret list` verified exactly those four names. The production session secret was generated independently and no values were printed. No app, rules or Worker code was deployed.
- The live-enabled candidate passes 71/71 tests. Neither SportsAPI nor session secret values or names appear in `dist` or the dry-run bundle.
- Public production smoke passes for Login and Register with only their own lazy chunks, zero page errors and zero external requests. A dedicated Vite harness using the real `LiveDataContext`, with only auth and profile mocked, verifies authenticated same-origin REST calls, ticket socket, subscriptions, manual incident loading and no relay calls for a blocked profile.
- The first Wrangler dry-run exposed the missing `ASSETS` binding. Commit `4a5a41d` fixes it. The corrected dry-run reads 63 asset files and reports `env.ASSETS` with resource `Assets`. Local Worker runtime serves `/login` and `/logos/FRA.svg` with HTTP 200; unauthenticated `/api/live` and `POST /ws-ticket` return 401.

## Remaining production steps

1. Obtain explicit approval before pushing the current branch to `origin/web` and deploying the coordinated app, Firestore rules and Worker. The current candidate contains all 24 crests, so a full release also requires explicit crest approval.
2. After deployment, verify an existing legacy member, immediate access for a valid new family-code joiner, continued rejection of a wrong code and any legacy blocked profile, real upstream envelopes and heartbeat behavior, REST quota consumption, and admin score overrides.
