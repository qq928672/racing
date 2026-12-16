import { feedback } from './feedback.ts'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { tyres } from './tyres.ts'
import { course, texture } from './course.ts'
import {
  Race,
  pos,
  yaw,
  bend,
  clamp,
  angle,
  specs,
  track,
  road,
  L,
} from '../../race.ts'
import { createMap, colors } from '../ui/map.ts'
export async function setup(canvas: HTMLCanvasElement) {
  let context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context)
    throw Error('無法啟動 WebGL2，請開啟硬體加速或更新顯示卡驅動程式。')
  let renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  let scene = new T.Scene(),
    cam = new T.PerspectiveCamera(65, 1, 0.055, 155)
  scene.background = new T.Color(0xc6ddee)
  scene.fog = new T.FogExp2(0xd3dfea, 0.0043)
  let loader = new GLTFLoader()
  const load = async (path: string) =>
    (
      await loader.loadAsync(
        import.meta.env.BASE_URL + 'assets/' + path + '.glb',
      )
    ).scene
  const [fleet, street] = await Promise.all([
    Promise.all(specs.map(({ id }) => load('vehicles/' + id + '/' + id))),
    load('tracks/' + track.id + '/visual'),
  ])
  const walkers = await course(scene, street),
    fx = tyres(scene),
    response = feedback(scene)
  const night = track.id === 'summit'
  const map = createMap()
  const rear = new T.PerspectiveCamera(34, 3.2, 0.09, 65)
  const mirror = document.createElement('canvas')
  mirror.width = 320
  mirror.height = 100
  mirror.id = 'mirror'
  document.querySelector('#hud')!.append(mirror)
  const ctx = mirror.getContext('2d')!
  let lastRear = -1

  scene.add(new T.HemisphereLight(0xf3f8ff, 0x9296a6, night ? 0.36 : 1.69))
  function sun(c: number, x: number, y: number, z: number, i: number) {
    let l = new T.DirectionalLight(c, i)
    l.position.set(x, y, z)
    scene.add(l)
  }
  sun(0xd3edff, 4, 3, -3, night ? 0.13 : 1.2)
  sun(0xfff0dc, -4, 1, -1, night ? 0.09 : 0.8)
  sun(0xfffdf2, 1, 4, 4, night ? 0.25 : 1.6)
  let soft = texture(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'white')
    g.addColorStop(0.5, '#ffffff60')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  function glow(col: number, sz: number) {
    let sp = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color: col,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    sp.scale.setScalar(sz)
    return sp
  }
  function mesh(g: T.BufferGeometry, color: number, opacity = 1) {
    return new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        color,
        transparent: opacity !== 1,
        opacity,
        depthWrite: opacity === 1,
      }),
    )
  }
  const pools = fleet.map((vehicle) =>
    Array.from({ length: 6 }, (_, id) => {
      let root = new T.Group(),
        body = new T.Group()
      scene.add(root)
      root.add(body)
      let chassis = vehicle.getObjectByName('chassis')!.clone(),
        pilot = new T.Group()
      let [torso, helmet, legs, gloves] = [
        'torso',
        'helmet',
        'legs',
        'gloves',
      ].map((n) => vehicle.getObjectByName(n)!.clone())
      pilot.add(torso, helmet, legs, gloves)
      const neck = helmet.position.clone().sub(torso.position),
        armMat = new T.MeshStandardMaterial({
          color: id ? colors[id] : 0x159aaa,
        })
      const arms = [-1, 1].map((j) => {
        let upper = new T.Mesh(
            new T.CylinderGeometry(0.071, 0.075, 1, 9),
            armMat,
          ),
          low = upper.clone()
        pilot.add(upper, low)
        function connect(m: T.Mesh, a: T.Vector3, b: T.Vector3) {
          m.position.copy(a).lerp(b, 0.5)
          m.scale.y = a.distanceTo(b) + 0.04
          m.quaternion.setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            b.clone().sub(a).normalize(),
          )
        }
        const width = [0.309, 0.265, 0.232, 0.29, 0.215, 0.192][
          fleet.indexOf(vehicle)
        ]
        return () => {
          let a = new T.Vector3(0.2 * j, 0.466, -0.079)
              .applyQuaternion(torso.quaternion)
              .add(torso.position),
            b = gloves.position.clone()
          b.x += width * j
          let mid = a.clone().lerp(b, 0.5)
          mid.x += j * 0.055
          mid.y -= 0.125
          mid.z += 0.05
          connect(upper, a, mid)
          connect(low, mid, b)
        }
      })
      let lean = 0,
        lag = 0
      function pose(boost: number, dt: number) {
        let force = boost
          ? (0.13 + 0.24 * Math.exp(-(2 - boost) * 6)) *
            (fleet.indexOf(vehicle) === 1 ? 0.46 : 1)
          : 0
        if (dt === 1) {
          lean = lag = 0
          dt = 0
        }
        lean += (force - lean) * (1 - Math.exp(-dt * 21))
        lag += (lean - lag) * (1 - Math.exp(-dt * 10))
        torso.rotation.x = lean * 0.62 + lag * 0.38
        helmet.position
          .copy(neck)
          .applyQuaternion(torso.quaternion)
          .add(torso.position)
        helmet.rotation.x = lag * 0.72
        arms.forEach((fn) => fn())
      }
      const plate = mesh(new T.PlaneGeometry(0.32, 0.18), 0xffffff)
      plate.material.map = texture(128, 72, (c) => {
        c.fillStyle = '#101c31'
        c.fillRect(0, 0, 128, 72)
        c.fillStyle = id
          ? '#' + colors[id].toString(16).padStart(6, '0')
          : '#edff50'
        c.font = 'italic 900 62px Arial'
        c.textAlign = 'center'
        c.fillText('0' + (id + 1), 64, 58)
      })
      plate.position.set(
        0,
        [1.12, 0.8, 0.81, 0.56, 0.52, 0.6][fleet.indexOf(vehicle)],
        [0.446, 0.86, 0.49, 0.86, 0.974, 1.028][fleet.indexOf(vehicle)],
      )
      body.add(plate)
      body.add(chassis, pilot)
      body.traverse((n) => {
        if (n instanceof T.Mesh && id && /paint|jersey/.test(n.material.name)) {
          n.material = n.material.clone()
          n.material.color.setHex(colors[id])
        }
      })
      let wheels = ['rearL', 'rearR', 'frontL', 'frontR', 'caster']
        .filter((name) => vehicle.getObjectByName(name))
        .map((name) => {
          let w = vehicle.getObjectByName(name)!.clone()
          w.userData.front = name.startsWith('front')
          root.add(w)
          return w
        })
      let shadow = mesh(new T.PlaneGeometry(1.95, 2.95), 0x050519, 0.96)
      shadow.material.map = soft
      shadow.rotation.x = -Math.PI / 2
      shadow.position.y = 0.021
      root.add(shadow)
      let lights = [-1, 1].map((i) => {
        let a = glow(0x13caff, 0.96)
        a.position.set(
          0.28 * i,
          0.35,
          specs[fleet.indexOf(vehicle)].halfLength + 0.049,
        )
        root.add(a)
        if (night) {
          const light = glow(0xff2d0a, 0.39)
          light.position.set(
            0.228 * i,
            0.47,
            specs[fleet.indexOf(vehicle)].halfLength + 0.082,
          )
          root.add(light)
          const face = glow(0xfff1c7, 0.45)
          face.position.set(
            0.205 * i,
            0.54,
            -specs[fleet.indexOf(vehicle)].halfLength - 0.13,
          )
          root.add(face)
        }
        return a
      })
      return { root, body, pilot, wheels, lights, pose }
    }),
  )
  let quality = 1
  function resize(q = quality) {
    quality = q
    renderer.setPixelRatio(Math.min([0.78, 1.25, 2][q], devicePixelRatio))
    renderer.setSize(innerWidth, innerHeight, false)
    cam.aspect = innerWidth / innerHeight
    cam.far = track.id === 'garage' ? [52, 79, 102][q] : [150, 350, 540][q]
    cam.updateProjectionMatrix()
  }
  resize()
  const onResize = () => resize()
  window.addEventListener('resize', onResize)
  let follow = 0,
    zoom = 5
  function draw(
    r: Race,
    menu: boolean,
    type: number,
    prev: number[][],
    alpha: number,
    dt: number,
    reduce: boolean,
    shake: boolean,
    showMirror: boolean,
    count = 0,
    film = 0,
  ) {
    let t = performance.now() / 1000
    fx.tick(dt, !menu && !r.time)
    response.tick(dt, !menu && !r.time)
    walkers(r, reduce)
    if (!r.time && !menu) {
      zoom = 5
    }
    const vehicles = pools[type].map(
      (_, i) => pools[r.cars[i]?.type ?? type][i],
    )
    for (const pool of pools)
      pool.forEach((car, i) => {
        if (car !== vehicles[i]) car.root.visible = false
      })
    vehicles.forEach(({ root, pilot, wheels, body, lights, pose }, i) => {
      let c = r.cars[i]
      root.visible =
        !!c &&
        (menu
          ? i < 3
          : !c.finish &&
            Math.min(
              Math.abs(c.s - r.cars[0].s),
              L - Math.abs(c.s - r.cars[0].s),
            ) < 83)
      if (!root.visible) return
      pilot.visible = true
      pose(c.boost, r.time === 0 ? 1 : dt)
      wheels.forEach((w, j) => {
        w.rotation.set(
          -c.spin,
          !w.userData.front
            ? 0
            : menu
              ? c.slip * 0.48
              : c.drift
                ? c.slip * 0.58 - c.steer * 0.13
                : -c.steer * 0.42,
          0,
          'YXZ',
        )
      })
      let a = prev[i] || [c.s, c.x, c.h],
        mix = Math.abs(c.s - a[0]) > 1 ? 1 : alpha
      let s = T.MathUtils.lerp(a[0], c.s, mix),
        x = T.MathUtils.lerp(a[1], c.x, mix),
        h = a[2] + angle(c.h - a[2]) * mix
      let pitch = pos(s + 0.5).y - pos(s - 0.5).y
      root.position.copy(pos(s, x))
      if (c.ground) root.position.y += c.ground - pos(c.s).y
      root.rotation.set(pitch, -yaw(s), 0, 'YXZ')
      root.rotateY(-h)
      const bike = specs[c.type].wheels === 2
      if (bike && !menu) root.rotateZ(-c.steer * clamp(c.v * 0.017, 0, 0.48))
      body.rotation.z = menu ? 0 : bike ? 0 : c.steer * c.v * 0.0028
      body.rotation.x = menu ? 0 : c.pitch + c.shock * 0.106
      body.rotation.z += c.impactSide * c.shock * 0.128
      response.car(root, c, t, reduce)
      lights.forEach((l) => (l.visible = !menu && !!c.boost))
      fx.paint(c, root, c.wet, dt, reduce)
      if (!menu && !i) {
        let target =
          yaw(s) + clamp(h - c.slip, -0.8, 0.8) * 0.65 + bend(s, 9) * 3.6
        if (c.wait > 1.21 || r.time === 0) follow = target
        follow += angle(target - follow) * (1 - Math.exp(-dt * 11))
        let length = clamp(
          (road(s).w - Math.abs(x - road(s).c)) * 0.62 + 2.55,
          3.05,
          5.1,
        )
        if (!reduce && c.drift) length += 0.46
        zoom += (length - zoom) * (1 - Math.exp(-dt * 7))
        let bump = shake ? Math.sin(t * 91) * c.shock * 0.22 : 0
        cam.position.copy(root.position)
        cam.position.x -= zoom * Math.sin(follow)
        cam.position.z += zoom * Math.cos(follow)
        const indoor = track.id === 'garage'
        cam.position.y +=
          (indoor ? Math.min(2.59, zoom * 0.34 + 0.84) : zoom * 0.405 + 0.94) -
          pitch * zoom +
          bump
        cam.rotation.set(
          (indoor ? -0.174 : -0.238) + pitch,
          -follow,
          reduce
            ? 0
            : c.slip * 0.089 + (shake ? c.shock * 0.057 * c.impactSide : 0),
          'YXZ',
        )
        cam.fov +=
          (61 + (reduce ? 0 : c.boost ? 18 : Math.abs(c.v) * 0.14) - cam.fov) *
          Math.min(1, dt * 7)
      }
    })
    if (!menu) {
      map(r)
      mirror.hidden = !showMirror
      if (showMirror && t - lastRear >= 0.049) {
        lastRear = t
        let p = r.cars[0],
          a = yaw(p.s) + p.h
        rear.position.copy(vehicles[0].root.position)
        rear.position.y += 1.44
        rear.rotation.set(
          -0.064 - (pos(p.s + 1).y - pos(p.s).y),
          Math.PI - a,
          0,
          'YXZ',
        )
        vehicles[0].root.visible = false
        const dpr = renderer.getPixelRatio()
        renderer.setViewport(0, 0, 320 / dpr, 100 / dpr)
        renderer.setScissor(0, 0, 320 / dpr, 100 / dpr)
        renderer.setScissorTest(true)
        renderer.render(scene, rear)
        ctx.drawImage(canvas, 0, canvas.height - 100, 320, 100, 0, 0, 320, 100)
        renderer.setScissorTest(false)
        renderer.setViewport(0, 0, innerWidth, innerHeight)
        vehicles[0].root.visible = true
      }
      // Keep the line between the chase camera and pilot clear after an overtake.
      for (let i = 1; i < r.cars.length; i++) {
        let gap = (r.cars[0].s - r.cars[i].s + L) % L
        if (
          gap < zoom + 0.75 &&
          gap > 1 &&
          Math.abs(r.cars[i].x - r.cars[0].x) < 0.85
        )
          vehicles[i].root.visible = false
      }
    }

    if (menu) {
      const p = r.cars[0],
        k = p.s
      cam.fov = 59
      cam.position.copy(pos(k, 2.73))
      cam.position.x += 4.55 * Math.sin(yaw(k))
      cam.position.z -= 4.55 * Math.cos(yaw(k))
      cam.position.y += 0.83
      let aim = pos(k, 2.32)
      aim.y += 0.96
      cam.lookAt(aim)
    } else if (count > 1) {
      let p = r.cars[0],
        a = count > 2 ? 1 : 0
      cam.fov = a ? 74 : 53
      cam.position.copy(
        pos(a ? 4 : p.s + 2.81, a ? (count - 2.5) * 8 : p.x - 2.22),
      )
      cam.position.y += a ? 3.06 : 1.27
      let target = pos(a ? -5 : p.s, a ? 0 : p.x)
      target.y += 0.89
      cam.lookAt(target)
    }
    cam.updateProjectionMatrix()
    renderer.render(scene, cam)
  }
  function dispose() {
    window.removeEventListener('resize', onResize)
    scene.traverse((m: any) => {
      m.geometry?.dispose()
      m.material?.map?.dispose()
      m.material?.dispose()
      if (m.isInstancedMesh) m.dispose()
    })
    if (scene.background instanceof T.Texture) scene.background.dispose()
    renderer.dispose()
    mirror.remove()
    document.querySelector('#map')?.remove()
  }
  return { draw, resize, renderer, scene, cam, dispose }
}
