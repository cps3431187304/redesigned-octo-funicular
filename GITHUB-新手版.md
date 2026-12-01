# 完全新手版：把网站放到 GitHub，并让所有人打开

不用敲命令，不用懂代码。跟着做，每一步都告诉你「应该看到什么」。

先记住三个词就够了：

| 词 | 大白话 |
|---|---|
| GitHub | 一个放代码的网站，别人可以公开看你的项目 |
| 仓库 | 就是项目文件夹，传上去后有一个公开链接 |
| 部署 | 把网站放到一台一直开机的电脑上，换来一个大家都能打开的网址 |

我们分两个目标，一次只做一件：

- **目标 A**：拿到 GitHub 公开链接（比赛报名、开源证明用）
- **目标 B**：拿到一个真正能打开的网站网址（大家使用）

---

# 目标 A：拿到 GitHub 公开链接

## 第 1 步：注册 GitHub（约 3 分钟）

1. 浏览器打开 <https://github.com>
2. 点右上角 **Sign up**
3. 依次填：邮箱 → 密码 → 用户名
   - 用户名只能用英文、数字、短横线，例如 `qingyu-2026`
   - 记不住就写在备忘录里
4. 完成人机验证，去邮箱点验证链接
5. 回到 GitHub，右上角出现你的头像

**做到这里应该看到**：GitHub 首页右上角有你的圆形头像。

> 已经有账号？直接跳到第 2 步。

## 第 2 步：新建一个空仓库（约 1 分钟）

1. 点右上角 **+** → **New repository**
2. **Repository name** 填：`qingyu-party-youth-assistant`
3. **Description** 填：`青语 · 高校党团事务与知识科普助手`
4. 选择 **Public**（公开，比赛要用公开链接）
5. 下面三个勾选项**全部不要勾**：
   - Add a README file
   - Add .gitignore
   - Choose a license
   （因为我们的文件夹里已经有了，勾了会冲突）
6. 点绿色按钮 **Create repository**

**做到这里应该看到**：一个写着 “Quick setup” 的页面，中间有一行 `git remote add origin ...`。不用管它。

## 第 3 步：把文件夹上传上去（约 3 分钟）

先找到项目文件夹的位置：

```
C:\Users\34311\Documents\deepseek-harness\default-workspace\party-youth-site
```

打开方式：按 `Win + E` 打开文件资源管理器，把上面这行路径粘贴到顶部地址栏，回车。

然后：

1. 回到 GitHub 那个 “Quick setup” 页面，点页面中间的蓝色链接
   **uploading an existing file**
2. 在文件夹窗口里按 `Ctrl + A`，全选**里面的所有内容**
   （`data`、`docs`、`public`、`scripts`、`server.mjs`、`README.md` 等）
   ⚠️ 注意：选的是 `party-youth-site` **里面的东西**，不是 `party-youth-site` 这个文件夹本身
3. 把选中的内容直接**拖进浏览器**中间的虚线框
4. 等待上传完成。下方会出现一长串文件名，大约 20 多个
5. 滚动到页面最下面，找到 **Commit changes**
6. 在输入框里写：`青语 v1.0.0`
7. 点绿色按钮 **Commit changes**

**做到这里应该看到**：仓库首页出现文件列表，能看到 `server.mjs`、`public`、`data`、`README.md`。

**这时你的开源链接已经生成了**，就是浏览器地址栏里的：

```
https://github.com/你的用户名/qingyu-party-youth-assistant
```

复制下来，保存到备忘录。这就是比赛报名要填的开源地址。

### 上传时可能卡住

| 现象 | 怎么办 |
|---|---|
| 拖进去没反应 | 换一种方式：点虚线框里的 **choose your files**，一次选多个文件；文件夹需要拖拽 |
| 提示文件太大 | 本项目只有约 0.5 MB，正常不会；检查是不是把整个 `deepseek-harness` 文件夹拖进去了 |
| 上传后所有文件在 `party-youth-site` 子文件夹里 | 不影响使用，但部署时要把 Root Directory 填成 `party-youth-site`（见目标 B 第 6 步） |
| 忘了写 commit message | 随便写一句 `init` 也可以 |

## 第 4 步：让仓库更体面（可选，2 分钟）

在仓库首页右侧，点 **About** 旁边的齿轮：

- **Description**：粘贴 `青语 · 高校党团事务与知识科普助手｜本地知识库 + 可选 DeepSeek`
- **Website**：先空着，目标 B 完成后再填
- **Topics**：依次输入 `chatbot`、`rag`、`education`、`nodejs`、`deepseek`，每输一个按回车
- 点 **Save changes**

