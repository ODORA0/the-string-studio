// Turns typed letters into nails and thread, using the outlines of a chunky typeface.
import opentype from 'opentype.js'
import gsap from 'gsap'
import { get } from './get.js'
const TAU = Math.PI * 2
function rng(s) { return () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9E3779B9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296) }
function flatten(cmds) {
  const out = []; let c = [], x = 0, y = 0
  for (const k of cmds) {
    if (k.type === 'M') { if (c.length > 2) out.push(c); c = [[k.x, k.y]] }
    else if (k.type === 'L') c.push([k.x, k.y])
    else if (k.type === 'Q' || k.type === 'C') for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; c.push(k.type === 'Q' ? [u * u * x + 2 * u * t * k.x1 + t * t * k.x, u * u * y + 2 * u * t * k.y1 + t * t * k.y] : [u ** 3 * x + 3 * u * u * t * k.x1 + 3 * u * t * t * k.x2 + t ** 3 * k.x, u ** 3 * y + 3 * u * u * t * k.y1 + 3 * u * t * t * k.y2 + t ** 3 * k.y]) }
    if (k.type !== 'Z') { x = k.x; y = k.y }
  }
  if (c.length > 2) out.push(c); return out
}
function nailsOn(c, gap) {
  const p = [...c, c[0]]; let L = 0; const s = [0]; for (let i = 1; i < p.length; i++) s.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const n = Math.max(5, Math.round(L / gap)), o = []; let j = 1
  for (let i = 0; i < n; i++) { const d = i / n * L; while (s[j] < d) j++; const t = (d - s[j - 1]) / (s[j] - s[j - 1] || 1); o.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * t, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * t]) }
  return o
}
const probe = document.createElement('canvas').getContext('2d')
function string(contours, gap, reach, color, rim, seed) {
  const path = new Path2D(); for (const c of contours) { c.forEach((p, i) => i ? path.lineTo(...p) : path.moveTo(...p)); path.closePath() }
  const rings = contours.map(c => nailsOn(c, gap)), nails = rings.flat(), R = rng(seed), lines = []
  const inside = (a, b) => [.12, .3, .5, .7, .88].every(t => probe.isPointInPath(path, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 'evenodd'))
  for (const a of nails) for (let got = 0, tr = 0; got < 5 && tr < 60; tr++) { const b = nails[R() * nails.length | 0], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > gap * 1.5 && l < reach && inside(a, b)) { lines.push([a, b]); got++ } }
  return { nails, lines, rings, color, rim }
}
const scaleTo = (pts, x, y, s, r = 0) => pts.map(c => c.map(([a, b]) => [x + (a * Math.cos(r) - b * Math.sin(r)) * s, y + (a * Math.sin(r) + b * Math.cos(r)) * s]))
const HEART = [[...Array(60)].map((_, i) => { const t = i / 60 * TAU; return [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16] })]
const half = [[0, -.35], [.14, -.6], [.45, -.95], [.85, -1], [1, -.72], [.86, -.28], [.56, -.04], [.74, .22], [.72, .6], [.45, .82], [.2, .62], [.07, .3]]
const FLY = [[...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])]]
const STAR = [[...Array(10)].map((_, i) => { const r = i % 2 ? .45 : 1, a = i / 10 * TAU - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r] })]
const spin = (n, f) => [...Array(n)].map((_, i) => { const a = i / n * TAU - Math.PI / 2, r = f(a + Math.PI / 2); return [Math.cos(a) * r, Math.sin(a) * r] })
const arc = (cx, r, a, b, n = 26) => [...Array(n)].map((_, i) => { const t = a + (b - a) * i / (n - 1); return [cx + Math.cos(t) * r, Math.sin(t) * r] })
const FLOWER = [spin(80, a => .68 + .32 * Math.cos(5 * a)), spin(16, () => .2)], MOON = [[...arc(0, 1, .85, TAU - .85), ...arc(.45, .78, TAU - 1.3, 1.3).slice(1, -1)]]
const LEAF = [[...[...Array(20)].map((_, i) => [.55 * Math.sin(Math.PI * i / 20), -1 + i / 10]), ...[...Array(20)].map((_, i) => [-.55 * Math.sin(Math.PI * i / 20), 1 - i / 10])]]
const CROWN = [[[-.9, .65], [-1, -.5], [-.48, .02], [0, -.85], [.48, .02], [1, -.5], [.9, .65]]], CUP = [[[-.9, -.65], [.5, -.65], [.5, -.45], [1.05, -.45], [1.1, .4], [.42, .5], [.32, .85], [-.72, .85]], [[.62, -.2], [.84, -.2], [.86, .14], [.56, .2]]]
// name: [outline, thread, edge thread, edge thread on a white board, tilt]
export const MOTIFS = { heart: [HEART, '#E0202E', '#FFD9DC', '#8E0C17', -.18], butterfly: [FLY, '#F0501E', '#F7C21A', '#A83208', .28], flower: [FLOWER, '#E85C9A', '#F7C21A', '#A61E4D', 0], leaf: [LEAF, '#4E9F3D', '#D9E85A', '#22561A', .6], crown: [CROWN, '#F7C21A', '#FFF0AE', '#A87400', -.1], moon: [MOON, '#EBD9A8', '#fff', '#8C7434', -.3], cup: [CUP, '#C98A4B', '#F7F4E6', '#6B421C', 0] }
export const EXTRAS = ['heart', 'butterfly', 'stars', 'flower', 'leaf', 'crown', 'moon', 'cup']
// starting points: words, thread, board, shape, edge, extras
export const IDEAS = [['A name', 'Zuri', 0, 0, 'round', 'plain', ['heart', 'butterfly', 'stars']], ['A couple', 'A & J', 2, 2, 'round', 'woven', ['heart', 'flower']], ['A birthday', 'Leo is 5', 0, 1, 'square', 'plain', ['crown', 'stars']], ['A shop sign', 'Kahawa', 6, 0, 'square', 'woven', ['cup', 'leaf']], ['A saying', 'Pray hustle repeat', 1, 0, 'square', 'plain', ['moon', 'stars']], ['A picture', '', 4, 1, 'round', 'woven', ['butterfly']], ['A pattern', '', 7, 0, 'round', 'woven', []]]
export function readDesign(search) {
  const q = new URLSearchParams(search), d = (q.get('design') || '').split('.'); if (d.length !== 5 || !THREADS[d[0]] || !BOARDS[d[1]]) return null
  return [(q.get('words') || '').slice(0, 24), +d[0], +d[1], d[2] === 'square' ? 'square' : 'round', d[3] === 'woven' ? 'woven' : 'plain', d[4].split('_').filter(e => EXTRAS.includes(e))]
}
export const stringHeart = r => string(scaleTo(HEART, 0, 0, r), r * .125, r * 1.35, '#DE1F63', '#FFD0DE', 5)
export const THREADS = [['Rainbow', ['#DE1F63', '#F7C21A', '#1C93F0', '#4E9F3D', '#F0501E', '#8D4BC2'], '#fff'], ['Turquoise', ['#43BFCF'], '#C5F3F5'], ['Magenta', ['#DE1F63'], '#FF9DBD'], ['Yellow', ['#F7C21A'], '#FFF0AE'], ['Orange', ['#F0501E'], '#FFC09B'], ['Green', ['#4E9F3D'], '#D9E85A'], ['Cream', ['#EBD9A8'], '#FFFBEA'], ['Blues', ['#1557C9', '#1C93F0', '#7FD0FF'], '#D5EFFF'], ['Sunset', ['#D81F3C', '#F78A1D', '#F7C21A'], '#FFF0AE'], ['Purple', ['#8D4BC2'], '#DCC2F2']]
export const BOARDS = [['Black', '#171C20'], ['Blue', '#1F5F94'], ['White', '#F4F5F1']]

