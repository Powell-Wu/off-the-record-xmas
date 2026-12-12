import { generate, type Credentials } from './generator.ts'
import { inputError, support } from '../src/story.ts'

type Env = Credentials & { DB: D1Database }
const day = 86_400_000
const random = () => crypto.randomUUID().replaceAll('-', '')
const digest = async (text: string) => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('')
}
const json = (data: object, status = 200, extra = {}) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...extra }
})
const missing = () => json({ error: 'unavailable' }, 404)
const invalid = () => json({ error: 'invalid' }, 400)

async function readWorry(request: Request) {
  if (!request.body || Number(request.headers.get('content-length')) > 4096 ||
      request.headers.get('content-type')?.split(';')[0] !== 'application/json') return
  const reader = request.body.getReader()
  let size = 0
  const chunks = []
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > 4096) { await reader.cancel(); return }
    chunks.push(value)
  }
  const input = await new Response(new Blob(chunks)).json() as { worry?: string }
  if (input && Object.keys(input).length === 1 && typeof input.worry === 'string') return input.worry
}

async function handle(request: Request, env: Env) {
  const { pathname, origin } = new URL(request.url)
  const now = Date.now()
  const cookie = request.headers.get('cookie')?.match(/(?:^|;\s*)__Host-otr=([a-f0-9]{64})(?:;|$)/)?.[1]
  if (request.method !== 'GET' && request.headers.get('origin') !== origin) return json({ error: 'origin' }, 403)
  if (pathname === '/api/chats' && request.method === 'POST') {
    const raw = await readWorry(request).catch(() => undefined)
    if (raw === undefined) return invalid()
    const worry = raw.trim().replace(/[\r\n]+/g, ' ')
    const care = support(worry)
    if (care) return json({ care })
    if (inputError(raw)) return invalid()
    if (!env.NEBIUS_API_KEY || !env.NEBIUS_MODEL) return json({ error: 'offline' }, 503)
    const minute = Math.floor(now / 60000)
    const ip = request.headers.get('CF-Connecting-IP') || 'local'
    const bucket = await digest(env.NEBIUS_API_KEY + ':' + minute + ':' + ip)
    const limit = await env.DB.prepare(
      'INSERT INTO limits VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<4 RETURNING hits'
    ).bind(bucket, (minute + 1) * 60000).first()
    if (!limit) return json({ error: 'busy' }, 429, { 'Retry-After': '60' })
    const result = await generate(worry, env).catch(() => null)
    if (!result) return json({ error: 'generation' }, 502)
    if (!result.story) return json(result)
    const id = random()
    const owner = cookie ?? random() + random()
    const expires = Date.now() + day
    await env.DB.prepare('INSERT INTO chats VALUES (?,?,?,?)')
      .bind(id, await digest(owner), JSON.stringify(result.story), expires).run()
    return json({ id, story: result.story, expires }, 201, {
      'Set-Cookie': '__Host-otr=' + owner + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400'
    })
  }
  const id = pathname.match(/^\/api\/chats\/([a-f0-9]{32})$/)?.[1]
  if (!id || !cookie) return missing()
  const owner = await digest(cookie)
  if (request.method === 'DELETE') {
    const deleted = await env.DB.prepare('DELETE FROM chats WHERE id=? AND owner=? RETURNING id').bind(id, owner).first()
    return deleted ? json({ deleted: true }) : missing()
  }
  if (request.method !== 'GET') return missing()
  const row = await env.DB.prepare('SELECT story,expires FROM chats WHERE id=? AND owner=? AND expires>?')
    .bind(id, owner, now).first<{ story: string; expires: number }>()
  return row ? json({ id, story: JSON.parse(row.story), expires: row.expires }) : missing()
}

export default {
  async fetch(request: Request, env: Env) {
    try { return await handle(request, env) }
    catch { return json({ error: 'unavailable' }, 503) }
  },
  async scheduled(_event: ScheduledController, env: Env) {
    const now = Date.now()
    await env.DB.batch(['chats', 'limits'].map(table => env.DB.prepare('DELETE FROM ' + table + ' WHERE expires<=?').bind(now)))
  }
}
