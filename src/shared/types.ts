import type { AppSettings } from './settings'
import type { UpdateAction, UpdateState } from './updates'

export const ranks = ['READY', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'] as const
export type Rank = typeof ranks[number]
export const rankNames: Record<Rank, string> = {
  READY: 'Ready to write', D: 'Dismal', C: 'Crazy', B: 'Badass', A: 'Apocalyptic',
  S: 'Savage', SS: 'Sick Skills', SSS: "Smokin’ Sexy Style"
}
export interface ScoreSnapshot {
  count: number; rate: number; rank: Rank; progress: number; nextCount: number | null; energy: number
}
export type ListenerStatus = 'stopped' | 'starting' | 'listening' | 'error' | 'permission'
export interface ThemeEntry { letter?: string; word?: string; audio?: string; video?: string }
export type ThemeKey = Rank | 'STORM'
export interface AppSnapshot extends ScoreSnapshot {
  running: boolean; suspended: boolean; listener: ListenerStatus; listenerError: string | null
  inputSequence: number; revision: number; rankEvent: { id: number; rank: Rank; audible: boolean } | null
  storm: { extra: number; target: number; fired: boolean }
  stormEvent: { id: number; startedAt: number; durationMs: number; primaryDisplayId: number } | null
  settings: AppSettings; theme: Partial<Record<ThemeKey, ThemeEntry>>; assetErrors: string[]
  platform: string; version: string
  updates: UpdateState
}
export type WindowAction = 'show-hud' | 'hide-hud' | 'settings' | 'reset-position' | 'quit' | 'menu'
export interface WriterApi {
  snapshot(): Promise<AppSnapshot>
  subscribe(callback: (state: AppSnapshot) => void): () => void
  saveSettings(settings: AppSettings, base?: AppSettings): Promise<{ ok: boolean; error?: string }>
  setRunning(value: boolean): Promise<void>
  reset(): Promise<void>
  retryListener(): Promise<void>
  previewStorm(): Promise<void>
  updateAction(action: UpdateAction): Promise<void>
  action(action: WindowAction): Promise<void>
  permissionSettings(kind: 'accessibility' | 'input'): Promise<void>
}
declare global { interface Window { writer: WriterApi } }
