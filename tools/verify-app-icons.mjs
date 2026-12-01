import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { log } from 'node:console'
import process from 'node:process'

const [platform, directory] = process.argv.slice(2)
if (!['win', 'mac'].includes(platform) || !directory) throw new Error('Usage: verify-app-icons.mjs win|mac <unpacked-directory|app-bundle>')
let resources
if (platform === 'win') {
  const icon = readFileSync('assets/branding/icon.ico')
  if (icon.readUInt16LE(0) !== 0 || icon.readUInt16LE(2) !== 1) throw new Error('Invalid Windows ICO')
  const frames = Array.from({ length: icon.readUInt16LE(4) }, (_, i) => {
    const entry = 6 + i * 16
    const length = icon.readUInt32LE(entry + 8)
    const offset = icon.readUInt32LE(entry + 12)
    return icon.subarray(offset, offset + length)
  }).sort((a, b) => b.length - a.length)
  // Resource editing copies ICO frame bytes into RT_ICON resources verbatim.
  if (!frames[0] || frames[0].length < 1000 || !readFileSync(join(directory, 'Writer May Cry.exe')).includes(frames[0])) {
    throw new Error('WMC icon was not embedded in the Windows executable')
  }
  resources = join(directory, 'resources')
} else {
  resources = join(directory, 'Contents', 'Resources')
  const plist = readFileSync(join(directory, 'Contents', 'Info.plist'), 'utf8')
  const filename = plist.match(/<key>CFBundleIconFile<\/key>\s*<string>([^<]+)<\/string>/)?.[1]
  if (!filename || filename.includes('/') || filename.includes('..')) throw new Error('Invalid Mac bundle icon entry')
  const iconFile = filename.endsWith('.icns') ? filename : filename + '.icns'
  if (!readFileSync(join(resources, iconFile)).equals(readFileSync('assets/branding/icon.icns'))) throw new Error('Mac bundle does not contain the WMC icon')
}
if (!readFileSync(join(resources, 'branding', 'icon.png')).equals(readFileSync('assets/branding/icon.png'))) throw new Error('Runtime WMC icon missing or altered')
if (!readFileSync(join(resources, 'licenses', 'UnifrakturCook-OFL.txt')).equals(readFileSync('src/renderer/src/assets/fonts/OFL.txt'))) throw new Error('Font license missing from package')
log('WMC application icon and font license: verified')
