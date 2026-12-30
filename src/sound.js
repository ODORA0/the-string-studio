// Plucked-string sound (Karplus-Strong), rendered once and shared by the whole page.
let ac, out, notes = [], knock, on = false, last = 0
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
function setup() {
  ac = new (window.AudioContext || window.webkitAudioContext)(); const sr = ac.sampleRate
  const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = .7; out.connect(comp).connect(ac.destination)
  notes = SCALE.map(n => {
    const f = 174.6 * 2 ** (n / 12), N = Math.round(sr / f), b = ac.createBuffer(1, sr * 1.6 | 0, sr), d = b.getChannelData(0), ring = new Float32Array(N); let p = 0, prev = 0, peak = 0
    for (let i = 0; i < N; i++) ring[i] = prev = prev * .45 + (Math.random() * 2 - 1) * .55
    for (let i = 0; i < d.length; i++) { const q = (p + 1) % N; d[i] = ring[p]; ring[p] = (ring[p] + ring[q]) * .4982; p = q; peak = Math.max(peak, Math.abs(d[i])) }
    for (let i = 0; i < d.length; i++) d[i] *= .9 / peak * Math.min(1, (d.length - i) / (sr * .2)); return b
  })
  knock = ac.createBuffer(1, sr * .09 | 0, sr); const k = knock.getChannelData(0); for (let i = 0; i < k.length; i++) { const t = i / sr; k[i] = (Math.sin(t * 2 * Math.PI * 1900) * .5 + Math.sin(t * 2 * Math.PI * 310) + (Math.random() - .5) * .4) * Math.exp(-t * 75) * .6 }
}
function fire(buf, vol) { if (!on || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(out); s.start() }
export const sound = {
  get on() { return on }, get context() { return ac }, get output() { return out },
  async toggle() { if (!ac) setup(); on = !on; if (on) await ac.resume(); else ac.suspend(); return on },
  // length 0..1: short strings are high, long strings are low
  pluck(length, vol = .6, gap = 38) { const now = performance.now(); if (now - last < gap) return; last = now; fire(notes[Math.max(0, Math.min(10, Math.round((1 - length) * 10)))], vol) },
  tap() { fire(knock, .35) },
}
