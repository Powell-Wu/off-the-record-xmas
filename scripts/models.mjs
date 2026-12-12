const key = process.env.NEBIUS_API_KEY
if (!key) {
  console.error('NEBIUS_API_KEY is missing.')
  process.exit(1)
}
const res = await fetch('https://api.tokenfactory.nebius.com/v1/models', {
  headers: { Authorization: 'Bearer ' + key }, redirect: 'error', signal: AbortSignal.timeout(15000)
})
if (!res.ok) {
  console.error('Nebius model list unavailable. HTTP ' + res.status)
  process.exit(1)
}
const ids = (await res.json()).data.map(m => m.id)
for (const id of ['zai-org/GLM-5.3-Flash', 'MiniMaxAI/MiniMax-M3.1-Flash']) {
  console.log(id, ids.includes(id) ? 'listed' : 'absent')
}
if (!ids.includes(process.env.NEBIUS_MODEL)) {
  console.error('Choose a listed serverless model in NEBIUS_MODEL before starting.')
  process.exit(1)
}
console.log('Configured model listed. A live generation must still pass.')
