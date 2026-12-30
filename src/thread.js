// The page thread. Every .peg is a nail. The needle glides between nails on a gentle curve with
// slack thread behind it, swings round each nail, and the thread then cinches tight and hums.
import gsap from 'gsap'
const NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2
const mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e }
const mix = (a, b, t) => a + (b - a) * t, f1 = v => Math.round(v * 10) / 10
// the straight line that just touches two circles; side ra/rb is signed
function tangent(a, b, ra, rb) {
  const dx = b.x - a.x, dy = b.y - a.y, D = Math.hypot(dx, dy) || 1, ux = dx / D, uy = dy / D, c = Math.max(-1, Math.min(1, (ra - rb) / D)), q = Math.sqrt(1 - c * c), nx = c * ux - q * uy, ny = c * uy + q * ux
  return { sx: a.x + ra * nx, sy: a.y + ra * ny, ex: b.x + rb * nx, ey: b.y + rb * ny, nx, ny }
}
export function pageThread({ svg, needle, main, still }) {
  let groups = [], angle = 0, vis = null, active = null, tail = true
  const dim = () => { const g = groups[1], s = g?.segs.at(-1); if (s) for (const p of s.paths) gsap.to(p, { opacity: tail ? 1 : 0, duration: .5, overwrite: true }) }
  const api = { build, frame, snap, held: false, angle: () => angle, tail(v) { tail = v; dim() }, end: () => groups[0]?.pegs.at(-1).x ?? innerWidth / 2, heading: () => { const t = groups[0]?.segs.at(-1).t; return t ? [t.ex - t.sx, t.ey - t.sy].map(v => v / Math.hypot(t.ex - t.sx, t.ey - t.sy)) : [0, 1] }, release() { api.held = false; vis = null; active = null; gsap.set(needle, { scale: 1 }) } }
  const setN = v => { if (v === vis) return; vis = v; gsap.to(needle, { autoAlpha: v ? 1 : 0, scale: v ? 1 : .3, duration: .3, overwrite: 'auto' }) }
  function build() {
    const old = Object.fromEntries(groups.map(g => [g.id, g.cur / g.total])), mr = main.getBoundingClientRect(), H = main.offsetHeight, W = main.clientWidth, small = W < 760
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.replaceChildren(); groups = []
    const R = small ? 2.6 : 3.4, w = small ? 1.7 : 2.2
    for (const id of ['a', 'b']) {
      const C = [...main.querySelectorAll(`[data-thread="${id}"] .peg`)].filter(e => getComputedStyle(e).display !== 'none').map(el => { const b = el.getBoundingClientRect(); return { el, x: b.left - mr.left, y: b.top - mr.top, c: 0 } })
      C.forEach((c, i) => { const p = C[i - 1], n = C[i + 1]; c.s = !p || !n ? 1 : (c.x - p.x) * (n.y - c.y) - (c.y - p.y) * (n.x - c.x) > 0 ? -1 : 1; c.loop = c.el.dataset.loop !== undefined; c.rho = !p || !n ? 0 : (small ? 11 : 17) * (c.loop ? 1.5 : 1); c.R = !p || !n ? 0 : R })
      const tight = [], wide = []; for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i]; tight.push(tangent(a, b, a.R * a.s, b.R * b.s)); wide.push(tangent(a, b, a.rho * a.s, b.rho * b.s)) }
      const turn = (T, i, c) => { const a0 = Math.atan2(T[i].ny * c.s, T[i].nx * c.s), a1 = Math.atan2(T[i + 1].ny * c.s, T[i + 1].nx * c.s), dir = -c.s; let da = ((a1 - a0) * dir % TAU + TAU) % TAU; if (da > TAU - .05) da = 0; return { a0, da: da + (c.loop ? TAU : 0), dir } }
      let L = 0, color = '#F7C21A'
      const segs = wide.map((t, i) => {
        if (C[i].el.dataset.color) color = C[i].el.dataset.color
        const len = Math.hypot(t.ex - t.sx, t.ey - t.sy), end = C[i + 1], arcs = wide[i + 1] ? { wide: turn(wide, i, end), tight: turn(tight, i, end) } : null, arc = arcs ? arcs.wide.da * end.rho : 0
        const shade = mk('path', { stroke: '#04141f', 'stroke-opacity': .22, 'stroke-width': w, transform: `translate(1.5 ${small ? 3 : 4})`, fill: 'none' }, svg), body = mk('path', { stroke: color, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg), twist = mk('path', { stroke: '#fff', 'stroke-opacity': .34, 'stroke-width': w * .55, 'stroke-dasharray': '1.8 3', fill: 'none' }, svg)
        const s = { t, T: tight[i], from: C[i], to: end, len, arc, arcs, start: L, total: len + arc, bow: Math.min(small ? 26 : 64, len * .1) * (i % 2 ? -1 : 1), slack: Math.min(small ? 14 : 30, len * .05), m: 0, v: 0, g: 0, gv: 0, paths: [body, shade, twist], peg: end.el, d: null, done: false, hit: end.el.classList.contains('in') }
        L += s.total; return s
      })
      const vh = innerHeight, max = document.documentElement.scrollHeight - vh - 4, map = [[C[0].y - vh * (id === 'a' ? 1.5 : 1), 0]]
      segs.forEach((s, i) => { const prev = map[map.length - 1]; map.push([Math.max(C[i + 1].y - vh * .58, prev[0] + s.total * .24), s.start + s.total]) })
      const last = map[map.length - 1][0]; if (id === 'b' && last > max) { const n = map.length, y0 = map[Math.max(0, n - 4)][0]; for (let i = n - 3; i < n; i++) map[i][0] = y0 + (map[i][0] - y0) * (max - y0) / (last - y0) }
      const g = { id, segs, pegs: C, total: L, map, cur: still ? L : (old[id] || 0) * L }; groups.push(g); settle(g)
    }
    if (!tail) dim()
  }
  function want(g, y) { const m = g.map; if (y <= m[0][0]) return 0; for (let i = 1; i < m.length; i++) if (y < m[i][0]) return m[i - 1][1] + (m[i][1] - m[i - 1][1]) * (y - m[i - 1][0]) / (m[i][0] - m[i - 1][0]); return g.total }
  // where the needle's eye is after travelling u along the thread
  function at(g, u) {
    u = Math.max(0, Math.min(g.total, u)); const s = g.segs.find(s => u <= s.start + s.total) || g.segs[g.segs.length - 1], q = u - s.start
    if (q <= s.len || !s.arcs) { const t = s.len ? Math.min(1, q / s.len) : 1, b = s.bow * Math.sin(Math.PI * t) ; return [mix(s.t.sx, s.t.ex, t) + s.t.nx * b, mix(s.t.sy, s.t.ey, t) + s.t.ny * b] }
    const a = s.arcs.wide, th = a.a0 + a.dir * a.da * (q - s.len) / s.arc; return [s.to.x + Math.cos(th) * s.to.rho, s.to.y + Math.sin(th) * s.to.rho]
  }
  function draw(g, s) {
    const q = g.cur - s.start; let d = ''
    if (q > .5) {
      const a = s.from.c, x0 = mix(s.t.sx, s.T.sx, a), y0 = mix(s.t.sy, s.T.sy, a), c = s.to.c, on = q < s.len, [x1, y1] = on ? at(g, g.cur) : [mix(s.t.ex, s.T.ex, c), mix(s.t.ey, s.T.ey, c)]
      d = `M${f1(x0)} ${f1(y0)}Q${f1((x0 + x1) / 2 + s.t.nx * s.m * 2)} ${f1((y0 + y1) / 2 + s.t.ny * s.m * 2 + s.g * 2)} ${f1(x1)} ${f1(y1)}`
      if (!on && s.arcs) { const A = s.arcs, r = mix(s.to.rho, s.to.R, c), a0 = mix(A.wide.a0, A.wide.a0 + Math.atan2(Math.sin(A.tight.a0 - A.wide.a0), Math.cos(A.tight.a0 - A.wide.a0)), c), da = mix(A.wide.da, A.tight.da, c) * Math.min(1, (q - s.len) / (s.arc || 1)), n = Math.ceil(da * 4); for (let i = 1; i <= n; i++) { const th = a0 + A.wide.dir * da * i / n; d += `L${f1(s.to.x + Math.cos(th) * r)} ${f1(s.to.y + Math.sin(th) * r)}` } }
    }
    if (d !== s.d) { s.d = d; for (const p of s.paths) p.setAttribute('d', d || 'M0 0') }
    const hit = g.cur >= s.start + s.len - 26; if (hit !== s.hit) { s.hit = hit; s.peg.classList.toggle('in', hit); s.peg.dispatchEvent(new CustomEvent('peg', { bubbles: true, detail: hit })) }
  }
  function settle(g) { for (const s of g.segs) { s.to.c = g.cur >= s.start + s.total - .5 ? 1 : 0; s.m = s.v = s.g = s.gv = 0; s.caught = g.cur >= s.start + s.len } for (const s of g.segs) { s.done = false; draw(g, s) } }
  function step(g, dt, moving) {
    const n = Math.max(1, Math.round(dt / 8)), ck = 1 - Math.exp(-dt * .013)
    for (const s of g.segs) {
      const q = g.cur - s.start, flying = q > 0 && q < s.len, passed = q >= s.len, tied = q >= s.total - .5 ? 1 : 0; if (s.done && !flying && passed === s.caught && Math.abs(tied - s.to.c) < .002 && s.from.c > .998) continue
      if (passed && !s.caught) s.v += Math.sign(s.bow) * Math.min(3.4, s.len * .012) * (moving ? 1 : .5) // caught a nail: let it hum
      s.caught = passed; const t = flying ? q / s.len : 0, tm = flying ? s.bow * .55 * Math.sin(Math.PI * t) : 0, tg = flying ? s.slack * Math.sin(Math.PI * Math.min(1, t * 1.1)) : 0, k = flying ? .05 : .17, damp = flying ? .82 : .93
      for (let i = 0; i < n; i++) { s.v = (s.v + (tm - s.m) * k) * damp; s.m += s.v; s.gv = (s.gv + (tg - s.g) * k) * .8; s.g += s.gv }
      s.to.c += (tied - s.to.c) * ck; if (Math.abs(tied - s.to.c) < .002) s.to.c = tied
      s.done = !flying && Math.abs(s.m) + Math.abs(s.v) + Math.abs(s.g) < .05 && s.to.c === tied; if (s.done) s.m = s.v = s.g = 0
      draw(g, s)
    }
  }
  function frame(dt) {
    if (still || !groups.length) return; dt = Math.min(dt, 60); const y = scrollY, k = 1 - Math.exp(-dt * .0075); let show = null
    for (const g of groups) {
      const w = g.id === 'a' && api.onward?.() ? g.total : want(g, y), was = g.cur; g.cur += (w - g.cur) * k; if (g.id === 'a' && w === g.total) g.cur = y > g.pegs.at(-1).y ? w : Math.min(w, g.cur + dt * .5) /* never keep the next thread waiting */; if (Math.abs(w - g.cur) < .3) g.cur = w; step(g, dt, g.cur !== was)
      if (g.cur > 1 && y > g.map[0][0] && (g.id === 'b' || g.cur < g.total - 2)) show = g
    }
    if (api.held) return
    // at the board section the needle changes hands, so it must vanish and return in the same instant
    const over = groups[0].cur >= groups[0].total - 2; if (over !== api.passed) { api.passed = over; if (!show || show === groups[0]) { gsap.killTweensOf(needle); vis = !!show; gsap.set(needle, { autoAlpha: vis ? 1 : 0, scale: 1 }) } }
    if (show) {
      const [x, yy] = at(show, show.cur), [bx, by] = at(show, show.cur - 3), [cx, cy] = at(show, show.cur + 3), a = Math.atan2(cy - by, cx - bx) * 180 / Math.PI, da = ((a - angle + 540) % 360) - 180
      angle = active !== show ? a : angle + da * Math.min(1, k * 2.4); active = show; gsap.set(needle, { x, y: yy, rotation: angle })
    }
    setN(!!show)
  }
  // after a jump, land with the thread already wound to this point
  function snap() { for (const g of groups) { g.cur = still ? g.total : want(g, scrollY); settle(g) } active = null; api.passed = groups[0].cur >= groups[0].total - 2 }
  return api
}
