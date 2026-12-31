import { readFileSync } from 'node:fs'
import { readPage, type ListedMenu } from '../scripts/read.ts'
const read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8')
const names = [...new Set(read('./domains.txt').split(/\s+/).filter(Boolean))]
const seeds = new Map(read('./seeds.txt').trim().split('\n').map(l => l.split(' ') as [string, string]))
async function get(url: string) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lunch-cup menu reader)' }, signal: AbortSignal.timeout(15000) })
    const type = r.headers.get('content-type') ?? ''
    if (!r.ok || !/html/.test(type)) return { url: r.url, body: '', why: `${r.status} ${type}` }
    return { url: r.url, body: new TextDecoder(/8859-9|1254/.test(type) ? 'windows-1254' : 'utf-8').decode(await r.arrayBuffer()) }
  } catch (e: any) { return { url, body: '', why: String(e.cause?.code ?? e.name) } }
}
const guesses = (n: string) => [
  `https://sks.${n}.edu.tr/yemek-listesi`, `https://sks.${n}.edu.tr/yemeklistesi`, `https://sksdb.${n}.edu.tr/yemek-listesi`,
  `https://www.${n}.edu.tr/yemek-listesi`, `https://www.${n}.edu.tr/yemeklistesi`, `https://www.${n}.edu.tr/yemek`, `https://www.${n}.edu.tr/yemekmenu`,
  `https://yemekhane.${n}.edu.tr/`, `https://yemek.${n}.edu.tr/`,
]
const links = (page: { url: string; body: string }) => [...page.body.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["']/gi)].flatMap(([, href]) => {
  if (!/yemek|menu|menü/i.test(href) || /haber|duyuru|ihale|pdf|docx?|xlsx?|jpe?g|png|login/i.test(href)) return []
  try { const u = new URL(href, page.url); return u.hostname.endsWith('.edu.tr') ? [u.href] : [] } catch { return [] }
})
const today = '2027-01-04'
async function survey(name: string) {
  let best: { url: string; menus: ListedMenu[] } | undefined
  const seen = new Set<string>()
  const visit = async (url: string) => {
    if (seen.has(url)) return
    seen.add(url)
    const page = await get(url)
    // Only recent lists count; an abandoned page is no use.
    const menus = page.body ? readPage(page.body, today).filter(m => m.date >= '2026-11-30' && m.date <= '2027-02-28') : []
    if (menus.length > (best?.menus.length ?? 0)) best = { url: page.url, menus }
    return page
  }
  const first = seeds.has(name) ? await visit(seeds.get(name)!) : undefined
  if (seeds.has(name)) {
    const all = first ? readPage(first.body, today) : []
    const text = (first?.body ?? '').replace(/<(script|style)\b[\s\S]*?<\/\1>|<[^>]+>/gi, '\n').split('\n').map(l => l.trim()).filter(Boolean)
    const at = Math.max(0, text.findIndex(l => /çorba/i.test(l)) - 6)
    out.push(`DBG ${name} bytes=${first?.body.length} ${(first as any)?.why ?? ''} dated=${all.length} ${all.at(-1)?.date ?? ''}` + (all.length < 3 ? ` | ${text.slice(at, at + 14).join(' | ').slice(0, 400)}` : ''))
  }
  if (first) for (const u of links(first).slice(0, 4)) await visit(u)
  if ((best?.menus.length ?? 0) < 5) {
    const pages = []
    for (const u of guesses(name)) pages.push(await visit(u))
    if ((best?.menus.length ?? 0) < 5) for (const u of [...new Set(pages.flatMap(p => p ? links(p) : []))].slice(0, 6)) await visit(u)
  }
  if (!best || best.menus.length < 3) return
  const show = (m: ListedMenu) => `${m.date} ${m.dishes.map(d => d ? d.name + (d.kcal ? `(${d.kcal})` : '') : '-').join('; ')}${m.postedTotal ? ` =${m.postedTotal}` : ''}`
  return `OK ${name} n=${best.menus.length} ${best.url}\n  ${show(best.menus.at(-1)!)}\n  ${show(best.menus[0])}`
}
const out: string[] = [], queue = [...names]
await Promise.all(Array.from({ length: 10 }, async () => { for (let n: string | undefined; (n = queue.shift());) { const r = await survey(n).catch(e => `FAIL ${n} ${e}`); if (r) out.push(r) } }))
console.log(out.sort().join('\n'))
