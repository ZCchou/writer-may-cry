import { describe, expect, it } from 'vitest'
import { UpdateController, type UpdateSource } from '../../src/main/update-controller'
import { parseGitHubRelease, selectNativeRelease } from '../../src/main/update-release'

function fixture(mode: 'automatic' | 'manual' = 'automatic') {
  let checks = 0, downloads = 0, installs = 0
  const source: UpdateSource = {
    mode,
    check: async () => { checks++; return { version: '0.4.0' } },
    download: async progress => { downloads++; progress(25); progress(100) },
    install: () => { installs++ }
  }
  return { source, counts: () => ({ checks, downloads, installs }) }
}
describe('release updater', () => {
  it('checks without downloading and requires a second explicit command to install', async () => {
    const f = fixture()
    const states: string[] = []
    const updater = new UpdateController('0.3.0', f.source, s => states.push(s.status))
    await updater.check()
    expect(updater.snapshot()).toMatchObject({ status: 'available', availableVersion: '0.4.0' })
    expect(f.counts()).toEqual({ checks: 1, downloads: 0, installs: 0 })
    await updater.download()
    expect(updater.snapshot()).toMatchObject({ status: 'downloaded', progress: 100 })
    expect(f.counts().installs).toBe(0)
    let saved = false
    await updater.install(async () => { saved = true })
    expect(saved).toBe(true)
    expect(f.counts().installs).toBe(1)
    expect(states).toContain('downloading')
  })
  it('does not offer downgrade, duplicate or prerelease versions', async () => {
    for (const version of ['0.2.0', '0.3.0', '0.4.0-beta.1']) {
      const f = fixture(); f.source.check = async () => ({ version })
      const updater = new UpdateController('0.3.0', f.source)
      await updater.check()
      expect(updater.snapshot().status).toBe('current')
    }
  })
  it('uses a manual download-page mode for unsigned mac builds', async () => {
    const f = fixture('manual')
    const updater = new UpdateController('0.3.0', f.source)
    await updater.check(); await updater.download(); await updater.install(async () => {})
    expect(updater.snapshot()).toMatchObject({ mode: 'manual', availableVersion: '0.4.0' })
    expect(f.counts()).toEqual({ checks: 1, downloads: 0, installs: 0 })
  })
  it('reports a failed download and allows checking again', async () => {
    const f = fixture(); f.source.download = async () => { throw new Error('connection lost') }
    const updater = new UpdateController('0.3.0', f.source)
    await updater.check(); await updater.download()
    expect(updater.snapshot()).toMatchObject({ status: 'error' })
    expect(updater.snapshot().message).toContain('connection lost')
    await updater.check()
    expect(updater.snapshot().status).toBe('available')
  })
  it('coalesces concurrent checks and refuses installation before a complete download', async () => {
    const f = fixture()
    let finish!: (r: { version: string }) => void
    f.source.check = () => new Promise(resolve => { finish = resolve })
    const updater = new UpdateController('0.3.0', f.source)
    const first = updater.check()
    await updater.check()
    await updater.install(async () => { throw new Error('must not run') })
    expect(updater.snapshot().status).toBe('checking')
    finish({ version: '0.4.0' }); await first
    expect(updater.snapshot().status).toBe('available')
  })
  it('does not install if preserving settings fails', async () => {
    const f = fixture(); const updater = new UpdateController('0.3.0', f.source)
    await updater.check(); await updater.download()
    await updater.install(async () => { throw new Error('settings not saved') })
    expect(f.counts().installs).toBe(0)
    expect(updater.snapshot().status).toBe('error')
  })
  it('enters native shutdown only after settings preparation finishes', async () => {
    const f = fixture(); const updater = new UpdateController('0.3.0', f.source)
    await updater.check(); await updater.download()
    let saved!: () => void
    let nativeQuit = false
    const installing = updater.install(() => new Promise(resolve => { saved = resolve }), () => { nativeQuit = true })
    expect(nativeQuit).toBe(false)
    expect(f.counts().installs).toBe(0)
    saved(); await installing
    expect(nativeQuit).toBe(true)
    expect(f.counts().installs).toBe(1)
  })
})
describe('public release validation', () => {
  it('respects the native updater availability decision even if it reports a newer version', () => {
    expect(selectNativeRelease({ isUpdateAvailable: false, updateInfo: { version: '0.4.0' } }, '0.3.0')).toEqual({ version: '0.3.0' })
    expect(selectNativeRelease({ isUpdateAvailable: true, updateInfo: { version: '0.4.0' } }, '0.3.0')).toEqual({ version: '0.4.0' })
  })
  it('only accepts a stable version with published assets', () => {
    expect(parseGitHubRelease({ tag_name: 'v0.3.0', draft: false, prerelease: false, assets: [{ name: 'app.dmg' }] })).toEqual({ version: '0.3.0' })
    expect(parseGitHubRelease({ tag_name: 'v0.4.0-beta.1', prerelease: true, assets: [{ name: 'app.dmg' }] })).toBeNull()
    expect(parseGitHubRelease({ tag_name: 'v0.4.0', draft: true, assets: [{ name: 'app.dmg' }] })).toBeNull()
    expect(parseGitHubRelease({ tag_name: 'v0.4.0', assets: [] })).toBeNull()
  })
})
