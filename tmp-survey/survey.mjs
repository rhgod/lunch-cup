import { readFileSync } from 'node:fs'
const names = [...new Set(readFileSync(new URL('./domains.txt', import.meta.url), 'utf8').split(/\s+/).filter(Boolean))]
const agent = 'Mozilla/5.0 (compatible; lunch-cup menu reader)'
const named = { Ccedil: 'Ç', ccedil: 'ç', Ouml: 'Ö', ouml: 'ö', Uuml: 'Ü', uuml: 'ü', nbsp: ' ', amp: '&' }
const decode = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => named[n] ?? m)
async function get(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': agent }, signal: AbortSignal.timeout(12000) })
    const type = r.headers.get('content-type') ?? ''
    if (!r.ok || !/html|json/.test(type)) return { url: r.url, status: r.status, type, body: '' }
    return { url: r.url, status: r.status, type, body: decode(new TextDecoder(/8859-9|1254/.test(type) ? 'windows-1254' : 'utf-8').decode(await r.arrayBuffer())) }
  } catch (e) { return { url, status: 0, type: String(e.cause?.code ?? e.name), body: '' } }
}
const skip = /haber|duyuru|ihale|burs|fiyat|ucret|ücret|yonerge|yönerge|anket|etkinlik|login|giris|mailto|javascript|tarif|rezervasyon/i
function links(page) {
  return [...page.body.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].flatMap(([, href, inner]) => {
    const text = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (!/yemek|menü/i.test(href + ' ' + text) || skip.test(href + ' ' + text)) return []
    try { const u = new URL(href, page.url); return /\.edu\.tr$/.test(u.hostname) ? [u.href.split('#')[0]] : [] } catch { return [] }
  })
}
const count = (s, r) => (s.match(r) ?? []).length
function score(page) {
  const t = page.body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/gi, ' ')
  const day = /\d{1,2}[./-]\d{1,2}[./-]20\d\d|20\d\d-\d\d-\d\d|\d{1,2}\s+(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)/gi
  return { soup: count(t, /çorba|ÇORBA/gi), kcal: count(t, /\d\s*(kcal|kal\b|kalori)/gi), days: new Set((t.match(day) ?? []).map(d => d.toLowerCase())).size, now: /01[./-]2027|ocak(\s+\d+)?\s+2027|ocak\s*ayı/i.test(t.toLocaleLowerCase('tr')), pdf: [...page.body.matchAll(/href=["']([^"']*(?:yemek|menu)[^"']*\.(?:pdf|xlsx?|jpe?g|png))/gi)].length }
}
async function survey(name) {
  const seen = new Set(), pages = []
  const visit = async url => { if (seen.has(url) || seen.size >= 12) return; seen.add(url); const p = await get(url); pages.push(p); return p }
  const homes = [await visit(`https://www.${name}.edu.tr/`), await visit(`https://sks.${name}.edu.tr/`), await visit(`https://sksdb.${name}.edu.tr/`)].filter(p => p?.body)
  const queue = [...new Set(homes.flatMap(links))].sort((a, b) => /list|menu|menü/i.test(b) - /list|menu|menü/i.test(a)).slice(0, 5)
  for (const u of queue) { const p = await visit(u); if (p?.body && score(p).soup < 2) for (const v of links(p).slice(0, 2)) await visit(v) }
  if (!pages.some(p => score(p).soup > 1)) for (const p of [`https://yemekhane.${name}.edu.tr/`, `https://yemek.${name}.edu.tr/`]) await visit(p)
  const best = pages.map(p => ({ ...p, ...score(p) })).sort((a, b) => b.soup - a.soup || b.pdf - a.pdf)[0]
  const alive = pages.some(p => p.status)
  if (best?.soup > 0) return `MENU ${name} soup=${best.soup} kcal=${best.kcal} days=${best.days} jan=${best.now} ${best.url}`
  if (!alive) return `DEAD ${name} ${pages[0]?.type}`
  return `NONE ${name} pdf=${best?.pdf ?? 0} ${queue.slice(0, 2).join(' ')}`
}
const out = [], queue = [...names]
await Promise.all(Array.from({ length: 24 }, async () => { for (let n; (n = queue.shift());) out.push(await survey(n).catch(e => `FAIL ${n} ${e}`)) }))
console.log(out.sort().join('\n'))
