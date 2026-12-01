# GitHub release and updater implementation plan

User requested upload to GitHub, a release page, Windows and macOS releases, and an updater. GitHub login ZCchou is verified. Target repository ZCchou/writer-may-cry does not yet exist. User selected unsigned Mac releases with download-page updates until Apple signing is configured.

## Delivery decisions
- Create public ZCchou/writer-may-cry; retain authorship rights, do not invent a project-wide open-source license. Include third-party attribution and only runtime assets, excluding research downloads, local environments and build outputs.
- Release0.3.0 through GitHub Releases. Build Windows x64 NSIS, Mac arm64 DMG and Mac x64 DMG on native GitHub Actions runners, test before build, aggregate artifacts into one release only after every platform succeeds.
- GitHub Releases is the requested release page. README contains current version and platform download links. No separate hosted website is necessary.
- Windows installed builds: electron-updater6.8.11 + GitHub provider. Checks automatically after60s and every6h when enabled; no background download or installation. User explicitly downloads and then chooses restart/install. Preserve settings and clean up keyboard/overlays before installation.
- Unsigned Mac and development builds: use the public latest-release API, show current/new version, open the fixed GitHub release page for manual replacement. Explicitly label this mode in the UI.
- Add local update state and fixed white-listed preload commands (check/download/install/open-release). No arbitrary feed URLs or arbitrary shell URLs. An update lookup sends no key data. No GitHub credentials embedded in builds.
- Prefer stable semver releases, reject downgrade/prerelease/malformed release versions, coalesce busy actions, show network/download errors and retry, verify downloads through electron-updater's SHA512 metadata.
- Windows binaries are unsigned; signature verification is disabled consistently with unsigned artifacts. Mac cannot automatically replace itself until signed. Those limitations are public, not masked as successful automatic installation.

## Tasks
- [x] Add failing unit tests for updater state, no automatic download/install, error recovery, version rules and manual fallback. Implement controller/native adapters.
- [x] Add settings UI, check-at-start toggle, preload commands, safe shutdown/install integration and desktop test coverage.
- [x] Add release build workflow with three native platform jobs, fail-closed artifact validation, release notes/download links and source exclusion checks.
- [ ] Run local checks; initialize Git, commit and push the new repository; tagv0.3.0. Follow Actions to completion and resolve build failures.
- [ ] Verify published release assets/Windows feed and manual Mac discovery, record run URLs and remaining signing/hardware limitations.

Local evidence:49 unit tests passed; typecheck/lint passed.10 desktop tests passed (packaged-only test skipped in development), then2 packaged updater tests passed including actual local HTTP manifest check, SHA512-verified download and no installation on ordinary quit. Windows generated latest.yml matches expected version/filename/files[] size/hash. Fresh reviewer findings reproduced and fixed: respect native isUpdateAvailable, save before confirmed installer quit, validate modern files[] manifest entries, keep published releases immutable and avoid latest-version downgrade. Added .env exclusions. No deferred review findings.
