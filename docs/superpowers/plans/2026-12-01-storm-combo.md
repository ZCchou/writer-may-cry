# Storm Combo Implementation Plan

**Goal:** Use the screenshot's default C–SSS thresholds 1/5/10/15/20/25; remove all promotion audio cooldown/interruption; add an optional screen-wide storm finisher.
**Architecture:** Keep the existing Electron listener/main/renderer separation. Track 25 independent presses after entering SSS in a pure state machine. Main broadcasts a unique storm event to transparent, non-focusable, click-through overlays, one per display; only the primary overlay plays the community music excerpt.
**Tech stack:** Existing Electron + React + TypeScript + Vitest + Playwright; CSS/SVG native visual effects, no generated bitmap or key injection.
**Spec:** User screenshot and confirmed trigger rule in chat, 2026-12-01.

## Decisions
- Five-minute window remains default; screenshot thresholds yield 5/25/50/75/100/125 actual presses.
- Preserve custom settings. Upgrade an unchanged legacy default threshold array to the new defaults; keep all other settings. Fill missing new settings via schema defaults.
- All observed promotions may play immediately, with independent audio voices; no cooldown, no stop-on-next-promotion. Pausing/muting/quitting still stops active audio.
- Storm enabled by default with a visible independent switch, and a preview button. At SSS, 25 additional independent presses trigger exactly once until rank drops below SSS. Pauses/reset/rule changes clear charge. Disabling the option closes overlays, stops its music, clears its charge; enabling starts a new charge.
- Storm music obeys the existing master audio enable/acknowledgement and volume. Animation works when muted. Disabling storm does not change rank announcements.
- Use a roughly five-second scene: violet-blue crossing cuts, a briefly darkened desktop, then expanding slash shards. No keyboard interception, no focus stealing, mouse pass-through, no solid full-screen flashes. Reduced-motion mode shows gentle static slash lines with fade.
- Full monitor bounds, including negative coordinates and mixed DPI, not just work areas. Keep only a bounded set of hidden overlays and close on display topology changes; no fullscreen/kiosk mode or exclusive capture.
- User follow-up: end with full-screen glass fracture. A shared SVG mesh tiles the rectangle with48 panels, cracks spread after3.45s and panels move outward from3.7s; no screen capture. Reduced-motion mode uses static cracks without moving fragments.
- Community storm clip has source/duration metadata and a local audition; missing music never blocks animation. No claim of original provenance verification.

## Tasks
- [x] Write failing tests for defaults/migration, rapid announcements and post-SSS charging; implement core and settings.
- [x] Implement tracked polyphonic audio, storm asset loading, multi-display overlay controller and renderer.
- [x] Add toggle/progress/preview to settings and update documentation.
- [x] Run unit, types, lint and real Electron E2E: disable/preview, click-through/focus, extra25 once, rearm/reset, media and overlapping voices. Build version0.2.0 Windows installer and test the actual packaged executable.

Final evidence:37 unit tests, typecheck and lint passed.9 Windows desktop E2E passed against the final packaged executable, including the glass-shatter finale, real global F24 input, overlapping audio and actual5.5s storm WAV playback. NSIS0.2.0 built successfully; unsigned. No Mac hardware or interactive install/uninstall claim.

## Limits
Windows runtime can be verified here. macOS overlay permissions/Spaces and mixed-DPI physical multi-monitor behavior still require target hardware. No Git repository exists, so retain local source and installer without fabricating commits.
