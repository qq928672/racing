import * as T from 'three'
import { type Driver, specs, pos, bend, clamp } from '../../race.ts'
import { texture } from './course.ts'

// Continuous ribbons use the two contact points of each tyre, not a trail of decals.
function plumeMap() {
  return texture(256, 256, (c) => {
    const pixels = c.createImageData(256, 256)
    let seed = 57
    const values = Float32Array.from(
      { length: 65536 },
      () =>
        ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) /
        4294967296,
    )
    const at = (x: number, y: number) => values[(x & 255) + 256 * (y & 255)]
    const fade = (x: number) => x * x * (3 - 2 * x)
    const mix = (a: number, b: number, f: number) => a + f * (b - a)
    function fb(x: number, y: number) {
      let n = 0
      for (let cell = 56; cell > 1; cell *= 0.5) {
        let i = Math.floor(x / cell),
          j = Math.floor(y / cell),
          u = fade(x / cell - i),
          v = fade(y / cell - j)
        n +=
          Math.sqrt(cell / 56) *
          mix(
            mix(at(i, j), at(i + 1, j), u),
            mix(at(i, j + 1), at(i + 1, j + 1), u),
            v,
          )
      }
      return n
    }
    for (let i = 0; i < 65536; i++) {
      let x = i % 256,
        y = i >> 8,
        d = 1 - Math.hypot(x - 128, y - 128) / 128
      let noise = fb(x + fb(x, y) * 17, y + fb(y, x) * 23)
      let k = i * 4
      pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = 255
      pixels.data[k + 3] = 255 * clamp((noise - 0.67) * d * 1.66, 0, 1)
    }
    c.putImageData(pixels, 0, 0)
  })
}
export function tyres(scene: T.Scene) {
  const N = 1800
  const coords = new Float32Array(N * 18),
    uvs = new Float32Array(N * 12),
    opacity = new Float32Array(N * 6)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(coords, 3))
  g.setAttribute('uv', new T.BufferAttribute(uvs, 2))
  g.setAttribute('strength', new T.BufferAttribute(opacity, 1))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `attribute float strength; varying float a;varying vec2 tread;
 void main(){a=strength;tread=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying float a;varying vec2 tread;
 void main(){float w=tread.x;
 float mask=smoothstep(.0,.17,min(w,1.-w))*(.76+.24*cos(w*37.));
 mask*=.83+.17*sin(101.*tread.y+sin(65.*w));
 gl_FragColor=vec4(.012,.014,.016,mask*a);
 #include <colorspace_fragment>
 }`,
  })
  const marks = new T.Mesh(g, mat)
  marks.frustumCulled = false
  scene.add(marks)
  const smoke = plumeMap()
  const cloud = Array.from({ length: 126 }, () => {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: smoke,
        transparent: true,
        depthWrite: false,
      }),
    )
    scene.add(m)
    m.visible = false
    return {
      m,
      velocity: new T.Vector3(),
      life: 0,
      age: 0,
      scale: 0,
      density: 0,
      swirl: 0,
    }
  })
  let head = 0,
    k = 0
  const logs = Array.from({ length: N }, () => ({ age: 10, power: 0 }))
  const wheels = Array.from({ length: 12 }, () => ({
    last: new T.Vector3(),
    left: new T.Vector3(),
    right: new T.Vector3(),
    valid: false,
    timer: 0,
    travel: 0,
  }))
  function tick(dt: number, reset: boolean) {
    if (reset) {
      for (const w of wheels) {
        w.valid = false
        w.timer = 0
      }
      opacity.fill(0)
    }
    for (let i = 0; i < N; i++) {
      const seg = logs[i]
      if (seg.age > 5) continue
      seg.age += dt
      if (reset) seg.age = 6
      if (seg.age > 1.3)
        opacity.fill(
          seg.power * Math.max(0, (5 - seg.age) / 3.7),
          i * 6,
          i * 6 + 6,
        )
    }
    opacityChanged()
    for (const f of cloud) {
      const m = f.m
      if (!m.visible) continue
      f.age += dt
      let t = f.age / f.life
      if (t >= 1 || reset) {
        m.visible = false
        continue
      }
      m.position.addScaledVector(f.velocity, dt)
      f.velocity.multiplyScalar(Math.exp(-dt * 1.75))
      m.position.y += dt * (0.09 + 0.32 * t)
      m.material.rotation += dt * f.swirl
      m.material.opacity = f.density * Math.min(1, t * 9) * (1 - t) ** 1.32
      const size = f.scale * (0.32 + 1.95 * Math.sqrt(t))
      m.scale.set(size * 1.16, size, 1)
    }
  }
  function opacityChanged() {
    g.attributes.strength.needsUpdate = true
  }
  function paint(
    c: Driver,
    root: T.Group,
    wet: number,
    dt: number,
    reduced: boolean,
  ) {
    const p = specs[c.type],
      single = p.wheels === 2
    const power = clamp((Math.abs(c.slip) - 0.064) * Math.abs(c.v) * 0.18, 0, 1)
    for (let j = 0; j < (single ? 1 : 2); j++) {
      let w = wheels[c.id * 2 + j],
        side = single ? 0 : j ? 1 : -1
      const sliding = c.drift && power > 0.04 && c.v > 5 && !c.wall
      if (!sliding) {
        w.valid = false
        if (wet < 0.18 || c.v < 9) continue
      }
      const x = p.track * 0.5 * side
      const point = new T.Vector3(x, 0, p.rearZ)
        .applyQuaternion(root.quaternion)
        .add(root.position)
      const shift =
        (-p.rearZ * Math.cos(c.h) + x * Math.sin(c.h)) /
        clamp(1 - bend(c.s, 1) * c.x, 0.62, 1.5)
      point.y = pos(c.s + shift).y + 0.021
      let len = w.last.distanceTo(point)
      if (!w.valid || len > 3.8) {
        w.last.copy(point)
        w.valid = sliding
        const offset = new T.Vector3(0.055, 0, 0).applyQuaternion(
          root.quaternion,
        )
        w.left.copy(point).sub(offset)
        w.right.copy(point).add(offset)
      } else if (sliding && len > 0.085) {
        const offset = new T.Vector3(w.last.z - point.z, 0, point.x - w.last.x)
          .normalize()
          .multiplyScalar((single ? 0.087 : 0.065) * (0.79 + 0.21 * power))
        const left = point.clone().sub(offset),
          right = point.clone().add(offset)
        const start = head * 18
        ;[w.left, w.right, left, left, w.right, right].forEach((v, i) =>
          v.toArray(coords, start + i * 3),
        )
        let t = w.travel,
          b = t + len
        uvs.set([0, t, 1, t, 0, b, 0, b, 1, t, 1, b], head * 12)
        w.travel = b
        const seg = logs[head]
        seg.age = 0
        seg.power = (0.21 + 0.59 * power) * (1 - wet * 0.77)
        opacity.fill(seg.power, head * 6, head * 6 + 6)
        head = (head + 1) % N
        g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true
        w.last.copy(point)
        w.left.copy(left)
        w.right.copy(right)
      }
      w.timer -= dt
      if (reduced || w.timer > 0) continue
      w.timer = c.id ? 0.078 : 0.026
      const f = cloud[k++ % cloud.length]
      f.age = 0
      f.life = (0.76 + 0.39 * Math.random()) * (1 - 0.41 * wet)
      f.scale = (0.54 + 0.55 * power + Math.random() * 0.29) * (1 - 0.19 * wet)
      f.density = (sliding ? 0.41 + 0.34 * power : 0.25) * (c.id ? 0.63 : 1)
      f.swirl = (Math.random() - 0.5) * 1.66
      f.m.position.copy(point)
      f.m.position.y += 0.082
      f.m.material.color.setHex(wet > 0.25 ? 0x9db8cf : 0xc0bdb7)
      f.m.material.opacity = 0.03
      f.m.material.rotation = Math.random() * 6.28
      f.m.visible = true
      f.m.scale.setScalar(0.26)
      f.velocity
        .set(
          side * (0.53 + wet * 1.15) + Math.sin(c.slip) * 1.78,
          0.32 + Math.random() * 0.64,
          c.v * (0.021 + wet * 0.083),
        )
        .applyQuaternion(root.quaternion)
    }
  }
  return { tick, paint }
}
