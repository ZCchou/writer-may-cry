import semver from 'semver'
import process from 'node:process'
import { log } from 'node:console'

const next = semver.clean(process.argv[2] ?? '')
const previous = process.argv[3] ? semver.clean(process.argv[3]) : null
if (!next || semver.prerelease(next) || (process.argv[3] && !previous)) throw new Error('Invalid stable release version')
log(!previous || semver.gt(next, previous) ? 'true' : 'false')
