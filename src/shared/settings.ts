import { z } from 'zod'

export const scoringSchema = z.object({
  windowMinutes: z.number().int().min(1).max(60),
  thresholds: z.array(z.number().int().min(1).max(100000)).length(6)
    .refine(values => values.every((n, i) => i === 0 || n > values[i - 1]), '评级门槛必须严格递增')
})
export const settingsSchema = z.object({
  version: z.literal(1),
  scoringDefaultsVersion: z.literal(2).default(2),
  onboardingComplete: z.boolean(),
  running: z.boolean(),
  scoring: scoringSchema,
  appearance: z.object({
    scale: z.number().min(0.5).max(2), opacity: z.number().min(0.3).max(1),
    alwaysOnTop: z.boolean(), locked: z.boolean(), clickThrough: z.boolean(),
    reduceMotion: z.boolean(), allWorkspaces: z.boolean()
  }),
  audio: z.object({ enabled: z.boolean(), volume: z.number().min(0).max(1), acknowledged: z.boolean() })
    .refine(a => !a.enabled || a.acknowledged, '请先试听并确认音频来源状态'),
  system: z.object({ launchAtLogin: z.boolean(), autoCheckUpdates: z.boolean().default(true) }),
  effects: z.object({ stormEnabled: z.boolean() }).default({ stormEnabled: true }),
  position: z.object({ x: z.number().finite(), y: z.number().finite() }).nullable()
})
export type ScoringSettings = z.infer<typeof scoringSchema>
export type AppSettings = z.infer<typeof settingsSchema>
export const scoringPresets = [
  { label: '快', interval: 10 }, { label: '中', interval: 20 }, { label: '慢', interval: 30 }
] as const
export function presetThresholds(interval: number): number[] { return Array.from({ length: 6 }, (_, i) => interval * (i + 1)) }
export const defaultSettings: AppSettings = {
  version: 1, scoringDefaultsVersion: 2, onboardingComplete: false, running: false,
  scoring: { windowMinutes: 5, thresholds: presetThresholds(10) },
  appearance: { scale: 1, opacity: 1, alwaysOnTop: true, locked: false, clickThrough: false, reduceMotion: false, allWorkspaces: false },
  audio: { enabled: false, volume: 0.35, acknowledged: false },
  system: { launchAtLogin: false, autoCheckUpdates: true }, effects: { stormEnabled: true }, position: null
}

export function migrateSettings(value: unknown): AppSettings {
  const parsed = settingsSchema.parse(value)
  const legacyFile = value !== null && typeof value === 'object' && !('effects' in value)
  const oldDefaults = value !== null && typeof value === 'object' && !('scoringDefaultsVersion' in value)
  if ((legacyFile && parsed.scoring.thresholds.join(',') === '40,80,120,180,240,300')
    || (oldDefaults && parsed.scoring.thresholds.join(',') === '1,5,10,15,20,25')) {
    parsed.scoring.thresholds = [...defaultSettings.scoring.thresholds]
  }
  return parsed
}
