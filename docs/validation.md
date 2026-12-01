# 0.1.0 validation and release checklist

## 0.2.0 update (2026-12-01)

- Defaults now match the supplied screenshot: per-window-minute1/5/10/15/20/25, five-minute totals5/25/50/75/100/125.
- 37 unit tests passed, including exact extra25 charging, post-expiry rearm, one-time migration, immediate promotion audio, active voice-volume updates and full-viewport glass panel coverage.
- 9 Windows desktop E2E tests passed. In addition to the previous cases: real HTML audio voices remain simultaneously playing under rapid native-key promotions; a preview does not consume an earned finisher; all display overlays are nonfocusable and match their own display dimensions; disable/pause stops them; midpoint scene visibility, reduced-motion rendering and automatic timeout are checked.
- Storm scene is locally implemented CSS/SVG, not extracted game footage. The5.5-second music excerpt is a community recording with source/duration metadata, not a human-audited game-original asset.
- Final Windows0.2.0 installer built successfully. All9 desktop tests passed against its packaged executable, including the full-screen crack/48-piece shatter finale, real storm WAV playback and denied control IPC from overlay windows.
- Mac hardware/Spaces, interactive installation/uninstallation, signing and a real two-hour soak remain unverified, as below.

## Original 0.1.0 baseline

Verified on Windows, 2026-12-01:

- 29 unit tests: score thresholds, exact window expiry, independent key holds, paired Darwin modifier event sequences, simulated two-hour input, settings recovery and theme path validation.
- 7 Electron E2E tests passed against both development output and the final packaged executable. Tests use isolated temporary user-data folders and remove them afterward.
- The actual native F24 event was received through the utility-process listener, promoted the rank, finished its animation, and reset on pause.
- Seven packaged MP3 candidates decode successfully in Chromium. This verifies playback compatibility, not original game provenance or voice identity.
- Config persists across restart; opacity is applied, click-through resets; invalid threshold edits cannot be saved; moving the HUD preserves unsaved edits; a pause overlapping save cannot revert running state.
- Production TypeScript, lint, build and NSIS packaging checks passed. Source-map traces and transient screenshots are under ignored test-results/; stable previews are in docs/screenshots/.
- ASAR audit confirmed app entrypoints and native unpacking and excluded downloaded research pages, screenshots, the Python environment and extraction tools.

Not verified here:

- macOS permissions, full-screen Spaces, Intel / Apple Silicon runtime and DMG packaging. CI has native jobs for both architectures; it has not been dispatched from this local folder.
- Two physical modifier keys held on a Mac. An adapter correction for libuiohook flags-changed events is covered by event-sequence tests, not hardware evidence.
- A real two-hour desktop soak. The two-hour simulation proves window behavior, not system memory stability over real elapsed time.
- Interactive install/uninstall, signed Windows reputation or Apple signing/notarization. The user’s installed programs were not changed.
- Human audition of the community voice clips. Audio therefore defaults off and requires explicit source-status acknowledgement.

Release steps on each target machine:

1. Run npm ci, typecheck, lint and tests on the target architecture.
2. Run desktop E2E without WMC_SKIP_NATIVE_TEST after macOS permissions are granted. CI may skip only the native test on unprivileged runners.
3. Build the target installer, install it, grant permissions, then repeat the input test from a text editor, browser, terminal and Word where available.
4. Test repeated taps, held keys, each pair of modifiers, screen lock, sleep, display removal, opacity, tray recovery and click-through.
5. Run the app for at least two actual hours, recording memory at the beginning and end and checking that old key records disappear.
6. Audit or replace third-party assets before public distribution; configure signing and notarization only when credentials are supplied.

## Reproducing the packaged Windows checks

```powershell
$env:WMC_EXECUTABLE_PATH = Join-Path (Get-Location) 'dist\win-unpacked\Writer May Cry.exe'
npx playwright test
```

Remove the environment variable before returning to development-output testing. This variable only selects the test runner executable; it does not enable input simulation in the application.
