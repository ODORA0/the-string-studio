import '@fontsource-variable/bodoni-moda/opsz.css'
import '@fontsource-variable/hanken-grotesk'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Flip } from 'gsap/Flip'
import Lenis from 'lenis'
import sizes from './photo-sizes.json'
import { say, flag, unflag } from './notes.js'
import { STUDIO, WALL, SQUARE, KINDS, PHOTOS, GROUPS } from './data.js'
import { get } from './get.js'
import { sound } from './sound.js'
import { loom } from './loom.js'
import { pageThread } from './thread.js'
import { finale } from './heart.js'
import { namer, THREADS, BOARDS, EXTRAS, IDEAS, readDesign } from './namer.js'
gsap.registerPlugin(ScrollTrigger, SplitText, Flip)

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('still'), base = import.meta.env.BASE_URL
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), photo = k => `${base}img/photo/${k}.webp`
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
const img = (k, alt, sizesAttr) => `<img src="${base}img/photo/s/${k}.webp" srcset="${base}img/photo/s/${k}.webp 560w, ${photo(k)} ${sizes[k][0]}w" sizes="${sizesAttr}" alt="${alt}" width="${sizes[k][0]}" height="${sizes[k][1]}" loading="lazy" decoding="async">`
if (still) document.documentElement.classList.add('still')
$$('.peg').forEach(p => p.append(el(`<img src="${base}img/nail.webp" alt="">`)))

// ---------- content from data ----------
const track = $('.track'), line = $('.track > .line')
const hangs = WALL.map(([id, name, note, src], i) => {
  const h = el(`<button type="button" class="hang ${SQUARE.includes(id) ? 'sq' : 'disc'}" data-size="${[1, .8, .92, 1.06, .78, 1][i % 6]}" data-drop="${[.1, .3, .16, .06, .34, .12][i % 6]}"><img class="hook" src="${base}img/nail.webp" alt=""><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0L12 100M50 0L88 100" vector-effect="non-scaling-stroke"/></svg><span class="piece"><img src="${base}img/art/${id}.webp" alt="" width="1000" height="1000" loading="lazy"></span><b>${name}</b><em>${note}</em></button>`)
  h.addEventListener('click', () => view(src, name, `A pattern like “${name}” (${note.toLowerCase()}).`, 'A pattern', $('.piece img', h))); track.append(h); return h
})
KINDS.forEach((k, i) => $('#kinds').append(el(`<article class="kind ${i % 2 ? 'flip' : ''}">
  <div class="kind-text"><i class="peg only-sm" style="left:102.5%;top:-34px"><img src="${base}img/nail.webp" alt=""></i><h3>${k.title}</h3><p>${k.text}</p><button type="button" class="btn line-dark" data-what="${k.what}">Ask about ${k.title.toLowerCase()}</button><i class="peg only-sm" style="left:102.5%;top:calc(100% + 8px)"><img src="${base}img/nail.webp" alt=""></i></div>
  ${k.photos.map(([p, alt], j) => `<figure class="shot s${j}" ${j < 2 ? 'data-swing' : ''}>${j < 2 ? `<i class="peg" ${j === 0 ? `data-color="${k.color}"` : ''}><img src="${base}img/nail.webp" alt=""></i>` : ''}<button type="button" data-photo="${p}" data-alt="${alt}">${img(p, alt, '(max-width:860px) 45vw, 30vw')}</button></figure>`).join('')}
</article>`)))

