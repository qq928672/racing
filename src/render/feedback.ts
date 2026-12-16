import * as T from 'three'
import { texture } from './course.ts'
import { specs, type Driver } from '../../race.ts'
// One shared atlas and preallocated geometry. The two strips point behind each driven wheel.
export function feedback(scene: T.Scene) {
  const ribbon = texture(128, 512, (c) => {
    for (let y = 0; y < 512; y++) {
      let t = y / 512,
        wide = 58 * (1 - 0.9 * t),
        x = 64 + Math.sin(t * 65) * t * 4
      let g = c.createLinearGradient(x - wide, 0, x + wide, 0)
      g.addColorStop(0, '#01afff00')
      g.addColorStop(0.26, '#058cff99')
      g.addColorStop(0.43, '#29efff')
      g.addColorStop(0.5, 'white')
      g.addColorStop(0.57, '#29efff')
      g.addColorStop(0.74, '#058cff99')
      g.addColorStop(1, '#01afff00')
      c.fillStyle = g
      c.globalAlpha = Math.pow(1 - t, 0.52)
      c.fillRect(0, y, 128, 1)
    }
  })
  const exhaust = texture(96, 96, (c) => {
    let g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#ffffffe8')
    g.addColorStop(0.48, '#d2d6d588')
    g.addColorStop(1, '#9a9e9f00')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
  })
  const plane = new T.PlaneGeometry(1, 1),
    mat = new T.MeshBasicMaterial({
      map: ribbon,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    })
  const jets = Array.from({ length: 12 }, () => {
    let m = new T.Mesh(plane, mat)
    m.visible = false
    scene.add(m)
    return m
  })
  const particles = Array.from({ length: 100 }, () => {
    let m = new T.Sprite(
      new T.SpriteMaterial({
        map: exhaust,
        transparent: true,
        depthWrite: false,
      }),
    )
    scene.add(m)
    m.visible = false
    return { m, v: new T.Vector3(), age: 0, life: 0, hot: false }
  })
  let k = 0,
    emit = false,
    next = 0,
    lastShock = 0
  function puff(p: T.Vector3, v: T.Vector3, hot: boolean) {
    const a = particles[k++ % particles.length]
    a.m.visible = true
    a.m.position.copy(p)
    a.age = 0
    a.v.copy(v)
    a.hot = hot
    a.life = hot ? 0.16 + Math.random() * 0.24 : 0.42
    a.m.material.color.setHex(hot ? 0xff7911 : 0xd5e0e4)
    a.m.material.opacity = hot ? 1 : 0.63
    a.m.material.rotation = hot ? Math.random() * Math.PI : 0
    a.m.material.blending = hot ? T.AdditiveBlending : T.NormalBlending
    a.m.scale.set(hot ? 0.092 : 0.42, hot ? 0.38 : 0.42, 1)
  }
  function tick(dt: number, reset: boolean) {
    if (reset) {
      lastShock = 0
      next = 0
    }
    next -= dt
    emit = next <= 0
    if (emit) next = 0.029
    for (const m of jets) m.visible = false
    for (const a of particles) {
      if (!a.m.visible) continue
      a.age += dt
      let t = a.age / a.life
      if (reset || t >= 1) {
        a.m.visible = false
        continue
      }
      a.m.position.addScaledVector(a.v, dt)
      if (a.hot) a.v.y -= dt * 10
      a.m.material.opacity = (1 - t) * (a.hot ? 1 : 0.65)
      if (!a.hot) a.m.scale.setScalar(0.31 + 1.04 * t)
    }
  }
  function car(root: T.Group, c: Driver, t: number, reduce: boolean) {
    const p = specs[c.type]
    const rear = Math.max(p.halfLength, p.rearZ + 0.18)
    if (c.id === 0) {
      if (c.shock > lastShock + 0.08 && !reduce)
        for (let n = 0; n < 20; n++) {
          const a = new T.Vector3(c.impactSide * p.halfWidth, 0.32, -0.1)
            .applyQuaternion(root.quaternion)
            .add(root.position)
          puff(
            a,
            new T.Vector3(
              (Math.random() - 0.5) * 6,
              1 + Math.random() * 3,
              Math.random() * 6,
            ).applyQuaternion(root.quaternion),
            true,
          )
        }
      lastShock = c.shock
    }
    for (let j = 0; j < 2; j++) {
      let side = j ? 1 : -1
      if (c.boost && !reduce) {
        let m = jets[2 * c.id + j],
          len = 2.32 + 0.28 * Math.sin(67 * t + c.id + 5 * j)
        m.visible = true
        m.scale.set(0.56, len, 1)
        m.position
          .set(side * p.halfWidth * 0.66, 0.22, rear + len * 0.48 - 0.11)
          .applyQuaternion(root.quaternion)
          .add(root.position)
        m.quaternion.copy(root.quaternion)
        m.rotateX(-Math.PI / 2)
      }
    }
  }
  return { tick, car }
}
