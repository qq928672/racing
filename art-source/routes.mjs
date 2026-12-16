import { CatmullRomCurve3, Vector3 } from 'three'
import fs from 'node:fs'
const routes = [
  [
    'garage',
    '百貨公司地下停車場',
    1,
    '收費亭 · B1 柱列 · 螺旋坡道 · 卸貨碼頭 · 充電區',
    [
      [0, 0],
      [0, 34],
      [11, 53],
      [40, 56],
      [63, 46],
      [88, 46],
      [111, 46],
      [127, 39],
      [133, 23],
      [126, 7],
      [110, 1],
      [94, 8],
      [88, 24],
      [94, 40],
      [110, 46],
      [127, 39],
      [133, 23],
      [126, 2],
      [105, -13],
      [74, -13],
      [52, -19],
      [55, -53],
      [90, -69],
      [152, -57],
      [178, -69],
      [178, -97],
      [154, -109],
      [92, -112],
      [63, -145],
      [8, -146],
      [-20, -128],
      [-19, -100],
      [14, -84],
      [18, -62],
      [0, -36],
    ],
  ],
  [
    'market',
    '清晨戶外菜市場',
    2,
    '青果街 · 熟食巷 · 魚市 · 花市 · 茶點街',
    [
      [0, 0],
      [0, 51],
      [7, 71],
      [26, 79],
      [53, 72],
      [83, 74],
      [101, 62],
      [100, 39],
      [79, 22],
      [68, 2],
      [87, -15],
      [110, -24],
      [115, -51],
      [132, -82],
      [129, -110],
      [99, -120],
      [55, -92],
      [28, -105],
      [-19, -120],
      [-41, -99],
      [-33, -70],
      [5, -46],
      [0, -24],
    ],
  ],
  [
    'office',
    '辦公室總部',
    3,
    '研發部 · 資訊機房 · 業務會議廳 · 設計部 · 攝影棚',
    [
      [0, 0],
      [0, 32],
      [7, 52],
      [26, 58],
      [44, 50],
      [49, 25],
      [61, 10],
      [81, 15],
      [87, 42],
      [102, 57],
      [125, 51],
      [131, 23],
      [131, -16],
      [114, -40],
      [81, -42],
      [65, -64],
      [79, -87],
      [110, -98],
      [112, -121],
      [83, -133],
      [44, -119],
      [21, -93],
      [25, -60],
      [7, -37],
      [0, -22],
    ],
  ],
  [
    'airport',
    '國際機場・最後登機',
    3,
    '出境大廳 · 行李分揀 · 停機坪 · A08 登機門',
    [
      [0, 0],
      [0, 72],
      [15, 106],
      [58, 114],
      [102, 99],
      [132, 112],
      [131, 156],
      [90, 179],
      [40, 184],
      [24, 212],
      [39, 251],
      [104, 264],
      [192, 277],
      [223, 318],
      [212, 361],
      [164, 382],
      [55, 374],
      [8, 393],
      [-1, 435],
      [23, 470],
      [101, 491],
      [169, 483],
      [202, 498],
      [214, 529],
      [196, 566],
      [128, 579],
      [101, 603],
      [100, 670],
      [100, 756],
    ],
  ],
  [
    'summit',
    '深夜山道',
    4,
    '山頂停車區 · 杉林坡道 · 連續髮夾彎 · 穿山隧道 · 山腳',
    [
      [0, 0],
      [0, 46],
      [18, 78],
      [85, 86],
      [107, 102],
      [101, 121],
      [62, 127],
      [-21, 121],
      [-47, 142],
      [-32, 171],
      [52, 179],
      [76, 197],
      [68, 221],
      [26, 225],
      [-35, 219],
      [-56, 233],
      [-54, 254],
      [-22, 270],
      [31, 275],
      [75, 304],
      [69, 344],
      [42, 381],
      [38, 445],
      [16, 482],
      [-66, 501],
      [-85, 532],
      [-58, 561],
      [59, 547],
      [85, 573],
      [67, 602],
      [-18, 615],
      [-59, 671],
      [-42, 723],
      [-15, 766],
    ],
  ],
]
let list = []
for (let [id, name, difficulty, terrain, points] of routes) {
  let open = id === 'summit' || id === 'airport',
    curve = new CatmullRomCurve3(
      points.map(([x, y]) => new Vector3(x, 0, -y)),
      !open,
    )
  curve.arcLengthDivisions = 8000
  let L = Math.round(curve.getLength()),
    nodes = curve.getSpacedPoints(L),
    rows = []
  let closest = (i, lo = 0) =>
    nodes.reduce(
      (a, p, j) =>
        j > lo &&
        p.distanceTo(nodes[0].clone().set(points[i][0], 0, -points[i][1])) <
          a[1]
          ? [j, p.distanceTo(new Vector3(points[i][0], 0, -points[i][1]))]
          : a,
      [0, 1e4],
    )[0]
  let entry = 160,
    end = 301
  let branch =
    id === 'market' ? closest(3) : id === 'office' ? closest(13) : -100
  let cross = id === 'market' ? [39, closest(11)] : []
  for (let i = 0; i <= L; i++) {
    let t = i / L,
      p = nodes[i],
      ease = (a, b) =>
        0.5 -
        0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, (i - a) / (b - a))))
    let y =
      id === 'garage'
        ? -11 * (ease(entry - 47, end + 120) - ease(L - 162, L - 13))
        : id === 'office'
          ? 5 * (ease(110, 180) - ease(L - 119, L - 40))
          : id === 'summit'
            ? -108 * t + 1.2 * Math.sin(26 * t)
            : id === 'airport'
              ? 3 * (1 - ease(184, 268)) + 5.4 * ease(L - 100, L - 12)
              : 0.6 * Math.sin(t * 12.566)
    let w =
      (id === 'airport'
        ? 6.25 -
          1.84 * (ease(198, 234) - ease(418, 458)) +
          1.43 * (ease(524, 575) - ease(L - 220, L - 162)) -
          4.18 * ease(L - 98, L - 14)
        : id === 'summit'
          ? 5.4
          : 6) -
      (id === 'garage'
        ? 1.25 * ease(20, 51) -
          1.25 * ease(end, end + 29) +
          1.42 * (ease(525, 552) - ease(623, 655))
        : id === 'market' || id === 'office'
          ? 2 * ease(112, 142) - 2 * ease(220, 253)
          : 0)
    let extra = 4 * Math.max(0, Math.min(1, (33 - Math.abs(i - branch)) / 15))
    rows.push([p.x, y, p.z, w, extra].map((k) => +k.toFixed(4)))
  }
  let dir = 'public/assets/tracks/' + id
  fs.mkdirSync(dir, { recursive: true })
  fs.mkdirSync('art-source/tracks/' + id, { recursive: true })
  let gates = Array.from({ length: Math.ceil(L / 46) }, (_, i) =>
    Math.round(((i + 1) * L) / Math.ceil(L / 46)),
  )
  let grid = Array.from({ length: 6 }, (_, i) => [
    -2 - 3 * Math.floor(i / 2),
    i % 2 ? 1.45 : -1.45,
  ])
  let meta = { id, name, difficulty, terrain, L, laps: open ? 1 : 3 }
  fs.writeFileSync(
    dir + '/route.json',
    JSON.stringify({ ...meta, grid, rows, gates, cross, branch, entry, end }),
  )
  list.push({
    ...meta,
    line: rows.filter((_, i) => i % 4 === 0).map(([x, y, z]) => [x, z, y]),
  })
  console.log(id, L, entry, end, branch)
}
fs.writeFileSync('src/game/tracks/catalog.json', JSON.stringify(list))
