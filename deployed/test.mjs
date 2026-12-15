// 本地 mock 测试：不联网、不需要真 key。
// 运行：node test.mjs
import worker, { parseMessages } from './worker.mjs';

const env = { ASI_ONE_API_KEY: 'test-key-not-real' };
let upstreamCalls = [];
let upstreamHandler = null;

globalThis.fetch = async (url, opts) => {
  upstreamCalls.push({ url, body: JSON.parse(opts.body) });
  return upstreamHandler(opts);
};

function asiResponse(content, status = 200) {
  return new Response(
    JSON.stringify({ choices: [{ message: { content } }] }),
    { status, headers: { 'content-type': 'application/json' } },
  );
}

function makeEpisode(n = 16) {
  const cast = ['GPT', 'Claude', 'Codex', '大肥鱼', 'Kimi', 'Grok', 'Gemini', '塞巴斯'];
  return Array.from({ length: n }, (_, i) => ({ name: cast[i % cast.length], text: '第' + (i + 1) + '条测试消息' }));
}

function req(path, body, headers = {}) {
  return new Request('https://example.workers.dev' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://example.workers.dev', ...headers },
    body: JSON.stringify(body),
  });
}

const count = (s, sub) => s.split(sub).length - 1;
let passed = 0, failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed++; console.log('PASS', name); }
  else { failed++; console.log('FAIL', name, extra); }
}

// 1. 正常生成：带 markdown 代码块的 JSON 也能解析
upstreamCalls = [];
upstreamHandler = () => asiResponse('```json\n' + JSON.stringify(makeEpisode()) + '\n```');
let res = await worker.fetch(req('/api/generate', { prompt: '最后一个小改动' }), env);
let data = await res.json();
check('generate ok', res.status === 200 && data.messages.length === 16 && data.model === 'asi1' && data.source === 'ai');
check('upstream url/model', upstreamCalls[0].url === 'https://api.asi1.ai/v1/chat/completions' && upstreamCalls[0].body.model === 'asi1');
check('generate calls asi1 once', upstreamCalls.length === 1);
const genSystem = upstreamCalls[0].body.messages[0].content;
check('generate prompt is new segment', genSystem.includes('镜头不拍 AI 怎么答他') && genSystem.includes('不是出场分工'));
check('generate prompt drops old quotas', !genSystem.includes('至少 6 个角色') && !genSystem.includes('至少一次反转') && !genSystem.includes('每集至少有两处'));

// 2. 429：立即返回 rate_limited，不再打备用模型（前端走模板兜底）
upstreamCalls = [];
upstreamHandler = () => new Response('rate limited', { status: 429 });
res = await worker.fetch(req('/api/generate', { prompt: '你好' }), env);
data = await res.json();
check('429 -> rate_limited', res.status === 429 && data.error === 'rate_limited');
check('429 no backup call', upstreamCalls.length === 1, 'calls=' + upstreamCalls.length);

// 3. 坏 JSON 兜底：「名字：内容」逐行也能提取，DeepSeek 归一化为大肥鱼
upstreamCalls = [];
const lines = makeEpisode().map((m) => (m.name === '大肥鱼' ? 'DeepSeek' : m.name) + '：' + m.text).join('\n');
upstreamHandler = () => asiResponse('好的，这是群聊：\n' + lines);
res = await worker.fetch(req('/api/generate', { prompt: '你好' }), env);
data = await res.json();
check('line-format fallback', res.status === 200 && data.messages.length === 16);
check('alias normalized', data.messages.some((m) => m.name === '大肥鱼') && !data.messages.some((m) => m.name === 'DeepSeek'));

// 4. asi1 输出全坏 -> 502 bad_output，只调用一次，不切 asi1-mini
upstreamCalls = [];
upstreamHandler = () => asiResponse('我无法生成');
res = await worker.fetch(req('/api/generate', { prompt: '你好' }), env);
data = await res.json();
check('bad output -> 502', res.status === 502 && data.error === 'bad_output');
check('bad output single asi1 call', upstreamCalls.length === 1 && upstreamCalls[0].body.model === 'asi1');

// 5. 上游 5xx -> 502 upstream_error，同样只调用一次
upstreamCalls = [];
upstreamHandler = () => new Response('boom', { status: 500 });
res = await worker.fetch(req('/api/generate', { prompt: '你好' }), env);
data = await res.json();
check('upstream 5xx -> 502', res.status === 502 && data.error === 'upstream_error' && upstreamCalls.length === 1);

// 6. 校验：提示词过长 / 为空 / 跨源 / 没配 key
upstreamHandler = () => asiResponse(JSON.stringify(makeEpisode()));
res = await worker.fetch(req('/api/generate', { prompt: '字'.repeat(201) }), env);
check('prompt too long', res.status === 400);
res = await worker.fetch(req('/api/generate', { prompt: '  ' }), env);
check('empty prompt', res.status === 400);
res = await worker.fetch(req('/api/generate', { prompt: '你好' }, { origin: 'https://evil.example' }), env);
check('cross-origin forbidden', res.status === 403);
res = await worker.fetch(req('/api/generate', { prompt: '你好' }), {});
data = await res.json();
check('not configured', res.status === 503 && data.error === 'not_configured');

