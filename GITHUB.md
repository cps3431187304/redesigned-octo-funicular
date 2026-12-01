# 发布到 GitHub：仓库初始化说明

这份说明把「本地已经能跑的网站」变成一个公开的 GitHub 仓库，并接上 CI、Release 和自动部署。全程约 10 分钟。

> 命令默认在 Windows PowerShell 中执行，仓库目录是 `party-youth-site`。macOS / Linux 把路径换成自己的即可。

> **第一次用 GitHub、看到命令就头大？** 先看 [GITHUB-新手版.md](GITHUB-新手版.md)。全程网页点击，不用安装软件、不用敲命令，每一步都有“应该看到什么”的验收标准。

## 0. 前置检查

```powershell
cd "C:\Users\34311\Documents\deepseek-harness\default-workspace\party-youth-site"
node -v        # 需要 18+
git --version  # 没有就装：winget install --id Git.Git -e
```

如果提示 `git` 不是命令：

```powershell
winget install --id Git.Git -e
# 安装后关闭并重新打开终端
```

第一次使用 Git 还要设置身份（只需一次）：

```powershell
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"
```

## 1. 初始化本地仓库

```powershell
git init -b main
git add .
git status
```

`git status` 里应该**没有** `.env`、`node_modules`、`preview-*.png`；如果出现，先检查 `.gitignore`。

确认无误后提交：

```powershell
git commit -m "feat: 青语·党团事务助手 v1.0.0"
```

## 2. 创建远程仓库

### 方式 A：GitHub CLI（推荐，最快）

```powershell
winget install --id GitHub.cli -e
gh auth login          # 选 GitHub.com → HTTPS → 浏览器登录
gh repo create qingyu-party-youth-assistant --public --source=. --remote=origin --push
```

这条命令会自动创建公开仓库、添加 `origin` 并推送 `main`。

### 方式 B：网页建仓 + 本地 Git

1. 打开 <https://github.com/new>；
2. Repository name 填 `qingyu-party-youth-assistant`；
3. 选择 **Public**；
4. **不要**勾选 “Add a README file”“Add .gitignore”“Choose a license”——本地已经有这些文件；
5. 点 **Create repository**。

然后执行：

```powershell
git remote add origin https://github.com/<你的用户名>/qingyu-party-youth-assistant.git
git push -u origin main
```

推送时 Windows 会弹出 Git Credential Manager 登录窗口，用浏览器授权即可。

> 如果没有弹窗、直接提示 `Authentication failed`：不要输入 GitHub 密码。去
> Settings → Developer settings → Personal access tokens 生成一个 token（classic 勾 `repo`，或 fine-grained 勾 Contents 读写），
> 在密码位置粘贴 token。

## 3. 仓库设置（2 分钟）

进入仓库 **Settings**：

| 项目 | 建议值 |
|---|---|
| Description | 青语 · 高校党团事务与知识科普助手｜本地知识库 + 可选 DeepSeek，零依赖 Node 网站 |
| Website | 部署后的公网地址（见第 5 节，可稍后填） |
| Topics | `chatbot` `rag` `party-building` `youth-league` `education` `nodejs` `vanilla-js` `deepseek` |
| Features | 勾选 **Issues**；需要讨论区再勾 **Discussions** |
| Social preview | 上传 `docs/screenshot.png` |

其他建议：

- **Actions → General**：保持默认，允许 GitHub 托管的 Actions；
- **Branches → Add branch protection rule**：保护 `main`，勾选 “Require status checks to pass”，把 `CI / test` 设为必需；
- **Code security**：公开仓库可开启 Secret scanning 和 Push protection（免费）。

## 4. 发布 v1.0.0

```powershell
git tag -a v1.0.0 -m "青语 v1.0.0：本地知识库 + 四段式流程 + 安全兜底"
git push origin v1.0.0
```

然后：