export async function namer(cv, { still, note }) {
  const font = opentype.parse(await (await get(import.meta.env.BASE_URL + 'string-letters.ttf')).arrayBuffer()), ctx = cv.getContext('2d')
  const st = { text: 'Zuri', thread: 0, board: 0, shape: 'round', edge: 'plain', extras: new Set(['heart', 'butterfly', 'stars']) }, S = { t: 0 }; let parts = [], D = 0, dpr = 1, begun = false
  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1); D = cv.clientWidth; if (!D) return; cv.width = cv.height = D * dpr
    const [, cols, rim] = THREADS[st.thread], text = st.text, bad = [...new Set([...text])].filter(c => c !== ' ' && !font.charToGlyphIndex(c)); parts = []
    note(bad.length ? `The preview can’t draw ${bad.join(' ')} yet. We can still make it, so mention it in your order.` : '')
    const pale = st.board === 2, woven = st.edge === 'woven', pics = Object.keys(MOTIFS).filter(e => st.extras.has(e)), bare = !text && !pics.length; let i = 0
    if (woven) weave(bare, cols)
    const words = text.split(/\s+/), want = words.length < 2 || text.length < 7 ? 1 : text.length > 13 ? 3 : 2, rows = [], fit = Math.ceil(text.length / want)
    for (const w of words) { const l = rows.length - 1; if (l >= 0 && ((rows[l] + ' ' + w).length <= fit || rows.length >= want)) rows[l] += ' ' + w; else rows.push(w) }
    if (text) {
      const boxes = rows.map(r => font.getPath(r, 0, 0, 100).getBoundingBox()), lead = 92, top = Math.min(...boxes.map(b => b.y1)), bw = Math.max(1, ...boxes.map(b => b.x2 - b.x1)), bh = Math.max(1, (rows.length - 1) * lead + boxes.at(-1).y2 - top)
      const size = Math.min(D * (woven ? .68 : .8) * (rows.length > 1 ? .9 : 1) / bw, D * (pics.length > 4 ? .27 : rows.length > 1 ? (pics.length ? .34 : .44) : .34) / bh) * 100, k = size / 100, gap = Math.max(4.4, size * .048)
      rows.forEach((r, n) => { const b = boxes[n]; let x = D / 2 - (b.x1 + b.x2) / 2 * k + (r.split(' ').length - 1) * font.charToGlyph(' ').advanceWidth * size / font.unitsPerEm * .225; const y = D / 2 - bh * k / 2 - top * k + n * lead * k
        for (const gl of font.stringToGlyphs(r)) { const cs = flatten(gl.getPath(x, y, size).commands); if (cs.length) { parts.push(string(cs, gap, size * .5, cols[i % cols.length], rim, 7 + i * 31)); i++ } x += gl.advanceWidth * size / font.unitsPerEm * (cs.length ? 1 : .55) } })
    }
    const motif = (name, x, y, u) => { const [o, c, edge, dark, tilt] = MOTIFS[name], g = Math.max(4.2, u * (u > D * .15 ? .085 : .17)); parts.push(string(scaleTo(o, x, y, u, tilt), g, u * 1.4, c, pale ? dark : edge, 5 + name.length)) }
    const small = [...pics], used = []; if (!text && small.length) { motif(small.shift(), D / 2, D / 2, D * .24); used.push([.5, .5, .3]) }
    const up = small.filter((_, n) => n % 2), down = small.filter((_, n) => !(n % 2)), u = D * (small.length > 4 ? .07 : .085)
    for (const [row, s] of [[up, -1], [down, 1]]) row.forEach((name, n) => { const x = row.length === 1 ? .5 + s * .145 : row.length === 2 ? .36 + n * .28 : .29 + n * .21 / (row.length - 2) * (row.length === 3 ? 1 : 1.3), y = .5 + s * Math.sqrt(Math.max(.02, (woven && st.shape === 'round' ? .28 : .32) ** 2 - (x - .5) ** 2)); motif(name, D * x, D * y, u); used.push([x, y, .12]) })
    if (st.extras.has('stars')) [[.6, .17], [.71, .25], [.27, .74], [.4, .84], [.53, .77], [.29, .26], [.42, .15], [.73, .73], [.5, .23], [.63, .84]].filter(([a, b]) => used.every(q => Math.hypot(a - q[0], b - q[1]) > q[2])).slice(0, 6).forEach(([a, b], n) => parts.push({ solid: scaleTo(STAR, D * a, D * b, D * .085 * [.28, .2, .24, .2, .15, .22][n], a * 9)[0], color: ['#F7C21A', pale ? '#1C93F0' : '#fff', '#43BFCF', '#4E9F3D', '#F7C21A', '#DE1F63'][n] }))
  }
  // thread wound round the edge of the board; with nothing else on it, the pattern fills the board
  function weave(full, cols) {
    const c = D / 2, add = (nails, lines, color) => parts.push({ nails, lines, rings: [], color, rim: color })
    if (st.shape === 'round') {
      const n = 96, R = D * .455, P = [...Array(n)].map((_, i) => [c + Math.cos(i / n * TAU) * R, c + Math.sin(i / n * TAU) * R])
      ;(full ? [42, 33, 22] : [16]).forEach((k, l) => add(P, P.map((p, i) => [p, P[(i + k) % n]]), cols[(full ? l : 1) % cols.length]))
    } else {
      const m = D * .05, n = full ? 40 : 18, L = D * (full ? .9 : .36)
      ;[[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], l) => { const x = a ? D - m : m, y = b ? D - m : m, sx = a ? -1 : 1, sy = b ? -1 : 1, A = [], B = []; for (let i = 0; i <= n; i++) { A.push([x + sx * L * i / n, y]); B.push([x, y + sy * L * i / n]) } add([...A, ...B], A.map((p, i) => [p, B[n - i]]), cols[(l % 2 + (full ? 0 : 1)) % cols.length]) })
    }
  }
  function draw() {
    if (!D) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, D, D); const c = BOARDS[st.board][1], m = D * .02
    const shape = o => { ctx.beginPath(); st.shape === 'round' ? ctx.arc(D / 2, D / 2 + o, D / 2 - m, 0, TAU) : ctx.roundRect(m, m + o, D - 2 * m, D - 2 * m, 4) }
    ctx.fillStyle = 'rgba(20,51,73,.5)'; shape(m * .75); ctx.fill(); ctx.fillStyle = c; shape(0); ctx.fill()
    ctx.save(); ctx.clip(); ctx.globalAlpha = .05; ctx.strokeStyle = st.board === 2 ? '#000' : '#fff'; ctx.lineWidth = 1; for (let y = 3; y < D; y += 7) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(D * .3, y + 5, D * .6, y - 5, D, y + 2); ctx.stroke() } ctx.restore()
    const total = parts.length
    parts.forEach((p, i) => {
      const t = Math.max(0, Math.min(1, S.t * (1 + total * .16) - i * .16)); if (!t) return
      if (p.solid) { ctx.globalAlpha = Math.min(1, t * 4); ctx.fillStyle = p.color; ctx.beginPath(); p.solid.forEach(q => ctx.lineTo(...q)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; return }
      const nn = Math.min(1, t / .3), w = Math.max(0, (t - .25) / .75), n = w * p.lines.length, r = Math.max(1.1, D / 420)
      for (const pass of [0, 1]) {
        ctx.save(); if (!pass) { ctx.translate(r * 1.2, r * 2.2); ctx.globalAlpha = .3 } ctx.strokeStyle = pass ? p.color : '#000'; ctx.lineWidth = Math.max(.9, D / 560); ctx.beginPath()
        for (let q = 0; q < n; q++) { const [a, b] = p.lines[q], f = Math.min(1, n - q); ctx.moveTo(...a); ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) } ctx.stroke(); ctx.restore()
      }
      ctx.strokeStyle = p.rim; ctx.lineWidth = Math.max(1.1, D / 420); for (const ring of p.rings) { const m = Math.max(0, (w - .7) / .3) * ring.length; if (m <= 0) continue; ctx.beginPath(); for (let q = 0; q <= m; q++) ctx.lineTo(...ring[q % ring.length]); ctx.stroke() }
      for (let q = 0; q < p.nails.length * nn; q++) { const [x, y] = p.nails[q]; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(x + .7, y + 1, r, 0, TAU); ctx.fill(); ctx.fillStyle = '#DfE4E6'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill() }
    })
  }
  function play(time = 2.4) { gsap.killTweensOf(S); if (still) { S.t = 1; return draw() } S.t = 0; gsap.to(S, { t: 1, duration: time, ease: 'none', onUpdate: draw }) }
  const set = (o, time) => { Object.assign(st, o); layout(); begun || still ? play(time) : draw() }
  new ResizeObserver(() => { if (cv.clientWidth !== D) { layout(); draw() } }).observe(cv)
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { begun = true; ob.disconnect(); play(3) } }, { threshold: .4 }).observe(cv); layout(); draw()
  const list = () => new Intl.ListFormat('en').format(EXTRAS.filter(e => st.extras.has(e)).map(e => e === 'stars' ? e : 'a ' + e))
  const describe = () => `${st.text ? `“${st.text}”` : st.extras.size ? 'A picture' : 'A woven pattern'} in ${THREADS[st.thread][0].toLowerCase()} thread on a ${st.shape} ${BOARDS[st.board][0].toLowerCase()} board${st.extras.size ? ', with ' + list() : ''}${st.edge === 'woven' && (st.text || st.extras.size) ? ', and a woven edge' : ''}.`
  // the finished design as a picture to send
  async function picture() {
    const t = S.t; S.t = 1; draw(); const c = document.createElement('canvas'); c.width = c.height = 1080; const x = c.getContext('2d'); x.fillStyle = '#F7C21A'; x.fillRect(0, 0, 1080, 1080); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 40, 40, 1000, 1000); S.t = t; draw()
    return new Promise(r => c.toBlob(r, 'image/png'))
  }
  // a short code for the web address, so the studio can open exactly this design
  const code = () => new URLSearchParams({ design: [st.thread, st.board, st.shape, st.edge, EXTRAS.filter(e => st.extras.has(e)).join('_')].join('.'), words: st.text }).toString()
  return { st, set, play, describe, picture, code }
}