// ---------- lightbox + order form ----------
const dlg = $('#view'), big = $('img', dlg), panel = $('div', dlg); let asking = null, source = null, fly = null
const spot = e => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: getComputedStyle(e).borderRadius } }
// the photo itself travels from where it was picked to the middle of the screen, and back again
function travel(k, from, to, done) {
  fly?.remove(); fly = el(`<img class="fly" src="${base}img/photo/s/${k}.webp" alt="">`); dlg.append(fly); big.style.visibility = 'hidden'; if (source) source.style.visibility = 'hidden'
  const f = fly; gsap.fromTo(f, from, { ...to, duration: .6, ease: 'power3.inOut', onComplete() { done(); f.remove() } })
}
function view(k, caption, about, what, from) {
  const [w, h] = sizes[k], W = Math.min(innerWidth * .94, 1000, w, innerHeight * .74 * w / h); big.src = photo(k); big.alt = caption; big.style.width = W + 'px'; big.style.aspectRatio = w / h
  $('p', dlg).textContent = caption; asking = { about, what, pic: { label: caption, blob: () => get(photo(k)).then(r => r.blob()), thumb: `${base}img/photo/s/${k}.webp`, link: new URL(photo(k), location.href).href } }; source = from; dlg.classList.remove('closing'); const start = from && spot(from); dlg.showModal(); lenis?.stop(); if (still || !from) return
  dlg.classList.add('flying'); travel(k, start, spot(big), () => { big.style.visibility = ''; dlg.classList.remove('flying') }); gsap.fromTo(panel.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .45, delay: .38, stagger: .07, ease: 'power3.out', overwrite: true })
}
function shut() {
  if (!dlg.open || dlg.classList.contains('closing')) return; const r = source?.getBoundingClientRect(); if (still || !r || !r.width || r.bottom < 0 || r.top > innerHeight) return dlg.close()
  dlg.classList.add('closing'); gsap.to(panel.children, { autoAlpha: 0, duration: .15, overwrite: true }); travel(big.src.split('/').pop().replace('.webp', ''), spot(big), spot(source), () => dlg.close())
}
dlg.addEventListener('close', () => { gsap.killTweensOf(fly); fly?.remove(); big.style.visibility = ''; if (source) source.style.visibility = ''; dlg.classList.remove('flying', 'closing'); gsap.set(panel.children, { clearProps: 'all' }); lenis?.start() })
dlg.addEventListener('cancel', e => { e.preventDefault(); shut() }); $('#shut').onclick = shut; dlg.addEventListener('click', e => { if (e.target === dlg) shut() })
$('#ask').onclick = () => { dlg.close(); order(asking) }
const form = $('#order-form'), go = async t => { await jump(t); if (matchMedia('(pointer: fine)').matches) form.who.focus({ preventScroll: true }) }
// ---------- the picture that goes with an order ----------
let pic = null; const card = $('#attached'), saver = $('#keep'), isTouch = matchMedia('(pointer: coarse)').matches
const asPng = async b => { if (b.type === 'image/png') return b; const m = await createImageBitmap(b), c = document.createElement('canvas'); c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); return new Promise(r => c.toBlob(r, 'image/png')) }
async function attach(p) {
  if (pic?.url) URL.revokeObjectURL(pic.url); pic = p || null; card.hidden = !p; if (!p) return
  $('b', card).textContent = p.label; $('img', card).src = p.thumb || ''; $('p', card).textContent = 'Goes with your order.'; saver.hidden = true
  const png = await asPng(await p.blob()); if (pic !== p) return; p.file = new File([png], 'string-studio-design.png', { type: 'image/png' }); p.url = URL.createObjectURL(png); if (!p.thumb) $('img', card).src = p.url
  p.share = isTouch && navigator.canShare?.({ files: [p.file] }); saver.hidden = false; saver.textContent = p.share ? 'Share the picture' : 'Save the picture'; saver.href = p.url; saver.download = p.file.name
}
saver.onclick = e => { if (pic?.share) { e.preventDefault(); navigator.share({ files: [pic.file], text: message() }).catch(() => {}) } }
$('#unpin').onclick = () => attach(null)
function order({ about = '', what, pic: p }) { attach(p); if (what) form.what.value = what; if (about) form.about.value = about; go('#order') }
document.addEventListener('click', e => {
  const p = e.target.closest('[data-photo]'); if (p) return view(p.dataset.photo, p.dataset.alt, `Something like this one: ${p.dataset.alt}.`, KINDS.find(k => k.photos.some(q => q[0] === p.dataset.photo))?.what, $('img', p))
  const w = e.target.closest('[data-what]'); if (w) order({ what: w.dataset.what })
})
const message = () => { const f = new FormData(form); return `Hello String Studio, I’m ${f.get('who')}. I’d like to order: ${f.get('what').toLowerCase()}. Size: ${f.get('size').toLowerCase()}.${f.get('about') ? '\n\n' + f.get('about') : ''}${pic ? `\n\nSee the picture: ${pic.link}` : ''}` }
form.noValidate = true; form.who.addEventListener('input', () => { if (form.who.value.trim()) unflag(form.who) })
const ready4 = () => { if (form.who.value.trim()) return true; flag(form.who, 'Add your name so we know who to reply to.'); return false }
form.addEventListener('submit', async e => {
  e.preventDefault(); if (!ready4()) return; const url = `https://wa.me/${STUDIO.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message())}`, note = $('#o-note'); let copied = false
  // WhatsApp links carry text only, so the picture goes on the clipboard, ready to paste into the chat
  if (pic?.file && navigator.clipboard?.write) copied = await Promise.race([navigator.clipboard.write([new ClipboardItem({ 'image/png': pic.file })]).then(() => true, () => false), new Promise(r => setTimeout(r, 700, false))])
  const w = window.open(url, '_blank'); if (w) w.opener = null
  const next = !pic ? 'Check the message there, then send it.' : copied ? 'Your picture is copied, so paste it into the chat before you send.' : 'The message has a link to your picture.'
  w ? say(note, 'done', `WhatsApp is open in a new tab. ${next}`) : say(note, 'fix', 'Your browser stopped WhatsApp from opening. ', el(`<a href="${url}" target="_blank" rel="noopener">Open it here</a>`))
})
$('#copy').onclick = async () => { if (!ready4()) return; try { await navigator.clipboard.writeText(message()); say($('#o-note'), 'done', 'Message copied. Paste it wherever you like.') } catch { say($('#o-note'), 'fix', 'Copying didn’t work. Select this instead: ' + message()) } }

