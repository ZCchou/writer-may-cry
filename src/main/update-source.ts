import { app, net } from 'electron'
import { autoUpdater } from 'electron-updater'
import { RELEASE_API } from '../shared/updates'
import type { UpdateSource } from './update-controller'
import { parseGitHubRelease, selectNativeRelease } from './update-release'

export function createUpdateSource(onError: (error: Error) => void): UpdateSource {
  if (process.platform === 'win32' && app.isPackaged) {
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.allowDowngrade = false
    autoUpdater.allowPrerelease = false
    // Public GitHub provider is embedded by electron-builder; never embed a token.
    // API operations below propagate failures through their returned promises.
    autoUpdater.on('error', onError)
    return {
      mode: 'automatic',
      async check() { return selectNativeRelease(await autoUpdater.checkForUpdates(), app.getVersion()) },
      async download(progress) {
        const listener = (info: { percent: number }) => progress(info.percent)
        autoUpdater.on('download-progress', listener)
        try { await autoUpdater.downloadUpdate() }
        finally { autoUpdater.removeListener('download-progress', listener) }
      },
      install() { autoUpdater.quitAndInstall(false, true) }
    }
  }
  return {
    mode: 'manual',
    async check() {
      const response = await net.fetch(RELEASE_API, { signal: AbortSignal.timeout(20000), headers: {
        Accept: 'application/vnd.github+json', 'User-Agent': `Writer-May-Cry/${app.getVersion()}`
      } })
      if (response.status === 404) return null
      if (!response.ok) throw new Error(`GitHub 检查更新失败（HTTP ${response.status}），请稍后重试。`)
      return parseGitHubRelease(await response.json())
    },
    async download() { /* Unsigned Mac builds update through the release page. */ },
    install() { /* Native replacement requires Apple signing. */ }
  }
}