再点右上角 **Settings** → 左侧 **General** 最下面 **Social preview** → **Upload an image**，选择：

```
party-youth-site\docs\screenshot.png
```

这样别人分享你的仓库链接时，会显示网站截图。

---

# 目标 B：让网站真正能打开

GitHub 只是“展示代码”，不能运行网站。我们要把项目放到 Render 上运行。Render 有免费额度，不需要信用卡（如果它要求绑卡，先停下来告诉我）。

## 第 5 步：注册 Render（约 2 分钟）

1. 打开 <https://render.com>
2. 点 **Get Started** → 选择 **GitHub** 登录
3. 授权 Render 访问你的 GitHub
4. 进入控制台，看到 **New +** 按钮

## 第 6 步：创建 Web Service（约 5 分钟）

1. 点 **New +** → **Web Service**
2. 在仓库列表里找到 `qingyu-party-youth-assistant` → 点 **Connect**
3. 按下表填写：

| 字段 | 填什么 |
|---|---|
| Name | `qingyu` |
| Region | 默认（Singapore 或 Oregon 都可以） |
| Branch | `main` |
| Language / Runtime | **Node** |
| Build Command | `npm install` |
| Start Command | `node server.mjs` |
| Instance Type | **Free** |

4. 找到 **Environment Variables**（环境变量），点 **Add Environment Variable**：
   - Key 填 `HOST`
   - Value 填 `0.0.0.0`
5. 点最下面的 **Create Web Service**

**做到这里应该看到**：进入一个日志页面，日志不断滚动。等 3～5 分钟，出现类似：

```
青语 · 党团事务助手已启动：http://0.0.0.0:8787
```

页面顶部会出现一个网址，类似：

```
https://qingyu-xxxx.onrender.com
```

这就是大家能打开的网站。

## 第 7 步：验收（2 分钟）

1. 点开 Render 顶部那个网址
2. 应该看到红色「青语」首页
3. 在输入框问：`共青团的性质是什么？`
4. 应该出现回答和「依据：共青团的性质」
5. 用手机流量（不连 Wi-Fi）再打开一次，确认外网能访问
6. 回到 GitHub 仓库 → About 齿轮 → 把 Render 网址填进 **Website** → Save

**做到这里，目标 A 和 B 都完成了。**

---

# 以后想改内容怎么办

不用重新上传整个文件夹：

1. 打开 GitHub 仓库
2. 点进 `data` → `kb.mjs`
3. 点右上角铅笔图标 **Edit**
4. 修改文字（比如加一条问答）
5. 点 **Commit changes**
6. Render 会自动重新部署，等 1～2 分钟生效

---

# 常见问题

**Q：一定要用 Render 吗？**
A：不一定。Railway、Fly.io、学校实验室服务器都可以。Render 只是对新手最友好。

**Q：免费额度够比赛用吗？**
A：够。免费实例长时间没人访问会休眠，第一次打开可能要等 30～60 秒，属于正常现象。

**Q：网站能打开，但问答报错？**
A：检查环境变量 `HOST` 是不是 `0.0.0.0`，改完点 **Manual Deploy → Deploy latest commit**。

**Q：Render 部署失败？**
A：点 **Logs** 看最后几行红色报错，截图发我。最常见是 Start Command 写成了 `npm start` 以外的内容，或者仓库里文件在子文件夹。

**Q：我不想公开代码，可以吗？**
A：比赛要求开源的话必须 Public；只想自己用可以选 Private，但 Render 免费版连接私有仓库的权限配置更麻烦。

**Q：GitHub 网页上传和 git 命令有什么区别？**
A：结果一样。网页上传适合一次性发布；以后频繁改代码，再用 GitHub Desktop 或 git 会更方便。

---

# 一张纸流程

```
注册 GitHub
   ↓
New repository（Public，不勾 README）
   ↓
uploading an existing file
   ↓
拖入 party-youth-site 里面的全部内容
   ↓
Commit changes
   ↓
复制仓库链接（目标 A 完成）
   ↓
Render 用 GitHub 登录
   ↓
New Web Service → 选仓库
   ↓
Node / npm install / node server.mjs / Free
   ↓
环境变量 HOST=0.0.0.0
   ↓
Deploy，等 3 分钟
   ↓
打开网址测试（目标 B 完成）
```

---

如果哪一步的页面和你看到的不一样，**直接截图发我**（邮箱、用户名可以打码）。我会告诉你下一步点哪里。
