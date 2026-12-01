# WMC icon, clear text, rising smoke and speed presets — 0.3.2

User requested an application icon reading WMC in the metallic rank style (desktop/taskbar/installer only); clearer, uncompressed complete evaluation words; progressive irregular overlapping smoke instead of direct flat filling; rounder background rings; defaults matching the screenshot 10/20/30/40/50/60 and fast/medium/slow presets spaced by 10/20/30.

## Delivered behavior

- WMC artwork generated serially by the asset subagent with built-in image_gen. Source and exact prompts are retained in `assets/branding/wmc-source.png` and `docs/wmc-icon-prompt.md`. `icon.png` is a byte-preserving copy; ICO/ICNS are format conversions with electron-builder's bundled icon tool. Windows PE resource editing is enabled so the icon is embedded without requiring a signing certificate. Runtime windows and Mac Dock use the packaged branding PNG.
- Evaluation labels render as local scalable UnifrakturCook Bold text, retaining complete words and natural proportions. Existing AI word images remain as source material. The Google Fonts source and SIL OFL notices are included, with the license copied into every installed package.
- Energy height eases toward the engine's window-based value with an explicit animation-frame interpolation. Two noise-modulated drifting smoke fields and a soft displaced front replace the hard rectangle. Per-key smoke clouds overlap in a bounded queue of eight with 1.2-second lifetimes. App/system reduced motion stop animation and show the current static energy.
- Rank rings now have equal horizontal/vertical radii and the halo is circular. Rank-dependent ring counts and keyboard impulses remain.
- Default thresholds are 10/20/30/40/50/60 per minute. Fast/medium/slow set multiples of 10/20/30 while preserving the chosen rolling window. A version marker migrates the untouched previous defaults once, retaining custom arrays and subsequent deliberate edits.

## Evidence and delivery

- [x] Migration/default test observed failing, then passing; updated prior screenshot and SSS-boundary tests for the new defaults. 52 unit tests pass.
- [x] Existing desktop test first caught the old 2.408:1 ellipse; now asserts a near-1:1 ratio and observes multiple intermediate, increasing charge-frame values before full energy. Complete SSS text fits without clipping.
- [x] Preset test covers fast/medium/slow, custom-state deselection, window preservation, save and restart. Its initial restart expectation incorrectly looked for completed onboarding; corrected the test. Full desktop run: 11 pass, 1 packaged-only skip.
- [x] Typecheck and lint pass. Read-only reviewer found no Critical/Important issues; its burst-overwrite concern was addressed with the bounded queue.
- [x] Windows installer built locally. `verify-app-icons.mjs` confirms actual EXE resource bytes contain the selected WMC ICO frame, and the package contains the runtime PNG and exact font license. Windows update manifest SHA512/size/version verification passed.
- [x] Packaged Windows checks: 4 pass (presets/restart, real native input and gradual animation, all artwork/audio decoding, inert verified updater download without installation).
- [x] Push/tag v0.3.2, follow native Windows and both Mac builds through publication, verify the public release and real updater discovery.

## Release execution notes

The initial Windows CI updater fixture check returned current instead of available, while the same packaged test passed locally. The identical tagged application passed on a clean CI rerun without application changes; the original discrepancy was not reproduced or attributed to a proven product defect. Both Mac jobs also passed, including ICNS/runtime-icon/font-license verification.

The first publication attempt then exposed a separate deterministic pipeline defect: the `release-*` download pattern included the earlier `release-diagnostics-win-x64` artifact, and upload rejected its directory. A new regression was observed failing and then passing after replacing the pattern with the three exact installer artifact names. Main commit `7563320` fixes the workflow; the v0.3.2 application tag was not moved. Final local suite is 53 passing unit tests plus lint. Corrected publication run: https://github.com/ZCchou/writer-may-cry/actions/runs/46621487344 .

## Public release verified

https://github.com/ZCchou/writer-may-cry/releases/tag/v0.3.2 is public and stable (`draft=false`, `prerelease=false`). All three native build/test/package jobs and the corrected publication job succeeded. The release contains exactly three installers, their blockmaps and `latest.yml`; no diagnostics are published. Sizes: Windows 121528260 bytes, Mac arm64 135600632 bytes, Mac Intel 142744142 bytes.

The real packaged Windows 0.3.2 app checked its unchanged public GitHub provider and reported automatic/current. A live Electron request to the public latest-release API returned HTTP200, v0.3.2 and both Mac DMG names for manual discovery. No installation was performed. Current C and SSS previews and the preset settings screenshot are stored in `docs/screenshots`.

Mac hardware keyboard-monitoring permissions and platform signing remain unchanged from 0.3.1. No automatic installer restart was performed locally.
