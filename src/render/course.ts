import { mountain } from './mountain.ts'
import { neighborhood } from './neighborhood.ts'
import type { Race } from '../../race.ts'
import { garage, epoxy } from './parking.ts'
import * as T from 'three'
import { track, pos, yaw, walker } from '../../race.ts'
export function texture(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  let canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  let m = new T.CanvasTexture(canvas)
  m.colorSpace = T.SRGBColorSpace
  return m
}
export async function course(scene: T.Scene, street: T.Group) {
  const night = track.id === 'summit',
    inside = ['garage', 'office'].includes(track.id),
    airport = track.id === 'airport'
  const parking = track.id === 'garage'
  const sky = parking
    ? 0x1b232a
    : night
      ? 0x101731
      : inside
        ? 0x30445c
        : airport
          ? 0x92dafa
          : 0xffd8ae
  scene.background = new T.Color(sky)
  scene.fog = new T.FogExp2(
    sky,
    parking
      ? 0.022
      : night
        ? 0.019
        : inside
          ? 0.012
          : airport
            ? 0.0047
            : 0.0095,
  )
  const asphalt = await new T.TextureLoader().loadAsync(
    import.meta.env.BASE_URL + 'assets/shared/asphalt_02.jpg',
  )
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.anisotropy = 4
  const flat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  })
  const ground = flat.clone()
  ground.onBeforeCompile = (s) => {
    s.uniforms.tar = { value: asphalt }
    s.vertexShader =
      'varying vec3 roadP;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nroadP=vec3(uv,position.y);',
      )
    s.fragmentShader =
      'varying vec3 roadP;uniform sampler2D tar;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 p=roadP.xy;
 vec3 grit=texture2D(tar,p*.078).rgb;
 diffuseColor.rgb*=.59+grit*1.38;
 float lane=abs(p.x);
 ${airport ? 'vec2 panel=smoothstep(.493,.5,abs(fract(p/5.)-.5));diffuseColor.rgb*=1.-.32*max(panel.x,panel.y);if(p.y<210.)diffuseColor.rgb+=vec3(.055,.078,.082)*pow(max(0.,cos(p.y*.697)),4.);' : ''}
 float roadLight=pow(max(.0,cos(p.y*.69813)),3.);
 float beam=exp(-.54*(lane-2.1)*(lane-2.1));
 diffuseColor.rgb*=.92+.1*beam;
 ${track.id === 'market' ? 'float wet=smoothstep(.34,.56,grit.g+.15*cos(p.y*.6));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.25,.29),wet*.42);' : ''}
 ${
   parking
     ? epoxy
     : inside
       ? `vec2 seam=smoothstep(.485,.5,abs(fract(p*.25)-.5));diffuseColor.rgb*=1.-.25*max(seam.x,seam.y);
 diffuseColor.rgb*=.7+.31*roadLight+.23*beam;diffuseColor.rgb+=vec3(.105,.15,.17)*beam*roadLight*(grit.g+.15);`
       : ''
 }
 `,
      )
  }
  if (!night)
    flat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float bulb=step(.85,diffuseColor.r)*step(.85,diffuseColor.g)*step(.5,diffuseColor.b);
 outgoingLight+=bulb*vec3(.72,.71,.64);
 #include <opaque_fragment>`,
      )
    }
  const letters = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  street.traverse((m) => {
    if (m instanceof T.Mesh)
      m.material = m.name.startsWith('floor')
        ? ground
        : m.name.startsWith('letters')
          ? night
            ? flat
            : letters
          : flat
  })
  const updateGarage = parking ? garage(street, asphalt) : null
  scene.add(street)
  const town =
    airport || track.id === 'market' || track.id === 'office'
      ? neighborhood(scene)
      : null
  const lights = night ? mountain(scene, flat, ground) : null
  if (!inside && !night) {
    const colors = night
      ? ['#000006', '#030714', '#0b1221']
      : airport
        ? ['#307dba', '#96d3f4', '#f0f8fb']
        : ['#788ebe', '#f6ceaa', '#ffead1']
    const skyMap = texture(16, 512, (c) => {
      let grad = c.createLinearGradient(0, 0, 0, 512)
      grad.addColorStop(0, colors[0])
      grad.addColorStop(0.32, colors[1])
      grad.addColorStop(0.55, colors[2])
      c.fillStyle = grad
      c.fillRect(0, 0, 16, 512)
    })
    skyMap.mapping = T.EquirectangularReflectionMapping
    scene.background = skyMap
  }
  const walkers = track.cross.map((s, i) => {
    let g = new T.Group()
    scene.add(g)
    function part(y: number, w: number, h: number, col: number, x = 0) {
      let m = new T.Mesh(
        new T.BoxGeometry(w, h, w),
        new T.MeshLambertMaterial({ color: col }),
      )
      m.position.set(x, y, 0)
      g.add(m)
      return m
    }
    part(1, 0.46, 0.72, i ? 0x4bbfaf : 0xfdab31)
    part(1.54, 0.34, 0.37, 0xffc195)
    part(1.75, 0.39, 0.13, 0x422f33)
    for (let j of [-1, 1]) part(1, 0.14, 0.62, 0xffbc91, j * 0.29)
    let legs = [
      part(0.39, 0.19, 0.7, 0x143052, 0.12),
      part(0.39, 0.19, 0.7, 0x143052, -0.12),
    ]
    return (t: number) => {
      let x = walker(s, t)
      g.position.copy(pos(s, x))
      g.rotation.y =
        -yaw(s) + ((walker(s, t + 0.05) > x ? -1 : 1) * Math.PI) / 2
      legs[0].rotation.x = -(legs[1].rotation.x = 0.51 * Math.sin(t * 12))
    }
  })
  return (race: Race, reduced: boolean) => {
    let s = race.cars[0].s,
      t = race.time
    if (updateGarage) updateGarage(pos(s))
    town?.(t)
    lights?.(race, reduced)
    walkers.forEach((f) => f(t))
  }
}
