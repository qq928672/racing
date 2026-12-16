import * as T from 'three'
import { pos, yaw, track, road, L } from '../../race.ts'
import zones from '../game/tracks/zones.json' with { type: 'json' }
import { texture } from './course.ts'
const shops = [
  ['阿玉水果', '溪口青菜', '山腳柑仔店', '林家鮮果', '小農直送', '當季蔬菜'],
  ['現蒸肉包', '古早味豆花', '阿伯麵線', '手工水餃', '大灶肉圓', '蘿蔔糕'],
  ['活跳海蝦', '東港鮮魚', '現撈小卷', '澎湖海味', '今日鮮魚'],
  ['產地直送', '冷藏集貨'],
  ['滿天星花舖', '小春花坊', '山茶花舍', '日光植栽'],
  ['烏龍茶行', '春日餅舖', '老街麻糬', '黑糖粉圓', '手工鳳梨酥'],
]
export function neighborhood(scene: T.Scene) {
  const market = track.id === 'market'
  const airport = track.id === 'airport'
  const districts = airport
    ? zones.airport
    : market
      ? zones.market
      : zones.office
  let seed = 331
  const rnd = () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  const people = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 7),
    new T.MeshLambertMaterial(),
    6000,
  )
  let count = 0
  const matrix = new T.Object3D()
  function crowd(s: number, x: number, partY: number, shirt: number) {
    const pivot = pos(s, x)
    function shape(
      d: number,
      y: number,
      a: number,
      b: number,
      tint: number,
      z = 0,
    ) {
      matrix.position.copy(pivot)
      matrix.position.y += y + partY
      matrix.rotation.set(0, -yaw(s), 0)
      matrix.translateZ(d)
      matrix.translateX(z * Math.sign(x))
      matrix.scale.set(a, b, a)
      matrix.updateMatrix()
      people.setMatrixAt(count, matrix.matrix)
      people.setColorAt(count++, new T.Color(tint))
    }
    let skin = [0xcd8959, 0xe6ac7a, 0xf4bf8a][Math.floor(rnd() * 3)]
    for (const k of [-1, 1]) {
      shape(0.104 * k, 0.46, 0.093, 0.47, 0x273443)
      shape(0.212 * k, 1.12, 0.078, 0.29, shirt)
      shape(0.21 * k, 1.02, 0.067, 0.15, skin, -0.085)
    }
    shape(0, 1.08, 0.245, 0.422, shirt)
    shape(0, 1.59, 0.157, 0.199, skin)
    shape(0, 1.699, 0.164, 0.116, 0x281f21, 0.038)
    if (market && rnd() > 0.42) {
      shape(0, 1.76, 0.213, 0.055, 0xfad399)
      shape(0, 1.81, 0.134, 0.072, 0xfad399)
    }
  }
  // Pack all of the hand-lettered stall fronts and department signs in one texture.
  const rects = new Map<string, number>(),
    uv: number[] = [],
    verts: number[] = []
  const atlas = texture(2048, 2048, () => {})
  const g = (atlas.image as HTMLCanvasElement).getContext('2d')!
  function sign(
    s: number,
    x: number,
    h: number,
    w: number,
    d: number,
    name: string,
    subtitle: string,
    col: string,
    turn = 0,
  ) {
    const key = name + subtitle
    if (!rects.has(key)) {
      let n = rects.size
      rects.set(key, n)
      g.save()
      g.translate((n % 4) * 512, Math.floor(n / 4) * 128)
      g.fillStyle = '#' + col
      g.fillRect(0, 0, 512, 128)
      g.strokeStyle = '#fff9'
      g.lineWidth = 2
      g.strokeRect(6, 6, 500, 116)
      g.fillStyle = '#fff8e6'
      g.textAlign = 'center'
      g.font = '900 69px Microsoft JhengHei,sans-serif'
      g.fillText(name, 256, 79, 454)
      g.font = 'bold 25px Arial'
      g.fillStyle = '#fff3c4'
      g.fillText(subtitle, 256, 111, 460)
      g.restore()
    }
    const n = rects.get(key)!,
      a = yaw(s) + turn,
      origin = pos(s, x)
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 1],
      [0, 1],
      [0, 0],
    ]) {
      verts.push(
        origin.x + (i - 0.5) * w * Math.cos(a),
        origin.y + h + (j - 0.5) * d,
        origin.z + (i - 0.5) * w * Math.sin(a),
      )
      uv.push(
        ((n % 4) * 512 + 2 + i * 508) / 2048,
        1 - (Math.floor(n / 4) * 128 + 126 - j * 124) / 2048,
      )
    }
  }
  const mist: T.Sprite[] = []
  const cotton = texture(64, 64, (c) => {
    let a = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    a.addColorStop(0, '#fff')
    a.addColorStop(1, '#fff0')
    c.fillStyle = a
    c.fillRect(0, 0, 64, 64)
  })
  const glass = new T.MeshPhysicalMaterial({
    color: 0x95d2e5,
    transparent: true,
    opacity: 0.19,
    side: T.DoubleSide,
    depthWrite: false,
    roughness: 0.22,
  })
  const panels = new T.InstancedMesh(new T.PlaneGeometry(4.06, 3.86), glass, 54)
  let pn = 0
  for (let [i, [offset, title, en, col]] of districts.entries()) {
    const s = Number(offset)
    if (airport) continue
    if (!market)
      sign(
        s - 0.29,
        0,
        4.65,
        5.4,
        1.04,
        String(title),
        '0' + (i + 1) + '      /      ' + en,
        String(col),
      )
    else if (i !== 3)
      sign(
        s === 0 ? 15 : s,
        0,
        4.03,
        4.31,
        0.96,
        String(title),
        String(en),
        String(col),
      )
  }
  if (airport) {
    for (let s = 18; s < 205; s += 30) {
      sign(
        s,
        0,
        5.21,
        8.45,
        1.64,
        '出境　→　A08',
        'DEPARTURES       /       GATES  A01 - A12',
        '123954',
      )
      for (let j = 0; j < 5; j++)
        crowd(
          s + j * 1.42,
          7.02 + 0.78 * rnd(),
          0,
          [0x396689, 0xac5d39, 0x865177, 0x756772, 0xdddcc6][j],
        )
    }
    for (let s of [264, 376, 550, 774, 995, 1174, 1340]) {
      let x = road(s).right + 1.65
      sign(
        s,
        x,
        1.35,
        3.11,
        1.12,
        s < 419 ? '行李分揀' : 'A08   ↑',
        s < 419 ? 'BAGGAGE' : 'FINAL CALL',
        '152231',
      )
    }
    sign(
      1436.75,
      0,
      3.73,
      5.92,
      0.78,
      '最後登機　A08',
      'FLIGHT CR 208     /     FINAL CALL',
      '1a3446',
    )
    sign(1514.75, 0, 3.73, 4.59, 0.8, '歡迎登機', 'WELCOME ABOARD', '156557')
  }
  for (let s = 0; !airport && s < L; s += market ? 5 : 4) {
    let zone = districts.filter((d) => s >= Number(d[0])).length - 1
    let color = String(districts[zone][3])
    for (let j of [-1, 1]) {
      let x = j < 0 ? road(s).left : road(s).right
      if (market) {
        if (track.cross.some((m) => Math.abs(m - s) < 3)) continue
        let q = shops[zone],
          name = q[(Math.floor(s / 5) + (j < 0 ? 2 : 0)) % q.length]
        sign(
          s,
          x + j * (zone === 1 ? -1.25 : 0.435),
          2.625,
          3.65,
          0.776,
          name,
          String(districts[zone][2]),
          color,
          (j * Math.PI) / 2,
        )
        if (zone !== 3) {
          sign(
            s - 1.65,
            x + j * 1.59,
            1.83,
            1.59,
            0.514,
            '$ ' + [25, 38, 50, 65, 99][(s / 5) % 5],
            'NT$ ' + [25, 38, 50, 65, 99][(s / 5) % 5] + '   /   EACH',
            color,
          )
          crowd(
            s,
            x + j * 2.96,
            0.12,
            [0xffab34, 0x499a81, 0xaf4959, 0x56264f, 0xefedcf][(s / 5) % 5],
          )
          if (rnd() > 0.32)
            crowd(
              s + 1.36,
              x + j * 0.554,
              0.14,
              rnd() > 0.5 ? 0xdac6a3 : 0x3784b4,
            )
        }
        if (zone === 1 && s % 10 === 0)
          for (let k = 0; k < 3; k++) {
            let obj = new T.Sprite(
              new T.SpriteMaterial({
                map: cotton,
                opacity: 0.42,
                transparent: true,
                depthWrite: false,
              }),
            )
            obj.position.copy(pos(s + k - 1, x + 1.81 * j))
            obj.userData.base = obj.position.y + 1.3
            scene.add(obj)
            mist.push(obj)
          }
      } else {
        if (zone === 3) {
          matrix.position.copy(pos(s + 1.93, x + 0.67 * j))
          matrix.position.y += 2
          matrix.rotation.set(0, -yaw(s) + Math.PI / 2, 0)
          matrix.scale.setScalar(1)
          matrix.updateMatrix()
          panels.setMatrixAt(pn++, matrix.matrix)
        }
        if (s % 12 === 0) {
          let label = [
            '服務台',
            '原型實驗室',
            '伺服器',
            '會議室',
            '今日特餐',
            '檔案庫',
            '色彩研究室',
            '錄影中',
          ][zone]
          sign(
            s,
            x + j * 1.96,
            2.85,
            2.77,
            0.69,
            label,
            String(districts[zone][2]) +
              '   /   ' +
              String(s / 4 + 1).padStart(3, '0'),
            color,
          )
        }
        if (s % 8 === 0 && zone !== 2 && zone !== 7)
          crowd(
            s,
            x + j * 3.69,
            0,
            [0x355572, 0xffffed, 0xb38b75][Math.floor(rnd() * 3)],
          )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  people.count = count
  panels.count = pn
  atlas.anisotropy = 4
  scene.add(
    people,
    panels,
    new T.Mesh(geo, new T.MeshBasicMaterial({ map: atlas, side: T.FrontSide })),
  )
  return (time: number) => {
    mist.forEach((m, i) => {
      let age = (time * 0.64 + i * 0.249) % 1
      m.position.y = m.userData.base + age * 1.57
      m.scale.setScalar(0.35 + age * 0.92)
      m.material.opacity = 0.68 * (1 - age)
    })
  }
}
