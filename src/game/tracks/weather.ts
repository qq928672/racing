// Seed is drawn once per start list. All six drivers encounter the same weather at each metre.
export function conditions(s: number, seed: number) {
  const smooth = (x: number) => {
    x = Math.max(0, Math.min(1, x))
    return x * x * (3 - 2 * x)
  }
  const patch = (start: number, end: number, f = 52) =>
    smooth((s - start) / f) * smooth((end - s) / f)
  const fog = Math.max(
    patch(108 + seed * 135, 392 + seed * 75),
    patch(854 + seed * 60, 1000),
    seed < 0.55 ? patch(1310, 1575) : 0,
  )
  const rain = Math.max(
    patch(419 + seed * 130, 914 - seed * 85),
    seed >= 0.55 ? patch(1212, 1584) : 0,
  )
  const wet = Math.max(
    rain,
    patch(515 + seed * 130, 995),
    seed >= 0.55 ? patch(1365, 1642) : 0,
  )
  return { fog, rain, wet }
}
