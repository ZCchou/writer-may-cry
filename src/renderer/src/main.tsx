import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { defaultSettings, settingsSchema, scoringPresets, presetThresholds, type AppSettings } from '../../shared/settings'
import { rankNames, type AppSnapshot, type Rank } from '../../shared/types'
import './style.css'
import { mergeDraft } from '../../core/merge-draft'
import { AudioVoices } from './audio-voices'
import { StormScene } from './storm-scene'
import { UpdatePanel } from './update-panel'
import { RankRipples } from './rank-ripples'
import { RankGlyph } from './rank-glyph'
import { RankWord } from './rank-word'
import { STORM_DURATION_MS } from '../../shared/storm-timing'

const isHud = location.hash === '#hud'
const isStorm = location.hash.startsWith('#storm-')
document.documentElement.dataset.view = isStorm ? 'storm' : isHud ? 'hud' : 'settings'

function useSnapshot() {
  const [state, setState] = useState<AppSnapshot | null>(null)
  useEffect(() => {
    let alive = true
    const unsubscribe = window.writer.subscribe(s => { if (alive) setState(s) })
    void window.writer.snapshot().then(s => { if (alive) setState(s) })
    return () => { alive = false; unsubscribe() }
  }, [])
  return state
}

function RankDisplay({ state, preview = false }: { state: AppSnapshot; preview?: boolean }) {
  const rank = state.rank
  const [flash, setFlash] = useState(false)
  const last = useRef<number | null>(null)
  const voices = useRef(new AudioVoices(source => new Audio(source)))
  const lastRevision = useRef(state.revision)
  const eventId = state.rankEvent?.id ?? 0
  const eventRank = state.rankEvent?.rank
  const soundSource = eventRank ? state.theme[eventRank]?.audio : undefined
  const audible = state.rankEvent?.audible ?? false
  const { enabled, acknowledged, volume } = state.settings.audio
  useEffect(() => {
    setFlash(false)
    if (last.current === null || lastRevision.current !== state.revision) {
      last.current = eventId; lastRevision.current = state.revision; return
    }
    if (!eventId || eventId === last.current) return
    last.current = eventId
    if (preview) return
    setFlash(true)
    const timeout = setTimeout(() => setFlash(false), 500)
    if (soundSource && enabled && acknowledged && audible) {
      void voices.current.play(soundSource, volume)
    }
    return () => clearTimeout(timeout)
  }, [eventId, state.revision, enabled, acknowledged, volume, soundSource, audible, preview])
  useEffect(() => {
    if (!state.running || !state.settings.audio.enabled || state.suspended) voices.current.stop()
  }, [state.running, state.settings.audio.enabled, state.suspended])
  useEffect(() => { const pool = voices.current; return () => pool.stop() }, [])
  useEffect(() => { voices.current.setVolume(volume) }, [volume])
  return <div className={`rank-display rank-${rank} ${flash ? 'rank-up' : ''} ${state.settings.appearance.reduceMotion ? 'reduced' : ''}`}>
    <RankRipples rank={rank} inputSequence={state.inputSequence} revision={state.revision}
      active={state.running && !state.suspended && state.listener === 'listening'} reduceMotion={state.settings.appearance.reduceMotion} />
    <div key={eventId} className="rank-art">
      <div className="rank-letter"><RankGlyph rank={rank} source={state.theme[rank]?.letter} energy={state.energy} inputSequence={state.inputSequence} reduceMotion={state.settings.appearance.reduceMotion} /></div>
      <div className="rank-word"><RankWord rank={rank} /></div>
    </div>
  </div>
}

function listenerText(s: AppSnapshot) {
  if (s.suspended) return '系统休息中'
  if (!s.running) return '已暂停'
  return { stopped: '已停止', starting: '正在启动…', listening: '监听中', error: '监听异常', permission: '等待系统授权' }[s.listener]
}