// ---------- footer ----------
const ICONS = {
  whatsapp: ['WhatsApp', 'M3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 8 19.3zM9 8.2c-.9 1-.6 2.6 1.3 4.700s3.700 2.200 4.700 1.300l-1.700-1.700-1.200.7c-.9-.4-1.500-1-1.900-1.900l.7-1.200z'],
  instagram: ['Instagram', 'M8 3.500h8A4.500 4.500 0 0 1 20.500 8v8a4.500 4.500 0 0 1-4.500 4.500H8A4.500 4.500 0 0 1 3.500 16V8A4.500 4.500 0 0 1 8 3.500zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM16.900 7v.1'],
  facebook: ['Facebook', 'M13.500 21v-7.500h3l.6-3.500h-3.600V8c0-1.200.6-1.900 1.900-1.900h1.800V3.200c-3.900-.7-7 .5-7 4.300V10H7v3.500h3.200V21z'],
  tiktok: ['TikTok', 'M13.500 3v11.800a3.700 3.700 0 1 1-3.700-3.700M13.500 3c.2 3 2.300 5 5.500 5.200'],
  x: ['X', 'M4 4l16 16M20 4L4 20'],
  youtube: ['YouTube', 'M6 5.500h12A3.500 3.500 0 0 1 21.500 9v6a3.500 3.500 0 0 1-3.500 3.500H6A3.500 3.500 0 0 1 2.500 15V9A3.500 3.500 0 0 1 6 5.500zM10 9v6l5-3z'],
  email: ['Email', 'M3 5.500h18v13H3zM3 6l9 7 9-7'],
}
const links = { whatsapp: `https://wa.me/${STUDIO.whatsapp}`, ...STUDIO.social, email: STUDIO.social.email && `mailto:${STUDIO.social.email}` }
for (const [id, link] of Object.entries(links)) {
  if (!link || !ICONS[id]) continue; const [name, d] = ICONS[id]
  $('#social').append(el(`<li><a href="${link}" aria-label="${name}" ${id === 'email' ? '' : 'target="_blank" rel="noopener"'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></a></li>`))
}
$('#call').href = `tel:${STUDIO.phone.replace(/[^+\d]/g, '')}`; $('#call').textContent = STUDIO.phone; $('#place').textContent = STUDIO.place; $('#place').href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STUDIO.place + ', Uganda')}`; $('#year').textContent = new Date().getFullYear()

// ---------- gallery ----------
let group = 'All', all = false; const grid = $('#grid')
const tiles = new Map()
// each photo waits until it is loaded and on screen, then is drawn down like a blind while it settles
let queue = 0; const unveil = new IntersectionObserver(es => es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left).forEach(({ target: t }, i) => {
  unveil.unobserve(t); const im = t.firstElementChild; im.loading = 'eager'; im.decode().catch(() => {}).then(() => { const wait = Math.max(0, queue - performance.now()); queue = Math.max(queue, performance.now()) + 70
    gsap.timeline({ delay: wait / 1000 }).to(im, { clipPath: 'inset(0% 0% 0% 0%)', duration: .85, ease: 'power3.inOut' }).to(im, { scale: 1, duration: 1.2, ease: 'power3.out', clearProps: 'clipPath,transform' }, .1).fromTo(t, { rotation: i % 2 ? 2.5 : -2.5 }, { rotation: 0, duration: 1.5, ease: 'elastic.out(1.1,.4)' }, .2) })
}), { rootMargin: '0px 0px -8% 0px' })
function tile(k, cap) {
  if (!tiles.has(k)) { const t = el(`<button type="button" data-photo="${k}" data-alt="${cap}">${img(k, cap, '(max-width:640px) 45vw, (max-width:1100px) 30vw, 22vw')}</button>`); tiles.set(k, t); if (!still) { gsap.set(t.firstElementChild, { clipPath: 'inset(0% 0% 100% 0%)', scale: 1.25 }); unveil.observe(t) } }
  return tiles.get(k)
}
function fill() {
  const list = PHOTOS.filter(p => group === 'All' || p[1] === group), shown = all || group !== 'All' ? list : list.slice(0, 16), n = innerWidth < 640 ? 2 : innerWidth < 1100 ? 3 : 4
  const cols = [...Array(n)].map(() => ({ h: 0, e: el('<div class="col"></div>') }))
  shown.forEach(([k, , cap]) => { const c = cols.reduce((a, b) => b.h < a.h - .01 ? b : a); c.h += sizes[k][1] / sizes[k][0] + .05; c.e.append(tile(k, cap)) })
  grid.replaceChildren(...cols.map(c => c.e)); grid.dataset.n = n; $('.more').hidden = shown.length === list.length
}
// photos that stay glide to their new place, the rest drop away
let sorting = 0; async function sort(change) {
  if (still) { change(); return fill() }
  const me = ++sorting, before = $$('button', grid); change(); Flip.killFlipsOf(before); const stay = new Set(PHOTOS.filter(p => group === 'All' || p[1] === group).map(p => tiles.get(p[0]))), go = before.filter(t => !stay.has(t))
  if (go.length) await gsap.to(go, { scale: .8, autoAlpha: 0, duration: .22, stagger: { amount: .1 }, ease: 'power2.in', overwrite: true }); if (me !== sorting) return
  gsap.set(before, { rotation: 0 }); const keep = before.filter(t => stay.has(t)), state = Flip.getState(keep); fill(); gsap.set([...tiles.values()], { scale: 1, autoAlpha: 1 })
  const back = $$('button', grid).filter(t => !keep.includes(t)); Flip.from(state, { targets: keep, duration: .7, ease: 'power3.inOut', stagger: { amount: .12 } }); gsap.from(back, { scale: .8, autoAlpha: 0, duration: .5, delay: .25, stagger: { amount: .3 }, ease: 'back.out(1.5)' })
}
GROUPS.forEach(g => { const b = el(`<button type="button" aria-pressed="${g === 'All'}">${g}</button>`); b.onclick = () => { if (g === group) return; $$('.filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); sort(() => { group = g }) }; $('.filters').append(b) })
$('#more').onclick = () => sort(() => { all = true }); fill()

// ---------- smooth scroll ----------
const lenis = still || matchMedia('(pointer: coarse)').matches ? null : new Lenis({ lerp: .12 })
lenis?.on('scroll', ScrollTrigger.update); gsap.ticker.lagSmoothing(0)

// ---------- jumping: links cut straight to a section, nothing scrolls past ----------
const veil = el('<div class="veil" aria-hidden="true"></div>'); document.body.append(veil); let jumping = false
function land(y) {
  jumping = true; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }); ScrollTrigger.update(); thread.snap(); header(true)
  requestAnimationFrame(() => requestAnimationFrame(() => { jumping = false }))
}
async function jump(hash, push = true) {
  const t = $(hash); if (!t) return; const y = hash === '#hero' ? 0 : t.getBoundingClientRect().top + scrollY + 1
  if (push && location.hash !== hash) history.pushState(null, '', hash)
  if (still) return land(y)
  veil.style.background = getComputedStyle(t).backgroundColor; await gsap.to(veil, { autoAlpha: 1, duration: .16, ease: 'none', overwrite: true }); if (hash === '#made') await Promise.race([frameReady, new Promise(r => setTimeout(r, 500))])
  land(y); await new Promise(r => setTimeout(r, 60)); gsap.to(veil, { autoAlpha: 0, duration: .28, ease: 'power1.out', overwrite: true })
}
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); jump(a.getAttribute('href')) })
history.scrollRestoration = 'manual'; addEventListener('popstate', () => jump(location.hash || '#hero', false))

// ---------- hero ----------
const board = loom($('#loom'), { still })
const speakers = $$('.sound')
speakers.forEach(b => { b.onclick = async () => { const on = await sound.toggle(); speakers.forEach(x => { x.textContent = on ? 'Turn sound off' : 'Turn sound on'; x.setAttribute('aria-pressed', on) }); document.body.classList.toggle('loud', on); if (on) scrollY < innerHeight * .6 ? board.strum() : sound.pluck(.5) } })
if (!still) gsap.to(board.S, { rot: 1.1, ease: 'none', onUpdate: () => gsap.set('#loom', { rotation: board.S.rot * 57.2958 }), scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } })

// ---------- thread, pegs and swinging photos ----------
const thread = pageThread({ svg: $('.thread'), needle: $('.page-needle'), main: $('#main'), still })
const swing = (t, a, d = 2.6) => gsap.fromTo(t, { rotation: a }, { rotation: 0, duration: d, ease: 'elastic.out(1.4,.22)', overwrite: true })
document.addEventListener('peg', e => {
  const p = e.target; if (still) return; if (jumping) { gsap.set(p.firstElementChild, { y: e.detail ? 0 : -16, scale: e.detail ? 1 : 1.12, overwrite: true }); if (p.classList.contains('end')) finish(e.detail); return }
  if (e.detail) sound.tap(); gsap.to(p.firstElementChild, e.detail ? { y: 0, scale: 1, duration: .45, ease: 'bounce.out', overwrite: true } : { y: -16, scale: 1.12, duration: .3, overwrite: true })
  const f = p.closest('[data-swing]'); if (f && e.detail) swing(f, f.matches('.s1') ? -5 : 5)
  if (p.classList.contains('end')) finish(e.detail)
})
const NS = 'http://www.w3.org/2000/svg', finish = finale({ cv: $('#heart'), peg: $('.peg.end'), needle: $('.page-needle'), main: $('#main'), thread, still })

// ---------- blender sequence ----------
// Files are fetched once and kept compressed. Only frames near the current one are held decoded,
// and decoding happens off the main thread, so scrolling never waits for a picture.
const fc = $('#frames'), fx = fc.getContext('2d'), tall = innerWidth < innerHeight, FN = tall ? 60 : 108, blobs = Array(FN), bmp = new Map(), busy = new Set(), KEY = 12, NEAR = 9; let fp = still ? 1 : 0, dir = 1, loading = false, shown = '', real = null, ready
const frameReady = new Promise(r => { ready = r }), src = i => `${base}frames/${tall ? 'm' : 'd'}/${String(i).padStart(3, '0')}.webp`, target = () => Math.round(clamp(fp / .88) * (FN - 1)), keep = i => i % KEY === 0 || i === FN - 1
async function decode(i) { if (!blobs[i] || bmp.has(i) || busy.has(i)) return; busy.add(i); try { const b = await createImageBitmap(blobs[i]); if (keep(i) || Math.abs(i - target()) <= NEAR + 5) { bmp.set(i, b); ready(); paint() } else b.close() } catch {} busy.delete(i) }
function around() { const t = target(); for (const [i, b] of bmp) if (!keep(i) && Math.abs(i - t) > NEAR + 5) { b.close(); bmp.delete(i) } for (let o = 0; o <= NEAR && busy.size < 6; o++) { decode(t + o * dir); if (o < 5) decode(t - o * dir) } }
async function loadFrames() {
  if (loading) return; loading = true; get(`${base}img/art/ring-blue.webp`).then(r => r.blob()).then(createImageBitmap).then(b => { real = b; shown = ''; paint() }).catch(() => {})
  const all = [...Array(FN).keys()], o = still ? [FN - 1] : [0, ...all.filter(keep), ...all.filter(i => i % 4 === 0), ...all].filter((v, i, a) => a.indexOf(v) === i)
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (o.length) { const i = o.shift(); try { blobs[i] = await (await get(src(i))).blob(); if (keep(i) || Math.abs(i - target()) <= NEAR) await decode(i) } catch {} } }))
}
let fw = 0, fh = 0
function paint() {
  if (!fw) return; const w = fw, h = fh, d = Math.min(1.5, devicePixelRatio || 1), t = target(); let k = -1; for (let o = 0; o < FN && k < 0; o++) k = bmp.has(t - o) ? t - o : bmp.has(t + o) ? t + o : -1; if (k < 0) return
  const a = real ? clamp((fp - .9) / .06) : 0, id = `${k} ${a.toFixed(3)} ${w} ${h}`; if (id === shown) return; shown = id; const f = bmp.get(k)
  if (fc.width !== Math.round(w * d)) fc.width = Math.round(w * d); if (fc.height !== Math.round(h * d)) fc.height = Math.round(h * d)
  const wide = w > h, s = wide ? Math.max(w / f.width, h / f.height) : Math.max(w / f.width, h * .72 / f.height), iw = f.width * s, ih = f.height * s, cx = wide ? w / 2 + w * .13 : w / 2, cy = wide ? h / 2 : h * .34
  fx.setTransform(d, 0, 0, d, 0, 0); fx.clearRect(0, 0, w, h); fx.drawImage(f, cx - iw / 2, cy - ih / 2, iw, ih)
  if (wide) fx.drawImage(f, 0, 0, 2, f.height, 0, cy - ih / 2, cx - iw / 2 + 1, ih)
  if (a) { const D = ih * .722; fx.globalAlpha = a; fx.drawImage(real, cx - D / 2, cy - D / 2, D, D); fx.globalAlpha = 1 }
}
const steps = $$('#made li'), marks = [0, .1, .4, .9]
const step = () => { const n = still ? -1 : marks.filter(m => fp >= m).length - 1; steps.forEach((s, i) => s.classList.toggle('on', i === n)) }
new ResizeObserver(([e]) => { fw = e.contentRect.width; fh = e.contentRect.height; paint() }).observe(fc); step()
loadFrames()
if (!still) ScrollTrigger.create({ trigger: '#made', start: 'top top', end: 'bottom bottom', onUpdate: s => { dir = s.direction; fp = s.progress; around(); paint(); step() } })

// ---------- iris into the close-up ----------
if (!still) gsap.timeline({ scrollTrigger: { trigger: '#macro', start: 'top 85%', end: 'bottom bottom', scrub: true } })
  .fromTo('.iris', { clipPath: 'circle(3% at 50% 28%)' }, { clipPath: 'circle(115% at 50% 50%)', ease: 'power1.in', duration: .62 }).fromTo('.iris img', { scale: 1.9, yPercent: -45 }, { scale: 1, yPercent: 0, ease: 'none', duration: 1 }, 0)
if (!still) document.fonts.ready.then(() => { const s = new SplitText('.big', { type: 'words' }); gsap.fromTo(s.words, { opacity: .16 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.big', start: 'top 82%', end: 'bottom 52%', scrub: true } }) })

// ---------- the wall ----------
const wall = $('#wall'), wn = $('.wall-needle'); let spans = [], WW = 0, wx = 0, wa = 0
function hangUp() {
  const vh = $('#wall .stick').clientHeight, vw = innerWidth, sm = vw < 760, unit = Math.min(vh * .56, sm ? vw * .8 : 620), y0 = vh * (sm ? .26 : .17); let x = sm ? vw * .92 : vw * .5; const pins = [[-40, y0 * .5]]
  hangs.forEach((h, i) => { const s = unit * h.dataset.size, drop = vh * .12 + vh * .12 * h.dataset.drop, y = y0 + (i % 2 ? vh * .022 : -vh * .022); x += s / 2 + unit * .1; Object.assign(h.style, { left: x - s / 2 + 'px', top: y + 'px', width: s + 'px' }); h.style.setProperty('--drop', drop + 'px'); h.x = x; pins.push([x, y]); x += s / 2 + unit * .1 })
  WW = x + vw * (sm ? .1 : .08); pins.push([WW + 200, y0 * .6]); track.style.width = WW + 'px'; line.setAttribute('width', WW + 220); line.setAttribute('height', vh)
  line.replaceChildren(); const P = (d, c, x = {}) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('stroke', c); for (const k in x) e.setAttribute(k, x[k]); line.append(e); return e }
  spans = pins.slice(1).map(([a, b], i) => { const p = pins[i], q = [(p[0] + a) / 2, (p[1] + b) / 2 + vh * .05], d = `M${p}Q${q} ${a} ${b}`, e = [P(d, '#04141f', { 'stroke-opacity': .18, transform: 'translate(3 9)' }), P(d, '#DE1F63'), P(d, '#fff', { class: 'tw', 'stroke-dasharray': '2.5 4' })]; return { p, q, r: [a, b], e, len: e[1].getTotalLength(), was: still ? 1 : -1 } })
  if (!still) wall.style.height = WW - vw + vh * 1.15 + 'px';
}
hangUp()
if (!still) {
  hangs.forEach(h => h.classList.add('wait')); gsap.set(hangs, { rotation: -16 }); const sway = hangs.map(h => gsap.quickTo(h, 'rotation', { duration: 1.1, ease: 'elastic.out(1.2,.35)' }))
  const setX = gsap.quickSetter(track, 'x', 'px')
  const reveal = tip => hangs.forEach((h, i) => { if (!h.up && tip >= h.x) { h.up = true; h.classList.remove('wait'); sway[i](0); if (!jumping) sound.pluck((i * 3 % 8) / 8, .4) } })
  ScrollTrigger.create({
    trigger: wall, start: 'top 60%', end: 'bottom bottom', onUpdate() {
      const vw = innerWidth, r = wall.getBoundingClientRect(), run = Math.max(1, r.height - innerHeight), off = clamp(-r.top / run) * (WW - vw), entry = clamp((innerHeight * .6 - r.top) / (innerHeight * .6)), tip = off + vw * (.02 + .8 * entry) + clamp((-r.top / run - .9) * 10) * vw * .4
      setX(-off); let nx, ny, na = 0
      for (const s of spans) { // each span is a quadratic whose x runs evenly with t, so t is simply how far along x we are
        const t = clamp((tip - s.p[0]) / (s.r[0] - s.p[0])), u = 1 - t
        if (t > 0 || s === spans[0]) { nx = u * u * s.p[0] + 2 * u * t * s.q[0] + t * t * s.r[0]; ny = u * u * s.p[1] + 2 * u * t * s.q[1] + t * t * s.r[1]; na = Math.atan2(u * (s.q[1] - s.p[1]) + t * (s.r[1] - s.q[1]), u * (s.q[0] - s.p[0]) + t * (s.r[0] - s.q[0])) * 57.3 }
        if (t === s.was) continue; s.was = t; const L = t * s.len; s.e.forEach((e, i) => { e.style.visibility = t ? '' : 'hidden'; e.setAttribute('stroke-dasharray', i === 2 ? (t === 1 ? '2.5 4' : '2.5 4 '.repeat(L / 6.5 | 0) + '0 9999') : t === 1 ? 'none' : `${L} 9999`) })
      }
      wa += (na - wa) * .3; gsap.set(wn, { x: nx, y: ny, rotation: wa }); reveal(tip)
      const v = off - wx; wx = off; if (Math.abs(v) > 2) { hangs.forEach((h, i) => { if (h.up && Math.abs(h.x - off - vw / 2) < vw) sway[i](clamp(v * .22, -9, 9) * (1 + (i % 3) * .2)) }); clearTimeout(wall.t); wall.t = setTimeout(() => hangs.forEach((h, i) => h.up && sway[i](0)), 70) }
    }
  })
  hangs.forEach((h, i) => { h.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && h.up) { sound.pluck(h.offsetWidth / 700, .5); sway[i]((e.clientX - h.getBoundingClientRect().left) / h.offsetWidth < .5 ? 5 : -5); clearTimeout(h.t); h.t = setTimeout(() => sway[i](0), 160) } }); h.addEventListener('focus', () => { if (!h.matches(':focus-visible')) return; h.up = true; h.classList.remove('wait'); sway[i](0); const r = wall.offsetTop + h.x - innerWidth / 2; (lenis ? lenis.scrollTo(r, { immediate: true }) : scrollTo(0, r)) }) })
}

// ---------- name studio ----------
const nf = $('#name-form'), sw = (box, list, name, on) => list.forEach(([label, c], i) => box.append(el(`<label><input type="radio" name="${name}" value="${i}" ${i === on ? 'checked' : ''} aria-label="${label}"><i style="background:${Array.isArray(c) && c.length > 1 ? `conic-gradient(${c.map((q, j) => `${q} ${j / c.length * 360}deg ${(j + 1) / c.length * 360}deg`).join()})` : [].concat(c)[0]}"></i></label>`)))
sw($('#n-thread'), THREADS, 'thread', 0); sw($('#n-board'), BOARDS, 'board', 0)
EXTRAS.forEach((x, i) => $('#n-extras').append(el(`<label><input type="checkbox" name="extra" value="${x}" ${i < 3 ? 'checked' : ''}><span>${x[0].toUpperCase() + x.slice(1)}</span></label>`)))
IDEAS.forEach(([label], i) => $('#n-ideas').append(el(`<label><input type="radio" name="idea" value="${i}" ${i ? '' : 'checked'}><span>${label}</span></label>`)))
$('#n-other').onclick = () => order({ what: 'Something else' })
nf.addEventListener('submit', e => e.preventDefault())
namer($('#n-canvas'), { still, note: t => say($('#n-note'), 'fix', t) }).then(n => {
  // the chosen colour is named beside its heading
  const named = () => { $('#n-thread-name').textContent = THREADS[nf.thread.value][0]; $('#n-board-name').textContent = BOARDS[nf.board.value][0]; unflag(nf.words) }; named(); nf.addEventListener('input', named)
  const read = () => ({ text: nf.words.value.trim(), thread: +nf.thread.value, board: +nf.board.value, shape: nf.shape.value, edge: nf.edge.value, extras: new Set($$('[name=extra]:checked', nf).map(x => x.value)) })
  let t; $('#n-text').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => n.set(read(), 1.6), 260) })
  nf.addEventListener('change', e => {
    if (e.target.id === 'n-text') return; const idea = e.target.name === 'idea' && IDEAS[e.target.value]
    if (idea) fillIn(idea.slice(1))
    n.set(read(), idea ? 2.4 : 1.2)
  })
  function fillIn([text, thread, b, shape, edge, extras]) { nf.words.value = text; nf.thread.value = thread; nf.board.value = b; nf.shape.value = shape; nf.edge.value = edge; named(); $$('[name=extra]', nf).forEach(x => { x.checked = extras.includes(x.value) }) }
  // opened from a link in an order: show that design
  const sent = readDesign(location.search); if (sent) { $$('[name=idea]', nf).forEach(x => { x.checked = false }); fillIn(sent); n.set(read(), 2.4) }
  $('#n-again').onclick = () => n.play(3)
  nf.addEventListener('submit', e => { e.preventDefault(); const s = n.st, empty = !s.text && !s.extras.size && s.edge === 'plain'; if (empty) { return flag(nf.words, 'Type a word, add a picture or choose a woven edge first.') } order({ about: n.describe(), pic: { label: 'Your design', blob: n.picture, link: `${location.origin}${location.pathname}?${n.code()}#name` }, what: s.text ? 'A name' : s.extras.size ? 'Something else' : 'A pattern' }) })
})

