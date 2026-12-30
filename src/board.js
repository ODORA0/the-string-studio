// The board in "How a board becomes a picture", drawn live so it can stand at any point of the scroll,
// not only at stored frames. draw(t, photo): t runs 0 to 1 through the making, photo 0 to 1 fades in the real ring.
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, InstancedMesh, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial, LatheGeometry, CylinderGeometry, PlaneGeometry, CircleGeometry, DirectionalLight, HemisphereLight, PointLight, PMREMGenerator, CanvasTexture, TextureLoader, Object3D, Vector2, Vector3, Matrix4, Quaternion, Color, SRGBColorSpace, ACESFilmicToneMapping, PCFShadowMap, RepeatWrapping } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const N = 96, R = 1.55, TAU = Math.PI * 2, HALF = Math.PI / 2
const LAYERS = [['#0B4FC4', 42, .055], ['#1C93F0', 35, .085], ['#38B4FA', 30, .115], ['#5FC8FF', 23, .145]]
const clamp = v => Math.min(1, Math.max(0, v)), sm = x => { x = clamp(x); return x * x * (3 - 2 * x) }, mix = (a, b, t) => a + (b - a) * t
const noise = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s) - .5 }
const lathe = (prof, seg) => new LatheGeometry(prof.map(p => new Vector2(...p)), seg).rotateX(HALF)

// brushed paint: fine streaks along the board
function brushed() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 2600; i++) { const v = noise(i * 3.7) > 0 ? 255 : 0; x.fillStyle = `rgba(${v},${v},${v},${.05 + Math.abs(noise(i)) * .1})`; x.fillRect((noise(i * 1.3) + .5) * 640 - 100, (noise(i * 2.1) + .5) * 512, 60 + Math.abs(noise(i * 5.9)) * 420, 1) }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(1.6, 1.6); t.anisotropy = 8; return t
}

