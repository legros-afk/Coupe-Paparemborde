# Live rugby integration handoff

Local only. No UI, Firestore writes, bindings, production calls or deployment. See [Worker setup and wire contract](worker/README.md) and [fixture provenance](tests/fixtures/live/README.md).

## Client sequence

1. Route the Worker on the app origin. Bind public `FIREBASE_WEB_API_KEY` and server-only `SPORTSAPI_KEY` and `SESSION_SECRET`. Confirm the Firebase project is family-only: lookup validates an active account, not membership in a particular family. Keep query strings out of logs.
2. Use `await user.getIdToken()` as bearer for POST `/ws-ticket` and REST. Connect `/ws?ticket=...` over WSS, subscribe to `live-scores:rugby` and selected `match:<id>` / `match:<id>:incidents`. Ping every 30 s. On disconnect retry with jittered exponential backoff capped at 30 s, fresh ticket and subscriptions. Tear down on sign-out.
3. Import from `src/utils/liveData.js`. Route provider frames by event ID; split batch snapshots first. Keep raw state per match: `applyMatchFrame(previous, {type: 'snapshot', data: event, changeTs})` replaces; `{type: 'update', data: {eventId, 'homeScore.current': value, 'status.type': status}, changeTs}` patches absolute fields. Supply comparable timestamps; older updates and undated updates after a dated snapshot are ignored. Wait for a snapshot before patching. `normalizeMatch(raw)` returns string `providerId`, `homeTeamCode`, `awayTeamCode`, ms `dateTimestamp`, `statut`, nullable `homeScore`/`awayScore` and `changeTs`. `teamCode` handles provider aliases.
4. `reconcileMatch(normalized, fixtures, toleranceMs)` returns one oriented RWC fixture or null. ID first, then unbound fixtures within 15 minutes by default. Never auto-flip: **35/36** cached pool matches reconcile; provider `16248078` is NZL–AUS, app AUS–NZL. Resolve manually. Keep knockout placeholders unlinked.
5. Use `normalizeIncidents(arrayOrEnvelope)` for snapshot replacement and `normalizeIncident(raw)` for individual rows; index by match and stable incident ID. Skip nulls, refresh on corrections. Generic `threePoints` means “Pénalité ou drop”; never derive events or tackle identities from scores. The cached Sam Cane final is `10770273`, not `10770276` (bronze).
6. After 90 s socket silence, fall back to GET `/api/live` (`matches`), `/api/match/:id` (`match`) and `/api/match/:id/incidents` (`incidents`). Already normalized; do not feed REST objects into the raw reducer. Poll only visible data, at most once per minute, back off on 429 and stop on socket recovery. WS traffic is documented as unmetered; REST cache misses count against quota (10 s per isolate, not global).

## Verification and remaining work

Node v24.14.1: `node --test tests/liveData.test.js` (4 passed), `node --test worker/relay.test.js` (6 passed), `node --test tests/liveData.test.js worker/relay.test.js` (10 passed). Cached matches/incidents and mock transports only. Parent still needs to verify workerd upgrade, actual upstream envelopes/timestamp units, heartbeat and account limits, resolve orientation, wire the UI and configure access before rollout.
