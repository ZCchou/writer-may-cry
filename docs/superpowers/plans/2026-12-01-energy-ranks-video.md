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
- [ ] Commit/push source, tag v0.3.1, follow all three platform release jobs to completion, verify public assets and the installed 0.3.0 updater discovering 0.3.1.

During the first desktop suite run, the existing exact-count SSS test observed 36 keys instead of the 30 sent on this shared global-keyboard desktop. Two isolated repeats passed without application changes. Native CI tests remain permission-gated as before; a final desktop run is still required.
