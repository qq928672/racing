import { Race, tracks, select, road, pos, yaw, L, track } from './race.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { initPhysics } from './src/game/physics/index.ts'
let results = {}
for (let { id } of tracks) {
  let root = 'public/assets/tracks/' + id + '/'
  select(JSON.parse(fs.readFileSync(root + 'route.json')))
  let buf = fs.readFileSync(root + 'collision.glb')
  await initPhysics(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  )
  let detail = {}
  if (id === 'garage') {
    const measure = (boost) => {
      let r = new Race(1, 1),
        c = r.cars[0]
      c.v = 16
      c.s = 22
      c.energy = 0.88
      let drift = 0,
        charge = 0,
        at = 0,
        hits = 0
      while (c.s < 96 && r.time < 10) {
        let u = r.ai(c)
        u.boost = boost && c.s >= 61
        if (c.s > 55) {
          u.gas = true
          u.brake = false
        }
        r.tick(u)
        if (c.charging) drift++
        if (c.wall) hits++
        charge = Math.max(charge, c.energy)
        if (c.s > 86 && !at) at = c.v * 3.6
      }
      r.physics.dispose()
      return { time: r.time, drift, hits, charge, at }
    }
    detail.exit = [measure(false), measure(true)]
    assert.ok(
      detail.exit[1].time < detail.exit[0].time &&
        detail.exit[1].at > detail.exit[0].at,
    )
    detail.drift = Array.from({ length: 6 }, (_, i) => {
      let r = new Race(1, i),
        c = r.cars[0]
      c.s = 4
      c.v = 20
      const degrees = () => +((Math.abs(c.slip) * 180) / Math.PI).toFixed(1)
      for (let j = 0; j < 27; j++) r.tick({ turn: 1, drift: true, gas: true })
      let peak = degrees(),
        charge = c.energy
      for (let j = 0; j < 18; j++) r.tick({ turn: -1, drift: true, gas: true })
      let counter = degrees()
      for (let j = 0; j < 36; j++) r.tick({})
      let end = degrees()
      assert.ok(peak > 24 && counter < peak && end < 3 && charge > 0)
      c.x = road(c.s).right - 0.3
      c.h = 1
      c.v = 31
      r.tick({ turn: 1, gas: true, drift: true })
      assert.ok(c.wall && c.hit && !c.charging)
      r.physics.dispose()
      return { peak, counter, end, charge }
    })
  }
  if (track.branch > 0) {
    const dist = (short) => {
      let n = 0,
        last
      for (let i = -36; i <= 36; i++) {
        let s = track.branch + i,
          x = short
            ? Math.min(1, Math.max(0, (36 - Math.abs(i)) / 23)) *
              (road(track.branch).right - 1.9)
            : 0
        const p = pos(s, x)
        if (last) n += last.distanceTo(p)
        last = p
      }
      return n
    }
    detail.line = [dist(false), dist(true)]
    assert.ok(detail.line[1] < detail.line[0])
  }
  if (track.cross.length) {
    const cAt = track.cross[0],
      r = new Race(1),
      c = r.cars[0]
    c.s = cAt - 0.04
    c.v = 21
    c.x = 4.2
    r.tick({ gas: true })
    detail.walkerSpeed = c.v
    assert.ok(c.hit && c.v < 7)
    r.physics.dispose()
  }
  let r = new Race(),
    hits = 0,
    passes = 0,
    resets = 0,
    short = 0,
    boosts = 0,
    rank = r.cars.map((c) => r.rank(c))
  for (let i = 0; i < 51000 && !r.cars.every((c) => c.finish); i++) {
    r.tick({}, true)
    for (let c of r.cars) {
      if (c.hit === 0.48) hits++
      if (c.wait === 1.25) resets++
      if (c.boost === 2) boosts++
      if (road(c.s).split && c.x > road(c.s).divider) short++
      let n = r.rank(c)
      if (n < rank[c.id]) passes++
      rank[c.id] = n
    }
  }
  results[id] = {
    ...detail,
    cars: r.cars.map((c) => [
      c.type,
      c.lap,
      +c.finish.toFixed(2),
      Math.round(c.s),
    ]),
    hits,
    passes,
    resets,
    short,
    boosts,
  }
  console.log(id, results[id])
  r.physics.dispose()
  let a = new Race(1),
    c = a.cars[0]
  c.s = L - 0.05
  c.v = 16
  a.tick({})
  assert.equal(c.lap, 0)
  c.s = 0.02
  c.v = -4
  a.tick({ drift: true, turn: -1 })
  assert.equal(c.lap, 0)
  assert.equal(c.energy, 0)
  c.s = 80
  c.gate = 1
  a.tick({ reset: true })
  assert.equal(c.s, track.gates[0])
  assert.equal(c.v, 0)
  a.physics.dispose()
}
fs.writeFileSync('docs/physics-results.json', JSON.stringify(results, null, 2))
assert.ok(Object.values(results).every((x) => x.cars.every((c) => c[2] > 0)))
