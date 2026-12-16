import R from '@dimforge/rapier3d-compat'
import { Mesh } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { pos, yaw, bend, clamp, road } from '../tracks/index.ts'
import { step, specs } from '../vehicles/index.ts'
import type { Driver } from '../race/index.ts'
let surfaces: { name: string; vertices: Float32Array; indices: Uint32Array }[] =
  []
export async function initPhysics(buffer: ArrayBuffer) {
  if (!surfaces.length) await R.init()
  let model = await new GLTFLoader().parseAsync(buffer, '')
  model.scene.updateMatrixWorld(true)
  surfaces = []
  model.scene.traverse((m) => {
    if (m instanceof Mesh) {
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld)
      surfaces.push({
        name: m.name,
        vertices: new Float32Array(g.attributes.position.array),
        indices: new Uint32Array(g.index!.array),
      })
    }
  })
  if (!surfaces.some((s) => s.name === 'ground') || surfaces.length < 2)
    throw Error('賽道碰撞模型不完整')
}
export class Physics {
  world = new R.World({ x: 0, y: 0, z: 0 })
  ground!: R.Collider
  bodies: R.RigidBody[] = []
  constructor(cars: Driver[]) {
    let w = this.world
    w.timestep = step
    for (let mesh of surfaces) {
      let col = w.createCollider(
        R.ColliderDesc.trimesh(mesh.vertices, mesh.indices)
          .setSensor(mesh.name === 'ground')
          .setFriction(0.05),
      )
      if (mesh.name === 'ground') this.ground = col
    }
    this.bodies = cars.map((c) => {
      let p = specs[c.type]
      let b = w.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .lockRotations()
          .setCcdEnabled(true)
          .setCanSleep(false),
      )
      b.setEnabledTranslations(true, false, true, true)
      w.createCollider(
        R.ColliderDesc.cuboid(p.halfWidth, 0.21, p.halfLength)
          .setTranslation(0, 0, p.centerZ)
          .setMass([85, 160, 95, 145, 206, 285][c.type])
          .setRestitution(c.type >= 4 ? 0.48 : 0.16)
          .setFriction(0.05),
        b,
      )
      return b
    })
  }
  advance(cars: Driver[]) {
    if (!this.ground) throw Error('Rapier 尚未載入')
    for (let c of cars) {
      let b = this.bodies[c.id]
      if (c.finish) {
        b.setEnabled(false)
        continue
      }
      c.bump = 0
      let p = pos(c.s, c.x),
        a = yaw(c.s) + c.h,
        v = c.wait ? 0 : c.v
      b.setTranslation({ x: p.x, y: p.y + 0.46, z: p.z }, true)
      b.setRotation(
        { x: 0, y: -Math.sin(a / 2), z: 0, w: Math.cos(a / 2) },
        true,
      )
      b.setLinvel(
        {
          x: v * Math.sin(a - c.slip) + c.shove * Math.cos(yaw(c.s)),
          y: 0,
          z: -v * Math.cos(a - c.slip) + c.shove * Math.sin(yaw(c.s)),
        },
        true,
      )
    }
    this.world.step()
    for (let c of cars) {
      if (c.finish || c.wait) continue
      let b = this.bodies[c.id],
        p = b.translation(),
        s = c.s
      // Project only onto the current neighbourhood, never onto an adjacent street.
      let center = pos(s),
        h = yaw(s)
      let ds =
        ((p.x - center.x) * Math.sin(h) - (p.z - center.z) * Math.cos(h)) /
        clamp(1 - bend(s, 1) * c.x, 0.58, 1.5)
      c.s += clamp(ds, -0.5, 0.5)
      center = pos(c.s)
      h = yaw(c.s)
      c.x = (p.x - center.x) * Math.cos(h) + (p.z - center.z) * Math.sin(h)
      let lane = road(c.s),
        pad = specs[c.type].halfWidth + 0.06,
        limit = lane.w - pad,
        wall = false,
        car = false
      this.world.contactPairsWith(b.collider(0), (other) => {
        this.world.contactPair(b.collider(0), other, (m) => {
          if (m.numSolverContacts()) {
            if (other.parent()) {
              car = true
              const q = other.parent()!.translation(),
                side =
                  Math.sign(
                    (q.x - p.x) * Math.cos(h) + (q.z - p.z) * Math.sin(h),
                  ) || 1
              const vel = b.linvel(),
                impulse = Math.hypot(
                  vel.x - c.v * Math.sin(yaw(s) + c.h - c.slip),
                  vel.z + c.v * Math.cos(yaw(s) + c.h - c.slip),
                )
              if (!c.hit && impulse > 0.48 && !wall && !c.bump) {
                c.impactSide = side
                c.bump = clamp(0.26 + impulse * 0.095, 0.28, 1)
                c.shove = -side * c.bump * [5.8, 3.7, 5, 4, 2.7, 1.5][c.type]
                c.h += c.shove * 0.023
              }
            } else if (other.handle !== this.ground.handle) wall = true
          }
        })
      })
      c.wall = wall || Math.abs(c.x - lane.c) > limit
      if (c.wall) c.x = clamp(c.x, lane.c - limit, lane.c + limit)
      if (lane.split && Math.abs(c.x - lane.divider) < pad + 0.2) {
        c.wall = true
        c.x = lane.divider + (c.x > lane.divider ? 1 : -1) * (pad + 0.2)
      }
      if (car) {
        let vel = b.linvel(),
          a = yaw(s) + c.h - c.slip
        let along = vel.x * Math.sin(a) - vel.z * Math.cos(a)
        c.v += clamp(along - c.v, -6, 2) * (c.type >= 4 ? 0.48 : 0.88)
      }
      let ray = new R.Ray(
        { x: p.x, y: center.y + 1, z: p.z },
        { x: 0, y: -1, z: 0 },
      )
      let hit = this.ground.castRayAndGetNormal(ray, 2, false)
      c.ground = hit ? ray.origin.y - hit.timeOfImpact : center.y
      c.grade = hit
        ? (hit.normal.z * Math.cos(h) - hit.normal.x * Math.sin(h)) /
          Math.max(0.8, hit.normal.y)
        : 0
    }
  }
  dispose() {
    this.world.free()
  }
}
