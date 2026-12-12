import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare'
import { readFileSync } from 'node:fs'
import { demo } from '../src/demo.ts'
import { sample } from '../src/story.ts'

test('Worker runtime and local D1 with intercepted model transport', async t => {
  const bundle = await build({ entryPoints: ['worker/index.ts'], write: false, bundle: true, format:'esm' })
  let calls = 0
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules:true, script:bundle.outputFiles[0].text,
    compatibilityDate:'2026-12-01', d1Databases:['DB'],
    bindings:{ NEBIUS_API_KEY:'test-only', NEBIUS_MODEL:'test/local' },
    outboundService: async request => {
      calls++
      assert.equal(request.url, 'https://api.tokenfactory.nebius.com/v1/chat/completions')
      const input = await request.json()
      assert.equal(JSON.parse(input.messages[1].content).worry, sample)
      return Response.json({ choices:[{message:{content:JSON.stringify(demo)}}] })
    }
  }))
  t.after(() => mf.dispose())
  const db = await mf.getD1Database('DB')
  for (const sql of readFileSync('migrations/0001_private_chats.sql','utf8').split(';')) {
    if (sql.trim()) await db.prepare(sql).run()
  }
  const origin = 'https://example.test'
  const endpoint = origin + '/api/chats'
  const post = worry => mf.dispatchFetch(endpoint, {
    method:'POST', headers:{origin,'Content-Type':'application/json'}, body:JSON.stringify({worry})
  })
  assert.equal((await (await post('self harm')).json()).care, 'support')
  assert.equal(calls,0)
  const res = await post(sample)
  assert.equal(res.status,201,'model calls: '+calls)
  const cookie = res.headers.get('set-cookie').split(';')[0]
  const { id,story } = await res.json()
  assert.deepEqual(story,demo)
  const url = endpoint+'/'+id
  assert.equal((await mf.dispatchFetch(url)).status,404)
  assert.equal((await mf.dispatchFetch(url,{headers:{cookie}})).status,200)
  assert.equal((await mf.dispatchFetch(url,{method:'DELETE',headers:{origin,cookie}})).status,200)
  assert.equal((await mf.dispatchFetch(url,{headers:{cookie}})).status,404)
  const results = await Promise.all(Array.from({length:4},() => post(sample)))
  assert.deepEqual(results.map(r=>r.status).sort(),[201,201,201,429])
  assert.equal(calls,4)
})
