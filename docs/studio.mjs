import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import fs from 'node:fs'
const server = await createServer({
  server: { host: '127.0.0.1', watch: null, hmr: false },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', console.log)
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.goto(server.resolvedUrls.local[0] + 'docs/studio.html')
  await page.evaluate(async () => {
    const { setup } = await import('/src/render/view.ts'),
      { Race, tracks, select, pos, yaw } = await import('/race.ts'),
      { initPhysics } = await import('/src/game/physics/index.ts')
    window.get = async (id) => {
      const path = '/assets/tracks/' + id + '/'
      select(await (await fetch(path + 'route.json')).json())
      await initPhysics(
        await (await fetch(path + 'collision.glb')).arrayBuffer(),
      )
      const canvas = document.querySelector('canvas')
      const v = await setup(canvas)
      const r = new Race(0, 0, 6, [0, 1, 2, 3, 4, 0])
      window.snap = () => canvas.toDataURL('image/jpeg', 0.93).split(',')[1]
      window.end = () => {
        r.physics.dispose()
        v.dispose()
      }
      window.pose = (s) => {
        r.cars.forEach((c, i) => {
          c.type = i % 5
          c.s =
            s -
            (i === 0
              ? 0
              : i === 1
                ? 1.1 - (s - 24) * 0.024
                : i === 2
                  ? 1.37
                  : i * 4)
          c.x = [
            1.99,
            0.15,
            -1.86 - 0.43 * Math.sin((s - 32) * 0.14),
            1,
            -1,
            2,
          ][i]
          c.h = [0.16, 0.06, 0.43 + 0.28 * Math.sin((s - 32) * 0.14)][i] || 0
          c.slip = c.h
          c.drift = c.charging = i === 2
          c.spin = s / 0.14
        })
        v.draw(r, true, 0, [], 1, 1 / 30, false, false, false, 0, s / 5)
      }
      window.preview = (s, i) => {
        r.cars.forEach((c, j) => {
          c.s = s + (j < 3 ? j * 3 : -24)
          c.x = j === 0 ? -1.44 : j === 1 ? 0.42 : 2.15
          c.h = j === 1 ? 0.17 : 0
        })
        r.cars[0].type = i
        v.draw(r, false, i, [], 1, 0.1, false, false, false)
        v.cam.position.copy(pos(s - 4.7, 1.93))
        v.cam.position.y += 1.34
        let t = pos(s + 4, 0.05)
        t.y += 1.29
        v.cam.lookAt(t)
        v.cam.fov = 56
        v.cam.updateProjectionMatrix()
        v.renderer.render(v.scene, v.cam)
        return snap()
      }
      window.testShot = (s, mode) => {
        r.time = 2
        const c = r.cars[0]
        c.type = 5
        c.x = 0
        c.v = 19
        c.h = c.slip = mode === 'drift' ? 0.51 : 0
        c.drift = c.charging = mode === 'drift'
        c.boost = mode === 'boost' ? 1.86 : 0
        c.shock = 0
        c.impactSide = 1
        for (let other of r.cars.slice(1)) other.s = s + 129
        for (let i = 14; i >= 0; i--) {
          c.s = s - i * 0.34
          c.x = mode === 'drift' ? 0.014 * i * i : 0
          c.h = c.slip = mode === 'drift' ? 0.52 - 0.016 * i : 0
          if (i === 4 && mode === 'hit') c.shock = 0.76
          v.draw(r, false, 5, [], 1, 0.019, false, true, false)
        }
        return snap()
      }
      window.shot = (s) => {
        const c = r.cars[0]
        c.type = 3
        c.h = c.slip = c.x = 0
        c.v = 20
        r.time = 4.71
        r.cars.slice(1).forEach((d, i) => {
          d.s = s + 90 + i * 3
        })
        for (let i = 0; i < 5; i++) {
          c.s = s
          r.time = i ? 0.89 : 0
          v.draw(r, false, 3, [], 1, 0.099, false, false, false)
        }
        return snap()
      }
      window.vehicle = (i) => {
        r.cars[0].type = i
        r.cars[0].s = 19
        r.cars[0].x = 0
        r.cars[0].h = 0
        r.cars.slice(1).forEach((c) => (c.s = 140))
        v.draw(r, false, i, [], 1, 0.1, false, false, false)
        v.cam.position.copy(pos(19, 2.02, -1))
        v.cam.position.y += 2.04
        let t = pos(19)
        let a = yaw(19)
        v.cam.position.x += 3.61 * Math.sin(a)
        v.cam.position.z -= 3.61 * Math.cos(a)
        t.y += 0.97
        v.cam.lookAt(t)
        v.cam.fov = i === 5 ? 40 : 35
        v.cam.updateProjectionMatrix()
        v.renderer.render(v.scene, v.cam)
        return snap()
      }
    }
  })
  for (let [id, s, i] of [
    ['garage', 21, 5],
    ['market', 28, 2],
    ['office', 138, 4],
    ['airport', 1494, 3],
    ['summit', 64, 3],
  ]) {
    if (process.argv.includes('regions') && id === 'garage') continue
    if (process.argv.includes('still') && id !== 'garage') break
    await page.evaluate((id) => get(id), id)
    let save = (p, data) => fs.writeFileSync(p, Buffer.from(data, 'base64'))
    save(
      'public/assets/tracks/' + id + '/preview.jpg',
      await page.evaluate(([s, i]) => preview(s, i), [s, i]),
    )
    if (id === 'garage') {
      for (let [j, n] of [
        'chair',
        'vehicle-01',
        'cart',
        'vehicle-05',
        'bumper',
        'dodgem',
      ].entries())
        save(
          'art-source/vehicles/' + n + '/view.jpg',
          await page.evaluate((j) => vehicle(j), j),
        )
      save(
        'public/assets/shared/cover.jpg',
        await page.evaluate(() => {
          for (let s = 35; s < 42; s += 0.24) pose(s)
          return snap()
        }),
      )
      for (const [at, mode] of [
        [16, 'drift'],
        [44, 'boost'],
        [101, 'hit'],
        [238, 'ramp'],
        [446, 'loading'],
        [706, 'ev'],
      ])
        save(
          'verification/v2-' + mode + '.jpg',
          await page.evaluate(([s, mode]) => testShot(s, mode), [at, mode]),
        )
      if (process.argv.includes('frames')) {
        fs.mkdirSync('.tools/frames', { recursive: true })
        for (let i = 0; i < 168; i++)
          save(
            '.tools/frames/' + String(i).padStart(3, '0') + '.jpg',
            await page.evaluate((i) => {
              pose(24 + (44 * i) / 168)
              return snap()
            }, i),
          )
      }
    }
    let locations = {
      airport: [12, 336, 510, 920, 1430, 1505, 1534],
      summit: [65, 269, 635, 1122],
      market: [16, 179, 260, 459],
      office: [31, 90, 166, 249, 330, 448, 590, 640],
    }
    for (let at of locations[id] ?? [])
      save(
        'verification/' + id + '-' + at + '.jpg',
        await page.evaluate((at) => shot(at), at),
      )
    if (id === 'airport') fs.copyFileSync('verification/airport-1505.jpg', 'public/assets/tracks/airport/preview.jpg')
    await page.evaluate(() => end())
    console.log(id)
  }
} finally {
  await browser.close()
  await server.close()
}
