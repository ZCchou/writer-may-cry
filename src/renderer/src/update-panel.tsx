import type { UpdateAction, UpdateState } from '../../shared/updates'

export function UpdatePanel({ state, autoCheck, onAutoCheck, action }: {
  state: UpdateState; autoCheck: boolean; onAutoCheck(value: boolean): void; action(value: UpdateAction): void
}) {
  const busy = ['checking', 'downloading', 'installing'].includes(state.status)
  return <section className="panel update-panel"><div className="panel-title"><h2>版本与更新</h2><span className="tag">v{state.currentVersion}</span></div>
    <p className="subtle">{state.mode === 'automatic' ? 'Windows：检查后手动下载，下载完成再选择重启安装。不会自动替你退出应用。' : 'Mac 未签名版 / 开发模式：检查新版后打开发布页下载，替换应用时保留个人设置。'}</p>
    <label className="toggle-row"><span><strong>自动检查更新</strong><small>安装版启动一分钟后检查，此后每六小时检查；不自动下载或安装</small></span><input type="checkbox" checked={autoCheck} onChange={e => onAutoCheck(e.target.checked)} /><span className="toggle" /></label>
    <p className={`update-message ${state.status === 'error' ? 'error-message' : 'subtle'}`} data-testid="update-message">{state.message}</p>
    {state.status === 'downloading' && <div className="download-progress" role="progressbar" aria-label="更新下载进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(state.progress)}><span style={{ width: `${state.progress}%` }} /><small>{Math.round(state.progress)}%</small></div>}
    <div className="button-row"><button className="secondary" disabled={busy || state.status === 'downloaded'} onClick={() => action('check')}>{state.status === 'checking' ? '正在检查…' : '检查更新'}</button>
      {state.status === 'available' && state.mode === 'automatic' && <button className="primary" onClick={() => action('download')}>下载更新 {state.availableVersion}</button>}
      {state.status === 'downloaded' && state.mode === 'automatic' && <button className="primary" onClick={() => action('install')}>重启并安装</button>}
      <button className="text-button" onClick={() => action('open-release')}>{state.status === 'available' && state.mode === 'manual' ? `下载新版 ${state.availableVersion} ↗` : '打开 GitHub 发布页 ↗'}</button>
    </div>
    <small className="subtle">更新检查仅访问 GitHub 发行信息，不发送按键、正文或统计数据。</small>
  </section>
}
