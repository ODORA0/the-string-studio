// The hero board: real chords between nails that can be plucked and restrung.
import gsap from 'gsap'
import { sound } from './sound.js'
const N = 96, T = 288, TAU = Math.PI * 2
const at = (f, r = 1) => [Math.cos(f * TAU - Math.PI / 2) * r, Math.sin(f * TAU - Math.PI / 2) * r]
const nail = f => Math.round(f * N) / N
const bands = (ks, cs) => () => [...Array(T)].map((_, i) => { const l = i / 96 | 0, a = i % 96 / 96; return [...at(a), ...at(a + ks[l] / 96), cs[l]] })
export const PATTERNS = [
  bands([42, 33, 23], ['#1557C9', '#1C93F0', '#5CC4FF']),
  () => [...Array(T)].map((_, i) => { const arm = i % 2, p = i / T, a = p + arm / 2; return [...at(nail(a)), ...at(nail(a + .1 + .4 * p)), arm ? '#F7F4E6' : '#F7C21A'] }),
  () => [...Array(T)].map((_, i) => { const p = i % 24 / 24, s = i / 24 | 0; return [...at(s / 12, .14 + .86 * p), ...at((s + 1) / 12, 1 - .86 * p), s % 2 ? '#F0501E' : '#F7C21A'] }),
  // petals: each of six loops is wound from one nail out to a sixth of the rim and back past the centre
  () => [...Array(T)].map((_, i) => { const s = i / 48 | 0, p = (i % 48) / 47, a = s / 6; return [...at(a + (p - .5) / 3, .18 + .82 * Math.sin(Math.PI * p)), ...at(a + (p + .42 - .5) / 3, .18 + .82 * Math.abs(Math.sin(Math.PI * (p + .42)))), s % 2 ? '#FF8FB3' : '#E8306F'] }),
  bands([44, 34, 22], ['#D81F3C', '#F78A1D', '#A9CF46']),
  () => [...Array(T)].map((_, i) => { const l = i / 96 | 0, a = i % 96 / 96; return [...at(a + .5), ...at([a * 2, a * 3, a + 44 / 96][l] + .5), ['#E8A48C', '#F7F4E6', '#A61E4D'][l]] }),
  // sweep: one thread, chords fanning steadily wider
  () => [...Array(T)].map((_, i) => { const a = nail(i / T); return [...at(a), ...at(nail(a + .04 + .46 * i / T)), i % 3 ? '#43BFCF' : '#D8F6F2'] }),
]
export function loom(cv, { still }) {
  const ctx = cv.getContext('2d'); let D = 0, dpr = 1, k = 0, raf = 0, seen = true, px, py, touched = 0
  const S = { nails: still ? 1 : 0, weave: still ? 1 : 0, morph: 1, rot: 0 }
  let from = PATTERNS[0](), to = from
  const d = new Float32Array(T), v = new Float32Array(T), tt = new Float32Array(T).fill(.5), cur = new Float32Array(T * 4)
  const wake = () => { if (!raf && seen) raf = requestAnimationFrame(draw) }
  function size() { dpr = Math.min(2, devicePixelRatio || 1); D = cv.clientWidth; cv.width = cv.height = D * dpr; wake() }
  function draw() {
    raf = 0; const c = D / 2, R = c * .885; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, D, D)
    const g = ctx.createLinearGradient(0, 0, D, D); g.addColorStop(0, '#20262B'); g.addColorStop(1, '#0C1114')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, c * .96, 0, TAU); ctx.fill()
    const cs = 1, sn = 0; let busy = false; ctx.lineWidth = Math.max(.9, D / 760)
    const shown = S.weave * T
    for (let i = 0; i < T; i++) {
      const a = from[i], b = to[i], m = Math.min(1, Math.max(0, S.morph * 1.6 - .6 * i / T)), e = m * m * (3 - 2 * m)
      const x = q => { const X = a[q] + (b[q] - a[q]) * e, Y = a[q + 1] + (b[q + 1] - a[q + 1]) * e; return [c + (X * cs - Y * sn) * R, c + (X * sn + Y * cs) * R] }
      const [ax, ay] = x(0), [bx, by] = x(2); cur[i * 4] = ax; cur[i * 4 + 1] = ay; cur[i * 4 + 2] = bx; cur[i * 4 + 3] = by
      if (i > shown) continue
      const part = Math.min(1, shown - i); v[i] += -d[i] * .32; v[i] *= .94; d[i] += v[i]; if (Math.abs(v[i]) + Math.abs(d[i]) > .05) busy = true; else d[i] = v[i] = 0
      ctx.strokeStyle = e < .5 ? a[4] : b[4]; ctx.beginPath(); ctx.moveTo(ax, ay)
      const ex = ax + (bx - ax) * part, ey = ay + (by - ay) * part
      if (d[i]) { const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l; ctx.quadraticCurveTo(ax + (bx - ax) * tt[i] + nx * d[i] * 2, ay + (by - ay) * tt[i] + ny * d[i] * 2, ex, ey) } else ctx.lineTo(ex, ey)
      ctx.stroke()
    }
    const r = Math.max(1.6, D / 230)
    for (let i = 0; i < N; i++) {
      const s = Math.min(1, Math.max(0, S.nails * 1.25 * N - i) / (N * .25)); if (s <= 0) continue
      const [X, Y] = at(i / N, 1.012), x = c + (X * cs - Y * sn) * R, y = c + (X * sn + Y * cs) * R, q = r * (1 + (1 - s) * 2.5)
      ctx.globalAlpha = s; ctx.fillStyle = '#6E4A12'; ctx.beginPath(); ctx.arc(x + .6, y + .9, q, 0, TAU); ctx.fill()
      ctx.fillStyle = '#D9A441'; ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFF0C2'; ctx.beginPath(); ctx.arc(x - q * .3, y - q * .35, q * .32, 0, TAU); ctx.fill(); ctx.globalAlpha = 1
    }
    if (busy) wake()
  }
  cv.addEventListener('pointermove', e => {
    // the board itself is turned by CSS while scrolling, so turn the pointer back to match
    const b = cv.getBoundingClientRect(), qx = e.clientX - b.left - b.width / 2, qy = e.clientY - b.top - b.height / 2, cr = Math.cos(S.rot), sr = Math.sin(S.rot), x = qx * cr + qy * sr + D / 2, y = qy * cr - qx * sr + D / 2
    if (px !== undefined) {
      const mx = x - px, my = y - py; let hit = 0, len = 0
      for (let i = 0; i < T; i++) { // which strings did the pointer cross since the last event?
        const ax = cur[i * 4], ay = cur[i * 4 + 1], sx = cur[i * 4 + 2] - ax, sy = cur[i * 4 + 3] - ay, den = mx * sy - my * sx; if (!den) continue
        const u = ((ax - px) * sy - (ay - py) * sx) / den, w = ((ax - px) * my - (ay - py) * mx) / den
        if (u >= 0 && u <= 1 && w > .03 && w < .97) { const l = Math.hypot(sx, sy) || 1; v[i] += Math.max(-13, Math.min(13, (-sy * mx + sx * my) / l * .9)) * Math.min(1, l / D * 1.6); tt[i] = w; hit++; len = l / D }
      }
      if (hit) { touched = performance.now(); wake(); sound.pluck(Math.min(1, len)) }
    }
    px = x; py = y
  })
  cv.addEventListener('pointerleave', () => { px = undefined })
  function next() {
    gsap.killTweensOf(S, 'morph'); from = to; k = (k + 1) % PATTERNS.length; to = PATTERNS[k]()
    if (still) { from = to; return wake() }
    S.morph = 0; gsap.to(S, { morph: 1, duration: 2.2, ease: 'none', onUpdate: wake })
  }
  // keep changing by itself, but never while someone is playing it or looking elsewhere
  if (!still) setInterval(() => { if (seen && !document.hidden && S.weave === 1 && performance.now() - touched > 2500) next() }, 4600)
  new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake() }).observe(cv); size()
  return {
    next, wake, S,
    intro() { if (still) return; gsap.timeline({ onUpdate: wake }).to(S, { nails: 1, duration: .9, ease: 'none' }).to(S, { weave: 1, duration: 2.6, ease: 'power1.in' }, .55) },
    // a hand drawn across the board: shown and heard when sound is switched on
    strum() { [...Array(7)].forEach((_, s) => setTimeout(() => { for (let i = s; i < T; i += 7) { v[i] += (i % 2 ? 9 : -9); tt[i] = .5 } wake(); sound.pluck(1 - s / 7, .75, 0) }, s * 95)) },
  }
}
