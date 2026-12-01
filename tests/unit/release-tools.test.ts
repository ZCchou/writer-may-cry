import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { version } from '../../package.json'

const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.splice(0).map(p => rm(p, { recursive: true, force: true }))) })
async function fixture(modernHash?: string) {
  const directory = await mkdtemp(join(tmpdir(), 'wmc-feed-')); dirs.push(directory)
  const name = `Writer-May-Cry-${version}-win-x64.exe`
  const bytes = Buffer.from('release verifier fixture')
  const hash = createHash('sha512').update(bytes).digest('base64')
  await writeFile(join(directory, name), bytes)
  await writeFile(join(directory, 'latest.yml'), `version: ${version}\nfiles:\n  - url: ${name}\n    sha512: ${modernHash ?? hash}\n    size: ${bytes.length}\npath: ${name}\nsha512: ${hash}\n`)
  return directory
}
describe('release publication gates', () => {
  it('rejects a bad modern files[] checksum even when the legacy checksum is correct', async () => {
    const directory = await fixture('wrong')
    expect(() => execFileSync(process.execPath, [resolve('tools/verify-windows-feed.mjs'), directory], { stdio: 'pipe' })).toThrow()
  })
  it('accepts an actual matching versioned installer and both checksum fields', async () => {
    const directory = await fixture()
    expect(execFileSync(process.execPath, [resolve('tools/verify-windows-feed.mjs'), directory], { encoding: 'utf8' })).toContain('verified')
  })
  it('never marks an older or duplicate release as latest', () => {
    const command = resolve('tools/release-policy.mjs')
    expect(execFileSync(process.execPath, [command, 'v0.3.0', 'v0.4.0'], { encoding: 'utf8' }).trim()).toBe('false')
    expect(execFileSync(process.execPath, [command, 'v0.4.0', 'v0.4.0'], { encoding: 'utf8' }).trim()).toBe('false')
    expect(execFileSync(process.execPath, [command, 'v0.5.0', 'v0.4.0'], { encoding: 'utf8' }).trim()).toBe('true')
  })
})
