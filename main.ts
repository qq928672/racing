import {
  actions,
  labels,
  editor,
  primary,
  keyText,
} from './src/game/controls/bindings.ts'
import { conditions } from './src/game/tracks/weather.ts'
import zones from './src/game/tracks/zones.json' with { type: 'json' }
import { install, keys, pressed, down } from './src/game/controls/index.ts'
import {
  Race,
  step,
  specs,
  road,
  track,
  tracks,
  select,
  bend,
  L,
} from './race.ts'
import { setup } from './src/render/view.ts'
import { Motor } from './audio.ts'
const $ = (s: string) => document.querySelector<HTMLElement>(s)!
const main = $('main'),
  hud = $('#hud'),
  debug = $('pre'),
  canvas = document.querySelector('canvas')!
let screen = 'loading',
  resumeTo = '',
  chosen = 0,
  grid: number[] = [],
  type = 0,
  r: Race,
  motor = new Motor(),
  view: Awaited<ReturnType<typeof setup>>
const read = (k: string, d: number) => {
  try {
    return Number(localStorage.getItem('corner.rush.' + k) ?? d)
  } catch {
    return d
  }
}
const save = (k: string, n: number) => {
  try {
    localStorage.setItem('corner.rush.' + k, String(n))
  } catch {}
}
const levels = ['休閒', '標準', '高手']
let difficulty = read('ai', 1)
let quality = read('quality', 1),
  vol = read('volume', 0.45),
  shake = read('shake', 1),
  reduce = read('reduce', 0),
  mute = read('mute', 0)
let mirror = read('mirror', 1)
let timer = 3,
  acc = 0,
  last = performance.now(),
  prev: number[][] = [],
  frames: number[] = [],
  record = false
const bench = import.meta.env.DEV && location.search.includes('bench')
function fmt(t: number) {
  return t >= 99999
    ? '--:--.---'
    : Math.floor(t / 60)
        .toString()
        .padStart(2, '0') +
        ':' +
        (t % 60).toFixed(3).padStart(6, '0')
}
const brand = '<div class="brand"><i></i> 街角大競速</div>'
const base = import.meta.env.BASE_URL + 'assets/'
const preview = (i: number) => base + 'tracks/' + tracks[i].id + '/preview.jpg'
function routeSvg(i: number) {
  const line = tracks[i].line,
    x = line.map((p) => p[0]),
    z = line.map((p) => p[1]),
    x0 = Math.min(...x),
    y0 = Math.min(...z),
    w = Math.max(...x) - x0,
    h = Math.max(...z) - y0
  return (
    '<svg class="route" viewBox="' +
    [x0 - 12, y0 - 12, w + 24, h + 24].join(' ') +
    '"><polyline stroke="#fff" vector-effect="non-scaling-stroke" stroke-width="4" fill="none" stroke-linejoin="round" points="' +
    line.map((p) => p[0] + ',' + p[1]).join(' ') +
    '"/><circle r="' +
    Math.max(w, h) * 0.045 +
    '" fill="#e2ff39"/></svg>'
  )
}
function pick(i: number) {
  chosen = (i + tracks.length) % tracks.length
  const t = tracks[chosen]
  main
    .querySelectorAll('.card')
    .forEach((c, j) => c.classList.toggle('selected', chosen === j))
  $('.hero').style.backgroundImage =
    'linear-gradient(90deg,#030c23e6,transparent 68%),url("' +
    preview(chosen) +
    '")'
  $('.hero').innerHTML =
    '<div class="stamp">COURSE　0' +
    (chosen + 1) +
    '　／　' +
    (t.id === 'airport' ? '單程登機' : t.laps === 1 ? '單趟下坡' : '三圈競速') +
    ' ・ ' +
    t.L +
    ' m</div><h2>' +
    t.name +
    '</h2><div>' +
    t.terrain +
    '</div><div class="pb">個人最佳　' +
    fmt(read(t.id + '.v2.' + difficulty + '.total', 99999)) +
    '</div>' +
    routeSvg(chosen)
}
const button = (act: string, name: string, cls = '') =>
  `<button data-act="${act}" class="${cls}">${name}</button>`
