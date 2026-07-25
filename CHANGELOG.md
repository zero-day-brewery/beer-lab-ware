# Changelog

All notable changes to Beer-Lab-Ware are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[semver](https://semver.org/).

**Versioning policy**

- Pre-1.0, minor versions (`0.x`) may contain breaking changes — each release's
  notes say so explicitly when they do.
- **Data-migration guarantee:** every release states its Dexie schema version and
  backup-envelope version (`DumpVn`). Your data always migrates forward
  automatically on first launch of a new version; a release never silently drops
  or rewrites user data. If a release can't migrate something, it refuses loudly
  instead of guessing.
- **Self-hosters:** when a release bumps the dump-envelope version, upgrade the
  sync daemon **before or together with** the app — older daemons reject newer
  envelopes by design. Release notes call this out whenever it applies.

## [Unreleased]

## [0.2.2] — 2026-07-25

Starter content, so a fresh install is not a blank page. Dexie schema
**v12**, backup envelope **DumpV10** — both unchanged, no migration.

### Added

- **Ten equipment profiles for common systems**, alongside the existing default:
  Anvil Foundry 10.5 gal and 6.5 gal, Grainfather G30, BrewZilla 35 L Gen 4,
  Speidel Braumeister 20 L, a 3-vessel HERMS 10 gal rig, a 3-vessel cooler +
  kettle, BIAB in a 10 gal kettle, a small-batch stovetop 2.5 gal setup, and an
  extract 5 gal stockpot. Previously the app shipped one profile — a 40 L
  single-vessel RIMS system — so everyone else started by hand-building theirs.

  Vessel capacities, grist limits and element ratings come from published
  manufacturer specs. The values that genuinely vary per setup and per brewer —
  evaporation rate, grain absorption, dead space, efficiency — are marked
  `ESTIMATE` in the source and every profile's calibration notes name what to
  re-measure first, in order. They are starting points, not measured truth.

- **A starter recipe book**: Baseline American IPA, American Pale Ale, German
  Pils, Irish Stout, Weissbier, Blonde Ale, and an Extract Pale Ale. Each binds
  a real BJCP 2021 style and computes inside that style's OG/FG/ABV/IBU/SRM
  ranges through the app's own calculator. No recipe ships frozen targets —
  those should come from *your* calibrated equipment profile, not someone
  else's.

### Fixed

- Deleting a recipe now records a seed tombstone. Recipes became seedable with
  the book above, and without this a deleted starter recipe would reappear on
  the next launch.

## [0.2.1] — 2026-07-25

Two brew-day correctness fixes. Dexie schema **v12**, backup envelope **DumpV10**
— both unchanged, so no migration and no daemon upgrade needed.

### Fixed

- **Numeric measurements can now actually be typed.** Log fields in the guided
  runner were stepper-only and pre-filled with the target. The number stepper
  moved in increments of 5, so a 21.0 L into-fermenter target could only ever be
  recorded as 16, 21 or 26 — the field could not express the measurement you
  took. Gravity was the mirror problem: OG and FG steppers started at 0.000 and
  moved 0.001 at a time, so entering 1.052 meant 1,052 taps.

  Numeric fields now render a real typed input that starts **empty**. The target
  is still shown above the field — it's genuinely useful mid-brew — but it is no
  longer the field's default value, so a required measurement is satisfied by
  something you entered rather than by an answer that was already sitting there.
  The ± steppers still work and adjust whatever you typed. Volume fields step by
  0.1 L. OG fields now resolve their target, so the Target line and the Δ chip
  appear for original gravity the way they already did elsewhere.

- **Editing a recipe or equipment profile no longer rewrites the targets of a
  batch you already brewed.** Batch snapshots were re-cloned from the live
  recipe, equipment profile and calculation on every remap — and a batch stays
  in progress for the weeks it ferments. Changing a profile's brewhouse
  efficiency in Settings silently moved the targets on brews that were already
  underway or finished, so a batch sheet could show numbers you never planned.

  A batch's snapshots now freeze together once it has its first log entry.
  Before that they keep re-syncing, so async hydration still fills them in;
  after it, the declaration is history. All three freeze as a unit — the
  computed targets hold OG/FG/volume, the equipment snapshot holds efficiency,
  and the recipe snapshot holds mash potential, so freezing only some would
  leave the rest as live rewrite dials.

## [0.2.0] — 2026-07-18

Commercial-grade hardening. Dexie schema **v12**, backup envelope **DumpV10**,
2,157 unit/integration tests, Playwright e2e, build-time hash CSP, CodeQL +
Dependabot + DCO in CI. Headline: multi-device sync is now reachable and safe
from the UI, automatic Tilt/iSpindel/RAPT sensor ingestion (self-hosted tier),
imperial units app-wide, per-batch COGS, Brewfather migration, and a full
legal/governance layer (TERMS, PRIVACY, SECURITY, trademark policy).

### Added
- **Automatic hydrometer/sensor reading ingestion** *(self-hosted sync tier)*.
  The sync daemon now accepts `POST /readings` — link a Tilt (via
  TiltBridge/Tilt Pi/the Tilt app's cloud-URL feature), an iSpindel, a RAPT
  Pill (via a small bridge/script), or any script speaking a documented
  generic JSON shape to a batch (**Settings → Sensor devices**, new
  `deviceLinks` table) and its readings log automatically — no typing. This
  is the architecturally honest reason a self-hosted tier exists: a static
  PWA cannot listen for an inbound HTTP push (nothing to bind a port to); an
  always-on daemon can. **Web Bluetooth reality check** (documented in full
  in `docs/sensors.md` + `src/lib/node/reading-ingest.ts`): a "read a Tilt
  directly in the browser" version of this was investigated and rejected —
  reading a Tilt's iBeacon manufacturer-data advertisement requires the Web
  Bluetooth *Scanning* API, which is experimental/flag-gated in Chrome and
  wholly unimplemented in Safari/WebKit, so it can't be a shipped feature.
  Device formats are auto-detected: iSpindel HTTP JSON (handles the
  SG-vs-°Plato gravity ambiguity by plausibility, with a warning — and
  REFUSES to guess at a value implausible in both units: a zero/negative/
  >35 °P gravity is a 400, not laundered into a plausible-looking ~1.000 SG;
  missing `temp_units` defaults to °C, the firmware default), the Brewfather
  custom-stream shape (covers TiltBridge's and iSpindel's own "Brewfather"
  HTTP targets in one adapter; parses the contract's `ph` field; a missing
  `temp_unit` defaults to °C — Brewfather's own documented contract default,
  with explicit C/F/K honored and any other unit an outright 400 naming it —
  TiltBridge always sends an explicit `"F"`, so the honest default costs no
  real sender anything), a Tilt "native" `Color`+`SG×1000` log shape (`Temp`
  always read as °F — the stock-firmware default; this shape has no unit
  field), and a generic `{ deviceKey, gravity, tempC, ph?, at? }` escape
  hatch (RAPT Pill routes through this — no bespoke RAPT adapter; its actual
  cloud API is pull-only OAuth2, not a webhook a hobbyist can point anywhere).
  Wire tolerance matches the hardware that actually exists: every adapter
  accepts numeric fields as JSON STRINGS (the real Tilt app / Tilt Pi
  cloud-URL senders emit `{"Temp":"61.0","SG":"1.027"}`), and `/readings`
  accepts `application/x-www-form-urlencoded` bodies (the Tilt app's
  cloud-URL convention) alongside JSON — declared via Content-Type or sniffed
  when a non-JSON body parses as a query string with a known sensor field.
  Final values on every shape must pass shared plausibility bounds (gravity
  0.9–1.2 SG, temp −10–110 °C, pH (0, 14]) — an implausible reading is a 400,
  never a silently poisoned chart. Every adapter is EXPERIMENTAL: validated
  against documented wire formats, not physical hardware. An unlinked device
  gets `202 { status: 'unlinked', deviceKey }` and **persists nothing**
  (deliberate — the app has no batch-less-reading view, so an orphan pool
  would just be invisible data);
  the same 202-and-persist-nothing treatment applies when a linked device's
  batch has since been deleted (`{ status: 'batch-missing' }`) — the daemon
  refuses a stale link as soon as the deletion has reached ITS canonical
  copy. Honestly: it can only refuse what it can see — a batch deleted on a
  device that hasn't synced yet leaves a propagation window in which the
  daemon still appends; those lag-window readings are cleaned up at merge
  time instead (readings of a batch that stayed tombstoned die with it —
  a membership check, not a timestamp one, so a lag-ingested reading whose
  `at` postdates the tombstone can't slip through as a permanent orphan).
  A linked device's reading is appended with a content-addressed id (same
  uuidv5-from-stable-fields technique as the Brewfather importer), so a
  device retrying an identical POST **that carries its own timestamp**
  upserts instead of duplicating — honestly, that's the generic
  `{ deviceKey, ..., at? }` shape only; none of the three device-native
  adapters (iSpindel, Tilt-native, Brewfather-stream) parse a payload
  timestamp, so their retries mint a new row and the per-device rate limit
  is the actual retry guard for those. Runs under the SAME write mutex and
  atomic-write path as `PUT /state` — but deliberately NOT generation
  rotation: `.bak` generations exist to survive destructive PUTs, and
  rotating on every additive append would let one sensor at the 60 s
  rate-limit floor flush the entire keep=10 recovery window in ~10 minutes —
  and its write is SURGICAL: only `tables.readings` is touched
  (append/upsert), every other table's rows (including any fields this app
  doesn't know about), `meta`, and the stored envelope's `version` are
  preserved byte-for-byte — a v9-stored file is never silently rewritten to
  v10 by an ingest, and a hand-added field on some other row is never
  stripped. Rate-limited per device (`SYNC_INGEST_MIN_INTERVAL_S`, default
  60s, `0` disables); a cheap pre-mutex check keeps a clearly-rate-limited
  request off disk, the authoritative re-check runs INSIDE the write mutex
  right before the persist (the peek alone is a TOCTOU hole — N concurrent
  same-device posts would all pass it before any records a hit), and the hit
  is only recorded once a reading actually persists (a batch-missing/
  unlinked/failed request never burns the device's slot). `/readings` also
  gets its own fixed 256 KB body cap (vs `/state`'s whole-brewery 64 MB) and
  an optional second token scope: INGEST-scoped tokens
  (`SYNC_INGEST_TOKEN_HASHES`) are valid ONLY on `POST /readings` —
  presented on `/state` they 401 indistinguishably on the wire from a bad
  token (the server-side audit line does distinguish) — so a sensor bridge
  that leaks its token (TiltBridge's unauthenticated LAN config page, an ESP
  flash dump) gives up "append one rate-limited reading", not the whole
  brewery. Linking is two-step by design: a link created in **Settings →
  Sensor devices** lives in the app's local database and reaches the daemon
  on the app's NEXT sync push (`Sync now`) — the docs state this in the
  setup flow and the unlinked-202 path. The Settings card normalizes
  hand-typed device keys toward the daemon-derived form (provider prefix
  lowercased, Tilt colors uppercased, a key with no `:` rejected inline;
  `ispindel:`/`rapt:`/`other:` identity case preserved — it's
  case-sensitive), sorts in-progress batches first in the batch selectors
  (complete/archived stay selectable, status-labeled), and its endpoint hint
  tracks live edits to the sync server URL. Daemon-ingested readings flow to
  devices on their next pull — and even `push-only` sync preserves them
  (grafted into the published state instead of clobbered; see the sync-modes
  entry below). The batch sheet's Fermentation Readings table shows a
  colored source badge (Tilt/iSpindel/RAPT/sensor/manual) per row.
  Full reference: [`docs/sensors.md`](./docs/sensors.md).
- **Brewfather migration importer.** The Import page can now migrate a whole
  Brewfather brewery from its JSON export — recipes, batches (with recipe
  snapshots, measured OG/FG/volumes, brew dates, and fermentation readings),
  and ingredient inventory (fermentables / hops / yeasts / miscs). Preview
  first: per-entity counts + a warnings list before anything is written.
  Idempotent: ids derive deterministically from Brewfather `_id`s (dedicated
  UUIDv5 namespace), so re-importing the same export duplicates nothing and
  never overwrites rows you've edited since. Ledger-safe: every imported
  inventory item is written atomically with its opening-balance transaction,
  so the doctor's ledger invariant holds from the first import. Parsing is
  version-tolerant and never guesses — ambiguous fields (dry-hop durations,
  non-USD costs, unmappable units) are skipped with a per-row warning.
- **Per-batch cost (COGS).** The data model always had both halves — inventory
  prices (`pricePerUnit_USD`) and exact per-batch consumption (batchId-linked
  ledger transactions) — and a new pure engine
  (`src/lib/brewing/report/batch-cost.ts`) finally joins them. The batch sheet
  gains a read-only **Batch Cost** section (line table, known total, cost per
  liter — per gallon in imperial via the display-units layer), computed live
  from the ledger. Honest by design: items with no price are listed but NEVER
  estimated — they're excluded from the total and surfaced as "n items
  unpriced"; `sync-reconcile` ledger entries are ignored (they're sync
  accounting corrections, not consumption); returns/positive adjustments on a
  batch reduce its cost; deleted inventory items still appear, named from the
  recipe snapshot when recoverable. Cost per liter uses the measured
  into-fermenter volume when present, else the recipe batch size. All money is
  explicit **USD** (the only currency the price field stores) — no locale
  guessing. Pure read-model: no storage schema change.
- **Printable brew-day sheet.** The recipe brew sheet's existing Print button
  now produces a clean one-pager: app chrome (header, sidebar, AI companion
  FAB) and the on-screen brew-history section drop out in print, tables
  tighten up, and a print-only **Brew-day actuals** block adds ruled blanks
  (mash pH, pre-boil gravity, OG, FG, notes) to pencil in at the kettle. Mash
  steps with strike/infusion values, water volumes, the hop schedule with
  times, and OG/FG/ABV/IBU/SRM targets were already on the sheet — and honor
  the units preference. All print rules live inside the single `@media print`
  block (guarded by a unit test) so nothing leaks into screen rendering.
- **Completed-batch record export (.xlsx) + readings CSV.** New batch-sheet
  actions: **Batch record (.xlsx)** builds a workbook (`Batch` — metadata,
  results vs targets, tasting; `Timeline` — log entries; `Readings`; plus
  `Cost` whenever the batch has costed ledger lines) via the same ReportColumn
  machinery as the inventory report, with volumes/temps in the user's display
  units; **Readings CSV** exports the fermentation readings (ISO timestamp,
  gravity, tempC, pH, note) through a small RFC-4180 serializer (quoted/escaped
  notes, CRLF, canonical °C with the unit named in the header).
- **App-wide imperial display units.** The Settings "imperial (gal / lb / °F)"
  preference now converts every major surface — recipe editor (batch size gal,
  fermentables lb, hops oz, mash temps °F), recipe brew sheet + cards, live
  calculation panel, scale-recipe modal, batch-sheet volumes, calculators
  (strike temp °F + qt/lb, pitch rate gal, carbonation temps °F), equipment
  profiles (vessel volumes gal, evaporation gal/hr, grain absorption qt/lb),
  brew-start water gate, and guided brew-day value displays. Storage stays
  canonical metric (L / kg / g / °C) — a display/parse layer only
  (`convert/display-units.ts`, `useDisplayUnits`, `UnitNumberInput`), so
  existing data, dumps, and BeerXML round-trips are untouched. An e2e spec
  locks the toggle against regression. Deliberately unconverted: inventory +
  misc amounts (freeform per-item units), water-salt grams + lactic mL
  (brewing convention), Brix, psi, yeast slurry mL.
- **In-app sync connection UI — multi-device sync is now end-to-end usable.** This
  closes the gap where the daemon + client sync library shipped fully tested but no
  UI could reach them (README used to say "the in-app connection UI is still on the
  roadmap" — it exists now). **Settings → Sync**: server URL (https required; http
  only for localhost, with the reason shown inline) + per-device token
  (password-type field), **Test connection** (`GET /health` → daemon version +
  dump-version compatibility vs the app's own `DUMP_VERSION`, with an explicit
  "server accepts up to vN, this app writes vM — update the server" mismatch
  message), and **Sync now** with progress + a human-readable outcome toast (typed
  failures — push-conflict after bounded retries, 401 auth, network, version
  mismatch — each get their own message; token material never appears in any toast,
  log, or stored outcome, with a defense-in-depth scrub on top). Both values live in
  the DEVICE-LOCAL `appMeta` store: they are never written into a backup dump and
  never enter the sync payload (frozen by `tests/unit/node/sync-secret-exclusion.test.ts`,
  which now also proves it against a real dump + a real pushed payload).
- Sync modes (`syncOnce({ mode })`): `two-way` (default — pull → merge →
  snapshot+restore → push, unchanged), `pull-only` (pull + merge + snapshot +
  restore, NEVER pushes — including no first-push seeding of an empty store;
  "phone follows"), and `push-only` ("desktop is canonical": publish local state
  as canonical with full If-Match handling incl. the empty-store bootstrap; a 412
  collision re-pulls etag + state as a PAIR before retrying, so a reading
  ingested mid-push is preserved on the retry; never merges or restores remote
  data into the local DB — with ONE carve-out: readings the sync daemon ingested
  straight into canonical (`POST /readings`) are grafted into the published
  state instead of destroyed, because a push-only device never pulls them down
  so they may exist nowhere else. A locally-deleted (tombstoned) reading stays
  dead — the graft never resurrects what the user deleted — and a grafted
  reading whose batch is absent from the outgoing dump is dropped, surfaced as
  `orphanReadingsDropped` on the sync result, rather than published as an
  instant orphan). The Settings card defaults to two-way; the one-way modes sit
  behind an Advanced disclosure with one-line explanations.
- Sync daemon: **opt-in CORS** via `SYNC_ALLOWED_ORIGINS` (comma-separated EXACT
  origins — wildcards refuse to start, deliberately; see docs/deploy/README.md).
  Needed only when the app is served from a different origin than the daemon (e.g.
  a hosted PWA + self-hosted daemon). When set: matching `Origin` is echoed (never
  `*`) with `Vary: Origin` and `Access-Control-Expose-Headers: ETag` (the client's
  optimistic-concurrency loop must read the ETag cross-origin); non-matching
  origins get no CORS headers; `OPTIONS` preflight answers a tokenless 204
  (`GET,PUT,OPTIONS`; `Authorization,Content-Type,If-Match`; 24 h max-age) and
  never touches brewery data; auth on `/state` is not relaxed in any way. Unset
  (default): zero CORS headers — byte-identical behavior to before, which is what
  the same-origin Caddy reference deploy wants.
- Diagnostics → Multi-device sync is now live state instead of a static
  placeholder: configured server, reachability (`GET /health`), dump-version
  compatibility, an auth check (a HEAD-less probe — `GET /state` with the response
  body cancelled after the status, so a status row never downloads the whole
  canonical state), and the last sync attempt's timestamp + outcome (recorded in
  `appMeta` on every attempt, success or failure).
- Deletion tombstones for the sync merge (`rowTombstones`, Dexie schema v11,
  `DumpV9`): every repo delete path (`db/repos/*.ts`) now writes a `{ id, table,
  deletedAt }` tombstone in the SAME Dexie transaction as the delete — a
  stock-transaction cascade delete (e.g. deleting an inventory item) tombstones
  the cascaded ledger rows too, so they can't resurrect the item they belonged
  to. `mergeState`/`mergeLedger` (`sync/merge.ts`) take an optional per-table
  tombstone map and suppress any row at-or-before its tombstone's `deletedAt`;
  a row edited/created STRICTLY AFTER `deletedAt` beats the tombstone and
  survives (edit-after-delete, LWW-symmetric with every other timestamp
  comparison in the merge — same wall-clock caveat). `mergeTombstones` unions
  both sides' tombstone sets (keyed by table+id, LWW by `deletedAt`);
  `mergeDumpTables` drops a tombstone once its row has legitimately survived
  (superseded) and garbage-collects tombstones older than 180 days that no
  longer match a row in either input dump (bounded growth, never GC's one
  still needed to suppress a device that hasn't synced the deletion yet). This
  closes the two-way-sync gate documented in `sync-client.ts`'s file header —
  the merge no longer resurrects a row deleted on one device from another
  device's stale, pre-delete copy; the in-app connection UI shipped in this
  same release (see above). A still-live inventory item whose ENTIRE
  ledger history was cascade-tombstoned away by another device's delete (it
  survived via edit-after-delete) reconciles instead of wedging: `amount ===
  Σdeltas` is restarted from a reconciled "opening" that preserves the item's
  own (surviving) amount, so the daemon's ledger-invariant check never
  400s forever on it (known limitation: a device-scoped cascade only
  tombstones the ledger rows THAT device could see — a row created on a
  third device that never synced with the deleter can survive as an
  untombstoned orphan and rejoin a resurrected item's sum through the normal
  reprojection path, same as any other surviving ledger row). A full backup
  IMPORT (`backupService.restore(dump, { bumpTimestamps: true })` — the
  in-app "Import backup" flow) both clears the LOCAL tombstone for any row id
  it (re)creates AND bumps each restored row's own last-write timestamp to
  the moment of the restore, so it beats a tombstone still held by the sync
  CANONICAL too — a restore now wins fleet-wide on the next sync, not just
  locally until that sync silently re-deletes it again.
  `equipmentProfiles`/`ingredients`/`brewTimers`/`waterProfiles` carry no
  last-write timestamp field and can't win this way; the internal sync-merge
  restore (routine syncing) never bumps timestamps — only an explicit import
  does. New doctor check `C8` (warn, read-only, no auto-fix): flags a live
  row that coexists with a tombstone that should have suppressed it (a merge
  bug or a hand-edited import) and reports the total tombstone count.
- `TERMS.md` (plain-language terms incl. safety notes for pressure calculators),
  `PRIVACY.md` (the app doesn't phone home; BYO-AI egress disclosed), `NOTICE`
  (BJCP 2021 attribution + model citations), `SECURITY.md` (private reporting +
  threat model), `CODE_OF_CONDUCT.md`, issue forms, and a PR template.
- In-app safety note on the carbonation/spunding/line-balance calculators.
- Contributor DCO sign-off policy and trademark note in `CONTRIBUTING.md`.
- Declared Node support: `engines` field + `.nvmrc` (Node 22/24).
- Sync daemon: unauthenticated `GET /health` (`{ ok, daemonVersion, supportedDumpVersions }`)
  for uptime monitoring — never touches or leaks brewery data; every other route keeps
  mandatory Bearer auth.
- Sync daemon: rotated server-side generations. Before each `PUT /state` overwrite, the
  prior canonical file is snapshotted to `<file>.<ISO-timestamp>.bak` and pruned to
  `SYNC_KEEP_GENERATIONS` (default 10, `0` disables), independent of the atomic
  temp+rename write itself. Restore-from-generation procedure documented in
  `docs/deploy/README.md`.
- Sync daemon: a rejected (401) request now logs one stderr line — timestamp, the
  SOCKET peer address (`X-Forwarded-For` is client-controlled, so it is included
  only as a JSON-quoted, explicitly-labeled `untrusted-xff=` extra, never as the
  primary `remote=` field), path, the route's required token scope, and a
  material-free classification of what was presented (absent / invalid / a valid
  ingest-scoped token on a full-scope route) — never any part of the Authorization
  header or token.
- Sync protocol: optimistic concurrency (ETag / If-Match) on `/state`, closing a
  lost-update race — two devices pulling the same state and pushing concurrently could
  previously have the second push silently overwrite the first, with the first
  device's changes gone from canonical until it happened to sync again. `GET /state`
  now returns a strong `ETag` (sha256 hex of the exact stored bytes; a well-known
  empty-sentinel on 204-when-empty). `PUT /state` now REQUIRES `If-Match`: a missing
  precondition is `428 Precondition Required` and a stale one is
  `412 Precondition Failed` (not `409`) with the current etag on the response, both
  checked atomically with the write itself so two concurrent PUTs from the same base
  state always resolve to exactly one winner. There are zero deployed daemons for this
  protocol version, so this is a hard requirement with no legacy fallback — documented
  in `src/lib/node/sync-server.ts`'s file header and `docs/deploy/README.md`.
  `SyncTransport.pull()`/`push()` (both `InMemorySyncTransport` and
  `HttpSyncTransport`) carry the etag through; `syncOnce` retries a `412` by
  re-pulling, re-merging (the full merge machinery, including `sync-reconcile`, runs
  again), and re-pushing with the fresh etag, bounded to 3 total attempts before
  throwing a typed `SyncPushConflictError`.
- MCP server: `MCP_READ_ONLY=1` (or `true`) boots the server with the 4 write tools
  (`scale_recipe`, `create_recipe`, `log_reading`, `adjust_inventory`) unregistered
  entirely — absent from `tools/list`, not merely rejected at call time. Read tools are
  unaffected; default behavior (writes registered) is unchanged.
- `scripts/build-daemon.mjs` (`npm run build:daemon`) — bundles the sync daemon and MCP
  server into single-file ESM artifacts (`dist/sync-server.mjs`, `dist/mcp-server.mjs`,
  esbuild, node22 target, all dependencies including `@modelcontextprotocol/sdk`
  bundled). Production deploys now run `node dist/sync-server.mjs` directly — no `tsx`,
  no live-checkout `node_modules` on the serving path.
- Behavioral unit coverage for `public/sw.js`, the offline engine: install
  (versioned precache populated, `skipWaiting`), activate (stale cache versions
  deleted, clients claimed), and every fetch strategy (cache-first
  `/_next/static/`, navigation fallback chain to `/` then the offline 503,
  non-GET/cross-origin pass-through) — each asserted at the origin root AND
  under a subpath deploy, via a shared `node:vm` sandbox harness
  (`tests/unit/ui/sw-harness.ts`) that injects the precache exactly like the
  build does.
- Offline e2e smoke (`e2e/offline.spec.ts`): registers the real service worker
  against the production build, waits for the precache, cuts the network, and
  proves the app shell reloads and navigates to `/calculators/` from cache —
  including the synthesized 503 for uncached requests.
- Golden-value tests pinning the safety-critical pressure calculators
  (force-carb, spunding incl. the MAWP cap, line balance, residual CO2) to
  published chart/table reference values with source citations, so a silent
  regression in pressure math fails loudly instead of shipping.

### Changed
- Backup envelope bumped to `DumpV10` (`DUMP_VERSION` 9→10; Dexie schema
  v11→v12), additive only — a v12 Dexie DB and v1..v9 dumps migrate forward
  losslessly (older dumps import with an empty `deviceLinks` set). New
  synced table `deviceLinks` (sensor-device→batch assignments, see Added
  above) merges + tombstones-on-delete exactly like every other state table.
  **Self-hosters: upgrade the sync daemon before or together with the
  app** — older daemons reject a v10 envelope; `GET /health`'s
  `supportedDumpVersions` now advertises `[1..10]`.
- Backup envelope bumped to `DumpV9` (`DUMP_VERSION` 8→9; Dexie schema v10→v11),
  additive only — a v10 Dexie DB and v1..v8 dumps migrate forward losslessly
  (older dumps import with an empty tombstone set). Self-hosters: upgrade the
  sync daemon before or together with the app — `GET /health`'s
  `supportedDumpVersions` now advertises `[1..9]`.
- README states the real status of multi-device sync — now "end-to-end usable"
  with the in-app connection UI shipped (see Added above). The deploy runbook's
  STATUS callout and bring-up step 6 describe the Settings → Sync flow (the
  `curl` smoke-tests remain as an optional pre-check), and a new "Cross-origin
  apps (`SYNC_ALLOWED_ORIGINS`)" section + `sync.env.example` entry document the
  opt-in CORS story, including why the same-origin Caddy deploy needs none.
- `docs/deploy/`: `beer-lab-sync.service` now runs the pre-built `dist/sync-server.mjs`
  bundle instead of `npx tsx`; the `Caddyfile` adds baseline security headers
  (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, a `frame-ancestors`
  `Content-Security-Policy` — the one directive the app's build-time meta CSP can't
  express — and a minimal `Permissions-Policy`) and proxies `/health` alongside
  `/state`; `README.md` documents the exact token-hash algorithm, rotation procedure,
  `SYNC_KEEP_GENERATIONS`/restore-from-generation, and `/health` for uptime monitoring.

### Fixed
- Fresh-install pantry seed items were written with `inventoryItems.put`
  alone — no matching opening `stockTransaction` — so the doctor's C1 ledger
  check (`amount === Σdeltas`) flagged every seeded pantry item on a
  brand-new install (found during E4 QA on the sensor-ingestion work).
  `seedDefaults` now writes each pantry item through the same atomic
  item+opening-txn path (`stockTransactionsRepo.saveItemWithTxn`) the v7
  ledger-migration backfill and the Brewfather importer use, so a fresh
  install is doctor-clean from the very first launch. Existing installs are
  untouched (idempotent re-seed skips rows that already exist) — the
  doctor's existing C1 auto-fix already repairs those.
- `docs/mcp.md` referenced a stale dump-envelope version (v6); the current
  envelope is v8.
- `docs/deploy/sync.env.example`'s token-hash one-liner copied `shasum`'s raw output
  (including its trailing filename marker), which fails the daemon's hash-format check
  and is silently dropped from `SYNC_TOKEN_HASHES`; it now pipes through `cut` to match
  exactly what the daemon computes.
- Sync client: two devices concurrently deducting the same inventory item (each
  locally consistent alone) could union to a negative ledger sum on merge. The
  merge silently clamped the displayed `amount` to 0 without touching the
  ledger, so `amount !== Σdeltas` — every subsequent push then failed the sync
  daemon's ledger-invariant check (400) **forever**, with no way to un-wedge.
  Worse, the merged (already-broken) dump was restored into the local DB
  *before* the push, and the data doctor's auto-fix explicitly refuses to
  repair a negative ledger sum — so there was no recovery path. `syncOnce` now
  (1) reconciles instead of clamping: it appends a deterministic
  `sync-reconcile` compensating transaction that brings `Σdeltas` back to the
  non-negative floor, so `amount === Σdeltas` holds exactly, and (2) snapshots
  the local state (reusing the existing backup rotation) immediately before
  any merge restore, so a bad merge is always recoverable. The reconciliation
  id is derived only from the item id and the sorted ids of the transactions
  it reconciles — never wall-clock or device input — so two devices that
  independently reconcile the same conflict produce byte-identical
  transactions that converge to one on the next merge, instead of drifting
  apart or double-compensating.

## [0.1.0] — 2026-07-13

Initial public release. Dexie schema **v10**, backup envelope **DumpV8**,
1,626 unit/integration tests, Playwright e2e, build-time hash CSP.

- Recipes with live OG/FG/ABV/IBU/SRM math, BJCP style overlays, BeerXML import.
- Guided brew day (mash → boil → fermentation → packaging) with configurable
  equipment.
- Fermentation logging with interactive charts.
- Inventory with an append-only stock ledger and brew-day auto-deduction.
- Yeast Bank: harvest → repitch lineage tracking with viability estimates.
- Water chemistry with ion targets and comparison.
- Optional BYO-key AI companion (read tools + human-approved proposals).
- MCP stdio server and self-hosted sync daemon (client UI pending).
