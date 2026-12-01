import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { loadTheme } from '../../src/main/theme'

const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.splice(0).map(p => rm(p, { recursive: true, force: true }))) })
async function setup(theme: unknown) {
  const dir = await mkdtemp(join(tmpdir(), 'wmc-theme-')); dirs.push(dir)
  await writeFile(join(dir, 'theme.json'), JSON.stringify(theme))
  return dir
}
describe('theme boundaries', () => {
  it('falls back on missing files without breaking the available entries', async () => {
    const dir = await setup({ A: { letter: 'A.png' }, D: { audio: 'missing.mp3' } })
    await writeFile(join(dir, 'A.png'), 'fixture')
    const theme = await loadTheme(dir)
    expect(theme.entries.A?.letter).toBe('wmc-theme://assets/A.png')
    expect(theme.entries.D?.audio).toBeUndefined()
    expect(theme.errors).toHaveLength(1)
  })
  it('rejects paths outside the theme directory', async () => {
    const theme = await loadTheme(await setup({ A: { letter: '../private.png' } }))
    expect(theme.files.size).toBe(0)
    expect(theme.errors).toHaveLength(1)
  })
})
