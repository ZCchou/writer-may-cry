# Energy ranks and supplied storm video — 0.3.1

User requests: reconstruct the seven metallic rank icons and complete evaluation words from supplied screenshots with AI; gray interiors at rest, a charge on each independent key with window-synchronized decay; D/C white-blue, B/A blue, S/SS/SSS gold; increasing ring counts and a shaking glow on each key; replace the slash scene with the supplied MP4 while preserving the glass-shatter finale. The user explicitly chose the scoring window as the energy-decay duration and requested sequential generation by a subagent.

## Implementation choices

- Each accepted key fills visual energy to 1. It then decays linearly across the configured scoring window from the latest key; the existing rolling count/rank calculation is unchanged. The engine calculates energy from its existing monotonic timestamps, keeping all windows synchronized. Pause/reset/reconfiguration clear it.
- Four base letters were generated before the delegation request. A single asset subagent generates S, SS, SSS and all seven independent evaluation labels, one image at a time. Grayscale letters use an SVG luminance mask and a colored fill; the original metal shading remains underneath. Preserve generation prompts and source attribution; do not describe reconstructed images as original extracted textures.
- Ring count is READY 1, D 2, C 3, B 4, A 5, S 6, SS 7, SSS 8. A short, bounded impulse deforms the rings and shakes a separate blurred halo; rapid input adds energy without extra DOM nodes or concurrent frame loops. Idle window expiry never triggers an impulse.
- The user-supplied file is 5 seconds, 852x480 H.264 at 30 fps, with no audio. Preserve its bytes as `storm-user.mp4`; decode at native resolution and remove black into real canvas alpha at playback. Keep the existing 5.5-second event, optional separate music and 48-piece SVG fracture finale. Existing per-display click-through, nonfocusable windows and primary-display-only audio remain in use.
- App and OS reduced-motion settings keep static energy/rings and static slash/cracks, without mounting or decoding the MP4. Rendering continues to follow safe theme filename mapping; anonymous local media CORS enables alpha processing.

## Verification and delivery

- [x] Energy test observed failing before implementation, then passing: empty/full/half-window/refill/exact expiry/reset and a changed window duration.
- [x] Native-key test observed failing for missing rings, then passing for rank-dependent paths, same-rank retrigger, pause/reset and app reduced motion.
- [x] Video canvas test caught a tainted canvas. Added explicit anonymous CORS for the existing whitelisted asset scheme; transparent and visible pixels verified together.
- [x] Reviewer found no Critical/Important issues. Its OS reduced-motion decoding finding was reproduced, fixed and verified by changing the live emulated media preference and asserting video unmount within one second.
- [x] 51 unit tests, typecheck and lint passed. Gray/half/full C renders inspected; generated PNG transparency checked. Word widths adapted to retain complete labels.
- [x] Verify all fourteen generated PNGs load and inspect complete text; finish prompt/source record. Native image decoding confirmed transparent and visible pixels in every PNG.
- [x] Run the final complete source desktop suite: 10 passed, 1 packaged-only skip. Installed package checks run in the release pipeline on each native platform.
- [x] Commit/push source, tag v0.3.1, follow all three platform release jobs to completion, verify public assets and the packaged 0.3.0 updater discovering 0.3.1.

During the first desktop suite run, the existing exact-count SSS test observed 36 keys instead of the 30 sent on this shared global-keyboard desktop. Two isolated repeats passed without application changes. Native CI tests remain permission-gated as before; the final complete desktop run subsequently passed without application changes for that failure.

## Published verification

Release: https://github.com/ZCchou/writer-may-cry/releases/tag/v0.3.1

Successful release run: https://github.com/ZCchou/writer-may-cry/actions/runs/46601462998

- Windows x64, Mac arm64, Mac Intel x64 build/test/packaged-test jobs and publication all succeeded. Native global keyboard tests remain skipped on CI runners without monitoring permission; the final local source suite passed all 10 applicable tests, including both native keyboard tests, with the packaged-only updater test skipped locally.
- Public latest-release API verified `v0.3.1`, `draft=false`, `prerelease=false`, three installers, blockmaps and `latest.yml`. Installer sizes: Windows 120577163 bytes; Mac arm64 132792032 bytes; Mac Intel 139946961 bytes. The publish job verified Windows metadata version, file size and SHA512 before upload.
- The real packaged local Windows 0.3.0 application used its unchanged GitHub provider to discover 0.3.1: `mode=automatic`, `status=available`, `availableVersion=0.3.1`. No download or installation was triggered by this discovery check. Electron's live manual-discovery request returned HTTP200 and both 0.3.1 Mac DMGs.
- All fourteen PNGs decoded and contain both fully transparent and visible pixels. Full labels visually inspected; prompt records saved in `docs/rank-base-asset-prompts.md` and `docs/rank-asset-prompts.md`. Final C and real-key SSS screenshots are in `docs/screenshots`.
- No new platform signing claim: Windows remains unsigned; Mac remains ad-hoc signed without notarization, using manual download-page updates. Physical Mac keyboard permissions were not tested on hardware here.