export async function boardScene(canvas, { ring, small }) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap
  const scene = new Scene(), cam = new PerspectiveCamera(38, 1, .1, 40); cam.matrixAutoUpdate = false
  const pm = new PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45; pm.dispose()
  const sun = new DirectionalLight('#FFF3E2', 2.1); sun.position.set(-3.5, 2.8, 6); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 }); sun.shadow.radius = 3; sun.shadow.bias = -.0004; sun.shadow.normalBias = .01
  const rim = new PointLight('#B8E2FF', 15, 0, 2); rim.position.set(3.2, 4, 2.2); scene.add(sun, rim, new HemisphereLight('#A9CBE0', '#143349', .45))

  // the table is only a shadow, so the board sits straight on the page's own navy
  const table = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: .42, color: '#04141f' })); table.position.z = -.16; table.receiveShadow = true
  const board = new Mesh(new RoundedBoxGeometry(3.9, 3.9, .16, 3, .02), new MeshStandardMaterial({ color: '#15181C', roughness: .6, bumpMap: brushed(), bumpScale: 1.1, envMapIntensity: .28 })); board.position.z = -.08; board.receiveShadow = board.castShadow = true
  scene.add(table, board)

  const P = [...Array(N)].map((_, i) => { const a = -i / N * TAU + HALF; return new Vector3(R * Math.cos(a), R * Math.sin(a), 0) }), o = new Object3D()
  const nails = new InstancedMesh(lathe([[0, 0], [.011, 0], [.011, .2], [.03, .203], [.034, .212], [.03, .224], [.016, .231], [0, .233]], 14), new MeshStandardMaterial({ color: '#D5DADF', metalness: 1, roughness: .26, envMapIntensity: 1.7 }), N)
  nails.castShadow = true; nails.frustumCulled = false; scene.add(nails)

  // each straight run of thread is one thin cylinder; the last one grows
  const rod = new CylinderGeometry(.0062, .0062, 1, 6, 1, true).translate(0, .5, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), m = new Matrix4(), q = new Quaternion(), dq = new Quaternion(), dv = new Vector3(), s = new Vector3()
  const threads = LAYERS.map(([c, k, z], ci) => {
    const pts = []; for (let i = 0; i < N; i++) { const near = (i + ci * 16) % N, far = (near + k) % N, a = i % 2 ? far : near, b = i % 2 ? near : far; for (const n of [a, b]) pts.push(P[n].clone().multiplyScalar(1.008).setZ(z + .026 * i / N + noise(ci * 300 + pts.length) * .006)) }
    const runs = pts.slice(1).map((b, i) => { const a = pts[i], d = b.clone().sub(a), len = d.length(); d.normalize(); return { a, d, len, q: new Quaternion().setFromUnitVectors(Y, d) } }); let total = 0; for (const r of runs) { r.from = total; total += r.len }
    const mesh = new InstancedMesh(rod, new MeshStandardMaterial({ color: new Color(c).multiplyScalar(.5), emissive: new Color(c), emissiveIntensity: .5, roughness: .8, envMapIntensity: .12 }), runs.length); mesh.frustumCulled = false; mesh.castShadow = true; scene.add(mesh)
    const put = (i, len) => mesh.setMatrixAt(i, m.compose(runs[i].a, runs[i].q, s.set(1, Math.max(1e-4, len), 1))); runs.forEach((r, i) => put(i, r.len)); mesh.count = 0; let last = 0
    const find = d => { let lo = 0, hi = runs.length - 1; while (lo < hi) { const c = (lo + hi + 1) >> 1; runs[c].from <= d ? lo = c : hi = c - 1 } return lo }
    const spot = (d, out) => { d = Math.min(total, Math.max(0, d)); const r = runs[find(d)]; return out.copy(r.a).addScaledVector(r.d, d - r.from) }
    return {
      z, off: ci * 16,
      // where the thread's end is, and which way it is going: measured across a short stretch, so it swings round a nail instead of snapping
      tip(v, p, dir) { const d = v * total; spot(d + .4, dir).sub(spot(d - .4, p)); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0); dir.normalize(); spot(d, p) },
      // wind v of the layer; the newest length always runs to the needle's eye
      set(v, eye) {
        mesh.visible = v > 0; put(last, runs[last].len); if (!mesh.visible) return
        if (v >= 1) mesh.count = runs.length
        else { last = find(v * total); const r = runs[last]; dv.copy(eye).sub(r.a); const l = dv.length(); if (l > 1e-4) dq.setFromUnitVectors(Y, dv.divideScalar(l)); mesh.setMatrixAt(last, m.compose(r.a, dq, s.set(1, Math.max(1e-4, l), 1))); mesh.count = last + 1 }
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  })
  const nr = .014, L = .95, needle = new Mesh(lathe([[0, 0], [nr * .25, L * .03], [nr * .6, L * .16], [nr, L * .4], [nr * 1.15, L * .8], [nr * 1.5, L * .9], [nr * 1.2, L * .985], [0, L]], 14), new MeshStandardMaterial({ color: '#E0AE3C', metalness: 1, roughness: .28, envMapIntensity: 2 })); needle.castShadow = true; scene.add(needle)

  const tex = await new TextureLoader().loadAsync(ring); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8
  const real = new Mesh(new CircleGeometry(R * 1.05, 96), new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); real.position.z = .24; real.renderOrder = 2; scene.add(real)

  const eye = new Vector3(), head = new Vector3(); let ih = 1, W = 1, H = 1; const rt = new Vector3(), up = new Vector3(), fw = new Vector3(), tgt = new Vector3(), pos = new Vector3(), END = 2 * Math.atan(2.25 / 9.2), START = 38 / 180 * Math.PI
  // w, h: size in CSS pixels. view: height the board's frame takes, and how far its middle sits from the middle of the canvas
  function size(w, h, view) { W = w; H = h; gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(w, h, false); ih = view.height / h; cam.aspect = w / h; cam.setViewOffset(w, h, -view.x, -view.y, w, h) }
  function draw(t, photo) {
    if (t < .46 || nails.done !== true) { for (let i = 0; i < N; i++) { const u = (t - (.03 + .25 * i / N)) / .04, e = clamp(u); o.position.copy(P[i]); o.position.z = (1 - e ** .6) * 1.1 + (u > 0 && u < 1.6 ? .09 * (1.6 - u) * Math.abs(Math.sin(u * 7)) : 0); o.scale.setScalar(u > 0 ? Math.min(1, u * 8) : 1e-5); o.updateMatrix(); nails.setMatrixAt(i, o.matrix) } nails.instanceMatrix.needsUpdate = true; nails.done = t >= .46 }
    // winding: a few slow crossings first, then a steady pace. x is cubic up to the half and straight after.
    const x = clamp((t - .38) / .55), th = (x < .5 ? x ** 3 / .75 : x - 1 / 3) * 1.5 * LAYERS.length, at = Math.min(LAYERS.length - 1, Math.floor(th)), v = th - at
    needle.visible = t > .38 && t < .93
    if (th > 0) {
      const l = threads[at], round = sm((t - .45) / .06), end = at === LAYERS.length - 1; l.tip(Math.min(1, v), eye, head); head.z += .1
      if (round > 0) { // too quick to follow across: the needle leads the winding round the rim instead
        const a = -(l.off + N * v + (end ? 0 : 16 * sm((v - .75) / .25))) / N * TAU + HALF, lean = a - HALF - .25 * (end ? 1 - sm((v - .6) / .4) : 1)
        eye.lerp(s.set(R * 1.03 * Math.cos(a), R * 1.03 * Math.sin(a), .36), round); const from = Math.atan2(head.y, head.x), d = ((lean - from) % TAU + TAU * 1.5) % TAU - Math.PI; head.set(Math.cos(from + d * round), Math.sin(from + d * round), .1 * (1 - round))
      }
      head.normalize(); const size = mix(1, .95, round); needle.quaternion.setFromUnitVectors(Z, dv.copy(head).negate()); needle.scale.setScalar(size); needle.position.copy(eye).addScaledVector(head, .93 * size); needle.position.z += .05 * (1 - round)
    }
    threads.forEach((l, i) => l.set(clamp(th - i), eye))
    const c = sm(t / .95), ang = mix(-2.15, -HALF, c), el = mix(.36, HALF - .0005, sm(Math.max(0, t - .1) / .84)), dist = mix(3, 9.2, c)
    tgt.set(t < .4 ? mix(-.25, 0, sm(t / .4)) : 0, .95, .05).multiply(s.set(1, 1 - sm(t / .75), 1 - sm(t / .75)))
    pos.set(Math.cos(ang) * Math.cos(el), Math.sin(ang) * Math.cos(el), Math.sin(el)).multiplyScalar(dist).add(tgt); fw.copy(tgt).sub(pos).normalize(); up.copy(Z).lerp(Y, sm((el - .6) / .9)); rt.crossVectors(fw, up).normalize(); up.crossVectors(rt, fw)
    cam.matrix.makeBasis(rt, up, fw.negate()).setPosition(pos); cam.matrixWorldNeedsUpdate = true
    cam.fov = 2 * Math.atan(Math.tan(mix(START, END, c) / 2) / ih) * 360 / TAU; cam.updateProjectionMatrix()
    real.visible = photo > 0; real.material.opacity = photo; gl.render(scene, cam)
  }
  await gl.compileAsync(scene, cam)
  // draw every part once now, so nothing is prepared for the first time in the middle of a scroll
  const warm = () => { gl.initTexture(tex); for (const [t, a] of [[.2, 0], [.5, 0], [.75, 0], [1, .5]]) draw(t, a) }
  // where things on the board fall on the canvas, in CSS pixels
  const v3 = new Vector3(), px = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H] }
  function spots() { cam.updateMatrixWorld(true); const a = P[0], d = P[LAYERS[0][1]].clone().sub(a).normalize(); d.z = .1; d.normalize(); const z = LAYERS[0][2], at = k => px(a.x * 1.008 + d.x * k, a.y * 1.008 + d.y * k, z + .05 + d.z * k), n = P[48], y = n.y * 1.03; return { nail: px(a.x * 1.008, a.y * 1.008, z), eye: at(-.02), tip: at(.93), last: px(0, y, .36), lastTip: px(-.9, y, .36) } }
  return { size, draw, warm, spots }
}
