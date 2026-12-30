// fetch that treats server errors as failures and tries again, for patchy connections
export async function get(url, tries = 4) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(url); if (r.ok) return r; throw new Error(`${r.status} ${url}`) } catch (e) { if (i >= tries) throw e }
    await new Promise(r => setTimeout(r, 400 * 2 ** i))
  }
}
