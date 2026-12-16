export const labels = {
  gas: '油門',
  brake: '煞車・倒車',
  left: '左轉',
  right: '右轉',
  drift: '甩尾',
  boost: '電能加速',
  reset: '回檢查點',
  pause: '暫停・繼續',
  debug: '效能面板',
}
export type Action = keyof typeof labels
export const actions = Object.keys(labels) as Action[]
type Layout = Record<Action, [string, string]>
const defaults: Layout = {
  gas: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  drift: ['Space', ''],
  boost: ['ShiftLeft', 'ShiftRight'],
  reset: ['KeyR', ''],
  pause: ['Escape', ''],
  debug: ['F3', ''],
}
const names: Record<string, string> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ShiftLeft: '左 Shift',
  ShiftRight: '右 Shift',
  ControlLeft: '左 Ctrl',
  ControlRight: '右 Ctrl',
  AltLeft: '左 Alt',
  AltRight: '右 Alt',
  Escape: 'Esc',
  Space: 'Space',
  Enter: 'Enter',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Backquote: '`',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Insert: 'Insert',
  Home: 'Home',
  End: 'End',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
  CapsLock: 'Caps Lock',
  Tab: 'Tab',
}
export function display(code: string) {
  return Object.hasOwn(names, code)
    ? names[code]
    : code.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ')
}
export const supported = (code: string) =>
  Object.hasOwn(names, code) ||
  /^(Key[A-Z]|Digit\d|F([1-9]|1[0-2])|Numpad(\d|Add|Subtract|Multiply|Decimal|Divide|Enter))$/.test(
    code,
  )
const storage = 'corner.rush.keyboard.v1'
function load(): Layout {
  try {
    const data = JSON.parse(localStorage.getItem(storage) || 'null')
    const used = new Set<string>()
    for (const action of actions) {
      const pair = data?.[action]
      if (!Array.isArray(pair) || pair.length !== 2 || !pair[0]) return defaults
      for (const code of pair) {
        if (code === '') continue
        if (typeof code !== 'string' || !supported(code) || used.has(code))
          return defaults
        used.add(code)
      }
    }
    return data
  } catch {
    return defaults
  }
}
export let bindings = load()
export const keyText = (action: Action) =>
  bindings[action].filter(Boolean).map(display).join(' / ')
export const primary = (action: Action) => display(bindings[action][0])
export function editor(root: HTMLElement, back: () => void) {
  let draft = structuredClone(bindings)
  let waiting: { action: Action; slot: number } | undefined
  const rows = root.querySelector<HTMLElement>('.bindingRows')!
  const status = root.querySelector<HTMLElement>('[role=status]')!
  function draw(
    note = '點選欄位後按下新鍵。按 Esc 取消輸入，× 可移除備用鍵。',
  ) {
    status.textContent = note
    rows.innerHTML = actions
      .map(
        (action) =>
          '<span>' +
          labels[action] +
          '</span>' +
          draft[action]
            .map((code, slot) => {
              const active = waiting?.action === action && waiting.slot === slot
              return (
                '<button data-bind="' +
                action +
                '" data-slot="' +
                slot +
                '" aria-label="' +
                labels[action] +
                (slot ? '備用鍵' : '主按鍵') +
                '" class="' +
                (active ? 'active' : '') +
                '">' +
                (active ? '請按鍵…' : display(code) || '＋') +
                '</button>'
              )
            })
            .join('') +
          '<button data-remove="' +
          action +
          '" aria-label="移除' +
          labels[action] +
          '備用鍵" ' +
          (draft[action][1] ? '' : 'disabled') +
          '>×</button>',
      )
      .join('')
  }
  draw()
  root.onclick = (e) => {
    const btn = (e.target as Element).closest('button')
    if (!btn) return
    e.stopPropagation()
    const { bind, slot, remove, act } = btn.dataset
    waiting = undefined
    if (bind) waiting = { action: bind as Action, slot: Number(slot) }
    if (remove) draft[remove as Action][1] = ''
    if (act === 'cancel') return back()
    if (act === 'defaults') draft = structuredClone(defaults)
    if (act === 'apply') {
      try {
        localStorage.setItem(storage, JSON.stringify(draft))
      } catch {
        return draw('無法儲存，請允許此網站使用本機儲存空間。')
      }
      bindings = draft
      return back()
    }
    draw(
      act === 'defaults' ? '已載入預設配置，按「儲存設定」套用。' : undefined,
    )
    if (bind === 'pause')
      status.textContent =
        '按下要用於暫停的鍵，可使用 Esc。點其他欄位切換操作。'
    if (bind) rows.querySelector<HTMLButtonElement>('.active')?.focus()
  }
  return (e: KeyboardEvent) => {
    if (!waiting) {
      if (e.code === 'Escape' && !e.repeat) back()
      return
    }
    e.preventDefault()
    if (e.repeat) return
    const { action, slot } = waiting
    const code = e.code
    if (code === 'Escape' && action !== 'pause') {
      waiting = undefined
      return draw()
    }
    if (!supported(code)) {
      status.textContent = '此按鍵無法使用，請換一個鍵。'
      return
    }
    const owner = actions.find((a) => draft[a].includes(code))
    if (owner && owner !== action) {
      status.textContent =
        display(code) +
        ' 已用於「' +
        labels[owner] +
        '」，請換鍵或先修改該操作。'
      return
    }
    if (owner && draft[action][slot] !== code) {
      if (!draft[action][1]) {
        status.textContent = '此鍵已是主按鍵，請選擇其他備用鍵。'
        return
      }
      draft[action].reverse()
    } else draft[action][slot] = code
    waiting = undefined
    draw(labels[action] + '　' + display(code) + '　·　按「儲存設定」套用。')
    rows
      .querySelector<HTMLButtonElement>(
        '[data-bind="' + action + '"][data-slot="' + slot + '"]',
      )
      ?.focus()
  }
}
