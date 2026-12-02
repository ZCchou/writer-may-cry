# Spoken storm introduction — 0.3.3

User requested Vergil's “You shall die” before the existing storm music, with the storm enabled by default. Keep the free, unsigned/ad-hoc distribution approach already selected by the user.

- Community-labelled DMC5 spoken clip decoded to 48kHz stereo 16-bit PCM (2.159458s), padded to 2.2s and followed by the full unchanged 5.5s music. One 7.7s WAV guarantees order without overlapping the two clips. Sources and regeneration script are retained.
- Shared timing constants drive the overlay lifetime, deferred video start, CSS and fracture delays and preview duration text. Video cancellation clears the pending start timer; music remains primary-display-only and follows the master sound/acknowledgement/volume controls.
- The existing default `stormEnabled=true` is verified for new/missing settings. Explicit user opt-out is preserved rather than forcibly rewritten.
- An integration failure exposed Chromium sometimes reporting Infinity for stream-only WAV responses. The whitelisted local media handler now supplies MIME, explicit Content-Length, Accept-Ranges, valid 206/416 responses, HEAD metadata and the existing anonymous CORS headers. Range unit cases cover closed/open/suffix/invalid requests. Static theme assets are small and loaded from their existing trusted map.
- Source checks: 66 unit tests passed; typecheck/lint passed; full desktop run 12 passed, 1 packaged-only skip. Tests cover exact PCM ordering/full music retention, finite runtime audio duration, delayed video, fracture, cancellation during the intro, stop on disable/pause and default settings. Reviewed for timing, cleanup, ranges and multi-display behavior; no Important/Critical findings.
- [x] Local Windows package and targeted packaged checks: 3 passed (complete scene, cancellation during intro, verified inert updater download). Icon/license and Windows feed SHA512/size/version verified.
- [x] Commit/push/tag v0.3.3; follow all platform release jobs; verify public assets and the actual update provider.

Existing limitation: audio device startup is asynchronous while visual timing uses the shared event clock; not sample-accurate cross-device synchronization. No new claim of official game-extraction provenance or platform signing.

## Release validation record

The initial Intel Mac job hit the default five-second unit-test budget while Vitest deeply compared a 1MB PCM buffer (about nine seconds on that runner). Main commit `56ece5c` replaces this with exact native Buffer equality and supplies a 15-second unit-test budget to the release workflow for the unchanged tagged test source. Local unit checks still verify every original music byte; all 66 pass. Application tag `v0.3.3` remains at `afe791d`, unchanged. Corrected release run: https://github.com/ZCchou/writer-may-cry/actions/runs/46889479131 .

The corrected run completed successfully for Windows x64, Mac arm64, Mac Intel x64 and publication. Public latest release is v0.3.3 (`draft=false`, `prerelease=false`) at https://github.com/ZCchou/writer-may-cry/releases/tag/v0.3.3 . The seven expected assets are present: three installers, three blockmaps and latest.yml. Installer sizes: Windows 122224922 bytes, Mac arm64 136533479 bytes, Mac Intel 143722230 bytes.

The actual packaged Windows 0.3.3 app checked the real GitHub update provider and returned automatic/current. The manual release-discovery request returned HTTP200, v0.3.3 and both Mac DMGs. No update installation was performed. Local Windows installer: dist/Writer-May-Cry-0.3.3-win-x64.exe (122224860 bytes; independently built and feed-verified locally).
