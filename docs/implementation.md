# Writer May Cry — implementation ledger

Plan: approved six-stage implementation plan in this chat, 2026-12-01.

## Binding requirements
- Electron, React, TypeScript; native global keyboard listener isolated in a utility process.
- Count all independent keys including modifiers and shortcuts; no automatic repeats or mouse events.
- Fixed five-minute rolling window by default, configurable 1–60 minutes. No additional idle decay.
- C/ B/ A/ S/ SS/ SSS thresholds: 40/80/120/180/240/300 per window minute.
- Transparent floating HUD, tray recovery, settings, local-only persistence and optional startup.
- Existing assets are research material; missing assets use text. Audio remains explicitly unverified until human audition.
- Windows 11 x64 and macOS 14+ x64/arm64 builds. Real macOS permission and desktop checks require a Mac.

## Execution decisions
- Ruling: no Git repository exists, so implement in the provided folder, retaining the user's assets; no worktree or fabricated commits.
- Ruling: start from Electron 39 stable-compatible dependencies and lock exact resolved versions; upgrade only after compatibility verification.
- Ruling: no audio will be labelled verified by code. A local audition page and per-rank preview allow the user to confirm community recordings; audio defaults off until acknowledged.
- Pre-flight: listener emits monotonic timestamps, main owns score state, renderer receives snapshots only; shared settings schema is used at every boundary.

## Tasks
- [x] 1. Scaffold, isolated native listener and permission guidance
- [x] 2. Score engine and lifecycle tests
- [x] 3. Floating HUD and tray
- [x] 4. Settings and persistence
- [x] 5. Assets, sound audition and animation
- [x] 6. Windows packaging, E2E, documentation and fresh final review
- [ ] External validation: Mac hardware/DMG signing, real two-hour soak, installation/uninstallation interaction

## Evidence
Initial state: only asset research files and Python extraction tool; no app code or tests.

Initial RED: unit tests failed on absent implementation modules; desktop build failed on absent listener entrypoint.
Core GREEN: 22 original unit tests passed. Added regression/asset tests now total 29.
Windows desktop GREEN: 7 E2E tests passed (onboarding and persistence, invalid thresholds and tray lifetime, native F24 and animation reset, all seven MP3 candidates decoding in Chromium, opacity/click-through restart recovery, dirty draft preservation, pause/save concurrency).
Development-server GREEN: onboarding/settings test passed against actual electron-vite dev server.
Native binary packaging: source rebuild failed in the restricted environment; dependency ships N-API prebuilds for win32-x64, darwin-x64 and darwin-arm64. Ruling: retain tested prebuilds and disable redundant node-gyp rebuild, avoiding path-with-spaces/toolchain failures; untested architectures still require real package tests.
Fresh reviewer: final_review (read-only). No Critical findings. Important findings reproduced and fixed in one pass:
- Draft loss on HUD movement: E2E RED (55 reverted to40) → merge dirty fields with live settings → GREEN.
- Pause/save race: E2E RED (session paused but settings.running=true) → apply changes synchronously and serialize snapshots → GREEN.
- Audio cooldown suppressed visual promotions: RED unit test → emit all promotions, throttle audible flag only → GREEN.
- Darwin paired modifier release mislabelled as down: RED event-sequence test → treat modifier flags-changed down notifications as transitions → GREEN. Mac hardware validation remains open.
- Minor CI artifact omission: archive macOS .app with ditto, upload zip alongside Windows unpacked directory. No deferred code-review minors.
Additional regression: first-key target READY was 200 instead of1, fixed RED→GREEN. Rank animation cleanup used unstable snapshot object dependencies; reproduced desktop failure then fixed using primitive event dependencies.

Review conditions not claimed complete: real Mac permissions and installer behavior, real two-hour soak, original voice provenance. Ruling: keep these as explicit release-checklist items; do not substitute Windows tests or simulated time for hardware evidence.

## Final verification
- TypeScript: npm run typecheck → PASS.
- ESLint: npm run lint → PASS, zero warnings.
- Vitest: npm test → 29/29 PASS, including two hours of simulated rolling-window input.
- Development renderer: onboarding/settings persistence E2E → PASS against localhost dev server.
- Production build: npm run build → PASS. Upstream Zod PURE-comment annotation warnings only; Rollup removes these comments.
- Windows unpacked app and NSIS: electron-builder --win nsis --x64 --config.electronDist=node_modules/electron/dist → PASS. Local electronDist reuses the installed Electron binary because sandbox networking/cache access differs from the external build environment.
- Packaged executable: WMC_EXECUTABLE_PATH=dist/win-unpacked/Writer May Cry.exe npx playwright test → 7/7 PASS, including native listener, media, IPC, window state, config races and restart recovery.
- Package audit: 909 ASAR entries; listener entry present, native win32-x64 binary unpacked, reference research/Python tool files excluded.
- No installation or uninstallation was performed on the user's system.
- No signing credentials were present. Installer remains explicitly unsigned.

## 0.2.0 — requested storm finisher

User selected: SSS then25 additional independent keys, once per SSS run, rearm after dropping belowSSS. Default screenshot thresholds1/5/10/15/20/25. Independent storm switch defaults on; master sound and volume are respected. Community5.5s music excerpt is included with source metadata, not claimed verified by audition. Runtime animation uses CSS/SVG without desktop capture, exclusive fullscreen, focus stealing or input interception.

TDD evidence: rapid-promotion test failed with audible=false before cooldown removal; storm/audio modules initially absent; all tests passed after implementation. Fresh reviewer review_storm identified pre-key expiry rearm, preview priority, repeated migration and active volume issues. Regression tests reproduced all four; fixed in one pass. Session now exposes before/after scoring on each press; earned scenes preempt previews; only legacy files lacking effects migrate the old default array; volume changes apply to all active voices.

Animation timing regression: a moving CSS delay advanced twice under live snapshots; fixed initial event offset. Desktop midpoint visibility, scene timeout and reduced-motion checks cover it. Multi-monitor E2E verifies each overlay against its own display, including different display sizes.

User follow-up: add screen-shattering finale. Implemented rectangle-wide SVG crack mesh and48 outward-flying glass pieces. Geometry test proves positive polygon areas covering10000 normalized square units (the full viewport), and E2E checks visible fragments near4.15s. No desktop capture or permissions added. One native E2E run was contaminated by real external typing during user steering; rerun after the scene change rather than changing the listener to ignore user input.