function Hud({ state }: { state: AppSnapshot }) {
  const scale = state.settings.appearance.scale
  return <main className="hud" style={{ width: 300, height: 220, transform: `scale(${scale})`, '--progress': `${state.progress * 100}%` } as CSSProperties}
    onContextMenu={event => { event.preventDefault(); void window.writer.action('menu') }}>
    <div className={`hud-grip ${state.settings.appearance.locked ? 'locked' : ''}`}><span>WRITER MAY CRY</span><span>•••</span></div>
    <RankDisplay state={state} />
    <div className="hud-count"><strong>{state.count.toLocaleString()}</strong><span>次按键 <i>/</i> 最近 {state.settings.scoring.windowMinutes} 分钟</span></div>
    <div className="progress-track"><div style={{ width: `${state.progress * 100}%` }} /></div>
    <div className="hud-footer"><span className={`live-dot ${state.running && state.listener === 'listening' ? 'active' : ''}`} />
      <span>{listenerText(state)}</span><span>{state.nextCount === null ? state.settings.effects.stormEnabled ? state.storm.fired ? '次元斩已释放' : `次元斩 ${state.storm.extra}/${state.storm.target}` : 'SMOKIN’ SEXY STYLE' : state.running ? `再 ${Math.max(0, state.nextCount - state.count)} 次升级` : '右键或托盘恢复'}</span></div>
  </main>
}

type Tab = 'overview' | 'scoring' | 'appearance' | 'sound' | 'system'
const tabs: [Tab, string, string][] = [['overview', '概览', '◈'], ['scoring', '评分规则', '⌁'], ['appearance', '悬浮外观', '▱'], ['sound', '声音反馈', '♫'], ['system', '系统设置', '⚙']]

function Toggle({ label, hint, checked, onChange, disabled = false }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <label className={`toggle-row ${disabled ? 'disabled' : ''}`}><span><strong>{label}</strong>{hint && <small>{hint}</small>}</span>
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} disabled={disabled} /><span className="toggle" /></label>
}