// ---------- header tone + visibility ----------
const top = $('.top'), toned = $$('main > section'); let lastY = scrollY
let bounds = []; const measure = () => { bounds = toned.map(s => { const r = s.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY, s.dataset.tone] }) }, up = $('.corner')
let tone = '', far = false
function header(landed) {
  const y = scrollY; if (y === lastY && !landed) return; const b = bounds.find(b => b[0] <= y + 40 && b[1] > y + 40), f = y > innerHeight * .7; if (b && b[2] !== tone) top.dataset.tone = up.dataset.tone = tone = b[2]; if (f !== far) up.classList.toggle('show', far = f)
  if (landed || Math.abs(y - lastY) > 4) { top.classList.toggle('away', y > 200 && (landed || y > lastY && !top.contains(document.activeElement))); top.classList.toggle('solid', y > 200); lastY = y }
}
if (!still) $$('.shot.s2').forEach(f => gsap.fromTo(f, { y: 70 }, { y: -70, ease: 'none', scrollTrigger: { trigger: f, scrub: true } }))

// ---------- build + loop ----------
let bt; const rebuild = () => { clearTimeout(bt); bt = setTimeout(() => { measure(); ScrollTrigger.refresh(); thread.build() }, 120) }
let lastW = innerWidth; addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; hangUp(); fill(); rebuild() } else if (matchMedia('(pointer: fine)').matches) { hangUp(); rebuild() } }); new ResizeObserver(rebuild).observe($('#main'))
gsap.set('.peg > img', still ? {} : { y: -16, scale: 1.12 })
// opened on a section link: land there, and land again if the page is still settling, unless the visitor has moved
async function arrive() {
  let touched = false; for (const t of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(t, () => { touched = true }, { once: true, passive: true })
  await jump(location.hash, false)
  for (const ms of [300, 700, 1500]) { await new Promise(r => setTimeout(r, ms)); const t = $(location.hash); if (touched || !t) return; const d = t.getBoundingClientRect().top; if (Math.abs(d) > 4) land(d + scrollY + 1) }
}
document.fonts.ready.then(() => { measure(); header(true); thread.build(); if (location.hash && $(location.hash)) arrive(); board.intro(); if (!still) gsap.from('.hero-copy > *', { y: 26, autoAlpha: 0, duration: .9, stagger: .1, ease: 'power3.out' }) })
gsap.ticker.add((t, dt) => { lenis?.raf(t * 1000); thread.frame(dt); header() })
// decode pictures a couple of screens before they are needed
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); e.target.loading = 'eager'; e.target.decode().catch(() => {}) } }), { rootMargin: '250% 0px 250% 0px' })
const watch = () => $$('main img[loading=lazy], .iris img').forEach(i => near.observe(i)); watch(); new MutationObserver(watch).observe(grid, { childList: true })
// the wall slides sideways, so ask for all its pictures together
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); $$('.piece img').forEach(i => { i.loading = 'eager'; i.decode().catch(() => {}) }) } }, { rootMargin: '400% 0px' }).observe(wall)
if (import.meta.env.DEV) window.__s = { sound, jump, lenis, thread, ScrollTrigger, gsap }
