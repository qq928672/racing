import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mkdirSync, writeFileSync } from 'node:fs'
globalThis.FileReader = class {
  async readAsArrayBuffer(b) {
    this.result = await b.arrayBuffer()
    this.onloadend()
  }
}
mkdirSync('public', { recursive: true })
const root = new T.Group()
let parts = {}
function add(g, c, x, y, z, rx = 0, ry = 0, rz = 0) {
  g.rotateX(rx)
  g.rotateY(ry)
  g.rotateZ(rz)
  g.translate(x, y, z)
  let key = ['paint', 'glow', 'metal', 'jersey'].includes(c) ? c : 'solid'
  if (key === 'solid') {
    let a = new Float32Array(g.attributes.position.count * 3),
      col = new T.Color(c)
    for (let i = 0; i < a.length; i += 3) col.toArray(a, i)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
  }
  ;(parts[key] ??= []).push(g.index ? g.toNonIndexed() : g)
}
function save(name) {
  let group = new T.Group()
  group.name = name
  root.add(group)
  for (let [key, gs] of Object.entries(parts)) {
    let mat =
      key === 'glow'
        ? new T.MeshBasicMaterial({ color: 0xfff4d2 })
        : new T.MeshStandardMaterial({
            color:
              { paint: 0xf71839, metal: 0xbed3ec, jersey: 0x54e3ce }[key] ??
              0xffffff,
            metalness: key === 'metal' ? 0.55 : 0.17,
            roughness: key === 'paint' ? 0.21 : 0.53,
            vertexColors: key === 'solid',
          })
    mat.name = key
    group.add(new T.Mesh(mergeGeometries(gs), mat))
  }
  parts = {}
}
const box = (c, x, y, z, w, h, d, r = 0, rx = 0, ry = 0, rz = 0) =>
  add(
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
    rx,
    ry,
    rz,
  )
const ball = (c, x, y, z, w, h, d) =>
  add(new T.SphereGeometry(1, 20, 12).scale(w, h, d), c, x, y, z)
function rod(c, a, b, r) {
  let v = new T.Vector3(...a),
    u = new T.Vector3(...b),
    mid = v.clone().lerp(u, 0.5)
  let g = new T.CylinderGeometry(r, r, u.distanceTo(v), 10)
  g.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      u.sub(v).normalize(),
    ),
  )
  add(g, c, ...mid.toArray())
}
const black = 0x171829,
  seat = 0x292941,
  trim = 0x484962,
  red = 'paint',
  m = 'metal',
  light = 'glow'
