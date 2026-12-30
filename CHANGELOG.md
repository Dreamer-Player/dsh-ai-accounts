# 更新日志

本文件记录 `dsh-ai-accounts` 每次版本更新的说明。当前最新版本：**0.3.3**。

- 仓库：https://github.com/Dreamer-Player/dsh-ai-accounts
- npm：https://www.npmjs.com/package/dsh-ai-accounts
- DSH 插件市场：https://dsh-plugin.org/zh/plugins/dreamer-player/dsh-ai-accounts

## [0.3.3] - 2026-12-31

### 修复

- 群聊身份判断改为优先读取 `dsh-qq` 的 `session-state.json` 里的 `group` scope，再回退到 `群_*` 工作目录。
- 即使 QQ 会话没有使用按 peer 隔离的工作目录（例如关闭了 `isolateByPeer`），群聊“没被 @ 不允许搜索”的规则仍然生效。
- 补充了 scope 解析与群聊 fallback 的测试。

## [0.3.2] - 2026-12-31

### 新增

- `groupSearchRequiresMention`：群聊里只有当前消息明确 @ 机器人时，才允许使用网页搜索、读链接和浏览器工具，默认开启。
- `maxSearchesPerTurn`：同一条用户消息允许的付费搜索次数，默认 `1`；`0` 表示不限制。原生 `web_search` 的多个 `queries` 按查询数计数，`cache_search` / `free_search_test` 不计数。
- 账号提示词里加入“搜索按次消耗额度”的提醒，要求模型不要为了闲聊、复述或确认而搜索。
- 群聊历史里旧的 @ 不会为新消息授权；`@全体成员` 不算 @。

### 变更

- 新账号的搜索、HTTP 阅读、内置浏览器默认全部关闭。
- 自动读页默认仍为关闭；`autoUseBrowser` 默认改为 `false`，手动读页也默认先走 HTTP。
- 即使打开自动读页，默认也只读 1 个来源、最多 3000 字。
- 群聊身份判断先用 `群_*` 工作目录；0.3.3 增加了 QQ 会话状态 fallback。

## [0.3.1] - 2026-12-30

### 变更

- 自动读页改为默认关闭（`autoRead: false`），确认宿主环境和浏览器稳定后再手动开启。
- 自动读页的说明同步调整，UI 里相关提示改为“开启自动读页后”。

### 文档

- 增加 `configured web provider "ddg" is not registered` 的排查说明：在当前 DSH profile 安装并启用 `dsh-free-search`，或切换到已注册的 web provider。

## [0.3.0] - 2026-12-30

### 新增

- 搜索后自动读来源：`web_search`、`multi_search`、`platform_search`、`ai_web_search` 等工具成功后，自动读取来源正文并附在同一个结果里。
- 读取工具在账号开启浏览器时，可回退到内置无头浏览器重新读取。
- 新增配置：`autoRead`、`autoUseBrowser`、`autoReadPages`、`autoReadChars`。
- 新增自动读页的测试与文档。

### 说明

- 自动读页默认读取前 2 个来源、每篇最多 6000 字；该默认值后来在 0.3.1 / 0.3.2 收紧。
- `research`、缓存搜索和测试工具不重复做自动读页。

## [0.2.0] - 2026-12-30

### 新增

- 按 QQ 号 / 机器人 ID 匹配账号：从 `dsh-qq-onebot` 的 `$DSH_HOME/dsh-qq*/session-state.json` 读取 QQ 会话对应的机器人 ID，优先匹配账号的 QQ 号。
- 匹配不到 QQ 号时，再回退到工作目录匹配。
- 侧栏的 QQ 号和工作目录提示改为“QQ 号优先”。
- 新增 `src/qq-identity.js` 与对应测试。

### 说明

- QQ 身份匹配按会话进行，只读 `session-state.json` 中的映射，不读取消息内容或令牌。
- 没有 QQ 会话记录时，仍然可以用工作目录或固定 `accountId`。

## [0.1.0] - 2026-12-30

### 新增

- 第一个公开版本：DSH 侧栏的 **AI 账号中心**，给同一个 DSH 里的多只 QQ AI / 官方机器人分别维护账号配置。
- 每个账号独立开关网页搜索、HTTP 阅读、内置无头浏览器。
- 提供 4 个 AI 工具：`ai_web_search`、`ai_web_read`、`ai_browser`、`ai_account`。
- 社交账号资料登记、文档资料库、专属触发指令。
- 内置浏览器安全约束：只访问公开 http(s)、拒绝本机/局域网地址、默认不保存登录态、不返回截图。
- 账号数据放在 `$DSH_HOME/ai-accounts`，多个 profile 共享。
- 完整 README、设计说明、测试与 npm/GitHub 安装方式。

### 初始能力

- 账号匹配最初按工作目录和固定 `accountId`；QQ 号匹配在 0.2.0 加入。
- 自动读页、群聊 @ 限制和单条消息搜索上限分别在 0.3.0、0.3.2 加入。
