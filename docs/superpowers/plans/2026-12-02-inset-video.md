# Smoke inset and video-only storm — 0.3.4

Requirements: protect all metallic rank borders; retain smoke charge/decay; show only user-video-derived storm animation. Reduced motion must not show a synthetic substitute. Preserve intro audio/timing and settings.

Implementation: seeded matte-region extraction with a three-source-pixel erosion to disconnect thin bridges from grey bevels; async masks guarded by rank/source identity. Storm scene contains only its canvas, or no visual children under reduced motion. Remove unused fracture generator and obsolete visual CSS.

Verification before release: 67 unit tests; typecheck/lint; real seven-image original/tinted contact sheet inspected (test-results/inset-sheet.png); source and packaged Electron checks; installer/icon/feed validation. Publication results recorded below after completion.

Local verification completed: 67 unit tests passed, typecheck/lint passed, source Electron checks 12 passed/1 packaged-only skipped, packaged Windows 13 passed. WMC icon/license and installer update-feed SHA512/size/version checks passed. Independent code review found no important issues. Local installer: dist/Writer-May-Cry-0.3.4-win-x64.exe (122223760 bytes).

Release verified: https://github.com/ZCchou/writer-may-cry/actions/runs/46901248960 completed successfully for Windows x64, Mac arm64, Mac Intel x64 and publication. Public latest release v0.3.4 is neither draft nor prerelease; seven expected files present. Public installers: Windows 122223670 bytes, Mac arm64 136556670 bytes, Mac Intel 143715912 bytes. Actual packaged Windows update provider returned automatic/current at 0.3.4. Electron net release discovery returned HTTP 200, v0.3.4, both Mac DMGs. No update installation performed. Tag v0.3.4 remains at bbad8cc.
