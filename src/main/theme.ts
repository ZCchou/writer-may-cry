import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { ranks, type ThemeKey, type ThemeEntry } from '../shared/types'

const name = z.string().regex(/^[\w.-]+\.(png|mp3|wav)$/i)
const themeKeys = [...ranks, 'STORM'] as const
const themeSchema = z.partialRecord(z.enum(themeKeys), z.object({ letter: name.optional(), word: name.optional(), audio: name.optional() }))
export async function loadTheme(directory: string) {
  const entries: Partial<Record<ThemeKey, ThemeEntry>> = {}
  const files = new Map<string, string>()
  const errors: string[] = []
  try {
    const data = themeSchema.parse(JSON.parse(await readFile(join(directory, 'theme.json'), 'utf8')))
    for (const rank of themeKeys) {
      const entry = data[rank]
      if (!entry) continue
      const mapped: ThemeEntry = {}
      for (const field of ['letter', 'word', 'audio'] as const) {
        const filename = entry[field]
        if (!filename) continue
        try {
          if (!(await stat(join(directory, filename))).isFile()) throw new Error('not file')
          files.set(`/${filename}`, join(directory, filename))
          mapped[field] = `wmc-theme://assets/${filename}`
        } catch { errors.push(`${rank}: ${filename} 无法加载`) }
      }
      entries[rank] = mapped
    }
  } catch { errors.push('素材映射无法加载，已使用文字主题。') }
  return { entries, files, errors }
}
