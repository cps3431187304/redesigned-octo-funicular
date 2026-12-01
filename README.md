# 青语 · 党团事务助手

> 把党团知识讲清楚，把办事流程说明白。

面向高校大学生的开源党团知识科普与事务指引网站。内容依据《中国共产党章程》《中国共产主义青年团章程》及团中央、党中央公开文件整理，支持**本地知识库零配置运行**，也可以接入 DeepSeek 获得 AI 增强回答。

![桌面端截图](docs/screenshot.png)

## 目录

- [为什么做这个](#为什么做这个)
- [功能](#功能)
- [快速开始](#快速开始)
- [发布到 GitHub](#发布到-github)
- [两种运行模式](#两种运行模式)
- [部署到公网](#部署到公网)
- [API](#api)
- [维护知识库](#维护知识库)
- [安全设计](#安全设计)
- [目录结构](#目录结构)
- [自测清单](#自测清单)
- [常见问题](#常见问题)
- [参与贡献](#参与贡献)
- [License](#license)

## 为什么做这个

入团、入党、团费、组织关系转接、推优……这些事分散在《党章》《团章》、团中央文件和学校通知里。学生最常见的困惑不是“没有资料”，而是：

- 不知道先办哪一步、要准备什么材料；
- 网上说法互相矛盾，分不清是不是官方口径；
- 遇到处分、政审、档案等个人情况，不知道该问谁。

青语把高频知识做成结构化问答，流程题固定输出“办理条件—所需材料—办理流程—注意事项”；资料没有明确依据时，不猜测、不编造，统一引导至辅导员、学院团委或学校党委组织部。

## 功能

- **智能问答**：本地关键词检索，命中知识库后给出有依据的回答。
- **四段式流程指引**：入团、入党、组织关系转接、推优、预备党员转正等，按条件、材料、步骤、注意事项展示。
- **依据提示**：每条回答标注知识库条目来源。
- **安全兜底**：涉及“我受过处分”“我能不能入党”等个人情况，只输出统一话术，不判断结果。
- **双模式**：默认本地知识库；配置 `DEEPSEEK_API_KEY` 后自动切换 AI 增强，AI 失败自动回退本地。
- **零依赖、零数据库**：Node 原生 `http` 模块 + 原生前端，不需要 `npm install`。
- **响应式**：桌面、平板、手机自适应；无外部 CDN，断网也能演示。
- **可分享问题**：`/?q=大学生入党的完整流程是怎样的？` 打开即自动提问。

![移动端截图](docs/screenshot-mobile.png)

## 快速开始

要求：Node.js 18 或更高版本。

```bash
cd party-youth-site
npm start
```

打开 <http://127.0.0.1:8787>。

> 项目没有第三方依赖，`npm install` 可以跳过。若 8787 被占用，用 `PORT=9000 npm start` 换端口。

### Windows PowerShell

```powershell
$env:PORT=8787
node server.mjs
```

## 发布到 GitHub

首次开源、仓库初始化、CI、Release 和自动部署的完整步骤，见 **[GITHUB.md](GITHUB.md)**。

第一次用 GitHub、不想碰命令？看 **[GITHUB-新手版.md](GITHUB-新手版.md)**，全程网页点击，附每一步的验收标准。

最短路径（GitHub CLI）：

```powershell
cd party-youth-site
git init -b main
git add .
git commit -m "feat: 青语·党团事务助手 v1.0.0"
gh auth login
gh repo create qingyu-party-youth-assistant --public --source=. --remote=origin --push
```

## 两种运行模式

### 本地知识库模式（默认）

- 不配置任何环境变量。
- 按关键词命中 `data/kb.mjs` 中的条目，返回预置答案或四段式流程。
- 没有命中、或识别为个人具体情况时，返回统一兜底话术。
- 完全离线，适合课堂演示、内网部署和比赛现场。

### AI 增强模式（可选）

```bash
DEEPSEEK_API_KEY=sk-xxxxxxxx npm start
```

Windows PowerShell：

```powershell
$env:DEEPSEEK_API_KEY="sk-xxxxxxxx"
$env:DEEPSEEK_MODEL="deepseek-chat"   # 可选
node server.mjs
```

启用后：

1. 服务端先检索知识库，把最相关的 4 条作为“参考资料”注入提示词；
2. 模型被要求只依据参考资料回答，流程题仍按四段式输出；
3. 没有检索结果、或问题属于个人具体情况时，直接走兜底，不调用模型；
4. 模型超时或报错时，自动回退本地答案，页面不中断。

密钥只存在于服务端环境变量，不会下发到浏览器。

## 部署到公网

本站包含 `/api/chat` 接口，**不能部署到纯静态托管**（GitHub Pages、Netlify 静态站点等）。需要一个能运行 Node 的环境。

### Docker（推荐）

```bash
docker build -t qingyu .
docker run -d --name qingyu -p 8787:8787 \
  -e HOST=0.0.0.0 \
  -e DEEPSEEK_API_KEY=sk-xxxxxxxx \
  qingyu
```

浏览器访问 `http://服务器IP:8787`。公网部署请在前面加 Nginx/Caddy 并配置 HTTPS。

### Render

1. 把本项目推到 GitHub；
2. Render 控制台 → **New → Web Service** → 选择仓库；
3. Runtime 选 **Docker**，健康检查路径填 `/api/health`；
4. 环境变量：`HOST=0.0.0.0`，需要 AI 时再加 `DEEPSEEK_API_KEY`；
5. 部署完成后使用 Render 分配的 `https://xxx.onrender.com`。

仓库自带 `render.yaml`，也可以直接 New → Blueprint。

### Railway / Fly.io / 云服务器

- 启动命令：`node server.mjs`
- 监听地址：`HOST=0.0.0.0`
- 端口：读取平台注入的 `PORT`（本项目已支持）
- 健康检查：`GET /api/health`

### 反向代理示例（Nginx）

```nginx
server {
    listen 80;
    server_name example.com;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## API

### `GET /api/health`

```json
{ "ok": true, "mode": "local", "model": null }
```

`mode` 为 `local` 或 `ai`。

### `POST /api/chat`

请求：

```json
{
  "message": "大学生入党的完整流程是怎样的？",
  "history": [
    { "role": "user", "content": "你好" },
    { "role": "assistant", "content": "同学你好……" }
  ]
}
```

响应：

```json
{
  "reply": "入党一般分五个阶段……",
  "mode": "local",
  "sources": [
    { "id": "party-join-process", "title": "大学生入党流程", "category": "入党事务" }
  ],
  "sections": {
    "condition": "……",
    "materials": "……",
    "steps": ["……", "……"],
    "notes": ["……"]
  },
  "fallback": false
}
```

- `sections` 仅在流程题出现，前端据此渲染四段式卡片；理论题为 `null`。
- `fallback` 为 `true` 时，`reply` 就是统一兜底话术。
- 错误码：`400` 参数错误、`413` 请求体过大、`429` 请求过于频繁（每 IP 每分钟 30 次）。

示例：

```bash
curl -s http://127.0.0.1:8787/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"共青团的性质是什么？"}'
```

## 维护知识库

知识库在 `data/kb.mjs`，新增一条：

```js
{
  id: "tuan-flag",
  title: "团旗的规格",
  category: "团务知识",
  keywords: ["团旗", "规格", "尺寸", "红色", "五角星"],
  q: "团旗是什么样子？",
  a: "团旗旗面为红色，左上角缀有黄色五角星，周围环绕黄色圆圈……",
}
```

流程题再加 `sections`：

```js
sections: {
  condition: "办理条件……",
  materials: "所需材料……",
  steps: ["第一步……", "第二步……"],
  notes: ["注意事项……"],
}
```

建议：

1. `keywords` 写学生真实会用的词，包括口语说法（“怎么入团”“团费多少钱”）；
2. 答案只写有官方依据的内容，学校层面的表格、截止时间写“以本校通知为准”；
3. 改完重启服务，用 `curl` 或页面验证；
4. 运行 `node --check server.mjs` 和 `node --check data/kb.mjs` 做语法检查。

## 安全设计

- **不猜测个人结果**：正则识别“我 + 处分/挂科/政审/名额/能不能”等组合，直接返回统一话术，AI 模式同样拦截。
- **无资料不发挥**：AI 模式没有检索结果时不调用模型，直接兜底。
- **提示词隔离**：知识库固定在服务端，用户输入只作为 `user` 消息，不能改写系统规则。
- **限流与体积限制**：每 IP 每分钟 30 次；请求体 32 KB；单条问题 2000 字。
- **浏览器安全头**：CSP、`X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`。
- **密钥不下发**：`DEEPSEEK_API_KEY` 只在服务端读取。
- **不落库**：不保存对话，`history` 仅随单次请求转发给模型。

## 目录结构

```
party-youth-site/
├── data/
│   └── kb.mjs              # 知识库、欢迎语、兜底话术、短意图
├── public/
│   ├── index.html          # 单页结构
│   ├── styles.css          # 全部样式，无外部依赖
│   ├── app.js              # 对话、渲染、深链接
│   └── favicon.svg
├── scripts/
│   ├── smoke.mjs           # 冒烟测试（npm test）
│   ├── cdp-shot.mjs        # 开发用：CDP 截图与溢出检查
│   └── mock-llm.mjs        # 开发用：模拟 AI 接口
├── .github/workflows/
│   └── ci.yml              # GitHub Actions：语法检查 + 冒烟测试
├── docs/
│   ├── screenshot.png
│   └── screenshot-mobile.png
├── server.mjs              # 静态服务 + 检索 + 可选 DeepSeek
├── Dockerfile
├── render.yaml
├── GITHUB.md               # 仓库初始化与发布说明
├── .env.example
├── .gitattributes
├── .editorconfig
├── package.json
├── LICENSE
└── README.md
```

## 自测清单

```bash
npm run check   # 语法检查
npm test        # 需要先启动服务；默认连 http://127.0.0.1:8787
```

也可以手动 curl：
# 1. 健康检查
curl -s http://127.0.0.1:8787/api/health

# 2. 理论题
curl -s http://127.0.0.1:8787/api/chat -H "Content-Type: application/json" \
  -d '{"message":"共青团的性质是什么？"}'

# 3. 流程题（应返回 sections）
curl -s http://127.0.0.1:8787/api/chat -H "Content-Type: application/json" \
  -d '{"message":"大学生入党的完整流程是怎样的？"}'

# 4. 个人情况（应返回 fallback: true）
curl -s http://127.0.0.1:8787/api/chat -H "Content-Type: application/json" \
  -d '{"message":"我受过处分还能入党吗？"}'
```

浏览器检查：

- 首页、`/styles.css`、`/app.js` 均返回 200；
- 输入问题后有“正在输入”动画和回答；
- 流程题出现四段式卡片和“依据”标签；
- 手机宽度下无横向滚动；
- 清空按钮可恢复欢迎语。

## 常见问题

**页面打不开？**
确认进程在运行、端口未被占用；远程访问时 `HOST` 必须是 `0.0.0.0`，并放行防火墙端口。

**AI 模式没生效？**
看 `/api/health` 的 `mode` 是否为 `ai`；确认环境变量在启动进程里可见，改完要重启。

**回答总是兜底？**
说明问题没有命中知识库，或命中了个人情况规则。补充 `keywords` / 条目，或换一种问法。

**Windows 终端中文乱码？**
这是终端编码问题，不影响网页。PowerShell 可先执行 `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`。

**能部署到 GitHub Pages 吗？**
不能。页面是静态的，但问答依赖 Node 接口；请用 Docker、Render、Railway 或云服务器。

## 参与贡献

1. Fork 并新建分支；
2. 知识库修改请附官方来源链接，避免加入未经证实的“土政策”；
3. 不提交真实姓名、学号、身份证号等个人信息；
4. 提交 PR 时说明改动内容和验证方式。

内容纠错尤其欢迎：如果某条表述与最新《党章》《团章》或团中央文件不一致，请直接开 Issue。

## License

[MIT](LICENSE)

---

本项目为学习与公益工具，不隶属于任何学校或组织，回答不替代学校正式答复。
