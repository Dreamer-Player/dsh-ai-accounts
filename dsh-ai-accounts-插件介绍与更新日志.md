# dsh-ai-accounts · AI 账号中心

当前版本：**0.3.3**  
更新日期：2026-12-31  
适用：DeepSeek Harness（DSH）≥ 0.2.0，Node ≥ 22，Windows / macOS / Linux

- GitHub：https://github.com/Dreamer-Player/dsh-ai-accounts
- npm：https://www.npmjs.com/package/dsh-ai-accounts
- DSH 插件市场：https://dsh-plugin.org/zh/plugins/dreamer-player/dsh-ai-accounts

---

## 一、它是什么

**dsh-ai-accounts（AI 账号中心）** 是给同一个 DSH 里的多只 QQ 机器人 / 官方机器人使用的账号管理插件。

它不负责连接 QQ，QQ 消息收发仍由 `dsh-qq-onebot` 等通道插件完成。本插件负责给每个 QQ 号 / 机器人 ID 匹配一份独立账号配置，并把网页能力、社交账号、资料库和专属指令按账号区分开。

典型场景：

- 同一个 DSH 里同时养着 QQ 机器人 A、QQ 机器人 B；
- A 只允许查资料，B 允许读网页；
- 每只机器人只有自己的资料库和触发词；
- 群聊里不想让它每次都自动搜索，避免搜索额度被悄悄用掉。

## 二、能做什么

- **侧栏账号管理**：账号列表、编辑、搜索测试、未保存草稿恢复。
- **每 AI 独立网页能力**：搜索、HTTP 阅读、内置无头浏览器分别开关。
- **4 个 AI 工具**：
  - `ai_web_search`：搜索公开网页，返回摘要和来源。
  - `ai_web_read`：用宿主配置的 web 服务读取 HTTP 页面正文。
  - `ai_browser`：用本机 Edge/Chrome 的无头浏览器加载 JS 页面，可点击、填写、滚动，返回正文、链接和表单控件。
  - `ai_account`：读取/补充资料库、增删社交账号。
- **按 QQ 号匹配**：从 `dsh-qq` 的 `session-state.json` 识别当前 QQ 会话属于哪只机器人，再按账号的 QQ 号匹配；匹配不到时回退工作目录。
- **资料库**：后台上传/粘贴文档，也支持把工作区文件加入资料库。
- **专属指令**：每个账号可以配置触发词、匹配方式和处理方式。它们是提示层，不是硬拦截；QQ 插件自己的本地指令仍然优先。
- **多宿主共享**：账号数据默认放在 `$DSH_HOME/ai-accounts`，同一台机器上的 DSH profile 共用。
- **隐私与安全**：内置浏览器只访问公开 `http(s)`，拒绝本机/局域网地址和密码框，默认不保存登录态、不返回截图。
- **省额度**：新账号默认关闭网页能力；群聊未 @ 不搜索；同一条用户消息默认最多 1 次付费搜索。

## 三、安装

DSH 插件市场 / npm：

```powershell
dsh plugin --profile web add dsh-ai-accounts
```

从 GitHub 源码安装：

```powershell
dsh plugin --profile web add github:Dreamer-Player/dsh-ai-accounts
```

桌面版也可以在 **设置 → 插件** 里安装，或者通过插件管理器从本地目录添加。

网页搜索依赖 DSH 的 web provider。如果测试搜索时报：

```text
configured web provider "ddg" is not registered
```

说明当前 DSH profile 的 provider 指向 `ddg`，但没有注册它的 `dsh-free-search`。在报错的那个 profile 安装并启用 `dsh-free-search`，或切换到一个已注册的 web provider，然后重启宿主。

## 四、当前默认策略（0.3.3）

| 配置 | 默认值 | 说明 |
|---|---|---|
| `autoRead` | 关闭 | 搜索后不自动读来源正文，确认稳定后再手动开启 |
| `autoUseBrowser` | 关闭 | 手动读页默认走 HTTP，不自动启动无头浏览器 |
| `autoReadPages` / `autoReadChars` | 1 / 3000 | 即使打开自动读页，也只补 1 个来源、最多 3000 字 |
| 新账号网页开关 | 全关 | 搜索、HTTP 阅读、内置浏览器默认都不勾选 |
| `groupSearchRequiresMention` | 开启 | 群聊当前消息没有被 @ 时，拦住所有网页工具 |
| `maxSearchesPerTurn` | 1 | 同一条用户消息默认最多 1 次付费搜索；`0` 表示不限制 |

补充说明：

- 原生 `web_search` 一次带多个 `queries`，会按查询数量计入次数。
- `cache_search` / `free_search_test` 不计入付费搜索次数。
- 群聊历史里旧的 @ 不会为新消息授权；`@全体成员` 不算 @。
- 群聊身份优先读 `dsh-qq` 的 `session-state.json` 里的 `group` scope，读不到再看 cwd 是否在 `群_*` 目录。
- 现有账号的网页开关不会被静默改掉；群聊 @ 限制和每消息搜索上限会立即生效。

