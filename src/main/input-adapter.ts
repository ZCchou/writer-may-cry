import { utilityProcess, type UtilityProcess } from 'electron'
import { join } from 'node:path'
import type { ListenerStatus } from '../shared/types'

export class InputAdapter {
  private child: UtilityProcess | null = null
  private timeout: ReturnType<typeof setTimeout> | undefined
  constructor(private readonly press: (time: number) => void, private readonly status: (state: ListenerStatus, error?: string) => void) {}
  start(): void {
    if (this.child) return
    this.status('starting')
    try {
      const child = utilityProcess.fork(join(__dirname, 'listener.js'), [], { serviceName: 'Writer May Cry Keyboard', stdio: 'pipe' })
      this.child = child
      // Drain native diagnostics without logging typed input or event data.
      child.stdout?.resume()
      child.stderr?.resume()
      child.on('message', (message: unknown) => {
        if (this.child !== child || !message || typeof message !== 'object') return
        const m = message as { type?: unknown; at?: unknown; message?: unknown }
        if (m.type === 'ready') { clearTimeout(this.timeout); this.status('listening') }
        if (m.type === 'press' && typeof m.at === 'number' && Number.isFinite(m.at)) this.press(m.at)
        if (m.type === 'error') this.fail(typeof m.message === 'string' ? m.message : 'Keyboard listener failed')
      })
      child.on('exit', code => {
        if (this.child !== child) return
        this.child = null
        clearTimeout(this.timeout)
        this.status('error', `键盘监听进程已退出（${code}），请检查权限并重试。`)
      })
      this.timeout = setTimeout(() => { if (this.child === child) this.fail('键盘监听启动超时，请检查系统权限。') }, 10000)
    } catch (error) { this.fail(error instanceof Error ? error.message : 'Keyboard listener failed') }
  }
  private fail(message: string) { this.stop(); this.status('error', message) }
  stop(): void {
    clearTimeout(this.timeout)
    const child = this.child
    this.child = null
    if (child) {
      child.postMessage('stop')
      const kill = setTimeout(() => child.kill(), 1000)
      kill.unref()
      child.once('exit', () => clearTimeout(kill))
    }
    this.status('stopped')
  }
}
