import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { version } from '../../package.json'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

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
  it('downloads only the three named installer artifacts, excluding failed-run diagnostics', () => {
    const require = createRequire(import.meta.url)
    const yaml = require('js-yaml') as { load(value: string): { jobs: { publish: { steps: { uses?: string; with?: { name?: string; pattern?: string } }[] } } } }
    const workflow = yaml.load(readFileSync(resolve('.github/workflows/release.yml'), 'utf8'))
    const downloads = workflow.jobs.publish.steps.filter(step => step.uses?.startsWith('actions/download-artifact@'))
    expect(downloads.map(step => step.with?.name).sort()).toEqual(['release-mac-arm64', 'release-mac-x64', 'release-win-x64'])
    expect(downloads.every(step => !step.with?.pattern)).toBe(true)
  })
  it('publishes a first release even when gh writes a JSON error body for latest HTTP404', async () => {
    const require = createRequire(import.meta.url)
    const yaml = require('js-yaml') as { load(value: string): { jobs: { publish: { steps: { name?: string; run?: string }[] } } } }
    const workflow = yaml.load(readFileSync(resolve('.github/workflows/release.yml'), 'utf8'))
    const step = workflow.jobs.publish.steps.find(s => s.name === 'Publish one complete release')!.run!
    const directory = await mkdtemp(join(tmpdir(), 'wmc-first-release-')); dirs.push(directory)
    const gitPath = process.platform === 'win32' ? execFileSync('where.exe', ['git.exe'], { encoding: 'utf8' }).trim().split(/\r?\n/)[0] : ''
    const bash = process.platform === 'win32' ? [resolve(dirname(gitPath), '../bin/bash.exe'), resolve(dirname(gitPath), '../../bin/bash.exe')].find(existsSync)! : '/bin/bash'
    const harness = `set -e\ngh() {\n if [ "$1" = "release" ] && [ "$2" = "view" ]; then return 1; fi\n if [ "$1" = "api" ]; then echo '{"message":"Not Found"}'; echo 'gh: Not Found (HTTP 404)' >&2; return 1; fi\n if [ "$1" = "release" ] && [ "$2" = "edit" ]; then echo "PUBLISHED:$*"; fi\n return 0\n}\nnode() { if [ "$1" = "tools/release-policy.mjs" ]; then shift; command node "$POLICY_PATH" "$@"; else command node "$@"; fi; }\n${step}`
    const output = execFileSync(bash, ['-c', harness], { cwd: directory, encoding: 'utf8', env: { ...process.env, RELEASE_TAG: 'v0.3.0', GITHUB_REPOSITORY: 'ZCchou/writer-may-cry', POLICY_PATH: resolve('tools/release-policy.mjs') } })
    expect(output).toContain('PUBLISHED:release edit v0.3.0 --draft=false --latest=true')
  })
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
