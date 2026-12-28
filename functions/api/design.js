// Optional: real AI on Cloudflare Pages. Needs an "AI" binding (Settings > Bindings > Workers AI).
// Then add this line to index.html, above site.js:  <script>window.SUNROOM_AI='/api/design'</script>
import { ASK_AI, STYLES, TYPES } from '../../src/designer.js'
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
export async function onRequestPost({ request, env }) {
  let text; try { text = String((await request.json()).text || '').slice(0, 900) } catch { return json({ error: 'Send {"text": "..."}' }, 400) }
  if (!text.trim()) return json({ error: 'Describe a room first.' }, 400); if (!env.AI) return json({ error: 'The AI binding is not set up.' }, 501)
  try {
    const r = await env.AI.run(env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct', { messages: [{ role: 'user', content: ASK_AI(text) }], max_tokens: 500 })
    const raw = r.response, b = typeof raw == 'object' ? raw : JSON.parse(String(raw).match(/\{[\s\S]*\}/)[0])
    return STYLES[b.style] && TYPES[b.type] ? json(b) : json({ error: 'The model gave an unclear answer.' }, 502)
  } catch { return json({ error: 'The model could not answer. Try again.' }, 502) }
}
