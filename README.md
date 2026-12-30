# dsh-ai-accounts

[![icon](icon.svg)](icon.svg)

**AI 账号中心** — 给每个 QQ 机器人 / AI 一份独立的网页能力、社交账号、资料库和专属指令，在 DSH 侧栏里直接管理。

这个 DSH 插件适合“同一个 DSH 里养着多只 QQ AI / 官方机器人”的场景：每只 AI 可以单独开关网页搜索、HTTP 阅读、内置无头浏览器，单独维护社交账号、文档资料库和触发指令。它不负责连接 QQ，QQ 收发仍由 `dsh-qq-onebot` 等通道插件完成。

每次版本的更新说明见 [CHANGELOG.md](CHANGELOG.md)。插件主页（公开索引）：https://laptop-6u5k844t.tail317928.ts.net:9443/ — 本插件的在线介绍与更新日志：https://laptop-6u5k844t.tail317928.ts.net:9443/dsh-ai-accounts.html

GitHub Pages 备用地址（Actions 恢复后可用）：https://dreamer-player.github.io/dsh-ai-accounts/

## 安装

DSH 插件市场（发布 npm 包后）：

```powershell
dsh plugin --profile web add dsh-ai-accounts
```

GitHub 源码：

```powershell
dsh plugin --profile web add github:Dreamer-Player/dsh-ai-accounts
```

桌面版可以在 **设置 → 插件** 里安装，或者在本地目录确认后用插件管理器添加。

## 能做什么

- **侧栏管理页**：账号列表、单个账号编辑、搜索测试、未保存草稿恢复。
- **每 AI 独立能力**：网页搜索、HTTP 链接阅读、内置数据模式浏览器分别开关；新账号默认全部关闭，避免误触发消耗。
- **AI 工具**：
  - `ai_web_search`：搜索公开网页，返回摘要和来源。
  - `ai_web_read`：用宿主配置的 web 服务读取 HTTP 页面正文。
  - `ai_browser`：用本机 Edge/Chrome 的无头浏览器加载 JS 页面，可点击、填写、滚动，返回正文、链接和表单控件。
  - `ai_account`：读取/补充资料库、增删社交账号。
- **资料库**：后台上传/粘贴文档，AI 可以把工作区里的文件加入资料库；也可以把资料库文件路径交给 QQ 渠道的 `qq_send_file` 发回。
- **专属指令**：每个账号配置触发词、匹配方式和处理方式。它们是模型提示层，不是硬拦截；QQ 插件自己的本地指令仍优先。
- **多宿主共享**：账号数据默认放在 `$DSH_HOME/ai-accounts`，不同 profile 装了同一个插件就读同一份。
- **隐私与安全**：内置浏览器只访问公开 `http(s)`，拒绝本机/局域网地址和密码框，不返回截图，默认不保存登录态。
- **按 QQ 号匹配**：接入 `dsh-qq-onebot` 时，会从它的会话记录识别当前 QQ 会话属于哪只机器人，优先用账号里的 QQ 号匹配；匹配不到再回退工作目录。

## 账号怎么匹配

按以下顺序找当前会话对应的账号：

1. 插件配置里固定的 `accountId`（可选，强制绑定）。
2. **QQ 号 / 机器人 ID**：`dsh-qq-onebot` 会把 QQ 会话的机器人 ID 记录在 `$DSH_HOME/dsh-qq*/session-state.json`。插件只读这份映射来识别当前会话属于哪只 bot，再和账号的 QQ 号比对。
3. **工作目录**：QQ 号无法识别时，用 `workspace` 包含当前会话 cwd 的账号。

所以用 `dsh-qq-onebot` 时，QQ 号填对就能匹配上，工作目录只是安全回退。换用其它 QQ 适配器，或者 `dsh-qq` 还没写出会话记录时，仍然可以用工作目录或 `accountId`。`dsh-qq` 的数据不在 `$DSH_HOME` 下时，可以在插件配置里设置 `qqStateRoot`。

## 自动读网页

默认关闭；确认云上 DSH 与浏览器稳定后，在插件配置里设 `autoRead: true` 再开启。开启后，当前账号启用了网页搜索、HTTP 阅读或内置浏览器时，插件会把“搜一下”和“打开原文”接起来，不需要给每个账号写触发指令：

- 搜索工具（`web_search`、`multi_search`、`platform_search`、`ai_web_search` 等）返回后，自动打开前 1 个来源，把正文附在同一个工具结果里。
- 读取工具（`web_fetch`、`ai_web_read` 等）在 `autoUseBrowser: true` 且账号开启内置浏览器时，会用无头浏览器重新读取，返回更完整的正文。
- 自动读取在 `autoUseBrowser: true` 且账号开启内置浏览器、本机可用时优先用浏览器，否则用 HTTP 阅读。
- AI 正常调用原生 `web_search` / `web_fetch` 也能触发；不必先学会 `ai_*` 工具名。