for (let wide of [true, false]) {
  let w = wide ? 0.84 : 0.7
  box(black, 0, 0.183, 0, w - 0.12, 0.12, 1.32, 0.055)
  box(red, 0, 0.235, 0.02, w - 0.09, 0.09, 1.3, 0.04)
  box(trim, 0, 0.288, -0.14, w - 0.18, 0.024, 0.65, 0.01)
  for (let j = -4; j <= 4; j++)
    box(black, j * 0.048, 0.302, -0.145, 0.018, 0.008, 0.49)
  box(red, 0, 0.335, 0.435, w, 0.26, 0.54, 0.1)
  box(black, 0, 0.445, 0.405, 0.44, 0.13, 0.36, 0.035)
  box(red, 0, 0.326, -0.56, wide ? w : 0.35, 0.22, 0.4, 0.09)
  box(red, 0, 0.567, -0.515, 0.25, 0.6, 0.175, 0.06, 0.19)
  box(black, 0, 0.886, -0.45, 0.46, 0.12, 0.23, 0.045, 0.19)
  box(red, 0, 0.865, -0.475, 0.485, 0.1, 0.24, 0.045, 0.19)
  box(red, 0, 0.856, -0.596, 0.21, 0.057, 0.028, 0.013)
  box(0x28e7ff, 0, 0.951, -0.415, 0.18, 0.01, 0.1, 0, 0.19)
  box(black, 0, 0.586, 0.32, 0.53, 0.145, 0.52, 0.06)
  box(seat, 0, 0.655, 0.309, 0.535, 0.09, 0.5, 0.044)
  box(black, 0, 0.885, 0.55, 0.52, wide ? 0.57 : 0.4, 0.15, 0.07, 0.12)
  box(seat, 0, 0.91, 0.492, 0.49, wide ? 0.51 : 0.35, 0.105, 0.05, 0.12)
  for (let j = 0; j < 4; j++)
    box(
      trim,
      0,
      0.815 + j * 0.055,
      0.434 + j * 0.006,
      0.38,
      0.008,
      0.012,
      0.003,
    )
  if (wide) {
    box(m, 0, 1.18, 0.58, 0.18, 0.21, 0.035)
    box(black, 0, 1.28, 0.595, 0.335, 0.193, 0.147, 0.06)
  }
  box(red, 0, 0.864, 0.63, 0.44, 0.15, 0.038, 0.017, 0.12)
  box(light, 0, 0.877, 0.651, 0.21, 0.018, 0.01)
  box(black, 0, 0.355, 0.711, 0.32, 0.109, 0.019)
  box(light, 0, 0.355, 0.723, 0.25, 0.075, 0.009)
  for (let i of [-1, 1]) {
    let x = i * (w / 2 - 0.09)
    box(red, x, 0.353, 0.424, 0.208, 0.16, 0.46, 0.07)
    box(0xff2b27, x, 0.35, 0.683, 0.136, 0.087, 0.05, 0.022)
    box(light, x, 0.35, 0.71, 0.083, 0.018, 0.009)
    rod(m, [x, 0.2, 0.69], [x, 0.2, 0.76], 0.024)
    rod(m, [i * 0.19, 0.86, -0.46], [i * 0.368, 0.92, -0.365], 0.025)
    rod(black, [i * 0.235, 0.878, -0.435], [i * 0.375, 0.922, -0.366], 0.032)
    rod(m, [i * 0.208, 0.886, -0.508], [i * 0.38, 1.155, -0.54], 0.01)
    ball(black, i * 0.377, 1.17, -0.54, 0.074, 0.063, 0.03)
    ball(m, i * 0.377, 1.17, -0.519, 0.065, 0.055, 0.012)
    rod(m, [i * 0.31, 0.435, 0.49], [i * 0.31, 0.812, 0.49], 0.019)
    box(black, i * 0.31, 0.817, 0.305, 0.082, 0.058, 0.46, 0.028)
    box(0xff960b, i * 0.193, 0.84, -0.59, 0.075, 0.06, 0.044, 0.019)
  }
  rod(m, [-0.315, 0.2, 0.76], [0.315, 0.2, 0.76], 0.025)
  save(wide ? 'tour' : 'city')
}
for (let i of [-1, 1]) {
  add(
    new T.CylinderGeometry(0.161, 0.161, 0.065, 32),
    0x10111b,
    i * 0.031,
    0,
    0,
    0,
    0,
    Math.PI / 2,
  )
  add(
    new T.TorusGeometry(0.129, 0.029, 8, 32),
    black,
    i * 0.046,
    0,
    0,
    0,
    Math.PI / 2,
  )
  add(
    new T.CylinderGeometry(0.102, 0.102, 0.018, 24),
    m,
    i * 0.064,
    0,
    0,
    0,
    0,
    Math.PI / 2,
  )
  add(
    new T.CylinderGeometry(0.089, 0.089, 0.02, 24),
    black,
    i * 0.067,
    0,
    0,
    0,
    0,
    Math.PI / 2,
  )
  for (let j = 0; j < 6; j++) {
    let a = (j * Math.PI) / 3
    box(
      m,
      i * 0.08,
      0.045 * Math.cos(a),
      0.045 * Math.sin(a),
      0.01,
      0.085,
      0.021,
      0,
      a,
    )
  }
  ball(red, i * 0.081, 0, 0, 0.012, 0.034, 0.034)
}
save('wheel')
writeFileSync(
  'art-source/shared/mobility.glb',
  new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true })),
)
root.clear()
box('jersey', 0, 0.96, 0.26, 0.39, 0.51, 0.31, 0.13, 0.13)
ball(black, 0, 1.36, 0.18, 0.214, 0.225, 0.222)
ball('jersey', 0, 1.414, 0.189, 0.217, 0.189, 0.224)
box(0x253451, 0, 1.34, 0.005, 0.377, 0.139, 0.144, 0.067)
box(light, 0, 1.407, 0.405, 0.15, 0.03, 0.015)
for (let i of [-1, 1]) {
  rod('jersey', [i * 0.16, 1.126, 0.23], [i * 0.245, 0.923, 0.03], 0.074)
  rod('jersey', [i * 0.245, 0.923, 0.03], [i * 0.295, 0.91, -0.354], 0.06)
  ball(black, i * 0.298, 0.91, -0.367, 0.066, 0.055, 0.07)
  rod(black, [i * 0.123, 0.755, 0.29], [i * 0.166, 0.739, -0.139], 0.085)
  rod(black, [i * 0.166, 0.739, -0.139], [i * 0.187, 0.37, -0.07], 0.073)
  box(0xe1ddde, i * 0.187, 0.359, -0.134, 0.12, 0.107, 0.26, 0.045)
}
save('pilot')
box(red, 0, 0.96, 0, 1, 1.92, 0.7)
box(light, 0, 1.36, 0.36, 0.9, 0.92, 0.02)
for (let i = 0; i < 6; i++)
  for (let j = 0; j < 3; j++)
    box(
      [0xff2255, 0x234499, 0xffaa33][(i + j) % 3],
      -0.36 + i * 0.147,
      1.12 + j * 0.27,
      0.39,
      0.095,
      0.19,
      0.065,
    )
box(black, 0, 0.29, 0.36, 0.73, 0.22, 0.04)
box(black, 0.27, 0.69, 0.36, 0.26, 0.29, 0.04)
save('vend')
box(trim, 0, 2.65, 0, 0.105, 5.3, 0.105)
box(m, 0, 5.3, 0.59, 0.12, 0.09, 1.28)
box(light, 0, 5.24, 1, 0.24, 0.083, 0.85)
save('lamp')
writeFileSync(
  'art-source/shared/legacy-street.glb',
  new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true })),
)
