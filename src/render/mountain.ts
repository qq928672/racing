import * as T from 'three'
import { pos, yaw, bend, angle, type Race } from '../../race.ts'
import { conditions } from '../game/tracks/weather.ts'

// The illumination is evaluated per fragment in the moving headlamp frame.
// Road and scenery share the same cutoff; reflective markers use a higher return.
export function mountain(scene: T.Scene, base: T.Material, ground: T.Material) {
  const eye = { value: new T.Vector3() },
    dir = { value: new T.Vector3() },
    wet = { value: 0 },
    haze = { value: 0 }
  const fog = (scene.fog = new T.FogExp2(0x0b1221, 0.018))
  for (const mat of [base, ground]) {
    const previous = mat.onBeforeCompile.bind(mat)
    mat.customProgramCacheKey = () =>
      mat === ground ? 'night-road' : 'night-scene'
    mat.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer)
      Object.assign(shader.uniforms, { lamp: eye, heading: dir, wet, haze })
      shader.vertexShader =
        'varying vec3 wp;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;',
        )
      shader.fragmentShader =
        'uniform vec3 lamp,heading;uniform float wet,haze;varying vec3 wp;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 vec3 delta=wp-lamp;
 vec3 rightDir=normalize(cross(heading,vec3(0.,1.,0.)));
 float longitudinal=dot(delta,heading);
 float vertical=dot(delta,cross(rightDir,heading));
 float lateral=abs(dot(delta,rightDir));
 float nearBeam=1.-smoothstep(1.,2.1,abs(vertical+.85));
 float cutoff=(1.-smoothstep(.22,1.9,vertical))*(1.-smoothstep(1.8,4.9,-vertical));
 float cone=1.-smoothstep(1.05+max(0.,longitudinal)*.127,2.28+max(0.,longitudinal)*.465,abs(lateral-.56));
 float distLight=(1.-smoothstep(11.,55.-haze*17.,longitudinal))*smoothstep(-1.8,2.1,longitudinal);
 float beamPower=cone*cutoff*distLight;
 float fill=nearBeam*(1.-smoothstep(.5,8.,length(delta)));
 vec3 albedo=diffuseColor.rgb;
 float reflective=smoothstep(.42,.8,max(albedo.r,albedo.g));
 vec3 lit=albedo*vec3(1.02,.99,.86)*(.92+reflective*.84)*beamPower;
 outgoingLight=albedo*vec3(.043,.071,.14)+lit+fill*albedo*.29;
 ${
   mat === ground
     ? `float sheen=texture2D(tar,roadP.xy*.118).r;
 outgoingLight*=1.-.28*wet;
 outgoingLight+=vec3(.1,.138,.18)*wet*beamPower*pow(sheen+.38,3.)*(1.-smoothstep(0.,2.,abs(lateral-.8)));
 outgoingLight+=vec3(.018,.022,.031)*fill;`
     : ''
 }
 #include <opaque_fragment>`,
        )
    }
  }
  const drops = new Float32Array(1150 * 6),
    g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(drops, 3))
  const streaks = new T.LineSegments(
    g,
    new T.LineBasicMaterial({
      color: 0xb1d7fc,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
    }),
  )
  streaks.frustumCulled = false
  scene.add(streaks)
  const starGeo = new T.BufferGeometry()
  const stars = new Float32Array(720 * 3)
  for (let i = 0; i < stars.length; i += 3) {
    const a = i * 13.09,
      h = 0.04 + ((i * 31) % 79) / 79
    stars[i] = 65 * Math.cos(a)
    stars[i + 1] = h * 61
    stars[i + 2] = 65 * Math.sin(a)
  }
  starGeo.setAttribute('position', new T.BufferAttribute(stars, 3))
  const sky = new T.Points(
    starGeo,
    new T.PointsMaterial({
      size: 0.114,
      color: 0xc0dbff,
      transparent: true,
      fog: false,
      depthWrite: false,
    }),
  )
  scene.add(sky)
  return (r: Race, reduce: boolean) => {
    const c = r.cars[0],
      s = c.s,
      t = r.time
    let { rain, fog: mist, wet: rainRoad } = conditions(s, r.weatherSeed)
    const a = yaw(s) + angle(c.h - c.slip * 0.71) * 0.84 + bend(s, 10) * 2.3
    const slope = (pos(s + 6).y - pos(s).y) / 6
    dir.value.set(Math.sin(a), slope - 0.018, -Math.cos(a)).normalize()
    eye.value.copy(pos(s, c.x))
    eye.value.y += 0.88
    wet.value = rainRoad
    haze.value = mist
    fog.color.setRGB(
      0.003 + 0.116 * mist + 0.014 * rain,
      0.006 + 0.141 * mist + 0.021 * rain,
      0.014 + 0.163 * mist + 0.035 * rain,
    )
    scene.background = fog.color
    fog.density = 0.015 + 0.036 * mist + 0.012 * rain
    sky.position.copy(eye.value)
    sky.material.opacity = 0.62 * (1 - mist) * (1 - rain)
    streaks.visible = rain > 0.015
    if (!streaks.visible) return
    streaks.material.opacity = 0.32 * rain
    const total = reduce ? 280 : 1150
    g.setDrawRange(0, 2 * total)
    for (let k = 0; k < total; k++) {
      let i = k * 6,
        dx = ((k * 7.1391 + t * 1.7) % 19) - 9.5,
        dz = ((k * 3.23701) % 27) - 5
      drops[i] = eye.value.x + dx * Math.cos(a) + dz * Math.sin(a)
      drops[i + 1] = eye.value.y + 7 - ((k * 3.7291 + t * 19) % 9)
      drops[i + 2] = eye.value.z + dx * Math.sin(a) - dz * Math.cos(a)
      drops[i + 3] = drops[i] + 0.031
      drops[i + 4] = drops[i + 1] - 0.335
      drops[i + 5] = drops[i + 2] - 0.035
    }
    g.attributes.position.needsUpdate = true
  }
}
