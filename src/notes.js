// Messages to visitors: a small board that hangs from a nail on two threads and swings into place.
import gsap from 'gsap'
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const swing = t => { if (!calm) gsap.fromTo(t, { rotation: -7, y: -8, autoAlpha: 0 }, { rotation: 0, y: 0, autoAlpha: 1, transformOrigin: '26px -14px', duration: 1.3, ease: 'elastic.out(1.1,.35)', overwrite: true }) }
// kind: 'fix' (something to put right) or 'done' (it worked)
export function say(note, kind, ...parts) {
  const text = parts.map(p => p.textContent ?? p).join(''); if (note.textContent === text && text === '') return
  note.className = 'note' + (text ? ` tag ${kind}` : ''); note.replaceChildren(...(text ? parts : [])); if (text) swing(note)
}
let n = 0
export function flag(input, text) {
  const field = input.closest('.field'); let t = field.nextElementSibling; if (!t?.classList.contains('flag')) { t = document.createElement('p'); t.id = `flag-${++n}`; t.setAttribute('role', 'alert'); field.after(t) }
  t.className = 'flag tag fix'; t.textContent = text; field.classList.add('bad'); input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', t.id); swing(t)
  if (!calm) gsap.fromTo(input, { x: -7 }, { x: 0, duration: .7, ease: 'elastic.out(1.4,.25)', overwrite: true, clearProps: 'transform' })
  input.focus()
}
export function unflag(input) {
  const field = input.closest('.field'); if (!field.classList.contains('bad')) return
  field.classList.remove('bad'); input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); const t = field.nextElementSibling
  if (calm) return t.remove(); gsap.killTweensOf(t); gsap.to(t, { rotation: 14, y: 30, autoAlpha: 0, transformOrigin: '26px -14px', duration: .3, ease: 'power2.in', onComplete: () => t.remove() }); t.classList.remove('flag')
}
