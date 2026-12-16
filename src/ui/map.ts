import { rows, track, pos, yaw, type Race } from '../../race.ts'
export const colors = [
  0xff153c, 0x2bdfff, 0xff8918, 0xb375ff, 0xaaff33, 0xff588e, 0x55ffbb,
  0xfed011,
]
export function createMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 550
  canvas.height = 520
  canvas.id = 'map'
  document.querySelector('#hud')!.append(canvas)
  let c = canvas.getContext('2d')!,
    base = document.createElement('canvas')
  base.width = 550
  base.height = 520
  let g = base.getContext('2d')!,
    xs = rows.map((p) => p[0]),
    zs = rows.map((p) => p[2])
  let minX = Math.min(...xs),
    minZ = Math.min(...zs),
    k = Math.min(490 / (Math.max(...xs) - minX), 460 / (Math.max(...zs) - minZ))
  let X = (x: number) => 30 + (x - minX) * k,
    Y = (z: number) => 30 + (z - minZ) * k
  g.lineJoin = 'round'
  g.beginPath()
  rows.forEach(([x, , z]) => g.lineTo(X(x), Y(z)))
  if (track.laps > 1) g.closePath()
  g.lineWidth = 23
  g.strokeStyle = '#050820'
  g.stroke()
  g.lineWidth = 12
  g.strokeStyle = '#d8e7ff'
  g.stroke()
  if (['garage', 'office'].includes(track.id)) {
    g.beginPath()
    g.setLineDash([13, 9])
    g.strokeStyle = '#289cc4'
    rows.forEach(([x, y, z]) =>
      Math.abs(y) > 3 ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)),
    )
    g.stroke()
    g.setLineDash([])
  }
  if (track.branch > 0) {
    g.beginPath()
    for (let i = track.branch - 30; i < track.branch + 31; i++) {
      let p = pos(i, rows[i][3] + rows[i][4] * 0.56)
      g.lineTo(X(p.x), Y(p.z))
    }
    g.strokeStyle = '#ffac32'
    g.lineWidth = 6
    g.stroke()
  }
  let start = pos(track.laps === 1 ? track.L : 0)
  g.fillStyle = '#e2ff39'
  g.fillRect(X(start.x) - 18, Y(start.z) - 3, 36, 6)
  g.font = 'bold 22px Arial'
  g.fillText('FIN', X(start.x) - 68, Y(start.z) + 5)
  return (r: Race) => {
    c.clearRect(0, 0, 550, 520)
    c.drawImage(base, 0, 0)
    for (let i = r.cars.length - 1; i >= 0; i--) {
      let a = r.cars[i],
        p = pos(a.s, a.x)
      c.save()
      c.translate(X(p.x), Y(p.z))
      c.rotate(yaw(a.s) + a.h)
      c.fillStyle = i
        ? '#' + colors[i].toString(16).padStart(6, '0')
        : '#e2ff39'
      c.strokeStyle = '#081229'
      c.lineWidth = 4
      c.beginPath()
      if (i) c.arc(0, 0, 11, 0, 2 * Math.PI)
      else {
        c.moveTo(0, -25)
        c.lineTo(17, 17)
        c.lineTo(0, 10)
        c.lineTo(-17, 17)
        c.closePath()
      }
      c.fill()
      c.stroke()
      c.restore()
    }
  }
}