function Settings({ state }: { state: AppSnapshot }) {
  const [tab, setTab] = useState<Tab>('overview')
  const [onboarding, setOnboarding] = useState(!state.settings.onboardingComplete)
  const [draft, setDraft] = useState<AppSettings>(() => structuredClone(state.settings))
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [testStart, setTestStart] = useState<number | null>(null)
  const [audioError, setAudioError] = useState('')
  const audition = useRef(new AudioVoices(source => new Audio(source)))
  const settingsKey = JSON.stringify(state.settings)
  const lastLive = useRef(state.settings)
  useEffect(() => {
    const previous = lastLive.current
    lastLive.current = state.settings
    setDraft(draft => mergeDraft(draft, previous, state.settings))
    // Main sends settings changes only through a complete validated snapshot.
  }, [settingsKey])
  useEffect(() => { const pool = audition.current; return () => pool.stop() }, [])
  useEffect(() => { audition.current.setVolume(draft.audio.volume) }, [draft.audio.volume])
  const setAppearance = (patch: Partial<AppSettings['appearance']>) => setDraft(d => ({ ...d, appearance: { ...d.appearance, ...patch } }))
  const setAudio = (patch: Partial<AppSettings['audio']>) => setDraft(d => ({ ...d, audio: { ...d.audio, ...patch } }))
  async function save() {
    setError(''); setMessage('')
    const parsed = settingsSchema.safeParse(draft)
    if (!parsed.success) { setError(parsed.error.issues.map(i => i.message).join('；')); return }
    setSaving(true)
    try {
      const result = await window.writer.saveSettings(parsed.data, state.settings)
      if (result.ok) setMessage('设置已保存' + (JSON.stringify(draft.scoring) !== JSON.stringify(state.settings.scoring) ? '，评分已重新开始。' : '。'))
      else setError(result.error ?? '保存失败')
    } catch { setError('保存失败，请重试。') }
    finally { setSaving(false) }
  }
  async function start() { setOnboarding(false); await window.writer.setRunning(true) }
  function preview(rank: Rank | 'STORM') {
    const source = state.theme[rank]?.audio
    setAudioError('')
    if (!source) { setAudioError(`${rank} 级暂无可用音频。`); return }
    void audition.current.play(source, draft.audio.volume).then(ok => { if (!ok) setAudioError(`${rank} 音频无法播放，请检查素材。`) })
  }
  const healthy = state.running && state.listener === 'listening' && !state.suspended
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">W<span>✦</span></span><div>WRITER<br /><b>MAY CRY</b></div></div>
      <div className="side-caption">找到你的写作节奏</div>
      <nav>{tabs.map(([id, label, icon]) => <button key={id} className={tab === id ? 'selected' : ''} onClick={() => { setTab(id); setError(''); setMessage('') }}><span>{icon}</span>{label}{tab === id && <i />}</button>)}</nav>
      <div className="side-bottom"><span className={`live-dot ${healthy ? 'active' : ''}`} /><span>{healthy ? '你的连击正在继续' : '准备好，开始下一段'}</span><small>LOCAL ONLY · v{state.version}</small></div>
    </aside>
    <section className="workspace">
      <header className="topbar"><span>你的键盘，就是武器。</span><span className="local-badge">◉ 按键数据仅本地</span></header>
      <div className="page-scroll">
        <div className="page-heading"><div className="eyebrow">KEEP YOUR WORDS FLOWING</div><h1>{tabs.find(t => t[0] === tab)?.[1]}</h1><p>{tab === 'overview' ? '每一次敲击，都让故事向前。' : tab === 'scoring' ? '把目标调到适合你的节奏。' : tab === 'appearance' ? '在桌面留一个恰到好处的存在。' : tab === 'sound' ? '让每一次升级，都有一点仪式感。' : '安心留在后台，随时找得到。'}</p></div>

        {tab === 'overview' && <>
          {onboarding && <section className="welcome-card"><span className="welcome-star">✦</span><div><h2>开始你的连击</h2><p>切回任何写作软件，敲下第一键。只累计次数，不读取或保存你写的内容。</p><p className="subtle">所有独立按键都计分 · 长按不重复 · 默认最近 5 分钟</p><div className="button-row"><button className="primary" onClick={() => void start()}>开始统计 <span>↗</span></button><button className="text-button" onClick={() => setOnboarding(false)}>先调整设置</button></div></div></section>}
          <section className="overview-card"><div className="preview-stage"><span className="stage-label">LIVE STYLE RANK</span><RankDisplay state={state} preview /><span className="stage-hint">桌面悬浮组件 · 实时预览</span></div>
            <div className="session-summary"><span className={`status-chip ${healthy ? 'healthy' : ''}`} data-testid="listener-status"><span className="live-dot" />{listenerText(state)}</span><h2>保持输出，<br />让灵感连击。</h2><p>最近 {state.settings.scoring.windowMinutes} 分钟</p><div className="big-count"><strong data-testid="session-count">{state.count.toLocaleString()}</strong><span>次按键</span></div><div className="summary-progress"><span style={{ width: `${state.progress * 100}%` }} /></div><small>{state.nextCount === null ? '已经到达最高评级，继续保持。' : `距下一级还有 ${state.nextCount - state.count} 次按键`}</small></div>
          </section>
          {!onboarding && <div className="action-bar"><button className={state.running ? 'secondary' : 'primary'} onClick={() => void window.writer.setRunning(!state.running)}>{state.running ? '暂停统计' : '开始统计'}</button><button className="secondary" onClick={() => void window.writer.action('show-hud')}>显示悬浮组件 ↗</button><button className="text-button" onClick={() => void window.writer.reset()}>清空本轮</button></div>}
          <div className="note"><span>◇</span><p>思考也是写作的一部分。停笔不会额外扣分，旧按键离开时间窗口后，评级才会自然回落。</p></div>
        </>}

        {tab === 'scoring' && <>
          <section className="panel"><div className="panel-title"><h2>滚动时间窗口</h2><span className="tag">固定窗口</span></div><p className="subtle">始终统计最近一段时间。窗口越长，评分越平稳。</p><div className="presets">{[1, 3, 5, 10, 15].map(n => <button key={n} className={draft.scoring.windowMinutes === n ? 'chosen' : ''} onClick={() => setDraft(d => ({ ...d, scoring: { ...d.scoring, windowMinutes: n } }))}>{n} 分钟</button>)}</div><label className="number-field">自定义窗口<input aria-label="滚动窗口（分钟）" type="number" min="1" max="60" value={draft.scoring.windowMinutes} onChange={e => setDraft(d => ({ ...d, scoring: { ...d.scoring, windowMinutes: Number(e.target.value) } }))} /><span>分钟 · 1–60</span></label></section>
          <section className="panel"><div className="panel-title"><h2>评级门槛</h2><button className="text-button" onClick={() => setDraft(d => ({ ...d, scoring: structuredClone(defaultSettings.scoring) }))}>恢复评分默认值</button></div><p className="subtle">每窗口分钟所需按键次数。D 级从第一次按键开始。</p><div className="scoring-presets" role="group" aria-label="升级速度预设">{scoringPresets.map(preset => { const chosen = draft.scoring.thresholds.every((value, i) => value === preset.interval * (i + 1)); return <button key={preset.label} type="button" aria-pressed={chosen} className={chosen ? "chosen" : ""} onClick={() => setDraft(d => ({ ...d, scoring: { ...d.scoring, thresholds: presetThresholds(preset.interval) } }))}><strong>{preset.label}</strong><span>每档 {preset.interval} 次 / 分钟</span></button> })}</div><div className="threshold-head"><span>评级</span><span>次数 / 分钟</span><span>当前窗口所需</span></div>{(['C', 'B', 'A', 'S', 'SS', 'SSS'] as const).map((r, i) => <div className={`threshold-row rank-${r}`} key={r}><span><b>{r}</b><small>{rankNames[r]}</small></span><input type="number" min="1" max="100000" aria-label={`${r} 级门槛`} value={draft.scoring.thresholds[i]} onChange={e => setDraft(d => ({ ...d, scoring: { ...d.scoring, thresholds: d.scoring.thresholds.map((v, j) => i === j ? Number(e.target.value) : v) } }))} /><span>{(draft.scoring.thresholds[i] * draft.scoring.windowMinutes).toLocaleString()} <small>次</small></span></div>)}</section>
          <div className="note"><span>ⓘ</span><p>更改窗口或门槛会清空本轮，从零开始。按键统计包含方向键、修饰键与快捷键，不包含鼠标和长按自动重复。</p></div>
        </>}

        {tab === 'appearance' && <>
          <section className="panel"><div className="panel-title"><h2>尺寸与透明度</h2><span className="tag">保存后应用</span></div><label className="slider-field">组件缩放 <b>{Math.round(draft.appearance.scale * 100)}%</b><input aria-label="组件缩放" type="range" min="0.5" max="2" step="0.05" value={draft.appearance.scale} onChange={e => setAppearance({ scale: Number(e.target.value) })} /></label><label className="slider-field">透明度 <b>{Math.round(draft.appearance.opacity * 100)}%</b><input aria-label="透明度" type="range" min="0.3" max="1" step="0.05" value={draft.appearance.opacity} onChange={e => setAppearance({ opacity: Number(e.target.value) })} /></label></section>
          <section className="panel"><Toggle label="始终置顶" hint="写作时保持在普通窗口之上" checked={draft.appearance.alwaysOnTop} onChange={v => setAppearance({ alwaysOnTop: v })} /><Toggle label="锁定位置" hint="防止意外拖动组件" checked={draft.appearance.locked} onChange={v => setAppearance({ locked: v })} /><Toggle label="鼠标穿透" hint="点击直接传递给下方窗口；从托盘关闭，重启后自动关闭" checked={draft.appearance.clickThrough} onChange={v => setAppearance({ clickThrough: v })} /><Toggle label="减少动画" hint="关闭升级闪光与缩放，背景波纹保持静止" checked={draft.appearance.reduceMotion} onChange={v => setAppearance({ reduceMotion: v })} />{state.platform === 'darwin' && <Toggle label="显示在所有桌面与全屏空间" checked={draft.appearance.allWorkspaces} onChange={v => setAppearance({ allWorkspaces: v })} />}</section>
          <button className="secondary" onClick={() => void window.writer.action('reset-position')}>将组件移回主屏幕 ↗</button>
        </>}

        {tab === 'sound' && <>
          <section className="panel"><div className="panel-title"><h2>升级报幕</h2><span className="tag amber">社区素材 · 待听辨</span></div><p className="subtle">现有音频已通过解码检查，但尚未确认全部为同一原版报幕员。请逐档试听，再决定是否开启。</p><label className="acknowledgement"><input type="checkbox" checked={draft.audio.acknowledged} onChange={e => setAudio({ acknowledged: e.target.checked, enabled: e.target.checked ? draft.audio.enabled : false })} />我已试听并了解这些是待确认的社区音频</label><Toggle label="启用声音反馈" hint="升级立即播放，无冷却，允许多段声音重叠；跨级报最终等级" checked={draft.audio.enabled} disabled={!draft.audio.acknowledged} onChange={v => setAudio({ enabled: v })} /><label className="slider-field">音量 <b>{Math.round(draft.audio.volume * 100)}%</b><input aria-label="音量" type="range" min="0" max="1" step="0.05" value={draft.audio.volume} onChange={e => setAudio({ volume: Number(e.target.value) })} /></label></section>
          <section className="panel storm-settings"><div className="panel-title"><h2>突破 SSS</h2><span className="tag">JUDGEMENT CUT END</span></div><Toggle label="SSS 次元斩" hint="进入 SSS 后再按 25 次，释放一次全屏次元斩；掉出 SSS 后重新蓄力。动画穿透鼠标，不抢焦点。" checked={draft.effects.stormEnabled} onChange={v => setDraft(d => ({ ...d, effects: { stormEnabled: v } }))} /><p className="subtle">默认开启；先播放 You shall die，再接 I am the storm 与次元斩。音效跟随上方声音总开关与音量；关闭此选项会立即停止动画和音效。减少动画模式关闭视频画面，音效仍跟随声音设置。</p><div className="storm-charge"><span>追加连击</span><strong>{state.storm.extra} / {state.storm.target}</strong><span>{state.storm.fired ? '本轮已释放' : state.rank === 'SSS' ? '正在蓄力' : '等待 SSS'}</span></div><div className="button-row"><button className="secondary" disabled={!state.settings.effects.stormEnabled || !draft.effects.stormEnabled} onClick={() => void window.writer.previewStorm()}>预览次元斩</button><button className="text-button" onClick={() => preview('STORM')}>试听大招音效 ♫</button><small className="subtle">预览约 {STORM_DURATION_MS / 1000} 秒，含前置台词；开关修改后保存生效。</small></div></section>
          <section className="panel"><h2>逐档试听</h2><div className="audio-grid">{(['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'] as const).map(r => <button key={r} className={`audio-card rank-${r}`} onClick={() => preview(r)}><b>{r}</b><span>{rankNames[r]}</span><i>▶</i></button>)}</div>{audioError && <p role="alert" className="error-message">{audioError}</p>}</section>
        </>}

        {tab === 'system' && <>
          <UpdatePanel state={state.updates} autoCheck={draft.system.autoCheckUpdates} onAutoCheck={value => setDraft(d => ({ ...d, system: { ...d.system, autoCheckUpdates: value } }))} action={value => void window.writer.updateAction(value)} />
          <section className="panel"><h2>运行方式</h2><Toggle label="登录时启动" hint="安装后的应用支持此选项，默认关闭" checked={draft.system.launchAtLogin} onChange={v => setDraft(d => ({ ...d, system: { ...d.system, launchAtLogin: v } }))} /><p className="subtle">关闭设置窗口后，应用继续留在托盘 / 菜单栏。退出请使用托盘菜单。</p></section>
          <section className="panel"><div className="panel-title"><h2>键盘监听与权限</h2><span className={`status-chip ${healthy ? 'healthy' : ''}`}>{listenerText(state)}</span></div><p className="subtle">只读取独立按下事件，不读取正文。系统保留组合键、安全桌面或安全输入可能无法被采集。</p>{state.platform === 'darwin' && <div className="button-row"><button className="secondary" onClick={() => void window.writer.permissionSettings('accessibility')}>打开辅助功能权限 ↗</button><button className="secondary" onClick={() => void window.writer.permissionSettings('input')}>打开输入监控权限 ↗</button></div>}<div className="button-row"><button className="secondary" onClick={() => void window.writer.retryListener()}>重新连接监听</button><button className="secondary" disabled={!healthy} onClick={() => setTestStart(state.inputSequence)}>开始输入自检</button></div>{testStart !== null && <p className="test-result">{state.inputSequence > testStart ? `✓ 已收到 ${state.inputSequence - testStart} 次按键。可切到其他软件继续验证。` : '请按几个键，然后切换到其他软件再次输入。'}</p>}<small className="subtle">输入自检需先在概览中开始统计。授权后可能需要完全退出并重新启动应用。</small></section>
          <section className="panel"><h2>关于与隐私</h2><p className="subtle">Writer May Cry {state.version} · 个人研究版<br />统计与设置完全保存在本机，无账号、无遥测、无输入上传。无法自动识别所有密码框，需要时请暂停。</p><button className="text-button danger" onClick={() => void window.writer.action('quit')}>退出应用</button></section>
        </>}
        {state.listenerError && <div className="error-message">{state.listenerError}</div>}
        {state.assetErrors.length > 0 && <div className="error-message">{state.assetErrors.join('；')}。缺失图像使用文字，音频保持静音。</div>}
      </div>
      <footer className="settings-footer"><div>{error ? <span role="alert" className="error-message">{error}</span> : <span role="status">{message || '好故事，从下一次敲击开始。'}</span>}</div>{tab !== 'overview' && <button className="primary" disabled={saving} onClick={() => void save()}>{saving ? '保存中…' : '保存设置'}</button>}</footer>
    </section>
  </div>
}

function App() {
  const state = useSnapshot()
  if (!state) return isHud || isStorm ? null : <div className="loading">✦ Writer May Cry</div>
  return isStorm ? <StormScene state={state} /> : isHud ? <Hud state={state} /> : <Settings state={state} />
}
createRoot(document.getElementById('root')!).render(<App />)
