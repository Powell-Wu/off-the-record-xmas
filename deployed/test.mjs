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

// 4. 主模型 asi1 输出全坏 -> 切 asi1-mini 成功
upstreamCalls = [];
upstreamHandler = (opts) => {
  const model = JSON.parse(opts.body).model;
  return model === 'asi1' ? asiResponse('我无法生成') : asiResponse(JSON.stringify(makeEpisode(14)));
};
res = await worker.fetch(req('/api/generate', { prompt: '你好' }), env);
data = await res.json();
check('backup model', res.status === 200 && data.model === 'asi1-mini' && upstreamCalls.length === 2);

// 5. 两个模型都坏 -> 502 bad_output
upstreamHandler = () => asiResponse('???');
res = await worker.fetch(req('/api/generate', { prompt: '你好' }), env);
data = await res.json();
check('both bad -> 502', res.status === 502 && data.error === 'bad_output');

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

// 7. 插话回复
upstreamHandler = () => asiResponse(JSON.stringify([
  { name: 'Grok', text: '他怎么进来的' },
  { name: 'Kimi', text: '装不在' },
  { name: '塞巴斯', text: '主人，茶备好了。' },
]));
res = await worker.fetch(req('/api/reply', { history: makeEpisode(4), message: '你们在聊什么' }), env);
data = await res.json();
check('reply ok', res.status === 200 && data.messages.length === 3);

// 8. 页面：结构完整、无旧横幅文案、含虚构标注
res = await worker.fetch(new Request('https://example.workers.dev/'), env);
const html = await res.text();
check('page 200 html', res.status === 200 && html.includes('<!doctype html>') && html.includes('</html>'));
check('page has generator ui', html.includes('id="generateBtn"') && html.includes('id="chat"') && html.includes('S01E01'));
check('page honest label', html.includes('虚构群聊') && html.includes('AI 生成'));
check('page no credits banner', !/openai credits/i.test(html) && !html.includes('额度解锁'));
check('page avatars embedded', html.includes('data:image/avif;base64') && html.includes('data:image/webp;base64'));

// 9. parseMessages 单元：散落对象兜底
const scattered = makeEpisode(12).map((m) => JSON.stringify(m)).join(' 一些废话 ');
check('scattered objects', (parseMessages(scattered, { min: 12, max: 40 }) || []).length === 12);

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
