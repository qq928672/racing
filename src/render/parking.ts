import * as T from 'three'
// Mirror the rows of ceiling lights across the tangent plane of the ramp.
export const epoxy = `
vec2 dx=dFdx(p),dy=dFdy(p);
vec3 a=dFdx(vViewPosition),b=dFdy(vViewPosition);
float det=dx.x*dy.y-dx.y*dy.x;
vec3 side=normalize((b*dx.y-a*dy.y)*sign(det));
vec3 along=normalize((a*dy.x-b*dx.x)*sign(det));
vec3 eye=normalize(vViewPosition);
vec2 toward=vec2(dot(eye,side),dot(eye,along));
float dist=abs(dot(eye,normalize(cross(side,along))));
vec2 q=p-3.48*toward/max(.12,dist);
vec2 delta=vec2(abs(q.x)-2.2,mod(q.y+4.5,9.)-4.5);
float grain=texture2D(tar,p*.031).g;
float line=abs(sin(p.x*1.0472)*sin(p.y*.69813));
float rubber=pow(max(0.,cos(3.18*p.x+sin(p.y*.21)*.38)),12.)*smoothstep(.23,.45,grain);
float gloss=exp(-pow(max(0.,abs(delta.x)-.86)*2.1,2.)-pow(delta.y*.59,2.));
float halo=exp(-.18*dot(delta,delta));
float indirect=.28+.6*(.4+.6*roadLight)+.45*beam;
diffuseColor.rgb=vec3(.116,.144,.145)*indirect*(.8+grit.r*.61);
diffuseColor.rgb*=.83+.17*smoothstep(0.,.014,line);
diffuseColor.rgb*=1.-.27*rubber;
diffuseColor.rgb+=vec3(.72,.88,1.)*(gloss*.32+halo*.12)*(.23+grain)*(.42+grit.g);
diffuseColor.rgb*=1.-.42*smoothstep(3.8,6.4,lane);
`
export function garage(street: T.Group, asphalt: T.Texture) {
  const cement = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  })
  cement.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: asphalt }
    s.vertexShader =
      'varying vec3 at;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nat=position;',
      )
    s.fragmentShader =
      'uniform sampler2D grain;varying vec3 at;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 uv=at.xz+vec2(.55,.75)*at.y;
 float rough=texture2D(grain,uv*.123).g;
 outgoingLight*=.54+rough*.77;
 outgoingLight+=vec3(.02,.035,.047)*rough;
 #include <opaque_fragment>`,
      )
  }
  const prop = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    metalness: 0.18,
    roughness: 0.39,
  })
  prop.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 dir=reflect(-normalize(vViewPosition),normal);
 vec3 env=inverseTransformDirection(dir,viewMatrix);
 float reflected=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 float panel=pow(abs(sin(env.y*8.)),20.)*max(env.y,0.);
 float glow=smoothstep(.88,.98,diffuseColor.r)*smoothstep(.83,.97,diffuseColor.g);
 outgoingLight+=vec3(.63,.78,.91)*(.23*panel+.08*reflected)+vec3(.99,.992,1.)*glow*2.;
 #include <opaque_fragment>`,
    )
  }
  const groups = new Map<T.BufferGeometry, T.Mesh[]>()
  street.updateMatrixWorld(true)
  street.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    if (o.name.startsWith('unit-')) {
      if (!groups.has(o.geometry)) groups.set(o.geometry, [])
      groups.get(o.geometry)!.push(o)
    } else if (o.name.startsWith('details')) o.material = cement
  })
  // Keep a compact instance buffer for the garage bays near the driving camera.
  const batches = Array.from(groups, ([geometry, items]) => {
    const batch = new T.InstancedMesh(geometry, prop, items.length)
    batch.frustumCulled = false
    for (const m of items) m.removeFromParent()
    street.add(batch)
    return { batch, items }
  })
  let last = new T.Vector3(1e6, 0, 0)
  return (p: T.Vector3) => {
    if (p.distanceToSquared(last) < 9) return
    last.copy(p)
    for (const { batch, items } of batches) {
      let count = 0
      for (const m of items)
        if (m.position.distanceToSquared(p) < 76 * 76)
          batch.setMatrixAt(count++, m.matrixWorld)
      batch.count = count
      batch.instanceMatrix.needsUpdate = true
    }
  }
}
