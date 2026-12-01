import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { log } from 'node:console'
import { URL } from 'node:url'
const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
const directory = process.argv[2] ?? 'release-assets'
const required = [`Writer-May-Cry-${version}-win-x64.exe`, `Writer-May-Cry-${version}-mac-arm64.dmg`, `Writer-May-Cry-${version}-mac-x64.dmg`, 'latest.yml']
const files = readdirSync(directory)
for (const file of required) {
  if (!files.includes(file) || !readFileSync(join(directory, file)).length) throw new Error(`Incomplete release: ${file}`)
}
log('Windows, both Mac architectures and updater manifest: complete')
