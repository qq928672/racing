export class Motor {
  beat = -1
  music(time: number) {
    if (!this.ctx) return
    let tick = Math.floor(time * 8)
    if (tick === this.beat) return
    this.beat = tick
    let beat = tick % 16,
      bar = Math.floor(tick / 16) % 8
    let root = [42, 38, 45, 40, 42, 38, 47, 40][bar]
    let notes = [0, 7, 12, 16, 14, 12, 7, 11]
    let lead = [16, 19, 14, 9, 12, 7, 14, 11]
    const note = (
      key: number,
      gain: number,
      length: number,
      type: OscillatorType = 'sine',
      kick = false,
    ) => {
      let a = this.ctx!,
        o = a.createOscillator(),
        g = a.createGain(),
        t = a.currentTime
      o.type = type
      o.frequency.value = 440 * 2 ** ((key - 69) / 12)
      if (kick) o.frequency.exponentialRampToValueAtTime(42, t + 0.085)
      o.connect(g)
      g.connect(this.master!)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(gain, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.0001, t + length)
      o.start(t)
      o.stop(t + length + 0.01)
    }
    if (beat % 4 === 0) note(49, 0.16, 0.21, 'sine', true)
    if (beat % 4 === 2) note(root, 0.09, 0.3, 'triangle')
    if (beat % 2 === 0)
      note(root + 12 + notes[(beat / 2 + bar) % 8], 0.034, 0.39)
    if ([0, 3, 6, 10, 13].includes(beat))
      note(54 + lead[(bar + Math.floor(beat / 3)) % 8], 0.033, 0.44, 'triangle')
  }
  ctx?: AudioContext
  master?: GainNode
  engine?: OscillatorNode
  gain?: GainNode
  tyre?: GainNode
  squeal?: OscillatorNode
  squealLevel?: GainNode
  init(vol: number) {
    if (this.ctx) {
      this.ctx.resume()
      return
    }
    let a = (this.ctx = new AudioContext())
    let master = (this.master = a.createGain())
    master.connect(a.destination)
    master.gain.value = vol
    this.gain = a.createGain()
    this.gain.gain.value = 0
    this.gain.connect(master)
    this.engine = a.createOscillator()
    this.engine.type = 'triangle'
    this.engine.connect(this.gain)
    this.engine.start()
    let buf = a.createBuffer(1, a.sampleRate, a.sampleRate),
      data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    let noise = a.createBufferSource()
    noise.buffer = buf
    noise.loop = true
    this.tyre = a.createGain()
    this.tyre.gain.value = 0
    noise.connect(this.tyre)
    this.tyre.connect(master)
    noise.start()
    this.squeal = a.createOscillator()
    this.squeal.type = 'triangle'
    this.squealLevel = a.createGain()
    this.squealLevel.gain.value = 0
    this.squeal.connect(this.squealLevel).connect(master)
    this.squeal.start()
  }
  motor(v: number, drift = false, rough = false) {
    if (!this.ctx) return
    let t = this.ctx.currentTime
    this.squeal!.frequency.setTargetAtTime(
      470 + v * 11 + 32 * Math.sin(t * 31),
      t,
      0.025,
    )
    this.squealLevel!.gain.setTargetAtTime(drift ? 0.075 : 0, t, 0.048)
    this.engine!.frequency.setTargetAtTime(69 + v * 12, t, 0.06)
    this.gain!.gain.setTargetAtTime(Math.min(v * 0.006, 0.1), t, 0.05)
    this.tyre!.gain.setTargetAtTime(
      drift ? 0.13 : v * (rough ? 0.002 : 0.0007),
      t,
      0.06,
    )
  }
  tone(e: string) {
    if (!this.ctx) return
    let a = this.ctx,
      notes: Record<string, number[]> = {
        lap: [523, 659, 784, 1046],
        full: [988, 1318],
        get: [620, 820],
        use: [500, 280],
        boost: [220, 440, 880],
        hit: [90],
        go: [1050],
        count: [530],
      }
    if (e === 'hit' || e === 'boost') {
      let t = a.currentTime,
        length = e === 'hit' ? 0.23 : 0.67,
        size = Math.floor(length * a.sampleRate),
        noise = a.createBuffer(1, size, a.sampleRate)
      const d = noise.getChannelData(0)
      for (let i = 0; i < size; i++)
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 1.65)
      const src = a.createBufferSource(),
        filter = a.createBiquadFilter(),
        amp = a.createGain()
      src.buffer = noise
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(e === 'hit' ? 3900 : 580, t)
      filter.frequency.exponentialRampToValueAtTime(
        e === 'hit' ? 100 : 5800,
        t + length,
      )
      amp.gain.value = e === 'hit' ? 0.93 : 0.54
      src.connect(filter).connect(amp).connect(this.master!)
      src.start()
      const sub = a.createOscillator(),
        vol = a.createGain()
      sub.frequency.setValueAtTime(e === 'hit' ? 164 : 76, t)
      sub.frequency.exponentialRampToValueAtTime(
        e === 'hit' ? 35 : 275,
        t + length,
      )
      vol.gain.setValueAtTime(0.44, t)
      vol.gain.exponentialRampToValueAtTime(0.001, t + length)
      sub.connect(vol).connect(this.master!)
      sub.start()
      sub.stop(t + length)
    }
    ;(notes[e] || [740]).forEach((f, i) => {
      let o = a.createOscillator(),
        g = a.createGain(),
        t = a.currentTime + i * 0.092
      o.frequency.value = f
      o.connect(g)
      g.connect(this.master!)
      g.gain.setValueAtTime(0.2, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32)
      o.start(t)
      o.stop(t + 0.33)
    })
  }
}
