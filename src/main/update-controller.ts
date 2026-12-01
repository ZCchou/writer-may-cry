import { clean, gt, prerelease } from 'semver'
import { RELEASE_URL, type UpdateState } from '../shared/updates'

export interface ReleaseInfo { version: string }
export interface UpdateSource {
  mode: UpdateState['mode']
  check(): Promise<ReleaseInfo | null>
  download(progress: (percent: number) => void): Promise<void>
  install(): void
}
export class UpdateController {
  private busy = false
  private state: UpdateState
  constructor(currentVersion: string, private readonly source: UpdateSource, private readonly changed: (state: UpdateState) => void = () => {}) {
    this.state = { status: 'idle', mode: source.mode, currentVersion, availableVersion: null,
      progress: 0, message: '尚未检查更新', releaseUrl: RELEASE_URL }
  }
  snapshot(): UpdateState { return { ...this.state } }
  reportError(error: unknown): void { this.fail(error) }
  private change(patch: Partial<UpdateState>) { this.state = { ...this.state, ...patch }; this.changed(this.snapshot()) }
  private fail(error: unknown) { this.change({ status: 'error', message: error instanceof Error ? error.message : '更新失败，请检查网络后重试。' }) }
  async check(): Promise<void> {
    if (this.busy || ['downloaded', 'installing'].includes(this.state.status)) return
    this.busy = true
    this.change({ status: 'checking', message: '正在检查 GitHub 发布版本…', progress: 0 })
    try {
      const release = await this.source.check()
      const version = release && clean(release.version)
      if (release && !version) throw new Error('发布版本号无效。')
      const available = version && !prerelease(version) && gt(version, this.state.currentVersion)
      this.change({ status: available ? 'available' : 'current', availableVersion: available ? version : null,
        message: available ? `发现新版本 ${version}` : release ? '当前已是最新稳定版本。' : '尚无可用的公开发行版本。' })
    } catch (error) { this.fail(error) }
    finally { this.busy = false }
  }
  async download(): Promise<void> {
    if (this.busy || this.source.mode !== 'automatic' || this.state.status !== 'available') return
    this.busy = true
    this.change({ status: 'downloading', progress: 0, message: '正在下载更新，稍后由你决定何时安装。' })
    try {
      await this.source.download(percent => {
        if (Number.isFinite(percent)) this.change({ progress: Math.min(100, Math.max(0, percent)) })
      })
      this.change({ status: 'downloaded', progress: 100, message: '下载完成，可以重启并安装。' })
    } catch (error) { this.fail(error) }
    finally { this.busy = false }
  }
  async install(prepare: () => Promise<void>, beforeNativeInstall: () => void = () => {}): Promise<void> {
    if (this.busy || this.source.mode !== 'automatic' || this.state.status !== 'downloaded') return
    this.busy = true
    this.change({ status: 'installing', message: '正在保存设置并准备重启…' })
    try { await prepare(); beforeNativeInstall(); this.source.install() }
    catch (error) { this.fail(error) }
    finally { this.busy = false }
  }
}