1. 打开仓库 **Releases → Draft a new release**；
2. Choose a tag 选 `v1.0.0`；
3. Title 填 `v1.0.0 — 首个公开版本`；
4. 上传 `qingyu-party-youth-site.zip` 作为附件（不要把 zip 提交进仓库）；
5. Publish release。

Release 说明可以写：

```markdown
首个公开版本。

- 28 条党团知识，15 组高频问答
- 流程题四段式输出：条件 / 材料 / 流程 / 注意事项
- 个人情况统一兜底，不猜测、不编造
- 本地知识库零配置运行；可选 DeepSeek AI 增强
- 零依赖 Node 服务 + 原生前端，附 Docker / Render 部署配置
```

## 5. 部署上线

GitHub 仓库本身不能直接跑 `/api/chat`，需要部署到能运行 Node 的平台。最省事的是 Render：

1. Render 控制台 → **New → Web Service**；
2. 连接刚创建的 GitHub 仓库；
3. Runtime 选 **Docker**，Health Check Path 填 `/api/health`；
4. 环境变量：
   - `HOST=0.0.0.0`
   - 需要 AI 增强时再加 `DEEPSEEK_API_KEY`（不要提交到仓库）
5. Deploy，拿到 `https://xxx.onrender.com`；
6. 把这个地址填回 GitHub 仓库的 **Website** 字段。

也可以用自己的服务器：

```bash
git clone https://github.com/<你的用户名>/qingyu-party-youth-assistant.git
cd qingyu-party-youth-assistant
docker build -t qingyu .
docker run -d --restart unless-stopped -p 8787:8787 -e HOST=0.0.0.0 qingyu
```

> **不要用 GitHub Pages**：页面是静态的，但问答依赖 Node 接口，Pages 上 `/api/chat` 会 404。

## 6. 常见问题

**`fatal: not a git repository`**
没有在项目目录里执行，先 `cd party-youth-site`。

**`Author identity unknown`**
执行第 0 节的两条 `git config`。

**`remote origin already exists`**

```powershell
git remote set-url origin https://github.com/<你的用户名>/qingyu-party-youth-assistant.git
```

**`src refspec main does not match any`**
还没有提交，或分支不叫 `main`：

```powershell
git add .
git commit -m "init"
git branch -M main
git push -u origin main
```

**`Authentication failed`**
用 Personal Access Token，不要用账号密码；或改用 `gh auth login`。

**`LF will be replaced by CRLF`**
Windows 换行提示，不影响使用；仓库已带 `.gitattributes` 统一为 LF。

**误提交了 `.env` 或密钥**

```powershell
git rm --cached .env
git commit -m "chore: remove env"
git push
```

然后立刻去平台**作废并重新生成**密钥。历史提交里仍可能留有密钥，公开仓库建议直接重建历史或删除仓库重推。

**中文文件名乱码**
GitHub 网页端按 UTF-8 显示，正常；本地终端乱码是编码设置问题，不影响仓库内容。

**CI 失败**
打开 Actions 日志。最常见是 `smoke.mjs` 连不上服务，通常是 8787 被占用或启动超时，重跑一次即可。

## 7. 命令速查

```powershell
# 日常提交
git status
git add .
git commit -m "fix: 修正团费条目"
git push

# 新建分支提 PR
git checkout -b feat/xxx
git push -u origin feat/xxx

# 同步远程
git pull --rebase

# 查看远程
git remote -v
```

## 8. 开源前的最后检查

- [ ] `git status` 中没有 `.env`、密钥、个人学号/姓名
- [ ] `README.md` 截图能正常显示
- [ ] `LICENSE` 是 MIT，GitHub 仓库页显示 “MIT license”
- [ ] Actions 的 CI 是绿色
- [ ] Release 附上了 zip
- [ ] 仓库 Description、Topics、Website 已填写
- [ ] 部署后的网址能打开，`/api/health` 返回 `ok: true`

做完这些，仓库就可以直接作为比赛的开源交付链接使用了。