const back = button('back', '‹　返回', 'link')
let editorKey: ((e: KeyboardEvent) => void) | undefined
const help = () =>
  '<div class="keys">' +
  actions
    .map((a) => '<span><b>' + keyText(a) + '</b> ' + labels[a] + '</span>')
    .join('') +
  '</div>'
const tips = () =>
  '<p>時速 26 以上，轉向並按住 ' +
  primary('drift') +
  ' 甩尾。<br>反打收角，集滿電能按 ' +
  primary('boost') +
  ' 加速。</p>'
function clear() {
  keys.clear()
  pressed.clear()
  acc = 0
}
function page(name: string) {
  clear()
  main.querySelector('video')?.pause()
  editorKey = undefined
  screen = name
  main.hidden = false
  hud.hidden = true
  motor.motor(0)
  let body = '',
    title = '',
    foot = back
  main.className = name
  if (name === 'home') {
    main.innerHTML =
      '<div class="cover" style="background-image:url(' +
      base +
      'shared/cover.jpg)">' +
      (quality && !reduce
        ? '<video loop muted playsinline autoplay poster="' +
          base +
          'shared/cover.jpg" src="' +
          base +
          'shared/cover.webm"></video>'
        : '') +
      '</div><article><div class="kicker"><i></i> CORNER　RUSH</div><h1>街角<span>大競速</span></h1>' +
      button('select', '開始競速 <strong>❯❯</strong>', 'primary') +
      button('settings', '設定', 'link') +
      '</article>'
    return
  }
  if (name === 'select') {
    if (view) {
      r.physics.dispose()
      view.dispose()
      view = undefined!
    }
    main.innerHTML =
      brand +
      '<div class="hero"></div><div class="cards">' +
      tracks
        .map((t, i) =>
          button(
            'map' + i,
            '<img src="' +
              preview(i) +
              '"><div>' +
              t.name +
              '</div><small>難度　' +
              '◆'.repeat(t.difficulty) +
              '◇'.repeat(4 - t.difficulty) +
              '</small>',
            'card',
          ),
        )
        .join('') +
      '</div><nav>' +
      back +
      '<small>← →　選擇賽道</small><div class=levels>AI 難度　' +
      levels
        .map((label, i) =>
          button('level' + i, label, i === difficulty ? 'selected' : ''),
        )
        .join('') +
      '</div>' +
      button('load', '開始競速　❯', 'primary') +
      '</nav>'
    pick(chosen)
    return
  } else if (name === 'pause') {
    title = '已暫停'
    body =
      button('resume', '繼續比賽', 'primary') +
      button('start', '重賽') +
      button('select', '更換賽道') +
      button('settings', '設定') +
      help()
    foot = ''
  } else if (name === 'bindings') {
    title = '按鍵設定'
    body =
      '<div class="bindingHead"><span>操作</span><span>主按鍵</span><span>備用鍵</span></div><div class="bindingRows"></div><p role="status"></p><div class="bindingFoot">' +
      button('cancel', '取消') +
      button('defaults', '恢復預設') +
      button('apply', '儲存設定', 'primary') +
      '</div>'
    foot = ''
  } else if (name === 'settings') {
    title = '設定'
    body =
      button('bindings', '按鍵設定　›', 'primary') +
      '<label>音量　<input type="range" max="100" value="' +
      vol * 100 +
      '"></label>' +
      button('mirror', '後照鏡　' + (mirror ? '開' : '關')) +
      button('mute', '靜音　' + (mute ? '開' : '關')) +
      button('quality', '畫質　' + ['低', '中', '高'][quality]) +
      button('shake', '鏡頭震動　' + (shake ? '開' : '關')) +
      button('reduce', '減少動態　' + (reduce ? '開' : '關')) +
      help() +
      tips()
  } else if (name === 'help') {
    title = '操作說明'
    body =
      help() +
      tips() +
      '<p>急彎前請先減速。重置須等待 1.25 秒。<br>上方為即時後照鏡。小地圖上的黃綠箭頭是你。</p>'
  } else if (name === 'finish') {
    let c = r.cars[0]
    title =
      track.id === 'airport' ? '成功登機' : '第 ' + r.rank(c) + ' 名　/　6'
    body =
      '<h3>' +
      fmt(c.finish) +
      (record ? '　新紀錄' : '') +
      '</h3><p>' +
      track.name +
      '　/　' +
      specs[type].name +
      (track.id === 'airport'
        ? '<br>第 ' + r.rank(c) + ' 名　/　6　　登機時間　'
        : track.laps === 1
          ? '<br>下坡時間　'
          : '<br>最佳單圈　') +
      fmt(Math.min(...c.laps)) +
      '<br>個人最佳總時間　' +
      fmt(read(track.id + '.v2.' + difficulty + '.total', 99999)) +
      '</p>' +
      button('start', '重賽', 'primary')
    foot = button('select', '更換賽道', 'link')
  }
  main.innerHTML =
    brand +
    '<article><div class="kicker">CORNER RUSH　/　' +
    name.toUpperCase() +
    '</div><h2>' +
    title +
    '</h2>' +
    body +
    foot +
    '</article>'
  if (name === 'bindings')
    editorKey = editor(main.querySelector('article')!, () => page('settings'))
}
function run(which: string) {
  clear()
  main.hidden = true
  hud.hidden = false
  screen = which
  last = performance.now()
}
let weatherSeed = 0.33
function start() {
  if (screen !== 'loading') r?.physics.dispose()
  type = grid[0]
  r = new Race(0, type, 6, grid, difficulty)
  r.weatherSeed = weatherSeed
  main.dataset.grid = grid.join(',')
  r.sound = (e) => motor.tone(e)
  prev = r.cars.map((c) => [c.s, c.x, c.h])
  timer = 3
  frames = []
  sectors = []
  record = false
  run('count')
  main.className = 'playing'
  motor.tone('count')
}
let returnPage = 'home'
main.onclick = (e) => {
  let act = (e.target as Element).closest('button')?.dataset.act
  if (!act) return
  if (act === 'retry') return location.reload()
  motor.init(mute ? 0 : vol)
  motor.tone('click')
  if (act === 'settings') returnPage = screen
  if (act === 'bindings') return page('bindings')
  if (act === 'load') return load()
  if (act.startsWith('level')) {
    difficulty = +act.slice(-1)
    save('ai', difficulty)
    return page('select')
  }
  if (act.startsWith('map')) return pick(Number(act.slice(3)))
  if (act === 'start') return start()
  if (act === 'resume') return run(resumeTo)
  if (act === 'back') return page(screen === 'settings' ? returnPage : 'home')
  if (screen === 'settings') {
    if (act === 'quality') {
      quality = (quality + 1) % 3
      view?.resize(quality)
    }
    if (act === 'shake') shake = 1 - shake
    if (act === 'reduce') reduce = 1 - reduce
    if (act === 'mirror') mirror = 1 - mirror
    if (act === 'mute') mute = 1 - mute
    motor.master!.gain.value = mute ? 0 : vol
    for (let [k, v] of Object.entries({ quality, shake, reduce, mute, mirror }))
      save(k, v)
    return page('settings')
  }
  page(act)
}
main.oninput = (e) => {
  vol = +(e.target as HTMLInputElement).value / 100
  save('volume', vol)
  motor.master!.gain.value = mute ? 0 : vol
}
function pause() {
  clear()
  if (main.hidden) {
    resumeTo = screen
    page('pause')
  }
}
install(
  pause,
  () => run(resumeTo),
  () => screen === 'pause',
  () => main.hidden,
  (e) => {
    if (!editorKey) return false
    editorKey(e)
    return true
  },
  () => (debug.hidden = !debug.hidden),
)
function update() {
  if (screen === 'count') {
    let before = Math.ceil(timer)
    timer -= step
    if (timer <= 0) {
      screen = 'race'
      motor.tone('go')
    } else if (Math.ceil(timer) !== before) motor.tone('count')
    pressed.clear()
    return
  }
  r.cars.forEach((c, i) => {
    prev[i][0] = c.s
    prev[i][1] = c.x
    prev[i][2] = c.h
  })
  let c = r.cars[0],
    lap = c.lap
  r.tick(
    {
      turn: +down('right') - +down('left'),
      gas: down('gas'),
      brake: down('brake'),
      drift: down('drift'),
      boost: down('boost', pressed),

      reset: down('reset', pressed),
    },
    bench,
  )
  pressed.clear()
  if (c.lap > lap) {
    if (!bench)
      save(
        track.id + '.v2.' + difficulty + '.lap',
        Math.min(
          c.laps.at(-1)!,
          read(track.id + '.v2.' + difficulty + '.lap', 99999),
        ),
      )
    if (c.finish) {
      record = c.finish < read(track.id + '.v2.' + difficulty + '.total', 99999)
      if (record && !bench)
        save(track.id + '.v2.' + difficulty + '.total', c.finish)
      page('finish')
      if (bench)
        console.log(
          'BENCH ' +
            JSON.stringify({
              id: track.id,
              grid,
              mirror,
              cars: r.cars.map((b) => ({
                finishSeconds: b.finish || null,
                metres: b.progress,
              })),
              stats: stats(),
              sectors: sectors.map(
                (a) =>
                  Math.round((10000 * a.length) / a.reduce((x, y) => x + y)) /
                  10,
              ),
              mem: view.renderer.info.memory,
            }),
        )
    }
  }
}
function stats() {
  let a = frames.slice().sort((a, b) => a - b),
    avg = (v: number[]) => v.reduce((x, y) => x + y, 0) / v.length
  return {
    fps: 1000 / avg(a),
    low: 1000 / avg(a.slice(-Math.ceil(a.length * 0.01))),
    p95: a[Math.floor(a.length * 0.95)],
    n: a.length,
  }
}
function display() {
  let c = r.cars[0],
    s = c.s,
    dir = bend(s + 7, 18)
  if (screen === 'race') motor.music(r.time)
  $('#score').innerHTML =
    '<b>' +
    r.rank(c) +
    '</b> / 6　　' +
    (track.laps === 1
      ? (track.id === 'airport' ? '登機 ' : '下坡 ') +
        Math.max(0, Math.floor((s / L) * 100)) +
        '%'
      : 'LAP ' + (c.lap + 1) + ' / 3') +
    '<aside>' +
    fmt(r.time) +
    '</aside>'
  let label = ''
  if (screen === 'race') {
    if (track.id === 'summit') {
      const sky = conditions(s, r.weatherSeed)
      label =
        '近光燈　／　' +
        (s >= 985 && s <= 1210
          ? '隧道'
          : sky.fog > 0.19
            ? '濃霧・減速'
            : sky.rain > 0.1
              ? '降雨・路滑'
              : sky.wet > 0.1
                ? '濕滑'
                : '晴夜')
    } else if (track.id === 'airport')
      label = 'A08　最後登機　' + Math.ceil(L - s) + ' m'
    else if (track.id === 'office' || track.id === 'market') {
      const list = zones[track.id]
      label = String(
        (list.filter((z) => s >= Number(z[0])).at(-1) ?? list[0])[1],
      )
    }
  }
  $('#district').textContent = label
  const reveal = screen === 'count' && Math.ceil(timer) === 2
  $('#reveal').textContent = reveal
    ? specs[type].name + '　·　' + specs[type].tag
    : ''
  $('#hint').classList.toggle('big', screen === 'count' || r.time < 0.72)
  $('#hint').textContent =
    screen === 'count'
      ? String(Math.ceil(timer))
      : r.time < 0.72
        ? 'GO!'
        : c.wait
          ? '重置中'
          : c.stuck > 2 || Math.abs(c.h) > 1.8
            ? primary('reset') + '　回檢查點'
            : track.cross.some((m) => m > s && m - s < 36)
              ? '注意行人'
              : Math.abs(s - track.branch + 35) < 11
                ? '右側近道'
                : Math.abs(dir) > 0.022
                  ? dir > 0
                    ? '❯❯'
                    : '❮❮'
                  : ''
  hud.className =
    (c.boost ? 'boosting ' : c.drift ? 'sliding ' : '') +
    (c.shock > 0.14 ? 'impact' : '')
  $('#feedback').textContent =
    screen !== 'race'
      ? ''
      : c.shock > 0.14
        ? '碰撞'
        : c.boost
          ? '電能爆發'
          : c.drift
            ? '甩尾  ' + Math.round(Math.abs(c.slip) * 57.296) + '°'
            : c.energy === 1
              ? primary('boost') + '  加速'
              : ''
  $('#power').innerHTML =
    '<span>' +
    (c.boost
      ? '加速　' + c.boost.toFixed(1) + ' s'
      : c.energy === 1
        ? primary('boost') + '　加速'
        : (c.drift
            ? '甩尾 ' + Math.round((Math.abs(c.slip) * 180) / Math.PI) + '°　'
            : '⚡ ') +
          Math.floor(c.energy * 100) +
          '%') +
    '</span><div><i style="width:' +
    100 * c.energy +
    '%"></i></div><aside>' +
    Math.round(Math.abs(c.v) * 3.6) +
    ' km/h</aside>'
  motor.motor(Math.abs(c.v), c.drift, road(c.s).w < 4)
}
let sectors: number[][] = []
let measure = 0
function frame(now: number) {
  if (screen === 'error') return
  let ms = Math.max(0.001, now - last),
    dt = Math.min(ms / 1000, 0.1)
  last = now
  if (screen === 'race') {
    frames.push(ms)
    if (bench)
      (sectors[Math.max(0, Math.floor(r.cars[0].s / 100))] ??= []).push(ms)
  }
  if (main.hidden) {
    acc += Math.max(0, dt)
    while (acc >= step && main.hidden) {
      acc -= step
      update()
    }
    if (main.hidden) display()
  }
  if (main.hidden)
    view.draw(
      r,
      !main.hidden,
      type,
      prev,
      acc / step,
      dt,
      !!reduce,
      !!shake,
      !!mirror,
      screen === 'count' ? timer : 0,
    )
  if (view && !debug.hidden && now - measure > 400) {
    measure = now
    let { calls, triangles } = view.renderer.info.render,
      st = stats()
    debug.textContent = `${st.fps.toFixed(1)} FPS   ${ms.toFixed(1)} ms\n${calls} calls   ${triangles} tris\n1% ${st.low.toFixed(1)}   P95 ${st.p95?.toFixed(1)} ms\n${r.cars[0].s.toFixed(0)} / ${L} m`
  }
  requestAnimationFrame(frame)
}
function fail(e: unknown) {
  screen = 'error'
  motor.motor(0)
  hud.hidden = true
  main.hidden = false
  main.innerHTML =
    '<article><h2>載入失敗</h2><p></p>' +
    button('retry', '重新載入', 'primary') +
    '</article>'
  main.querySelector('p')!.textContent = String(e)
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  fail('繪圖環境已遺失，請重新載入。')
})
import { initPhysics } from './src/game/physics/index.ts'