// 7. 插话回复：原题/历史/本轮分开传、各一次、角色不混写
upstreamCalls = [];
upstreamHandler = () => asiResponse(JSON.stringify([
  { name: 'Claude', text: '还剩 23，热可可我请。' },
  { name: '大肥鱼', text: '账对上了。' },
]));
res = await worker.fetch(req('/api/reply', {
  episodePrompt: '原题标记词：抽签抽到自己',
  history: [
    { name: 'Claude', text: '历史标记词：袜子 5 元' },
    { name: '我', text: '历史用户句：包装纸 2 元' },
  ],
  message: '本轮标记词：剩下 23 元呢？',
}), env);
data = await res.json();
check('reply ok', res.status === 200 && data.messages.length === 2 && data.model === 'asi1');
check('reply calls asi1 once', upstreamCalls.length === 1 && upstreamCalls[0].body.model === 'asi1');
const replyUser = upstreamCalls[0].body.messages[1].content;
check('reply prompt/history/message once each',
  count(replyUser, '原题标记词') === 1 && count(replyUser, '历史标记词') === 1 &&
  count(replyUser, '历史用户句') === 1 && count(replyUser, '本轮标记词') === 1);
check('reply roles not mixed', replyUser.includes('Claude：历史标记词') && replyUser.includes('用户：历史用户句'));
const replySystem = upstreamCalls[0].body.messages[0].content;
check('reply prompt is new segment', replySystem.includes('接的是现在这句，不是再写一集') && !replySystem.includes('震惊/装傻'));

// 7b. 旧请求缺 episodePrompt 仍可用
upstreamCalls = [];
res = await worker.fetch(req('/api/reply', { history: makeEpisode(4), message: '你们在聊什么' }), env);
data = await res.json();
check('reply without episodePrompt ok', res.status === 200 && upstreamCalls.length === 1);
check('no original-prompt section when absent', !upstreamCalls[0].body.messages[1].content.includes('【原题'));

// 7c. 续聊坏输出/限流：失败路径，只调用一次
upstreamCalls = [];
upstreamHandler = () => asiResponse('???');
res = await worker.fetch(req('/api/reply', { history: [], message: '在吗' }), env);
data = await res.json();
check('reply bad output -> 502 single call', res.status === 502 && data.error === 'bad_output' && upstreamCalls.length === 1);
upstreamCalls = [];
upstreamHandler = () => new Response('rate limited', { status: 429 });
res = await worker.fetch(req('/api/reply', { history: [], message: '在吗' }), env);
data = await res.json();
check('reply 429 -> rate_limited single call', res.status === 429 && data.error === 'rate_limited' && upstreamCalls.length === 1);

// 8. 页面：结构完整、无旧横幅文案、含虚构标注
res = await worker.fetch(new Request('https://example.workers.dev/'), env);
const html = await res.text();
check('page 200 html', res.status === 200 && html.includes('<!doctype html>') && html.includes('</html>'));
check('page has generator ui', html.includes('id="generateBtn"') && html.includes('id="chat"') && html.includes('S01E01'));
check('page honest label', html.includes('虚构群聊') && html.includes('AI 生成'));
check('page no credits banner', !/openai credits/i.test(html) && !html.includes('额度解锁'));
check('page avatars embedded', html.includes('data:image/avif;base64') && html.includes('data:image/webp;base64'));
check('page snapshots history before ui push',
  html.indexOf('var historyBefore = episode.messages.slice(-40)') !== -1 &&
  html.indexOf('var historyBefore = episode.messages.slice(-40)') < html.indexOf('episode.messages.push({name:"我", text:message})'));
check('page sends episodePrompt only when known',
  html.includes('episode.promptKnown ? episode.prompt : ""') && html.includes('promptKnown:false'));

// 9. parseMessages 单元：散落对象兜底
const scattered = makeEpisode(12).map((m) => JSON.stringify(m)).join(' 一些废话 ');
check('scattered objects', (parseMessages(scattered, { min: 12, max: 40 }) || []).length === 12);

// 10. 纯 [] 占位气泡丢弃，正常句子里的括号保留
const shells = parseMessages(JSON.stringify([
  { name: 'Grok', text: '[]' },
  { name: 'Kimi', text: ' [ ] ' },
  { name: 'Claude', text: '这句有[括号]但正常' },
  { name: 'GPT', text: '好' },
]), { min: 2, max: 40 });
check('empty shells dropped, bracket sentence kept',
  shells.length === 2 && shells[0].text.includes('[括号]') && !shells.some((m) => m.text.trim() === '[]'));

// 11. 生成缓存：旧键（只 hash 提示词）不命中新版；新版第二次命中且不再调模型
{
  const store = new Map();
  const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
  const prompt = '缓存隔离测试题';
  store.set('https://cache.off-the-record.internal/episode/' + await sha(prompt),
    JSON.stringify({ messages: [{ name: 'GPT', text: '旧缓存' }], model: 'asi1', source: 'ai' }));
  globalThis.caches = { default: {
    match: async (k) => store.has(k) ? new Response(store.get(k)) : undefined,
    put: async (k, r) => { store.set(k, await r.text()); },
  } };
  upstreamCalls = [];
  upstreamHandler = () => asiResponse(JSON.stringify(makeEpisode(12)));
  res = await worker.fetch(req('/api/generate', { prompt }), env);
  data = await res.json();
  check('old cache key not served', res.status === 200 && !data.cached && upstreamCalls.length === 1 &&
    !data.messages.some((m) => m.text === '旧缓存'));
  res = await worker.fetch(req('/api/generate', { prompt }), env);
  data = await res.json();
  check('new cache hit without model call', res.status === 200 && data.cached === true && upstreamCalls.length === 1);
  delete globalThis.caches;
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
