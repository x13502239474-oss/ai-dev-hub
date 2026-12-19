# AI Dev Hub｜中文 AI 开发者社区 PWA

> **发现 AI 编程的最新讨论、实战经验与开发灵感。**

AI Dev Hub 是一个**零服务器成本、纯静态托管、可安装为原生级 PWA** 的中文 AI 开发者社区聚合平台。面向中文 AI 程序员、独立开发者、Vibe Coding 爱好者与 AI 编程学习者，集中聚合各大中文开发者社区的真实讨论帖与主流 AI 编程开源工具动态。

---

## 1. 项目介绍

- **核心定位**：聚合真实社区讨论（工具实测、模型编程对比、订阅额度讨论、踩坑排错、独立开发与变现、AI Agent / MCP / PWA 实战），而非泛科技新闻站。
- **零服务器成本架构**：
  - 前端：`React 19 + TypeScript + Vite + Tailwind CSS v4`
  - 静态托管：`GitHub Pages`（采用 `HashRouter` + 相对路径，刷新任意详情页永不 404）
  - 定时采集：`GitHub Actions`（每 3 小时自动采集并部署，支持手动触发）
  - 数据存储：`public/data/*.json` 静态 JSON（含按月分片，保留最近 30 天）
  - 用户数据：全部保存在本地浏览器 `IndexedDB`（收藏夹、稍后阅读、阅读历史、手动外链）与 `localStorage`（主题、关注、屏蔽、自定义社区），免注册，支持 JSON 导入导出。
  - PWA：`manifest.webmanifest` + `sw.js` 离线外壳与数据缓存，完整适配 iPhone 刘海屏 / Dynamic Island / Home Indicator。
- **100% 真实数据原则**：严禁 AI 编造帖子、作者、评论与互动量；无法自动接入的平台诚实标为 C 类手动访问，并提供社区快捷入口、关键词搜索入口与本地外链收藏功能。

---

## 2. 项目目录结构

```text
ai-dev-hub/
├── .github/
│   └── workflows/
│       ├── collect-and-deploy.yml   # 每 3 小时定时采集 + 数据有变化时自动部署 Pages
│       └── deploy-pages.yml         # 代码推送至 main 时执行测试、构建并部署 Pages
├── config/
│   ├── sources.json                 # 数据源配置清单（A/B/C/D 等级与快捷入口）
│   ├── keywords.json                # AI 工具、大模型、开发词、体验词与排除词典
│   └── categories.json              # 23 个开发实战分类与热门讨论主题规则
├── public/
│   ├── data/                        # 采集生成的正式静态 JSON 数据（posts/projects/digest 等）
│   ├── icons/                       # SVG 与 PNG PWA 图标（192/512/maskable/apple-touch-icon）
│   ├── manifest.webmanifest         # PWA 应用清单（兼容 GitHub Pages 子路径）
│   └── sw.js                        # Service Worker（离线阅读与更新提示）
├── scripts/
│   ├── classifiers/classifier.mjs   # 本地规则分类与相关度评分引擎（零付费 API）
│   ├── lib/                         # 安全 HTTP 请求、HTML 清洗、RSS/Atom 解析
│   ├── processors/                  # 去重合并、跨平台归一化热度、每日简报生成
│   ├── sources/                     # 各社区独立适配器（失败隔离）
│   ├── collect.mjs                  # 采集总入口
│   └── probe-sources.mjs            # 数据源连通性检测脚本
├── src/
│   ├── components/                  # 响应式三栏/单栏布局、帖子卡片、手动外链弹窗、右侧栏
│   ├── hooks/                       # 页面返回滚动位置恢复 Hook
│   ├── pages/                       # 首页/热门/工具/模型/实战/开源/简报/社区/搜索/详情/收藏/设置等 20+ 页面
│   ├── services/                    # 静态 JSON 拉取与 IndexedDB 本地存储服务
│   ├── stores/                      # 全局状态、主题、关注屏蔽、PWA 安装与更新监听
│   ├── styles/                      # Tailwind CSS v4 与 iPhone safe-area 样式
│   ├── types/                       # TypeScript 类型定义
│   └── utils/                       # 本地时区时间格式化、安全外链校验、分级标签
├── tests/
│   └── pipeline.test.mjs            # Vitest 单元测试（清洗、分类、去重、热度、简报）
├── index.html
├── package.json
└── vite.config.ts
```