async function load() {
  if (screen === 'loading') return
  clear()
  screen = 'loading'
  main.className = 'loading'
  main.innerHTML =
    '<article><div class="kicker">LOADING　／　0' +
    (chosen + 1) +
    '</div><h2>' +
    tracks[chosen].name +
    '</h2><p>準備起跑格…</p></article>'
  const t = tracks[chosen],
    path = base + 'tracks/' + t.id + '/'
  weatherSeed = bench ? 0.33 : Math.random()
  grid = bench
    ? [5, 0, 1, 2, 3, 4]
    : Array.from({ length: 6 }, () => Math.floor(Math.random() * specs.length))
  try {
    const [route, buffer] = await Promise.all([
      fetch(path + 'route.json').then((a) => a.json()),
      fetch(path + 'collision.glb').then((a) => a.arrayBuffer()),
    ])
    if (route.id !== t.id) throw Error('賽道路線不符')
    select(route)
    await initPhysics(buffer)
    view = await setup(canvas)
    view.resize(quality)
    start()
    display()
    view.draw(r, false, type, prev, 1, 0.016, !!reduce, false, false, 3)
    last = performance.now()
    if (document.hidden) pause()
  } catch (e) {
    fail(e)
  }
}
window.addEventListener('keydown', (e) => {
  if (screen !== 'select') return
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault()
    pick(chosen + (e.code === 'ArrowRight' ? 1 : -1))
  } else if (
    e.code === 'Enter' &&
    document.activeElement?.getAttribute('data-act') !== 'back'
  ) {
    e.preventDefault()
    main.querySelector<HTMLButtonElement>('[data-act=load]')!.click()
  } else if (e.code === 'Escape') page('home')
})
page('home')
requestAnimationFrame(frame)
if (bench) {
  chosen = Number(new URLSearchParams(location.search).get('bench') || 0)
  load()
}
