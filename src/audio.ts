export type Sound =
  | 'gem' | 'level' | 'blast'
  | 'hungry' | 'impact' | 'crush'
  | 'tap' | 'scratch' | 'heavy' | 'swish' | 'roll' | 'dash' | 'throw' | 'smash'
  | 'roar' | 'defeat' | 'hurt' | 'charge' | 'eat' | 'equip' | 'wave' | 'win' | 'lose'

// Eight bars in D minor. Each column is an eighth note, zero is a rest.
const score = [
  [38, 53, 57, 60,  [74, 0, 77, 81, 0, 79, 77, 0]],
  [34, 53, 57, 62,  [72, 0, 74, 0, 77, 0, 69, 72]],
  [41, 53, 57, 60,  [69, 72, 0, 77, 0, 76, 72, 0]],
  [36, 52, 55, 62,  [67, 0, 72, 74, 0, 76, 0, 72]],
  [38, 53, 57, 60,  [74, 0, 77, 81, 0, 84, 81, 77]],
  [34, 53, 57, 62,  [79, 0, 77, 0, 74, 0, 72, 69]],
  [31, 50, 53, 58,  [70, 74, 0, 77, 0, 79, 77, 0]],
  [33, 52, 55, 61,  [76, 0, 73, 69, 0, 73, 0, 76]],
] as const
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

export class Soundtrack {
  private ctx = new AudioContext()
  private bus = this.ctx.createGain()
  private noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate)
  private step = 0
  private next = 0
  mode: 'menu' | 'play' | 'wave' = 'menu'

  constructor() {
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    this.bus.connect(this.ctx.createDynamicsCompressor()).connect(this.ctx.destination)
    window.setInterval(() => this.schedule(), 50)
  }

  setEnabled(enabled: boolean) {
    if (enabled) void this.ctx.resume()
    else void this.ctx.suspend()
  }

  private tone(at: number, pitch: number, length: number, volume: number,
    type: OscillatorType = 'sine', end = pitch, attack = 0.008) {
    const osc = this.ctx.createOscillator()
    const amp = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(pitch, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + length)
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(volume, at + attack)
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
    osc.connect(amp).connect(this.bus)
    osc.start(at)
    osc.stop(at + length)
  }

  private hiss(at: number, pitch: number, end: number, length: number, volume: number) {
    const source = this.ctx.createBufferSource()
    source.buffer = this.noise
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(pitch, at)
    filter.frequency.exponentialRampToValueAtTime(end, at + length)
    const amp = this.ctx.createGain()
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(volume, at + 0.012)
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
    source.connect(filter).connect(amp).connect(this.bus)
    source.start(at, 0, length)
  }

  private schedule() {
    if (this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    this.next = Math.max(this.next, now)
    const battle = this.mode === 'wave'
    const menu = this.mode === 'menu'
    const beat = 30 / (menu ? 88 : battle ? 132 : 106)
    while (this.next < now + 0.18) {
      const t = this.next
      const i = this.step % 8
      const [bass, low, mid, high, melody] = score[Math.floor(this.step / 8) % score.length]
      if (!i) {
        for (const note of [low, mid, high])
          this.tone(t, hz(note), 9 * beat, 0.042, 'triangle', hz(note), 0.12)
      }
      if (i === 0 || i === 4 || (!menu && (i === 3 || i === 6)))
        this.tone(t, hz(bass + (i === 3 ? 12 : i === 6 ? 7 : 0)), beat * 2.4, 0.13, 'triangle')
      const note = melody[i]
      if (note) {
        const pitch = hz(note + (this.step % 128 >= 64 ? -12 : 0))
        this.tone(t, pitch, beat * 2.3, 0.064, 'triangle')
        this.tone(t + beat * 1.5, pitch, beat * 2, 0.021)
      }
      if (!menu) {
        if (i % 4 === 0 || (battle && i === 7)) this.tone(t, 145, 0.26, 0.19, 'sine', 42)
        if (i % 4 === 2) this.hiss(t, 2100, 550, 0.18, 0.13)
        if (i % 2 || battle) this.hiss(t, 8500, 5500, 0.08, 0.043)
        if (battle) this.tone(t + beat / 2, hz([low, mid, high, mid][i % 4]), beat, 0.024, 'square')
      }
      this.next += beat
      this.step++
    }
  }

  play(cue: Sound) {
    const t = this.ctx.currentTime
    const chime = (...notes: number[]) => notes.forEach((note, i) =>
      this.tone(t + i * 0.092, hz(note), 0.42, 0.14, 'triangle'))
    switch (cue) {
      case 'tap': return this.tone(t, 660, 0.1, 0.09, 'sine', 420)
      case 'hungry': return chime(81, 74, 81, 74)
      case 'gem': return chime(83, 90)
      case 'level': return chime(69, 74, 78, 81, 86)
      case 'blast':
        this.hiss(t, 2900, 90, 0.96, 0.63)
        return this.tone(t, 164, 0.82, 0.39, 'sine', 33, 0.004)
      case 'impact':
      case 'crush': {
        const heavy = cue === 'crush'
        this.hiss(t, 3600, 340, 0.095, 0.53)
        this.tone(t, 510, 0.07, 0.15, 'triangle', 105, 0.002)
        return this.tone(t, heavy ? 150 : 205, heavy ? 0.28 : 0.16, heavy ? 0.36 : 0.23, 'sine', 46, 0.003)
      }
      case 'scratch':
      case 'heavy':
        for (let i = 0; i < 3; i++) this.hiss(t + i * 0.028, 6300, 620, 0.145, 0.24)
        return this.tone(t, cue === 'heavy' ? 180 : 360, 0.21, 0.15, 'triangle', 54)
      case 'roll': return this.hiss(t, 400, 2100, 0.35, 0.29)
      case 'dash': return this.hiss(t, 4500, 180, 0.4, 0.34)
      case 'throw': return this.tone(t, 370, 0.27, 0.12, 'sine', 970)
      case 'swish':
        this.hiss(t, 2900, 300, 0.3, 0.35)
        return this.tone(t + 0.06, 1080, 0.21, 0.09, 'sine', 840)
      case 'smash':
        this.hiss(t, 900, 180, 0.32, 0.38)
        return this.tone(t, 210, 0.36, 0.24, 'sine', 45)
      case 'roar':
      case 'wave':
        this.hiss(t, 540, 120, 0.88, 0.42)
        this.tone(t, 145, 0.9, 0.12, 'sawtooth', 50, 0.09)
        if (cue === 'wave') chime(62, 61, 56, 50)
        return
      case 'defeat': return this.tone(t, 245, 0.24, 0.11, 'triangle', 52)
      case 'hurt': return this.tone(t, 172, 0.35, 0.13, 'sawtooth', 62)
      case 'charge': return chime(76, 81)
      case 'eat': return chime(72, 76, 79)
      case 'equip': return chime(62, 69, 74)
      case 'win': return chime(62, 65, 69, 74, 77, 81, 86)
      case 'lose': return chime(69, 65, 64, 61, 50)
    }
  }
}