插件配置项：

- `autoRead`：总开关，默认 `false`（0.3.1 起；确认宿主稳定后再开）。
- `autoUseBrowser`：手动读页时自动用浏览器，默认 `false`（0.3.2 起；默认先用 HTTP，避免无头浏览器开销）。
- `autoReadPages`：每次搜索最多自动读几个来源，默认 `1`，范围 1–5。
- `autoReadChars`：每篇自动读入的正文字符数上限，默认 `3000`。
- `groupSearchRequiresMention`：群聊里只有当前消息明确 @ 机器人时才允许网页搜索/读页/浏览器，默认 `true`。
- `maxSearchesPerTurn`：同一条用户消息最多允许几次付费搜索，默认 `1`；`0` 表示不限制。原生 `web_search` 一次带多个 `queries` 会按查询数计费。

## 省额度与群聊默认

- 新账号的网页能力默认**全部关闭**（搜索、HTTP 阅读、内置浏览器）；需要用时在侧栏手动打开。
- 群聊里的消息如果没 @ 当前机器人，网页工具会被权限层拦住，不会自动搜索；避免群友闲聊也触发搜索。
- 同一条用户消息默认只允许 1 次付费搜索；第二次会被拦住，让模型用已有结果回答。确实需要多搜，可把 `maxSearchesPerTurn` 调高。
- 自动读页默认关闭；即使打开，也只补 1 个来源、3000 字。
- 账号提示要求模型只在用户明确要求查资料或必须依赖最新外部信息时才搜索，不要为闲聊、复述或“顺手查一下”搜索。

## 它不做什么

- 不连接 QQ，也不实现 QQ 官方机器人协议；需要搭配你自己的通道插件（例如 `dsh-qq-onebot`）。
- 社交账号目前是资料登记，不是自动登录/发帖/私信平台。
- `ai_browser` 不保存社交平台登录态；登录后的社交账号操作需要额外的授权流程。
- 专属指令不会绕过模型强行拦截消息。
- 内置浏览器依赖本机 Edge / Chrome；可用插件配置里的 `browserPath` 指定其它 Chromium 可执行文件。

## 兼容与运行要求

- DSH `>= 0.2.0`，Node `>= 22`。
- 内置浏览器需要 Microsoft Edge 或 Google Chrome。
- 网页搜索/阅读底层使用 DSH 的 `web` 服务；需要有一个已注册的 web provider。若“测试搜索”报 `configured web provider "ddg" is not registered`，说明当前 DSH profile 的 provider 指向 `ddg`，但没安装/启用注册它的 `dsh-free-search`。在报错的那个 profile 安装并启用 `dsh-free-search` 后重启宿主，或在 DSH 里换成一个已注册的 web provider。
- 主要开发和测试环境：Windows。浏览器自动探测同时包含 macOS/Linux 的常见 Chrome/Chromium 路径。

## 隐私与数据

运行数据不在本仓库里：

- 默认目录：`$DSH_HOME/ai-accounts`（Windows 通常是 `C:\Users\<用户名>\.dsh\ai-accounts`）
- `registry.json` 里有账号、QQ 号/机器人 ID、社交账号、文档元数据。
- `docs/` 里有资料库文件。
- 内置浏览器每次调用使用临时资料目录，不保存登录态。

**不要把那个数据目录提交到 Git。** 仓库里的 `.gitignore` 也忽略了 `ai-accounts/`、日志和本地配置。

## 演示：真实调用输出（节选）

`ai_browser` 在 QQ 工作区的 Agent 中实际打开公开页面：

```text
# Example Domain
URL: https://example.com/
该域名仅用于文档示例，无需获得许可。这并非一项服务，请勿将其用于测试和监控目的。
可点击链接：
- Learn more -> https://iana.org/help/example-domains
```

`ai_web_search` / `ai_web_read` 也已通过真实搜索和读页调用测试；账号测试与浏览器安全检查见 `npm test`。

## 能力分类

工具与能力（`tools`）——网络与 API、数据处理。

## 收录声明

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

## 反馈与问题

- 仓库：<https://github.com/Dreamer-Player/dsh-ai-accounts>
- 问题：<https://github.com/Dreamer-Player/dsh-ai-accounts/issues>

## 许可证

MIT，见 [LICENSE](LICENSE)。
