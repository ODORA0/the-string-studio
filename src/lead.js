// The thread between sections: it takes over from the page thread at the top of the board section, flies in while the
// nails go down, ties on to the first nail and becomes the needle that winds. At the end a new thread leaves the
// finished ring and runs out of the bottom of the section, where the wall's thread picks it up.
const NS = 'http://www.w3.org/2000/svg'
const clamp = v => Math.min(1, Math.max(0, v)), sm = x => { x = clamp(x); return x * x * (3 - 2 * x) }, mix = (a, b, t) => a + (b - a) * t, f1 = v => Math.round(v * 10) / 10

export function leadThread({ svg, needle }) {
  const strand = color => ['#04141f', color, '#fff'].map((stroke, i) => { const p = document.createElementNS(NS, 'path'); for (const [k, v] of Object.entries({ fill: 'none', stroke, 'stroke-width': i === 2 ? 1.2 : 2.2, 'stroke-linecap': i === 2 ? 'butt' : 'round', ...(i === 0 ? { 'stroke-opacity': .22, transform: 'translate(1.5 4)' } : i === 2 ? { 'stroke-opacity': .34, 'stroke-dasharray': '1.8 3' } : {}) })) p.setAttribute(k, v); svg.append(p); return p })
  const into = strand('#1C93F0'), out = strand('#DE1F63'), set = (s, d) => { if (s.d !== d) { s.d = d; for (const p of s) p.setAttribute('d', d || 'M0 0') } }
  let angle = 90, on = null, nw = 0
  const point = (x, y, a, scale) => { const d = ((a - angle + 540) % 360) - 180; angle = on ? angle + d * .35 : a; needle.style.transform = `translate(${f1(x)}px,${f1(y)}px) rotate(${f1(angle)}deg) scale(${scale.toFixed(3)})` }
  const show = v => { if (v !== on) { on = v; needle.style.visibility = v ? 'visible' : 'hidden' } }
  // a smooth line through timed points; returns position and heading
  function along(K, u) {
    let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++
    const [ta, ax, ay] = K[i], [tb, bx, by] = K[i + 1], h = tb - ta, t = (u - ta) / h, slope = (j, c) => { const p = K[Math.max(0, j - 1)], n = K[Math.min(K.length - 1, j + 1)]; return (n[c] - p[c]) / (n[0] - p[0]) }
    const herm = (a, b, ma, mb) => [(2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * h * ma + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * h * mb, ((6 * t * t - 6 * t) * a + (3 * t * t - 4 * t + 1) * h * ma + (6 * t - 6 * t * t) * b + (3 * t * t - 2 * t) * h * mb) / h]
    const X = herm(ax, bx, slope(i, 1), slope(i + 1, 1)), Y = herm(ay, by, slope(i, 2), slope(i + 1, 2)); return [X[0], Y[0], Math.atan2(Y[1], X[1]) * 57.2958]
  }
  // u: 0 at the top edge, 1 tied on. v: 0 at the finished ring, 1 out of the bottom edge.
  // g: { w, h, wide, x0, x1, nail:[x,y], eye:[x,y], tip:[x,y], last:[x,y], lastTip:[x,y] } in pixels of the section
  return function draw(u, v, g) {
    if (!nw) nw = needle.offsetWidth || 70
    const { w, h, wide, x0, dir, x1, nail, last, lastTip } = g
    if (u <= 0) set(into, '')
    else {
      const kx = w * (wide ? .66 : .74), ky = mix(h * (wide ? .2 : .13), (kx - x0) * dir[1] / Math.max(.3, dir[0]), .75) // carries on the way the page thread was going
      const K = wide ? [[0, x0, 0], [.34, kx, ky], [.72, w * .8, h * .11], [1, ...nail]] : [[0, x0, 0], [.34, kx, ky], [.72, w * .3, h * .07], [1, ...nail]]
      const [x, y, a] = u < 1 ? along(K, u) : [...nail, 0], sag = Math.sin(Math.PI * Math.min(1, u * 1.05)) * Math.min(40, h * .05) * (u < 1 ? sm(u / .6) : 0)
      // leaves the edge in the direction the page thread came in, then pulls straight as it ties on
      const D = Math.hypot(x - x0, y), k = 1 - sm(u / .9), pull = D * .4, cx = mix(mix(x0, x, .33), x0 + dir[0] * pull, k), cy = mix(y * .33 + sag * .7, dir[1] * pull, k)
      set(into, `M${f1(x0)} -1C${f1(cx)} ${f1(cy)} ${f1(mix(x0, x, .67))} ${f1(y * .67 + sag)} ${f1(x)} ${f1(y)}`)
      if (u < 1) { // turn and grow into the board's own needle over the last stretch
        const k = sm((u - .86) / .14), ex = g.tip[0] - g.eye[0], ey = g.tip[1] - g.eye[1], b = Math.atan2(ey, ex) * 57.2958, d = ((b - a + 540) % 360) - 180; point(x, y, a + d * k, mix(1, Math.hypot(ex, ey) / nw, k)); show(true)
      }
    }
    if (v <= 0) set(out, '')
    else {
      const A = last, B = [mix(last[0], x1, wide ? .7 : 1), last[1]], C = [x1, mix(last[1], h, wide ? .12 : 0)] /* on phones, a tight turn into the margin, clear of the words */, D = [x1, h + 2], q = (a, b) => [mix(a[0], b[0], v), mix(a[1], b[1], v)], ab = q(A, B), bc = q(B, C), cd = q(C, D), abc = q(ab, bc), bcd = q(bc, cd), e = q(abc, bcd)
      set(out, `M${A.map(f1)}C${ab.map(f1)} ${abc.map(f1)} ${e.map(f1)}`); if (v < 1) { point(...e, Math.atan2(bcd[1] - abc[1], bcd[0] - abc[0]) * 57.2958, mix(Math.hypot(lastTip[0] - last[0], lastTip[1] - last[1]) / nw, 1, sm(v / .3))); show(true) }
    }
    if ((u <= 0 || u >= 1) && (v <= 0 || v >= 1)) show(false)
  }
}
