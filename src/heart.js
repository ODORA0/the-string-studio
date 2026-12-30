// The end of the thread: the page needle leaves its line, laps the heart twice while each nail it
// passes throws a thread across, then pulls away and takes the last of the thread with it.
import gsap from 'gsap'
import { sound } from './sound.js'
import { stringHeart } from './namer.js'
export function finale({ cv, peg, needle, main, thread, still }) {
  const all = stringHeart(102).nails, r0 = all.reduce((m, p, i) => p[0] > all[m][0] ? i : m, 0), P = [...all.slice(r0), ...all.slice(0, r0)], N = P.length
  const probe = document.createElement('canvas').getContext('2d'), shape = new Path2D(); P.forEach(p => shape.lineTo(...p)); shape.closePath()
  const inside = (a, b) => [.1, .25, .4, .5, .6, .75, .9].every(t => probe.isPointInPath(shape, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
  const across = (i, step) => { for (let o = 0; o < N / 2; o++) for (const s of [step + o, step - o]) { const b = P[((i + s) % N + N) % N]; if (s > 3 && s < N - 3 && inside(P[i], b)) return b } }
  // [when in laps, from, to, colour]
  const chords = []; for (const [lap, steps, c] of [[0, [.42, .3], '#DE1F63'], [1, [.36, .22], '#FF7BA3']]) for (let i = 0; i < N; i++) steps.forEach((s, j) => { const b = across(i, Math.round(N * s)); if (b) chords.push([lap + (i + j * .5) / N, P[i], b, c]) })
  peg.style.left = (P[0][0] + 120) / 2.4 + '%'; peg.style.top = (P[0][1] + 112) / 2.24 + '%'
  // the needle rides just outside the nails
  const at = u => { const q = ((u % 1) + 1) % 1 * N, i = q | 0, f = q - i, a = P[i], b = P[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [a[0] + dx * f + dy / L * 7, a[1] + dy * f - dx / L * 7] }
  const S = { u: 0, off: 0 }; let on = false, tl = null, last = -1, ang = 0
  const ctx = cv.getContext('2d'); let live = 0, tip = null
  function show(u) {
    const w = cv.clientWidth, d = Math.min(2, devicePixelRatio || 1), k = w * d / 240; if (!w) return; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(w * d * 224 / 240) }
    ctx.setTransform(k, 0, 0, k, 120 * k, 112 * k); ctx.clearRect(-120, -112, 240, 224); ctx.lineWidth = 1.1; ctx.lineCap = 'round'
    for (const c of ['#DE1F63', '#FF7BA3']) { ctx.strokeStyle = c; ctx.beginPath(); for (const [t, a, b, col] of chords) if (col === c && u > t) { const v = Math.min(1, (u - t) / .09); ctx.moveTo(...a); ctx.lineTo(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v) } ctx.stroke() }
    const n = Math.min(1, Math.max(0, u - 1)) * N; if (n > 0) { ctx.strokeStyle = '#FFD0DE'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= n; i++) ctx.lineTo(...P[i % N]); ctx.stroke() }
    if (live && tip) { ctx.globalAlpha = live; ctx.strokeStyle = '#FF5C8E'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(...tip[0]); ctx.lineTo(...tip[1]); ctx.stroke(); ctx.globalAlpha = 1 }
    ctx.fillStyle = '#D9A441'; ctx.beginPath(); for (const p of P) { ctx.moveTo(p[0] + 2.6, p[1]); ctx.arc(p[0], p[1], 2.6, 0, 7) } ctx.fill()
  }
  const place = (x, y, a) => { const m = main.getBoundingClientRect(), b = cv.getBoundingClientRect(), k = b.width / 240; gsap.set(needle, { x: b.left - m.left + (x + 120) * k, y: b.top - m.top + (y + 112) * k, rotation: a }) }
  function ride() {
    const u = S.u, [x, y] = at(u), b = at(u - .012), c = at(u + .012), a = Math.atan2(c[1] - b[1], c[0] - b[0]) * 57.2958; ang += (((a - ang + 540) % 360 + 360) % 360 - 180) * .3; place(x, y, ang)
    const n = Math.min(N * 2 - 1, u * N | 0); live = 1; tip = [P[n % N], [x, y]]; show(u); if (n !== last) { last = n; if (n % 4 === 0) sound.pluck((n % 24) / 24, .32) }
  }
  function play() {
    S.u = S.off = 0; last = -1; ang = thread.angle(); thread.held = true; gsap.killTweensOf(needle);
    tl = gsap.timeline().set(needle, { autoAlpha: 1, scale: 1, zIndex: 4 }).to(S, { u: 2, duration: 7.4, ease: 'power1.inOut', onUpdate: ride })
      .call(() => { thread.tail(false); sound.pluck(.2, .6, 0) }).to(S, { off: 1, duration: .3, onUpdate() { live = 1 - S.off; show(3) } }, '<')
      .to(needle, { x: '+=150', y: '+=-120', rotation: () => ang - 130, scale: .5, autoAlpha: 0, duration: .9, ease: 'power2.in' }, '<')
      .fromTo(cv, { scale: 1 }, { scale: 1.06, duration: .16, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 50%' }, '<.1')
  }
  new ResizeObserver(() => show(S.u >= 2 ? 3 : S.u)).observe(cv)
  if (still) { S.u = 3 }
  return v => {
    if (still || v === on) return; on = v; tl?.kill(); if (v) return play()
    gsap.set(cv, { scale: 1 }); live = 0; S.u = 0; show(0); gsap.killTweensOf(needle); gsap.set(needle, { clearProps: 'zIndex' }); thread.tail(true); thread.release()
  }
}
