import { bindings, type Action } from './bindings.ts'
export const keys = new Set<string>(),
  pressed = new Set<string>()
export function install(
  pause: () => void,
  resume: () => void,
  paused: () => boolean,
  active: () => boolean,
  editorKey: (e: KeyboardEvent) => boolean,
  toggleDebug: () => void,
) {
  window.onblur = pause
  document.onvisibilitychange = () => {
    if (document.hidden) pause()
  }
  window.onkeydown = (e) => {
    if (editorKey(e)) return
    if ((active() || paused()) && bindings.debug.includes(e.code)) {
      e.preventDefault()
      if (!e.repeat) toggleDebug()
      return
    }
    if ((active() || paused()) && bindings.pause.includes(e.code)) {
      e.preventDefault()
      if (e.repeat) return
      if (paused()) resume()
      else pause()
      return
    }
    if (!active()) return
    e.preventDefault()
    if (!e.repeat) {
      keys.add(e.code)
      pressed.add(e.code)
    }
  }
  window.onkeyup = (e) => keys.delete(e.code)
}
export const down = (action: Action, set = keys) => {
  const [a, b] = bindings[action]
  return set.has(a) || (!!b && set.has(b))
}
