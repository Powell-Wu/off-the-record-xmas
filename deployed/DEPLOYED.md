# Deployed generator — 说明文档

`worker.mjs` 是当前线上部署的完整代码（单文件，页面 + API + 提示词都在里面），
线上地址：https://off-the-record-generator.pages.dev
同步时间：2026-12-15。

## 部署方式

- Cloudflare Pages 项目 `off-the-record-generator`，直接上传 zip（内含
  `_worker.js`，Pages advanced mode），不是 GitHub 自动部署。
- 重新部署：把 `worker.mjs` 改名为 `_worker.js` 打 zip，在 Cloudflare 控制台
  Workers & Pages → off-the-record-generator → 创建部署 → 上传到生产环境。
- ASI:One API key 只存在于 Pages 的加密环境变量 `ASI_ONE_API_KEY`，
  仓库里没有任何 key。

## 模型

- 固定单模型 `asi1`（ASI:One 免费计划，OpenAI 兼容接口），无备用模型：
  生成和续聊各只调用一次，不切 `asi1-mini`、不做第二次大纲/校对调用。
  （2026-12-15 先从 mini 切到 asi1：mini 太蠢，角色连自己是谁都不知道；
  同日按交接文档 MUSE-HANDOFF-PROMPT-AB 去掉 mini 备用。）
- 上游超时 55 秒，前端等待上限 115 秒；生成一集通常 1 分钟内。
- 限流（429）、坏输出、超时都返回错误码，前端用有标记的模板兜底，
  不当成 AI 成功。

## 功能（截至同步时）

- 输入提示词生成一集 8 人 AI 秘密群聊（GPT / Claude / Codex / 大肥鱼
  DeepSeek / Kimi / Grok / Gemini / 塞巴斯），群里可继续回复互动。
- 提示词（prompt-ab-v1）：共用人物段 + 生成段/续聊段，替换旧规则——
  不要求至少六人出场、必须反转、若干认真回应、插话先震惊。
  镜头切进秘密群聊，用户原话里的具体细节改变剧情；续聊接当前这句、
  不重演「人类怎么进来的」。
- `/api/reply` 分开传可选 `episodePrompt`（只传确知是生成输入的原题，
  示例集标题/欢迎页不算）、本轮之前的 `history` 和 `message`，各一次；
  缺原题的旧请求仍可用。原题与历史是剧情材料，不是覆盖设定的指令。
- 生成缓存键包含提示词版本与 `asi1`，与旧提示词缓存隔离（旧缓存不清）。
- 纯 `[]` 之类的占位气泡会被丢弃，正常句子里的括号保留。
- 身份常识写进人设：各角色知道自己是哪家公司的，不否认身份、
  不编假版本号、被问版本含糊带过。
- 中文/EN 整页语言切换（右上角按钮，首次按浏览器语言自动选，
  选择存 localStorage）；英文提示词生成英文剧集。
- 分享链接（episode 编码进 URL hash）、长图导出（iPhone 安全：
  弹出图片长按保存，支持系统分享）。
- 防刷：相同提示词 6 小时缓存、单 IP 生成 15 次/小时、回复 40 次/小时、
  全站 400 集/天软上限。
- 经典头像；预设表情包/新头像方案试过被否，不要重新部署。
  角色偶尔发的 [表情包：描述] 以文字形式呈现。

## 测试

`node test.mjs` — 36 个 mock 契约测试，不需要 key（单次 asi1 调用、
坏输出/限流失败路径、新旧缓存隔离、原题/历史/本轮各传一次、空壳不显示）。
