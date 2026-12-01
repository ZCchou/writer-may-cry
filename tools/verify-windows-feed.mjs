import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { log } from 'node:console'
import { URL } from 'node:url'
import yaml from 'js-yaml'

const directory = process.argv[2] ?? 'dist'
const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
const expected = `Writer-May-Cry-${version}-win-x64.exe`
const manifest = yaml.load(readFileSync(join(directory, 'latest.yml'), 'utf8'))
if (manifest.version !== version || !Array.isArray(manifest.files) || manifest.files.length !== 1) throw new Error('Invalid Windows update version/files')
const entry = manifest.files[0]
if (entry.url !== expected) throw new Error('Updater files[] must name the expected Windows installer')
const bytes = readFileSync(join(directory, expected))
const hash = createHash('sha512').update(bytes).digest('base64')
if (entry.sha512 !== hash || entry.size !== bytes.length) throw new Error('Updater files[] checksum/size mismatch')
if ((manifest.path && manifest.path !== expected) || (manifest.sha512 && manifest.sha512 !== hash)) throw new Error('Legacy updater metadata mismatch')
log('Windows installer and latest.yml files[] SHA512/size/version: verified')