## 五、更新日志

### 0.3.3 — 2026-12-31

- 群聊身份判断改为优先读取 `dsh-qq` 的 `session-state.json` 里的 `group` scope，再回退到 `群_*` 工作目录。
- 即使 QQ 会话没有使用按 peer 隔离的工作目录（例如关闭了 `isolateByPeer`），群聊“没被 @ 不允许搜索”的规则仍然生效。
- 补充 scope 解析与群聊 fallback 的测试。

### 0.3.2 — 2026-12-31

- 新增 `groupSearchRequiresMention`：群聊里只有当前消息明确 @ 机器人时，才允许使用网页搜索、读链接和浏览器工具。
- 新增 `maxSearchesPerTurn`：同一条用户消息默认最多 1 次付费搜索；原生 `web_search` 的多个 `queries` 按查询数计数，`cache_search` / `free_search_test` 不计数。
- 群聊历史里旧的 @ 不再为新消息授权；`@全体成员` 不算 @。
- 新账号的搜索、HTTP 阅读、内置浏览器默认全部关闭。
- `autoUseBrowser` 默认关闭；自动读页默认 1 个来源、最多 3000 字。
- 账号提示词加入“搜索按次消耗额度”的提醒，不要为闲聊、复述或确认而搜索。

### 0.3.1 — 2026-12-30

- 自动读页改为默认关闭（`autoRead: false`），确认宿主环境和浏览器稳定后再手动开启。
- 自动读页说明和 UI 提示同步调整为“开启自动读页后”。
- 文档增加 `configured web provider "ddg" is not registered` 的排查说明。

### 0.3.0 — 2026-12-30

- 搜索后自动读来源：`web_search`、`multi_search`、`platform_search`、`ai_web_search` 等成功后，自动读取来源正文并附在同一个结果里。
- 读取工具在账号开启浏览器时，可回退到内置无头浏览器重新读取。
- 新增 `autoRead`、`autoUseBrowser`、`autoReadPages`、`autoReadChars`。
- `research`、缓存搜索和测试工具不重复做自动读页。

### 0.2.0 — 2026-12-30

- 按 QQ 号 / 机器人 ID 匹配账号：从 `dsh-qq-onebot` 的 `$DSH_HOME/dsh-qq*/session-state.json` 读取 QQ 会话对应的机器人 ID。
- 匹配不到 QQ 号时，再回退到工作目录匹配。
- 侧栏的 QQ 号和工作目录提示改为“QQ 号优先”。
- 新增 `src/qq-identity.js` 与对应测试。

### 0.1.0 — 2026-12-30

- 第一个公开版本：DSH 侧栏的 AI 账号中心，给同一个 DSH 里的多只 QQ AI / 官方机器人分别维护账号配置。
- 每个账号独立开关网页搜索、HTTP 阅读、内置无头浏览器。
- 提供 `ai_web_search`、`ai_web_read`、`ai_browser`、`ai_account` 四个工具。
- 社交账号资料登记、文档资料库、专属触发指令。
- 内置浏览器安全约束、多 profile 共享数据、完整 README 与测试。

## 六、它不做什么

- 不连接 QQ，也不实现 QQ 官方机器人协议；QQ 收发由 `dsh-qq-onebot` 等通道插件完成。
- 社交账号只是资料登记，不是自动登录、发帖、私信平台。
- 内置浏览器不保存社交平台登录态；登录后的操作需要额外授权流程。
- 专属指令是提示层，不是硬拦截；`dsh-qq` 自己的本地指令仍然优先。
- 账号数据默认在 `$DSH_HOME/ai-accounts`，不要提交到 Git。

## 七、设计手记

这个插件最开始要解决的是“多只 QQ AI 共用一个 DSH 时，别把账号能力和资料混在一起”。后来真正踩到的坑却是成本和稳定性：搜索会消耗额度，自动读页会放大消耗，群聊里不请自来的搜索尤其贵。所以现在的默认值整体偏保守：花钱的能力默认关，群聊没有被 @ 不搜索，同一条消息默认只搜一次。

小站的页面也是一样的思路。原本想把它做成一个很重的门户，后来改成数据驱动的纯静态页面，插件各自在自己的仓库里成长。这次网页托管折腾很久之后，我决定把正式内容回到文字版：维护成本低，不依赖某台电脑常开，也不依赖某个平台的构建队列，别人直接打开 GitHub 就能看。

如果以后还要做展示页，可以再基于这份文字版生成；文字版本身不依赖任何服务。

---

**维护者：Dreamer**  
**仓库：** https://github.com/Dreamer-Player/dsh-ai-accounts