---

## 3. 本地运行方法

### 环境要求

- Node.js 20+（推荐 22 LTS）
- npm 10+
- Git

### 通用启动步骤

```bash
npm install
npm run collect   # 可选：立即从各平台拉取最新真实数据
npm run dev       # 启动开发服务器（默认 http://localhost:5173）
```

### 运行测试与生产构建预览

```bash
npm test          # 执行 Vitest 单元测试
npm run build     # TypeScript 类型检查 + Vite 生产构建
npm run preview   # 本地预览生产构建与 PWA 行为
```

---

## 4. Windows 启动命令（PowerShell）

在 Windows PowerShell 中进入项目目录并启动：

```powershell
cd "C:\Users\1\.gemini\antigravity\scratch\ai-dev-hub"
npm install
npm run collect
npm run dev
```

生产构建与本地验证：

```powershell
npm test
npm run build
npm run preview
```

---

## 5. GitHub 仓库创建方法

1. 登录 [GitHub](https://github.com/)，点击右上角 **New repository**。
2. 填写仓库名称（例如 `ai-dev-hub`），**务必选择 Public（公开仓库）**，以免费使用 GitHub Pages 与公开仓库免费 GitHub Actions 额度。
3. 不要勾选初始化 README，点击 **Create repository**。
4. 在本地项目目录执行推送（将 `<你的用户名>` 替换为实际 GitHub 账号）：

```powershell
cd "C:\Users\1\.gemini\antigravity\scratch\ai-dev-hub"
git init
git branch -M main
git add .
git commit -m "feat: initial AI Dev Hub PWA release"
git remote add origin https://github.com/<你的用户名>/ai-dev-hub.git
git push -u origin main
```

---

## 6. GitHub Pages 部署方法

1. 打开你的 GitHub 仓库 → **Settings** → 左侧 **Pages**。
2. 在 **Build and deployment → Source** 中选择 **GitHub Actions**（不要选 Deploy from a branch）。
3. 推送 `main` 分支后，`.github/workflows/deploy-pages.yml` 会自动执行测试、以 `/<仓库名>/` 作为 `VITE_BASE_PATH` 构建静态文件并发布。
4. 发布完成后，访问 `https://<你的用户名>.github.io/ai-dev-hub/` 即可使用。

---

## 7. GitHub Actions 配置方法

为了让定时采集工作流能够自动把更新后的 `public/data/*.json` 提交回仓库并触发部署：

1. 打开仓库 → **Settings** → **Actions** → **General**。
2. 滑动到 **Workflow permissions**：
   - 选择 **Read and write permissions**。
   - 点击 **Save**。
3. 不需要配置任何付费 API 密钥或个人 PAT；工作流默认使用内置 `GITHUB_TOKEN`（自动提升 GitHub API 限额至 1,000 次/小时，且绝不会写入前端构建产物）。

---

## 8. 自动更新机制

- **定时采集与联动部署**：`.github/workflows/collect-and-deploy.yml` 每 3 小时运行一次（`15 */3 * * *`）。
  - `collect` 任务执行 `npm run collect`，逐个运行独立数据源适配器，单个平台失败自动隔离并保留上一次成功的数据。
  - 若 `public/data/` 无实质内容变化，**不会产生空提交，也不会重复构建**。
  - 若有新数据，以 `[skip ci]` 提交至仓库，并由同一工作流内的 `deploy` 任务直接构建发布到 GitHub Pages，彻底解决默认 `GITHUB_TOKEN` 推送不触发其他工作流的问题，同时避免循环触发。
- **手动触发更新**：打开仓库 **Actions** → 选择 **Collect Real Data & Deploy Pages** → 点击 **Run workflow** 即可立即拉取最新数据并发布。
- **页面内刷新按钮说明**：网站顶部的刷新图标用于从 GitHub Pages 重新加载已发布的最新静态 JSON 快照，不会在浏览器中直接运行后台爬虫。

---

## 9. 数据源接入状态

所有数据源状态均实时记录在 `public/data/source-status.json` 中，并在站内「数据源状态」页面公开展示：

| 平台 | 分类 | 接入等级 | 接入方式与实测说明 |
| :--- | :--- | :--- | :--- |
| 稀土掘金 | 社区讨论 | **A 类 · 已自动接入** | 公开 AI/前端/后端分类流 + 沸点社区讨论 JSON 接口（含真实赞/评/浏览） |
| 思否 SegmentFault | 社区讨论 | **A 类 · 已自动接入** | 官方公开 Atom RSS（`segmentfault.com/feeds`） |
| CSDN | 社区讨论 | **A 类 · 已自动接入** | 公开热榜 JSON 接口，经 AI 编程高相关度过滤 |
| 开源中国 OSCHINA | 社区讨论 | **A 类 · 已自动接入** | 官方公开 RSS（`oschina.net/news/rss`） |
| 博客园 | 社区讨论 | **A 类 · 已自动接入** | 官方公开 Atom RSS（`feed.cnblogs.com/blog/sitehome/rss`） |
| 电鸭社区 | 社区讨论 | **A 类 · 已自动接入** | 官方公开 JSON 接口（国内独立开发者社区，自动过滤纯招聘帖） |
| Ruby China | 社区讨论 | **A 类 · 已自动接入** | 官方公开 v3 JSON API（开发者与产品上线分享） |
| 少数派 | 社区讨论 | **B 类 · 有限接入** | 官方公开 RSS（仅提供标题、摘要与链接，无互动数） |
| InfoQ 中文 | 社区讨论 | **B 类 · 有限接入** | 官方公开 RSS（仅提供标题、摘要与链接） |
| 阮一峰科技爱好者周刊 | 社区讨论 | **B 类 · 有限接入** | 官方公开 Atom RSS |
| V2EX | 社区讨论 | **A / D 类（视网络环境）** | 已接入官方免鉴权 API 与 XML；国内本地直连可能超时自动标 D 类，GitHub Actions 海外节点可自动拉取 |
| Linux DO | 社区讨论 | **A / D 类（视网络环境）** | 已接入官方 `latest.rss` / `top.rss`；遇网络超时或 Cloudflare 403 不绕过校验，自动标 D 类并保留快捷入口 |
| 小黑盒 AI 专区 | 社区讨论 | **C 类 · 手动访问** | 实测移动端接口需 App 签名鉴权；提供 AI 专区/关键词快捷入口与手动保存外链 |
| 百度贴吧 | 社区讨论 | **C 类 · 手动访问** | 实测返回 HTTP 403 安全校验；提供 AI编程/Cursor/Claude/DeepSeek 等贴吧直达入口与手动收藏 |
| 魔搭社区 ModelScope | 社区讨论 | **C 类 · 手动访问** | 实测接口需 CSRF Token；提供模型库/创空间快捷入口与手动收藏 |
| 知乎 | 社区讨论 | **C 类 · 手动访问** | 接口需登录签名；提供主题搜索快捷入口与手动收藏 |
| GitHub 官方 API | 开源项目 | **A 类 · 已自动接入** | 独立追踪 Codex、Claude Code、Gemini CLI、Cline、Roo Code、OpenCode、Aider、MCP Servers 等仓库与 Release |
| HelloGitHub | 开源项目 | **A 类 · 已自动接入** | 官方公开精选 JSON API（中文开源项目摘要与 Star） |

---

## 10. 新增社区的方法

1. 在 `config/sources.json` 的 `sources` 数组中添加新平台元数据（指定 `id`、`name`、`tier`、`enabled`、`url`、`searchUrlTemplate` 等）。
2. 如果是 RSS / Atom 源，可在 `scripts/sources/rss-sources.mjs` 中新增一个导出函数；如果是 JSON 接口，在 `scripts/sources/` 中新建独立适配器文件。
3. 在 `scripts/collect.mjs` 的 `COMMUNITY_ADAPTERS` 映射表中注册新适配器。
4. 本地执行 `npm run collect` 验证实际返回与分类效果，提交并推送到 GitHub 即可生效。

---

## 11. 新增关键词的方法

1. 编辑 `config/keywords.json`：
   - `tools`：新增 AI 编程工具及其大小写不敏感中英文别名（`aliases`）。
   - `models`：新增大模型系列及别名。
   - `strongAiCodingSignals` / `secondaryDevSignals`：调整主题相关度评分信号词。
   - `excludePatterns`：新增需要过滤的营销、招聘、广告排除词。
2. 编辑 `config/categories.json` 可扩展开发实战分类与热门讨论主题。
3. 运行 `npm test` 验证分类规则无误后，再执行 `npm run collect`。

---

## 12. 更新失败的排查方法

1. 查看站内「数据源状态」页面，或直接查看 `public/data/source-status.json` 中对应平台的 `lastError` 字段。
2. 在本地运行 `npm run probe` 检查各站点连通性。
3. 在 GitHub 仓库 **Actions** 页面查看失败的运行日志：
   - 若提示 `403` / `429` / `安全验证`：说明目标站点加强了访问限制，请遵守平台规则，将 `config/sources.json` 中对应平台的 `enabled` 设为 `false`、`tier` 改为 `"C"`。
   - 若提示 `git push` 权限不足：请确认仓库 **Settings → Actions → General → Workflow permissions** 已开启 **Read and write permissions**。
   - 若 GitHub Actions 定时任务长时间未运行：公开仓库超过 **60 天没有任何代码提交** 时，GitHub 会自动暂停 scheduled workflows。只需进入仓库 **Actions** 页面点击 **Enable workflow** 按钮，或手动触发一次 `Run workflow` 即可恢复。

---

## 13. PWA 安装方法

- **iPhone / iPad（Safari）**：打开线上 GitHub Pages 链接 → 点击底部「分享」按钮 → 选择「添加到主屏幕」→ 点击「添加」。页面已针对刘海屏、Dynamic Island 与底部 Home Indicator 做好安全区适配。
- **Android（Chrome / Edge）**：点击右上角菜单或顶部安装横幅 → 点击「安装应用」。
- **Windows / macOS（Chrome / Edge）**：点击地址栏右侧的「安装 AI Dev Hub」图标，即可在独立桌面窗口运行并支持离线阅读已缓存帖子与本地收藏。

---

## 14. 免费使用限制

- **GitHub Pages**：公开仓库免费托管，建议站点构建体积控制在 1GB 以内、月流量 100GB 以内、每小时构建不超过 10 次。
- **GitHub Actions**：公开仓库使用标准 `ubuntu-latest` 运行器免费；定时 `cron` 在高峰期可能存在几分钟至数十分钟的官方队列延迟；连续 60 天无提交活动会自动暂停定时任务（需手动重新启用）。
- **GitHub API**：未认证本地采集限额 60 次/小时；在 GitHub Actions 中自动注入 `GITHUB_TOKEN` 后提升至 1,000 次/小时。
- **跨设备同步**：由于零后端与免注册架构，收藏与设置保存在本机浏览器，不提供云端实时同步；换机请使用「设置 → 导出/导入个人数据 JSON」。

---

## 15. 数据隐私与版权说明

- **隐私保护**：本站无任何后端追踪与账号系统，您的收藏夹、稍后阅读、阅读历史、搜索记录、关注与屏蔽规则全部存储在您的本地设备中，绝不会上传至 GitHub 仓库或任何第三方服务器。
- **版权尊重**：本站仅展示各公开社区的帖子标题、作者、发布时间与简短摘要，不复制整篇受版权保护的正文与评论；每条内容均醒目标注原始来源并提供「前往原社区查看完整讨论」外链。
- **合规采集**：严格遵守各平台公开接口策略，不绕过登录墙、不破解验证码、不采集私密帖子。如某平台或原作者希望移除链接，请通过仓库 Issue 联系或在配置中禁用对应数据源。
