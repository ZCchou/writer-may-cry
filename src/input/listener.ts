import { uIOhook, UiohookKey } from 'uiohook-napi'
import { IndependentKeys } from '../core/independent-keys'

const parent = process.parentPort
const keys = new IndependentKeys()
const clock = () => Number(process.hrtime.bigint()) / 1e6
const darwinModifiers = new Set<number>([
  UiohookKey.Shift, UiohookKey.ShiftRight, UiohookKey.Ctrl, UiohookKey.CtrlRight,
  UiohookKey.Alt, UiohookKey.AltRight, UiohookKey.Meta, UiohookKey.MetaRight
])
try {
  uIOhook.on('keydown', event => {
    const pressed = process.platform === 'darwin' && darwinModifiers.has(event.keycode)
      ? keys.modifierTransition(event.keycode) : keys.down(event.keycode)
    if (pressed) parent?.postMessage({ type: 'press', at: clock() })
  })
  uIOhook.on('keyup', event => keys.up(event.keycode))
  parent?.on('message', event => {
    if (event.data === 'stop') {
      keys.clear()
      uIOhook.stop()
      process.exit(0)
    }
  })
  uIOhook.start()
  parent?.postMessage({ type: 'ready' })
} catch (error) {
  parent?.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'Native keyboard listener failed' })
  process.exitCode = 1
}
