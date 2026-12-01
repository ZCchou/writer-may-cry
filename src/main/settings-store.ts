import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defaultSettings, settingsSchema, migrateSettings, type AppSettings } from '../shared/settings'

export class SettingsStore {
  private chain: Promise<void> = Promise.resolve()
  constructor(private readonly directory: string) {}
  async load(): Promise<AppSettings> {
    const path = join(this.directory, 'settings.json')
    let source: string
    try { source = await readFile(path, 'utf8') }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return structuredClone(defaultSettings)
      throw error
    }
    try { return migrateSettings(JSON.parse(source)) }
    catch {
      await rename(path, join(this.directory, `settings.corrupt-${Date.now()}.json`))
      return structuredClone(defaultSettings)
    }
  }
  async save(value: AppSettings): Promise<void> {
    const settings = settingsSchema.parse(value)
    const write = async () => {
      await mkdir(this.directory, { recursive: true })
      const temp = join(this.directory, 'settings.tmp')
      await writeFile(temp, JSON.stringify(settings, null, 2), 'utf8')
      await rename(temp, join(this.directory, 'settings.json'))
    }
    this.chain = this.chain.catch(() => {}).then(write)
    return this.chain
  }
}
