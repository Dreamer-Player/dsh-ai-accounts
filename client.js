/**
 * AI account center — Client half.
 *
 * A management page, not a second application: it lives in the sidebar and
 * main slots and talks to the Host through the same-origin /api/ai-accounts
 * bridge. All UI text is registered as a plugin-owned client locale namespace.
 */

window.__ModuleLoader__.load({
  id: 'dsh-ai-accounts',
  factory(require) {
    const module = { exports: {} }
    const exports = module.exports
    const React = require('react')
    const { createElement: h, useEffect, useLayoutEffect, useMemo, useRef, useState } = React
    const API = '/api/ai-accounts'
    const NS = 'dsh-ai-accounts'

    const UI_ZH = {
      panelLabel: 'AI 账号',
      title: 'AI 账号中心',
      subtitle: '每个 QQ 机器人一份档案：网页能力、社交账号、资料库、专属指令。',
      boundary: '这里只管理账号档案和 AI 能力；QQ 收发消息仍由对应的机器人通道插件负责。',
      refresh: '刷新',
      refreshing: '刷新中…',
      newAccount: '新建账号',
      accounts: '账号',
      noAccounts: '还没有 AI 账号',
      noAccountsHint: '先加一只 QQ 机器人：填 QQ 号或官方机器人 ID；接入 dsh-qq-onebot 时优先按 QQ 号匹配，工作目录作为回退。',
      createFirst: '新建第一个账号',
      dataDirLabel: '数据目录',
      accountCount: '{0} 个账号',
      selectAccount: '从左边选一个账号',
      selectAccountHint: '这里会显示它的网页能力、社交账号、资料库和指令。',
      docsShort: '{0} 篇文档',
      socialsShort: '{0} 个社交账号',
      deleteDocConfirm: '从资料库删除这篇文档？文件也会一并删掉。',
      enabled: '启用这个账号',
      enabledHint: '关掉后，这个账号的 ai 工具和网页工具都会被拦住。',
      identity: '身份',
      name: '显示名称',
      namePlaceholder: '例如 小助手',
      accountId: '账号 ID',
      accountIdPlaceholder: '留空自动生成，例如 bot-a',
      accountIdHint: '只用于数据存储和 API；已有账号不能改。',
      kind: '类型',
      kindPersonal: 'QQ 号',
      kindOfficial: 'QQ 官方机器人',
      kindCustom: '其它账号',
      platformIdPersonal: 'QQ 号',
      platformIdOfficial: '机器人 ID',
      platformIdCustom: '账号标识',
      platformIdPlaceholder: '机器人或账号的唯一标识',
      platformIdHint: 'QQ 号 / 机器人 ID。接入 dsh-qq-onebot 时会用它和当前 QQ 会话匹配。',
      appId: 'AppID',
      appIdHint: 'QQ 官方机器人的 AppID，可选。',
      workspace: '工作目录',
      workspaceHint: '会话落在这里时自动认作这个 AI；每行一个，也可以只写根目录。QQ 号匹配不到时用它回退。',
      notes: '备注',
      notesPlaceholder: '这个 AI 的定位、边界，或任何你想记在这里的说明。',
      capabilities: '网页能力',
      capabilitiesHint: '只对这个账号生效。关闭会让对应的 ai_* 工具不可用，也会拦住常见的网页工具。',
      search: '允许搜索网页',
      searchHint: 'AI 可以用 web_search / ai_web_search 搜索；开启自动读页后会补充来源正文。',
      fetch: '允许阅读链接',
      fetchHint: 'AI 可以用 web_fetch / ai_web_read 读取 http(s) 链接；开启自动读页后，抓取不完整时会自动尝试内置浏览器。',
      browser: '内置浏览器（数据模式）',
      browserHint: '用本机 Edge/Chrome 无头加载 JS 页面，可点击、填写、滚动，然后返回正文和链接。不返回截图，默认不保存登录态。开启自动读页后，搜索结果的自动读页和抓取回退会优先使用它。',
      browserUnavailable: '本机没有找到 Edge/Chrome，内置浏览器工具不可用；安装后重启宿主即可。',
      maxResults: '每次最多结果',
      commands: '专属指令',
      commandsHint: '管理员在这里配置。用户发到 QQ 的消息命中后，提示词会告诉这个 AI 怎么处理；这些是提示，不是硬拦截，dsh-qq 自己的本地指令仍会优先。',
      addCommand: '加一条指令',
      emptyCommands: '还没有专属指令。',
      trigger: '触发词',
      match: '匹配',
      matchExact: '完全一致',
      matchPrefix: '以此开头',
      mode: '处理',
      modeAI: '交给 AI',
      modeReply: '提示直接回复',
      modeSilent: '提示保持沉默',
      action: '回复内容 / 处理说明',
      actionPlaceholder: 'AI 模式写处理说明，固定回复模式写要直接回的那句话。',
      socials: '社交账号',
      socialsHint: 'AI 可以自己补充或删除；后台也可以改。这里只存资料，不会替你登录平台。',
      addSocial: '加一个社交账号',
      emptySocials: '还没有社交账号。',
      platform: '平台',
      handle: '账号名 / ID',
      url: '主页链接',
      socialNote: '备注',
      socialNotePlaceholder: '例如：只发日常，不发私事',
      documents: '资料库',
      documentsHint: '可以上传文件或粘贴文本；AI 也能通过 ai_account 读取和补充。',
      addDocumentFile: '上传文件',
      addDocumentText: '粘贴文本',
      uploadTitle: '标题（可选）',
      chooseFile: '选择文件',
      noFile: '还没选文件',
      upload: '存入资料库',
      uploadBusy: '上传中…',
      pasteTitle: '标题',
      pastePlaceholder: '粘贴 markdown、纯文本或说明…',
      addText: '保存文本',
      addTextBusy: '保存中…',
      emptyDocs: '资料库里还没有文档。',
      saveFirstForDocs: '先保存这个账号，才能添加文档。',
      deleteDoc: '删除文档',
      docSourceUI: '后台',
      docSourceAI: 'AI',
      docSourcePath: '本机文件',
      docSize: '{0} B',
      searchTest: '测试搜索',
      searchTestHint: '用已保存的这个账号配置跑一次搜索。',
      searchTestPlaceholder: '输入一个搜索词…',
      runTest: '跑一次',
      testing: '搜索中…',
      testDirtyHint: '搜索测试使用已保存的配置；改完设置先点保存。',
      testEmpty: '还没有测试结果。',
      testResults: '搜索测试结果',
      save: '保存',
      saving: '保存中…',
      forceSave: '覆盖保存',
      saveConflict: '这个账号已在别处被修改。当前草稿还保留着；点“覆盖保存”会覆盖最新版本，或先刷新查看清楚。',
      refreshDiscardConfirm: '刷新会丢掉当前账号的未保存草稿（其它账号的草稿不受影响）。继续吗？',
      saved: '已保存',
      notSaved: '尚未保存',
      discard: '放弃修改',
      discarded: '已放弃修改',
      draftRestored: '已恢复未保存的草稿',
      commandTriggerRequired: '专属指令的触发词不能为空。',
      commandReplyRequired: '「提示直接回复」的指令需要有回复内容。',
      socialRequired: '社交账号至少要填平台、账号名或链接之一。',
      saveFirstForTest: '先保存账号，才能测试搜索。',
      accountDeleted: '账号已删除',
      docSaved: '文档已存入资料库',
      docDeleted: '文档已删除',
      disabledLabel: '已停用',
      unsaved: '有未保存的修改',
      nameRequired: '名称不能为空。',
      saveFailed: '保存失败',
      loadFailed: '读取账号失败',
      deleteAccount: '删除账号',
      deleting: '删除中…',
      deleteConfirm: '删除这个账号和它的资料库文件？这个操作不能撤销。',
      discardConfirm: '当前有未保存的修改，切换会丢掉它们。继续吗？',
      remove: '移除',
      close: '关闭',
      noResults: '没有找到结果',
      sources: '来源',
      searchDisabled: '这个账号的网页搜索已关闭。',
      fileTooLarge: '文件超过 5 MB，先放到工作区里再用工具读取。',
      idInvalid: '账号 ID 只能包含英文、数字、短横线和下划线。',
      kindBadgePersonal: 'QQ',
      kindBadgeOfficial: '官机',
      kindBadgeCustom: '账号',
      searchStatusOn: '搜索开',
      searchStatusOff: '搜索关',
      readStatusOn: '阅读开',
      readStatusOff: '阅读关',
    }

    const UI_EN = {
      panelLabel: 'AI accounts',
      title: 'AI account center',
      subtitle: 'One profile per QQ bot: web access, social accounts, documents, and instructions.',
      boundary: 'This page only manages profiles and AI capabilities; QQ message transport stays with the bot channel plugin.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      newAccount: 'New account',
      accounts: 'Accounts',
      noAccounts: 'No AI accounts yet',
      noAccountsHint: 'Add a QQ bot first: fill in its QQ number or official bot ID. With dsh-qq-onebot, matching by QQ number takes priority; the working directory is the fallback.',
      createFirst: 'Create the first account',
      dataDirLabel: 'Data directory',
      accountCount: '{0} accounts',
      docsShort: '{0} docs',
      socialsShort: '{0} social',
      deleteDocConfirm: 'Delete this document from the library? Its file is removed too.',
      selectAccount: 'Choose an account on the left',
      selectAccountHint: 'Its web access, social accounts, documents, and instructions will appear here.',
      enabled: 'Enable this account',
      enabledHint: 'When off, this account’s ai tools and web tools are blocked.',
      identity: 'Identity',
      name: 'Display name',
      namePlaceholder: 'e.g. My bot',
      accountId: 'Account ID',
      accountIdPlaceholder: 'Leave empty to auto-generate, e.g. bot-a',
      accountIdHint: 'Used for storage and the API. It cannot change after creation.',
      kind: 'Type',
      kindPersonal: 'QQ account',
      kindOfficial: 'QQ official bot',
      kindCustom: 'Other account',
      platformIdPersonal: 'QQ number',
      platformIdOfficial: 'Bot ID',
      platformIdCustom: 'Account identifier',
      platformIdPlaceholder: 'The bot or account identifier',
      platformIdHint: 'QQ number / bot ID. With dsh-qq-onebot this identifies the current QQ session.',
      appId: 'AppID',
      appIdHint: 'Optional AppID for an official QQ bot.',
      workspace: 'Working directory',
      workspaceHint: 'Sessions under this path resolve to this AI. One path per line; the root is enough. Used as fallback when QQ-number matching cannot identify the session.',
      notes: 'Notes',
      notesPlaceholder: 'What this AI is for, its boundaries, or anything worth remembering.',
      capabilities: 'Web access',
      capabilitiesHint: 'Applies to this account only. Turning a capability off hides the ai_* tool and blocks the common web tools.',
      search: 'Allow web search',
      searchHint: 'The AI can use web_search or ai_web_search; with automatic page reading enabled, source text is appended.',
      fetch: 'Allow link reading',
      fetchHint: 'The AI can use web_fetch or ai_web_read; with automatic page reading enabled, incomplete fetches fall back to the built-in browser.',
      browser: 'Built-in browser (data mode)',
      browserHint: 'Uses local Edge/Chrome headlessly to render JS pages, click, fill, scroll, and return text and links. No screenshots; no saved login by default. With automatic page reading enabled, automatic search-result reading and fetch fallbacks prefer this browser.',
      browserUnavailable: 'No Edge/Chrome was found, so the built-in browser tool is unavailable. Install one and restart the host.',
      maxResults: 'Results per search',
      commands: 'Account instructions',
      commandsHint: 'Configured by the administrator. Matching QQ messages add a hint to this AI’s prompt; these are prompts, not hard blocks, and dsh-qq’s own local commands still run first.',
      addCommand: 'Add instruction',
      emptyCommands: 'No account instructions yet.',
      trigger: 'Trigger',
      match: 'Match',
      matchExact: 'Exact',
      matchPrefix: 'Starts with',
      mode: 'Action',
      modeAI: 'Let the AI handle it',
      modeReply: 'Reply suggestion',
      modeSilent: 'Silence suggestion',
      action: 'Reply / handling note',
      actionPlaceholder: 'For AI mode, write the handling note; for fixed reply mode, write the exact reply.',
      socials: 'Social accounts',
      socialsHint: 'The AI can add or remove these itself, and you can edit them here. This stores profile metadata; it does not sign in for you.',
      addSocial: 'Add social account',
      emptySocials: 'No social accounts yet.',
      platform: 'Platform',
      handle: 'Handle / ID',
      url: 'Profile URL',
      socialNote: 'Note',
      socialNotePlaceholder: 'e.g. daily posts only, no private details',
      documents: 'Document library',
      documentsHint: 'Upload files or paste text; the AI can read and add to it through ai_account.',
      addDocumentFile: 'Upload file',
      addDocumentText: 'Paste text',
      uploadTitle: 'Title (optional)',
      chooseFile: 'Choose file',
      noFile: 'No file selected',
      upload: 'Add to library',
      uploadBusy: 'Uploading…',
      pasteTitle: 'Title',
      pastePlaceholder: 'Paste markdown, plain text, or notes…',
      addText: 'Save text',
      addTextBusy: 'Saving…',
      emptyDocs: 'The document library is empty.',
      saveFirstForDocs: 'Save this account before adding documents.',
      deleteDoc: 'Delete document',
      docSourceUI: 'Dashboard',
      docSourceAI: 'AI',
      docSourcePath: 'Local file',
      docSize: '{0} B',
      searchTest: 'Test search',
      searchTestHint: 'Runs one search with this account’s saved configuration.',
      searchTestPlaceholder: 'Enter a query…',
      runTest: 'Run',
      testing: 'Searching…',
      testDirtyHint: 'The test uses the saved configuration; save your changes first.',
      testEmpty: 'No test result yet.',
      testResults: 'Search test results',
      save: 'Save',
      saving: 'Saving…',
      forceSave: 'Overwrite',
      saveConflict: 'This account was changed elsewhere. Your draft is still here; use “Overwrite” to replace the latest version, or refresh to review it first.',
      refreshDiscardConfirm: 'Refreshing discards the current account’s unsaved draft (other accounts’ drafts stay). Continue?',
      saved: 'Saved',
      notSaved: 'Not saved yet',
      discard: 'Discard changes',
      discarded: 'Changes discarded',
      draftRestored: 'Restored an unsaved draft',
      commandTriggerRequired: 'A command needs a trigger.',
      commandReplyRequired: 'A reply-suggestion command needs its reply text.',
      socialRequired: 'A social account needs a platform, handle, or URL.',
      saveFirstForTest: 'Save the account before testing search.',
      accountDeleted: 'Account deleted',
      docSaved: 'Document added to the library',
      docDeleted: 'Document deleted',
      disabledLabel: 'disabled',
      unsaved: 'Unsaved changes',
      nameRequired: 'Name cannot be empty.',
      saveFailed: 'Save failed',
      loadFailed: 'Could not load accounts',
      deleteAccount: 'Delete account',
      deleting: 'Deleting…',
      deleteConfirm: 'Delete this account and its document files? This cannot be undone.',
      discardConfirm: 'You have unsaved changes; switching discards them. Continue?',
      remove: 'Remove',
      close: 'Close',
      noResults: 'No results',
      sources: 'Sources',
      searchDisabled: 'Web search is off for this account.',
      fileTooLarge: 'The file is larger than 5 MB. Keep it in the workspace and read it with a tool instead.',
      idInvalid: 'Account IDs may contain only letters, numbers, hyphens, and underscores.',
      kindBadgePersonal: 'QQ',
      kindBadgeOfficial: 'Official',
      kindBadgeCustom: 'Account',
      searchStatusOn: 'Search on',
      searchStatusOff: 'Search off',
      readStatusOn: 'Read on',
      readStatusOff: 'Read off',
    }

    let localeFace = null
    let labelTranslate = null
    let currentLocale = 'zh'

    function localeId(value) {
      return String(value ?? '').trim().toLowerCase().split(/[-_]/)[0] || 'zh'
    }

    function updateLocale() {
      try {
        const snapshot = localeFace?.getLocale?.() ?? localeFace?.getSnapshot?.()
        currentLocale = localeId(snapshot?.active) || currentLocale
      } catch {
        /* keep the last known locale */
      }
    }

    function fallbackT(key) {
      if (labelTranslate) {
        try {
          const value = labelTranslate(key)
          if (value && value !== key) return value
        } catch {
          /* fall through to the local dictionary */
        }
      }
      const dict = currentLocale === 'en' ? UI_EN : UI_ZH
      return dict[key] ?? UI_ZH[key] ?? key
    }

    function makeT(props) {
      const hostT = args => (typeof props?.t === 'function' ? props.t(...args) : undefined)
      return (key, ...args) => {
        let value = hostT([key])
        if (!value || value === key) value = fallbackT(key)
        return String(value).replace(/\{(\d+)\}/g, (match, index) => (args[Number(index)] === undefined ? match : String(args[Number(index)])))
      }
    }

    function emptyAccount() {
      return {
        id: '',
        name: '',
        kind: 'qq-personal',
        platformId: '',
        appId: '',
        enabled: true,
        workspace: '',
        notes: '',
        web: { search: false, fetch: false, browser: false, maxResults: 5 },
        commands: [],
        socials: [],
        docs: [],
      }
    }

    function clone(value) {
      return JSON.parse(JSON.stringify(value))
    }

    function localId(prefix) {
      return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    }

    function safeHttpUrl(value) {
      try {
        const url = new URL(String(value ?? '').trim())
        return /^https?:$/.test(url.protocol) ? url.href : ''
      } catch {
        return ''
      }
    }

    const DRAFT_PREFIX = 'dsh-ai-accounts:draft:v1:'
    const NEW_DRAFT_KEY = '__new__'

    function draftStorage() {
      try {
        return typeof localStorage === 'undefined' ? null : localStorage
      } catch {
        return null
      }
    }

    function readDraftRecord(key) {
      const storage = draftStorage()
      if (!storage) return null
      try {
        const raw = storage.getItem(`${DRAFT_PREFIX}${key}`)
        if (!raw) return null
        const record = JSON.parse(raw)
        if (!record || typeof record !== 'object' || !record.draft || typeof record.draft !== 'object') return null
        return { key, savedAt: Number(record.savedAt) || 0, draft: record.draft }
      } catch {
        return null
      }
    }

    function writeDraftRecord(key, draft) {
      const storage = draftStorage()
      if (!storage || !draft) return
      try {
        storage.setItem(`${DRAFT_PREFIX}${key}`, JSON.stringify({ savedAt: Date.now(), draft }))
      } catch {
        /* a full or disabled storage must not break editing */
      }
    }

    function removeDraftRecord(key) {
      const storage = draftStorage()
      if (!storage) return
      try { storage.removeItem(`${DRAFT_PREFIX}${key}`) } catch { /* ignore */ }
    }

    function listDraftRecords() {
      const storage = draftStorage()
      if (!storage) return []
      const records = []
      try {
        for (let index = 0; index < storage.length; index += 1) {
          const rawKey = storage.key(index)
          if (!rawKey || !rawKey.startsWith(DRAFT_PREFIX)) continue
          const key = rawKey.slice(DRAFT_PREFIX.length)
          const record = readDraftRecord(key)
          if (record) records.push(record)
        }
      } catch {
        return []
      }
      return records.sort((left, right) => right.savedAt - left.savedAt)
    }

    function formatBytes(value) {
      const bytes = Number(value) || 0
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    }

    function initialOf(name) {
      return String(name || 'AI').trim().slice(0, 1).toUpperCase() || 'A'
    }

    function kindLabel(t, kind) {
      if (kind === 'qq-official') return t('kindOfficial')
      if (kind === 'custom') return t('kindCustom')
      return t('kindPersonal')
    }

    function kindBadge(t, kind) {
      if (kind === 'qq-official') return t('kindBadgeOfficial')
      if (kind === 'custom') return t('kindBadgeCustom')
      return t('kindBadgePersonal')
    }

    function platformLabel(t, kind) {
      if (kind === 'qq-official') return t('platformIdOfficial')
      if (kind === 'custom') return t('platformIdCustom')
      return t('platformIdPersonal')
    }

    async function api(action, options = {}) {
      const res = await fetch(`${API}/${action}`, {
        method: options.method || 'GET',
        headers: { accept: 'application/json', ...(options.body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      })
      let data = null
      try { data = await res.json() } catch { data = null }
      if (!res.ok || !data || data.ok === false) {
        const error = new Error((data && data.error) || `HTTP ${res.status}`)
        if (data?.code) error.code = data.code
        throw error
      }
      return data
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('读取文件失败'))
        reader.readAsDataURL(file)
      })
    }

    const CSS = `
      .dsa-page{height:100%;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);}
      .dsa-inner{width:100%;max-width:1180px;margin:0 auto;padding:28px 24px 64px;box-sizing:border-box;}
      .dsa-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px;}
      .dsa-title{margin:0;font-size:26px;line-height:1.25;font-weight:650;letter-spacing:.01em;}
      .dsa-sub{margin:6px 0 0;font-size:13px;line-height:1.65;color:var(--dsw-alias-label-secondary);max-width:760px;}
      .dsa-data{margin-top:7px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);word-break:break-all;}
      .dsa-layout{display:grid;grid-template-columns:282px minmax(0,1fr);gap:16px;align-items:start;}
      .dsa-side{position:sticky;top:0;display:flex;flex-direction:column;gap:10px;min-width:0;}
      .dsa-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:14px;min-width:0;}
      .dsa-side-card{padding:10px;}
      .dsa-side-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 4px 8px;}
      .dsa-side-title{font-size:11px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);}
      .dsa-list{display:flex;flex-direction:column;gap:5px;max-height:calc(100vh - 255px);overflow-y:auto;padding-right:2px;}
      .dsa-account{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;text-align:left;border:1px solid transparent;background:transparent;border-radius:11px;padding:9px 9px;cursor:pointer;color:inherit;font:inherit;transition:background .12s ease,border-color .12s ease;}
      .dsa-account:hover{background:var(--dsw-alias-bg-layer-2);}
      .dsa-account:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
      .dsa-account.is-active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,transparent);}
      .dsa-avatar{width:34px;height:34px;flex:0 0 34px;border-radius:10px;display:grid;place-items:center;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-brand-primary);font-weight:700;font-size:14px;border:1px solid var(--dsw-alias-border-l1);}
      .dsa-acct-main{min-width:0;flex:1;}
      .dsa-acct-name{display:flex;align-items:center;gap:6px;min-width:0;}
      .dsa-acct-name b{font-size:13px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .dsa-acct-meta{display:flex;align-items:center;gap:6px;margin-top:2px;font-size:11px;color:var(--dsw-alias-label-secondary);min-width:0;}
      .dsa-acct-meta span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .dsa-dot{width:7px;height:7px;flex:0 0 7px;border-radius:99px;align-self:center;}
      .dsa-dot.is-on{background:var(--dsw-alias-state-success-primary);}
      .dsa-dot.is-off{background:var(--dsw-alias-state-idle-primary);}
      .dsa-badge{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:1px 7px;font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);white-space:nowrap;}
      .dsa-main{display:flex;flex-direction:column;gap:14px;min-width:0;}
      .dsa-section{padding:18px 20px;}
      .dsa-section + .dsa-section{border-top:1px solid var(--dsw-alias-border-l1);}
      .dsa-section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;}
      .dsa-section-title{margin:0;font-size:15px;line-height:1.4;font-weight:650;}
      .dsa-hint{margin:5px 0 0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary);}
      .dsa-tiny{font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary);}
      .dsa-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
      .dsa-grid-2{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
      .dsa-grid-3{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px;}
      .dsa-field{display:flex;flex-direction:column;gap:6px;min-width:0;}
      .dsa-label{font-size:12px;font-weight:620;color:var(--dsw-alias-label-secondary);}
      .dsa-input{width:100%;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:8px 10px;font:inherit;font-size:13px;line-height:1.5;outline:none;min-width:0;}
      .dsa-input::placeholder{color:var(--dsw-alias-label-secondary);}
      .dsa-input:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);}
      .dsa-input:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent);}
      .dsa-input:disabled{opacity:.62;cursor:not-allowed;}
      textarea.dsa-input{min-height:74px;resize:vertical;}
      .dsa-input.is-small{padding:6px 8px;font-size:12px;}
      .dsa-select{appearance:auto;}
      .dsa-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:6px 12px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background .12s ease,border-color .12s ease,color .12s ease;}
      .dsa-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-brand-primary);}
      .dsa-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
      .dsa-btn:disabled{opacity:.48;cursor:not-allowed;}
      .dsa-btn-brand{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent);}
      .dsa-btn-brand:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent);}
      .dsa-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,var(--dsw-alias-border-l1));}
      .dsa-icon-btn{display:inline-grid;place-items:center;width:32px;height:32px;flex:0 0 32px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:17px;line-height:1;cursor:pointer;padding:0;}
      .dsa-icon-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-error-primary);}
      .dsa-icon-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
      .dsa-switch{position:relative;display:inline-flex;align-items:center;width:36px;height:20px;flex:0 0 36px;border:1px solid var(--dsw-alias-border-l2);border-radius:99px;background:var(--dsw-alias-bg-layer-2);padding:2px;box-sizing:border-box;cursor:pointer;transition:background .14s ease,border-color .14s ease;}
      .dsa-switch-thumb{display:block;width:14px;height:14px;border-radius:99px;background:var(--dsw-alias-label-secondary);transition:transform .14s ease,background .14s ease;}
      .dsa-switch.is-on{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 24%,var(--dsw-alias-bg-layer-2));border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 60%,var(--dsw-alias-border-l2));}
      .dsa-switch.is-on .dsa-switch-thumb{transform:translateX(16px);background:var(--dsw-alias-brand-primary);}
      .dsa-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .dsa-switch:disabled{opacity:.45;cursor:not-allowed;}
      .dsa-toggle-line{display:flex;align-items:flex-start;gap:10px;padding:10px 0;}
      .dsa-toggle-line + .dsa-toggle-line{border-top:1px solid var(--dsw-alias-border-l1);}
      .dsa-toggle-copy{min-width:0;flex:1;}
      .dsa-toggle-copy b{display:block;font-size:13px;font-weight:620;}
      .dsa-kv{display:flex;flex-direction:column;gap:6px;margin-top:8px;}
      .dsa-subcard{border:1px solid var(--dsw-alias-border-l1);border-radius:11px;padding:10px;background:var(--dsw-alias-bg-base);min-width:0;}
      .dsa-subrow{display:flex;flex-direction:column;gap:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;padding:10px;background:var(--dsw-alias-bg-base);}
      .dsa-subrow + .dsa-subrow{margin-top:8px;}
      .dsa-subhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;}
      .dsa-subhead-title{font-size:12px;font-weight:650;color:var(--dsw-alias-label-secondary);letter-spacing:.02em;}
      .dsa-empty{border:1px dashed var(--dsw-alias-border-l2);border-radius:11px;padding:18px 14px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.65;}
      .dsa-empty-title{font-size:14px;font-weight:650;color:var(--dsw-alias-label-primary);margin:0 0 4px;}
      .dsa-banner{display:flex;align-items:flex-start;gap:8px;border-radius:11px;border:1px solid var(--dsw-alias-border-l1);padding:10px 12px;font-size:12px;line-height:1.6;margin-bottom:12px;position:sticky;top:8px;z-index:5;}
      .dsa-banner.is-error{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent);}
      .dsa-banner.is-success{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 35%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 7%,transparent);}
      .dsa-editor-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;flex-wrap:wrap;}
      .dsa-editor-head-main{display:flex;align-items:center;gap:12px;min-width:0;}
      .dsa-editor-title{margin:0;font-size:19px;line-height:1.3;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .dsa-editor-sub{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:3px;font-size:11px;color:var(--dsw-alias-label-secondary);}
      .dsa-save-state{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--dsw-alias-label-secondary);}
      .dsa-save-state .dsa-dot{width:6px;height:6px;flex-basis:6px;border-radius:99px;}
      .dsa-doc-row{display:flex;align-items:center;gap:10px;padding:9px 0;}
      .dsa-doc-row + .dsa-doc-row{border-top:1px solid var(--dsw-alias-border-l1);}
      .dsa-doc-icon{width:30px;height:34px;flex:0 0 30px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);display:grid;place-items:center;font-size:10px;font-weight:700;color:var(--dsw-alias-label-secondary);}
      .dsa-doc-main{min-width:0;flex:1;}
      .dsa-doc-title{font-size:12px;font-weight:620;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .dsa-doc-meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .dsa-tabs{display:flex;align-items:center;gap:6px;margin-bottom:10px;}
      .dsa-tab{appearance:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:8px;padding:5px 10px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;}
      .dsa-tab:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}
      .dsa-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
      .dsa-tab.is-active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,transparent);color:var(--dsw-alias-brand-primary);}
      .dsa-file{max-width:100%;font:inherit;font-size:12px;color:var(--dsw-alias-label-secondary);}
      .dsa-file::file-selector-button{margin-right:10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:6px 10px;font:inherit;font-size:12px;cursor:pointer;}
      .dsa-result{border:1px solid var(--dsw-alias-border-l1);border-radius:11px;padding:12px;background:var(--dsw-alias-bg-base);}
      .dsa-result-answer{font-size:13px;line-height:1.7;white-space:pre-wrap;}
      .dsa-result-list{display:flex;flex-direction:column;gap:8px;margin-top:10px;}
      .dsa-result-item{display:block;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:8px 10px;text-decoration:none;color:inherit;background:var(--dsw-alias-bg-layer-1);}
      .dsa-result-item:hover{border-color:var(--dsw-alias-brand-primary);}
      .dsa-result-item:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
      .dsa-result-item b{display:block;font-size:12px;font-weight:620;line-height:1.45;}
      .dsa-result-item span{display:block;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);margin-top:2px;word-break:break-all;}
      .dsa-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:14px 20px;border-top:1px solid var(--dsw-alias-border-l1);}
      .dsa-unsaved{font-size:11px;color:var(--dsw-alias-state-warn-primary);}
      .dsa-inline-link{color:var(--dsw-alias-brand-primary);text-decoration:none;}
      .dsa-inline-link:hover{text-decoration:underline;}
      @media (max-width:980px){
        .dsa-layout{grid-template-columns:1fr;}
        .dsa-side{position:static;}
        .dsa-list{max-height:260px;flex-direction:row;flex-wrap:wrap;}
        .dsa-account{width:auto;min-width:220px;flex:1 1 220px;}
      }
      @media (max-width:680px){
        .dsa-inner{padding:18px 14px 48px;}
        .dsa-title{font-size:22px;}
        .dsa-grid-2,.dsa-grid-3{grid-template-columns:1fr;}
        .dsa-section{padding:14px;}
        .dsa-editor-head{padding:14px;}
        .dsa-footer{padding:12px 14px;}
      }
    `

    function Switch({ checked, onChange, label, disabled = false }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        disabled,
        className: `dsa-switch${checked ? ' is-on' : ''}`,
        onClick: () => { if (!disabled) onChange(!checked) },
      }, h('span', { className: 'dsa-switch-thumb' }))
    }

    function Field({ label, hint, children }) {
      return h('div', { className: 'dsa-field' },
        h('span', { className: 'dsa-label' }, label),
        children,
        hint ? h('span', { className: 'dsa-tiny' }, hint) : null)
    }

    function ToggleLine({ title, hint, checked, onChange, label, disabled = false }) {
      return h('div', { className: 'dsa-toggle-line' },
        h('div', { className: 'dsa-toggle-copy' },
          h('b', null, title),
          h('span', { className: 'dsa-hint' }, hint)),
        h(Switch, { checked, onChange, label, disabled }))
    }

    function AccountAvatar({ name }) {
      return h('span', { className: 'dsa-avatar', 'aria-hidden': 'true' }, initialOf(name))
    }

    function SectionHead({ title, hint, action }) {
      return h('div', { className: 'dsa-section-head' },
        h('div', { style: { minWidth: 0 } },
          h('h3', { className: 'dsa-section-title' }, title),
          hint ? h('p', { className: 'dsa-hint' }, hint) : null),
        action || null)
    }

    function AccountEditor({
      t, draft, setDraft, dirty, saving, deleting, message, error, busy, onSave, onForceSave, onDelete, onDiscard, onDirty, isNewAccount, conflict, browserAvailable,
      onAddCommand, onUpdateCommand, onRemoveCommand,
      onAddSocial, onUpdateSocial, onRemoveSocial,
      docMode, setDocMode, uploadFile, setUploadFile, uploadTitle, setUploadTitle,
      docUploading, onUploadDoc, pasteTitle, setPasteTitle, pasteText, setPasteText,
      onAddTextDoc, fileInputRef, fileInputKey,
      onDeleteDoc, searchQuery, setSearchQuery, onSearchTest, testing, testResult, testError,
    }) {
      const isNew = Boolean(isNewAccount)
      const f = (key, value) => {
        setDraft(prev => ({ ...prev, [key]: value }))
        onDirty?.()
      }
      const web = value => {
        setDraft(prev => ({ ...prev, web: { ...(prev.web || {}), ...value } }))
        onDirty?.()
      }
      const kind = draft.kind || 'qq-personal'
      const commandCount = draft.commands?.length || 0
      const socialCount = draft.socials?.length || 0
      const docCount = draft.docs?.length || 0
      const saveStateLabel = isNew ? t('notSaved') : (dirty ? t('unsaved') : t('saved'))
      const saveStateDot = isNew || dirty ? 'is-off' : 'is-on'
      const searchAvailable = !isNew && draft.web?.search !== false

      const editorHead = h('div', { className: 'dsa-card dsa-editor-head' },
        h('div', { className: 'dsa-editor-head-main' },
          h(AccountAvatar, { name: draft.name || 'AI' }),
          h('div', { style: { minWidth: 0 } },
            h('h2', { className: 'dsa-editor-title' }, draft.name || t('newAccount')),
            h('div', { className: 'dsa-editor-sub' },
              h('span', { className: 'dsa-badge' }, kindBadge(t, kind)),
              draft.platformId ? h('span', null, draft.platformId) : null,
              h('span', { className: 'dsa-save-state' },
                h('i', { className: `dsa-dot ${saveStateDot}` }),
                saveStateLabel)))),
        h('div', { className: 'dsa-row' },
          dirty || isNew
            ? h('button', {
              type: 'button', className: 'dsa-btn', disabled: saving || busy,
              onClick: onDiscard,
            }, t('discard'))
            : null,
          h('button', {
            type: 'button', className: 'dsa-btn dsa-btn-brand', disabled: saving || busy,
            onClick: conflict ? onForceSave : onSave,
          }, saving ? t('saving') : (conflict ? t('forceSave') : t('save')))))

      const identityCard = h('div', { className: 'dsa-card' },
        h('div', { className: 'dsa-section' },
          h(SectionHead, { title: t('identity') }),
          h('div', { className: 'dsa-grid-2' },
            h(Field, { label: t('name') },
              h('input', {
                className: 'dsa-input', value: draft.name || '', placeholder: t('namePlaceholder'),
                onChange: event => f('name', event.target.value), 'aria-label': t('name'),
              })),
            h(Field, { label: t('accountId'), hint: t('accountIdHint') },
              h('input', {
                className: 'dsa-input', value: draft.id || '', disabled: !isNew,
                placeholder: t('accountIdPlaceholder'), onChange: event => f('id', event.target.value),
                'aria-label': t('accountId'),
              }))),
          h('div', { className: 'dsa-grid-2', style: { marginTop: 12 } },
            h(Field, { label: t('kind') },
              h('select', {
                className: 'dsa-input dsa-select', value: kind, 'aria-label': t('kind'),
                onChange: event => f('kind', event.target.value),
              },
              h('option', { value: 'qq-personal' }, t('kindPersonal')),
              h('option', { value: 'qq-official' }, t('kindOfficial')),
              h('option', { value: 'custom' }, t('kindCustom')))),
            h(Field, { label: platformLabel(t, kind), hint: t('platformIdHint') },
              h('input', {
                className: 'dsa-input', value: draft.platformId || '',
                placeholder: t('platformIdPlaceholder'), 'aria-label': platformLabel(t, kind),
                onChange: event => f('platformId', event.target.value),
              }))),
          kind === 'qq-official'
            ? h('div', { className: 'dsa-grid-2', style: { marginTop: 12 } },
              h(Field, { label: t('appId'), hint: t('appIdHint') },
                h('input', {
                  className: 'dsa-input', value: draft.appId || '', 'aria-label': t('appId'),
                  onChange: event => f('appId', event.target.value),
                })),
              h('div'))
            : null,
          h('div', { style: { marginTop: 12 } },
            h(Field, { label: t('workspace'), hint: t('workspaceHint') },
              h('textarea', {
                className: 'dsa-input', value: draft.workspace || '', rows: 2,
                'aria-label': t('workspace'),
                onChange: event => f('workspace', event.target.value),
              }))),
          h('div', { style: { marginTop: 12 } },
            h(Field, { label: t('notes') },
              h('textarea', {
                className: 'dsa-input', value: draft.notes || '', placeholder: t('notesPlaceholder'),
                'aria-label': t('notes'),
                onChange: event => f('notes', event.target.value),
              }))),
          h('div', { style: { marginTop: 6 } },
            h(ToggleLine, {
              title: t('enabled'), hint: t('enabledHint'), checked: draft.enabled !== false,
              label: t('enabled'), onChange: value => f('enabled', value),
            }))))

      const webCard = h('div', { className: 'dsa-card' },
        h('div', { className: 'dsa-section' },
          h(SectionHead, { title: t('capabilities'), hint: t('capabilitiesHint') }),
          h(ToggleLine, {
            title: t('search'), hint: t('searchHint'), checked: draft.web?.search !== false,
            label: t('search'), onChange: value => web({ search: value }),
          }),
          h(ToggleLine, {
            title: t('fetch'), hint: t('fetchHint'), checked: draft.web?.fetch !== false,
            label: t('fetch'), onChange: value => web({ fetch: value }),
          }),
          h(ToggleLine, {
            title: t('browser'),
            hint: browserAvailable === false ? t('browserUnavailable') : t('browserHint'),
            checked: draft.web?.browser !== false,
            label: t('browser'), disabled: browserAvailable === false,
            onChange: value => web({ browser: value }),
          }),
          h('div', { className: 'dsa-row', style: { marginTop: 10 } },
            h('span', { className: 'dsa-tiny' }, t('maxResults')),
            h('input', {
              className: 'dsa-input is-small', type: 'number', min: 1, max: 10,
              style: { width: 74 }, value: draft.web?.maxResults ?? 5,
              'aria-label': t('maxResults'),
              onChange: event => web({ maxResults: event.target.value }),
              onBlur: event => web({ maxResults: Math.max(1, Math.min(10, Number(event.target.value) || 5)) }),
            }))))

      const commandsCard = h('div', { className: 'dsa-card' },
        h('div', { className: 'dsa-section' },
          h(SectionHead, {
            title: t('commands'), hint: t('commandsHint'),
            action: h('button', { type: 'button', className: 'dsa-btn', onClick: onAddCommand }, t('addCommand')),
          }),
          commandCount === 0
            ? h('div', { className: 'dsa-empty' }, t('emptyCommands'))
            : h('div', null, (draft.commands || []).map((command, index) =>
              h('div', { key: command.id || `cmd-${index}`, className: 'dsa-subrow' },
                h('div', { className: 'dsa-subhead' },
                  h('span', { className: 'dsa-subhead-title' }, `#${index + 1}`),
                  h('button', {
                    type: 'button', className: 'dsa-icon-btn', 'aria-label': t('remove'),
                    title: t('remove'), onClick: () => onRemoveCommand(index),
                  }, '×')),
                h('div', { className: 'dsa-grid-3' },
                  h(Field, { label: t('trigger') },
                    h('input', {
                      className: 'dsa-input', value: command.trigger || '', placeholder: t('trigger'),
                      'aria-label': t('trigger'), onChange: event => onUpdateCommand(index, { trigger: event.target.value }),
                    })),
                  h(Field, { label: t('match') },
                    h('select', {
                      className: 'dsa-input dsa-select', value: command.match || 'exact',
                      'aria-label': t('match'), onChange: event => onUpdateCommand(index, { match: event.target.value }),
                    },
                    h('option', { value: 'exact' }, t('matchExact')),
                    h('option', { value: 'prefix' }, t('matchPrefix')))),
                  h(Field, { label: t('mode') },
                    h('select', {
                      className: 'dsa-input dsa-select', value: command.mode || 'ai',
                      'aria-label': t('mode'), onChange: event => onUpdateCommand(index, { mode: event.target.value }),
                    },
                    h('option', { value: 'ai' }, t('modeAI')),
                    h('option', { value: 'reply' }, t('modeReply')),
                    h('option', { value: 'silent' }, t('modeSilent'))))),
                h(Field, { label: t('action') },
                  h('textarea', {
                    className: 'dsa-input', value: command.text || '', rows: 2,
                    disabled: command.mode === 'silent', placeholder: t('actionPlaceholder'),
                    'aria-label': t('action'), onChange: event => onUpdateCommand(index, { text: event.target.value }),
                  })))))))

      const socialsCard = h('div', { className: 'dsa-card' },
        h('div', { className: 'dsa-section' },
          h(SectionHead, {
            title: t('socials'), hint: t('socialsHint'),
            action: h('button', { type: 'button', className: 'dsa-btn', onClick: onAddSocial }, t('addSocial')),
          }),
          socialCount === 0
            ? h('div', { className: 'dsa-empty' }, t('emptySocials'))
            : h('div', null, (draft.socials || []).map((social, index) =>
              h('div', { key: social.id || `social-${index}`, className: 'dsa-subrow' },
                h('div', { className: 'dsa-subhead' },
                  h('span', { className: 'dsa-subhead-title' }, `#${index + 1}`),
                  h('button', {
                    type: 'button', className: 'dsa-icon-btn', 'aria-label': t('remove'),
                    title: t('remove'), onClick: () => onRemoveSocial(index),
                  }, '×')),
                h('div', { className: 'dsa-grid-2' },
                  h(Field, { label: t('platform') },
                    h('input', {
                      className: 'dsa-input', value: social.platform || '', placeholder: t('platform'),
                      'aria-label': t('platform'), onChange: event => onUpdateSocial(index, { platform: event.target.value }),
                    })),
                  h(Field, { label: t('handle') },
                    h('input', {
                      className: 'dsa-input', value: social.handle || '', placeholder: t('handle'),
                      'aria-label': t('handle'), onChange: event => onUpdateSocial(index, { handle: event.target.value }),
                    }))),
                h(Field, { label: t('url') },
                  h('input', {
                    className: 'dsa-input', value: social.url || '', placeholder: t('url'),
                    'aria-label': t('url'), onChange: event => onUpdateSocial(index, { url: event.target.value }),
                  })),
                h(Field, { label: t('socialNote') },
                  h('input', {
                    className: 'dsa-input', value: social.note || '', placeholder: t('socialNotePlaceholder'),
                    'aria-label': t('socialNote'), onChange: event => onUpdateSocial(index, { note: event.target.value }),
                  })))))))

      const docsCard = h('div', { className: 'dsa-card' },
        h('div', { className: 'dsa-section' },
          h(SectionHead, { title: t('documents'), hint: t('documentsHint') }),
          docCount === 0
            ? h('div', { className: 'dsa-empty' }, t('emptyDocs'))
            : h('div', null, (draft.docs || []).map(doc =>
              h('div', { key: doc.id, className: 'dsa-doc-row' },
                h('span', { className: 'dsa-doc-icon', 'aria-hidden': 'true' }, String(doc.filename || '?').split('.').pop().slice(0, 4).toUpperCase() || 'DOC'),
                h('div', { className: 'dsa-doc-main' },
                  h('div', { className: 'dsa-doc-title' }, doc.title || doc.filename),
                  h('div', { className: 'dsa-doc-meta' },
                    `${doc.filename} · ${formatBytes(doc.size)} · ${doc.source === 'ai' ? t('docSourceAI') : doc.source === 'path' ? t('docSourcePath') : t('docSourceUI')}`)),
                h('button', {
                  type: 'button', className: 'dsa-icon-btn', title: t('deleteDoc'), 'aria-label': t('deleteDoc'),
                  onClick: () => onDeleteDoc(doc),
                }, '×')))),
          h('div', { className: 'dsa-tabs', style: { marginTop: 12 } },
            h('button', {
              type: 'button', className: `dsa-tab${docMode === 'file' ? ' is-active' : ''}`,
              'aria-pressed': docMode === 'file', onClick: () => setDocMode('file'),
            }, t('addDocumentFile')),
            h('button', {
              type: 'button', className: `dsa-tab${docMode === 'text' ? ' is-active' : ''}`,
              'aria-pressed': docMode === 'text', onClick: () => setDocMode('text'),
            }, t('addDocumentText'))),
          isNew
            ? h('div', { className: 'dsa-empty' }, t('saveFirstForDocs'))
            : (docMode === 'file'
              ? h('div', { className: 'dsa-subcard' },
                h('div', { className: 'dsa-field' },
                  h('span', { className: 'dsa-label' }, t('uploadTitle')),
                  h('input', {
                    className: 'dsa-input', value: uploadTitle, placeholder: t('uploadTitle'),
                    'aria-label': t('uploadTitle'), onChange: event => setUploadTitle(event.target.value),
                  })),
                h('div', { className: 'dsa-row', style: { marginTop: 10 } },
                  h('input', {
                    key: fileInputKey, ref: fileInputRef, type: 'file', className: 'dsa-file',
                    'aria-label': t('chooseFile'), onChange: event => setUploadFile(event.target.files?.[0] || null),
                  })),
                h('div', { className: 'dsa-row', style: { marginTop: 10, justifyContent: 'space-between' } },
                  h('span', { className: 'dsa-tiny' }, uploadFile ? uploadFile.name : t('noFile')),
                  h('button', {
                    type: 'button', className: 'dsa-btn dsa-btn-brand', disabled: !uploadFile || docUploading,
                    onClick: onUploadDoc,
                  }, docUploading ? t('uploadBusy') : t('upload'))))
              : h('div', { className: 'dsa-subcard' },
                h('div', { className: 'dsa-field' },
                  h('span', { className: 'dsa-label' }, t('pasteTitle')),
                  h('input', {
                    className: 'dsa-input', value: pasteTitle, placeholder: t('pasteTitle'),
                    'aria-label': t('pasteTitle'), onChange: event => setPasteTitle(event.target.value),
                  })),
                h('div', { className: 'dsa-field', style: { marginTop: 8 } },
                  h('textarea', {
                    className: 'dsa-input', rows: 5, value: pasteText, placeholder: t('pastePlaceholder'),
                    'aria-label': t('pastePlaceholder'), onChange: event => setPasteText(event.target.value),
                  })),
                h('div', { className: 'dsa-row', style: { marginTop: 8, justifyContent: 'flex-end' } },
                  h('button', {
                    type: 'button', className: 'dsa-btn dsa-btn-brand', disabled: !pasteText.trim() || docUploading,
                    onClick: onAddTextDoc,
                  }, docUploading ? t('addTextBusy') : t('addText')))))))

      const searchCard = h('div', { className: 'dsa-card' },
        h('div', { className: 'dsa-section' },
          h(SectionHead, { title: t('searchTest'), hint: t('searchTestHint') }),
          dirty ? h('p', { className: 'dsa-unsaved', style: { margin: '0 0 8px' } }, t('testDirtyHint')) : null,
          isNew ? h('p', { className: 'dsa-hint' }, t('saveFirstForTest')) : null,
          !isNew && draft.web?.search === false ? h('p', { className: 'dsa-hint' }, t('searchDisabled')) : null,
          h('div', { className: 'dsa-row' },
            h('input', {
              className: 'dsa-input', style: { flex: '1 1 220px' }, value: searchQuery,
              placeholder: t('searchTestPlaceholder'), 'aria-label': t('searchTestPlaceholder'),
              disabled: !searchAvailable, onChange: event => setSearchQuery(event.target.value),
              onKeyDown: event => { if (event.key === 'Enter' && searchAvailable && searchQuery.trim() && !testing) onSearchTest() },
            }),
            h('button', {
              type: 'button', className: 'dsa-btn dsa-btn-brand',
              disabled: !searchAvailable || testing || !searchQuery.trim(), onClick: onSearchTest,
            }, testing ? t('testing') : t('runTest'))),
          testError ? h('div', { className: 'dsa-banner is-error', style: { marginTop: 10 }, role: 'alert' }, testError) : null,
          testResult
            ? h('div', { className: 'dsa-result', style: { marginTop: 12 } },
              testResult.answer ? h('div', { className: 'dsa-result-answer' }, testResult.answer) : null,
              (testResult.sources || []).length
                ? h('div', { className: 'dsa-result-list' }, (testResult.sources || []).slice(0, 6).map((source, index) =>
                  h('a', {
                    key: `${source.url}-${index}`, className: 'dsa-result-item',
                    href: safeHttpUrl(source.url) || '#', target: '_blank', rel: 'noreferrer',
                  },
                  h('b', null, source.title || source.url),
                  h('span', null, source.url),
                  source.snippet ? h('span', null, source.snippet) : null)))
                : h('p', { className: 'dsa-tiny', style: { margin: '8px 0 0' } }, t('noResults')))
            : h('p', { className: 'dsa-hint' }, t('testEmpty'))))

      const footer = h('div', { className: 'dsa-card dsa-footer' },
        h('div', { className: 'dsa-row' },
          !isNew ? h('button', {
            type: 'button', className: 'dsa-btn dsa-btn-danger', disabled: deleting || saving || busy,
            onClick: onDelete,
          }, deleting ? t('deleting') : t('deleteAccount')) : null,
          dirty || isNew
            ? h('button', {
              type: 'button', className: 'dsa-btn', disabled: saving || busy,
              onClick: onDiscard,
            }, t('discard'))
            : null,
          h('span', { className: `dsa-save-state ${dirty || isNew ? 'dsa-unsaved' : ''}` },
            h('i', { className: `dsa-dot ${saveStateDot}` }),
            saveStateLabel)),
        h('button', {
          type: 'button', className: 'dsa-btn dsa-btn-brand', disabled: saving || busy,
          onClick: conflict ? onForceSave : onSave,
        }, saving ? t('saving') : (conflict ? t('forceSave') : t('save'))))

      return h(React.Fragment, null,
        editorHead,
        message ? h('div', { className: 'dsa-banner is-success', role: 'status', 'aria-live': 'polite' }, message) : null,
        error ? h('div', { className: 'dsa-banner is-error', role: 'alert' }, error) : null,
        h('div', { inert: saving ? '' : undefined, style: { display: 'contents' } },
          identityCard,
          webCard,
          commandsCard,
          socialsCard,
          docsCard,
          searchCard),
        footer)
    }

    function EmptyState({ t, onCreate }) {
      return h('div', { className: 'dsa-card', style: { padding: 34, textAlign: 'center' } },
        h('div', { style: { display: 'flex', justifyContent: 'center', color: 'var(--dsw-alias-brand-primary)' } },
          h(AIPanelIcon, { size: 42 })),
        h('h2', { style: { margin: '12px 0 6px', fontSize: 18, fontWeight: 650 } }, t('noAccounts')),
        h('p', { className: 'dsa-hint', style: { maxWidth: 460, margin: '0 auto 16px' } }, t('noAccountsHint')),
        h('button', { type: 'button', className: 'dsa-btn dsa-btn-brand', onClick: onCreate }, t('createFirst')))
    }

    function AIAccountPanel(props) {
      const t = useMemo(() => makeT(props), [props])
      const [accounts, setAccounts] = useState([])
      const [dataDir, setDataDir] = useState('')
      const [browserAvailable, setBrowserAvailable] = useState(true)
      const [selectedId, setSelectedId] = useState('')
      const [draft, setDraft] = useState(null)
      const [dirty, setDirty] = useState(false)
      const [loading, setLoading] = useState(true)
      const [saving, setSaving] = useState(false)
      const [deleting, setDeleting] = useState(false)
      const [message, setMessage] = useState('')
      const [error, setError] = useState('')
      const [conflict, setConflict] = useState(false)
      const [uploadFile, setUploadFile] = useState(null)
      const [uploadTitle, setUploadTitle] = useState('')
      const [docMode, setDocMode] = useState('file')
      const [pasteTitle, setPasteTitle] = useState('')
      const [pasteText, setPasteText] = useState('')
      const [docUploading, setDocUploading] = useState(false)
      const [fileInputKey, setFileInputKey] = useState(0)
      const [searchQuery, setSearchQuery] = useState('')
      const [testing, setTesting] = useState(false)
      const [testResult, setTestResult] = useState(null)
      const [testError, setTestError] = useState('')
      const fileInputRef = useRef(null)
      const pageRef = useRef(null)

      const clearFeedback = () => { setMessage(''); setError('') }
      const scrollToTop = () => { try { pageRef.current?.scrollTo?.({ top: 0 }) } catch { /* ignore */ } }
      const notify = text => { setMessage(text); setError('') }
      const fail = err => { setError(`${err?.message || err}`); setMessage('') }
      const markDirty = () => { setDirty(true); setMessage(''); if (!conflict) setError('') }

      const applyRegistry = (nextAccounts, preferredId) => {
        setAccounts(nextAccounts)
        if (!nextAccounts.length) {
          setSelectedId('')
          setDraft(null)
          setDirty(false)
          return
        }
        const hit = nextAccounts.find(account => account.id === preferredId) || nextAccounts[0]
        setSelectedId(hit.id)
        setDraft(clone(hit))
        setDirty(false)
      }

      const normalizedDraft = value => ({
        ...emptyAccount(),
        ...(value && typeof value === 'object' ? value : {}),
        web: { ...emptyAccount().web, ...(value?.web && typeof value.web === 'object' ? value.web : {}) },
        commands: Array.isArray(value?.commands) ? value.commands : [],
        socials: Array.isArray(value?.socials) ? value.socials : [],
        docs: Array.isArray(value?.docs) ? value.docs : [],
      })

      const restoreMostRecentDraft = nextAccounts => {
        for (const record of listDraftRecords()) {
          const value = record.draft
          if (record.key === NEW_DRAFT_KEY) {
            setAccounts(nextAccounts)
            setSelectedId(NEW_DRAFT_KEY)
            setDraft(normalizedDraft(value))
            setDirty(true)
            setMessage(t('draftRestored'))
            setError('')
            return true
          }
          const server = nextAccounts.find(account => account.id === record.key)
          if (!server || value?.id !== record.key) {
            removeDraftRecord(record.key)
            continue
          }
          setAccounts(nextAccounts)
          setSelectedId(server.id)
          setDraft(normalizedDraft(value))
          setDirty(true)
          setMessage(t('draftRestored'))
          setError('')
          return true
        }
        return false
      }

      const load = async (options = {}) => {
        setLoading(true)
        setError('')
        setConflict(false)
        try {
          const data = await api('registry')
          const nextAccounts = data.accounts || []
          setDataDir(data.dataDir || '')
          setBrowserAvailable(data.browserAvailable !== false)
          if (options.restore && restoreMostRecentDraft(nextAccounts)) return
          applyRegistry(nextAccounts, options.preferredId || '')
        } catch (err) {
          setError(`${t('loadFailed')}：${err.message || err}`)
        } finally {
          setLoading(false)
        }
      }

      useEffect(() => { load({ restore: true }) }, [])

      useEffect(() => {
        const handleFocus = () => {
          if (loading || saving || dirty || !selectedId || selectedId === NEW_DRAFT_KEY) return
          load({ restore: false, preferredId: selectedId })
        }
        window.addEventListener('focus', handleFocus)
        return () => window.removeEventListener('focus', handleFocus)
      }, [dirty, loading, saving, selectedId])

      useLayoutEffect(() => {
        if (!draft || !dirty) return
        writeDraftRecord(selectedId === NEW_DRAFT_KEY ? NEW_DRAFT_KEY : draft.id, draft)
      }, [draft, dirty, selectedId])

      const selectAccount = account => {
        if (loading || saving) return
        if (selectedId === account.id) {
          scrollToTop()
          return
        }
        if (dirty && draft) {
          writeDraftRecord(selectedId === NEW_DRAFT_KEY ? NEW_DRAFT_KEY : draft.id, draft)
        }
        const record = readDraftRecord(account.id)
        setSelectedId(account.id)
        setConflict(false)
        if (record?.draft) {
          setDraft(normalizedDraft({ ...record.draft, id: account.id }))
          setDirty(true)
          notify(t('draftRestored'))
        } else {
          setDraft(clone(account))
          setDirty(false)
          clearFeedback()
        }
        setTestResult(null); setTestError('')
        setUploadFile(null); setUploadTitle(''); setPasteTitle(''); setPasteText('')
        setSearchQuery('')
        scrollToTop()
      }

      const startNew = () => {
        if (loading || saving) return
        if (selectedId === NEW_DRAFT_KEY) {
          scrollToTop()
          return
        }
        if (dirty && draft) {
          writeDraftRecord(selectedId === NEW_DRAFT_KEY ? NEW_DRAFT_KEY : draft.id, draft)
        }
        const record = readDraftRecord(NEW_DRAFT_KEY)
        setSelectedId(NEW_DRAFT_KEY)
        setConflict(false)
        if (record?.draft) {
          setDraft(normalizedDraft(record.draft))
          setDirty(true)
          notify(t('draftRestored'))
        } else {
          setDraft(emptyAccount())
          setDirty(false)
          clearFeedback()
        }
        setTestResult(null); setTestError('')
        setUploadFile(null); setUploadTitle(''); setPasteTitle(''); setPasteText('')
        setSearchQuery('')
        scrollToTop()
      }

      const discardChanges = () => {
        if (loading || saving || !draft) return
        removeDraftRecord(selectedId === NEW_DRAFT_KEY ? NEW_DRAFT_KEY : draft.id)
        setConflict(false)
        setTestResult(null); setTestError('')
        setUploadFile(null); setUploadTitle(''); setPasteTitle(''); setPasteText('')
        setSearchQuery('')
        if (selectedId === NEW_DRAFT_KEY) {
          setDraft(emptyAccount())
          setDirty(false)
          setSelectedId(NEW_DRAFT_KEY)
          notify(t('discarded'))
          scrollToTop()
          return
        }
        if (draft.id) {
          const server = accounts.find(account => account.id === draft.id)
          if (server) {
            setDraft(clone(server))
            setDirty(false)
            notify(t('discarded'))
            scrollToTop()
            return
          }
        }
        if (accounts.length) {
          setSelectedId(accounts[0].id)
          setDraft(clone(accounts[0]))
          setDirty(false)
          notify(t('discarded'))
        } else {
          setSelectedId('')
          setDraft(null)
          setDirty(false)
          setMessage(t('discarded'))
          setError('')
        }
        scrollToTop()
      }

      const refresh = async () => {
        if (loading || saving) return
        if (dirty && !window.confirm(t('refreshDiscardConfirm'))) return
        if (dirty) removeDraftRecord(selectedId === NEW_DRAFT_KEY ? NEW_DRAFT_KEY : draft?.id)
        clearFeedback()
        await load({ restore: false, preferredId: selectedId === NEW_DRAFT_KEY ? '' : selectedId })
      }

      const save = async (force = false) => {
        if (!draft || saving || loading) return
        if (!String(draft.name || '').trim()) { fail(new Error(t('nameRequired'))); return }
        if (draft.id && !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(draft.id)) {
          fail(new Error(t('idInvalid')))
          return
        }
        if ((draft.commands || []).some(command => !String(command.trigger || '').trim())) {
          fail(new Error(t('commandTriggerRequired')))
          return
        }
        if ((draft.commands || []).some(command => command.mode === 'reply' && !String(command.text || '').trim())) {
          fail(new Error(t('commandReplyRequired')))
          return
        }
        if ((draft.socials || []).some(social =>
          !String(social.platform || '').trim() && !String(social.handle || '').trim() && !String(social.url || '').trim())) {
          fail(new Error(t('socialRequired')))
          return
        }
        const creating = selectedId === NEW_DRAFT_KEY
        const oldKey = creating ? NEW_DRAFT_KEY : draft.id
        setSaving(true)
        clearFeedback()
        try {
          const data = await api('save', {
            method: 'POST',
            body: {
              account: draft,
              expectedUpdatedAt: force || creating ? '' : (draft.updatedAt || ''),
              create: creating,
            },
          })
          removeDraftRecord(oldKey)
          removeDraftRecord(data.account.id)
          setConflict(false)
          setAccounts(data.accounts || [])
          setSelectedId(data.account.id)
          setDraft(clone(data.account))
          setDirty(false)
          notify(t('saved'))
        } catch (err) {
          if (err?.code === 'VERSION_CONFLICT') {
            setConflict(true)
            setError(t('saveConflict'))
            setMessage('')
          } else {
            setConflict(false)
            fail(err)
          }
        } finally {
          setSaving(false)
        }
      }

      const removeAccount = async () => {
        if (!draft?.id || saving || loading) return
        if (!window.confirm(t('deleteConfirm'))) return
        setDeleting(true)
        clearFeedback()
        try {
          const data = await api('delete', { method: 'POST', body: { id: draft.id } })
          removeDraftRecord(draft.id)
          setConflict(false)
          applyRegistry(data.accounts || [], '')
          notify(t('accountDeleted'))
        } catch (err) {
          fail(err)
        } finally {
          setDeleting(false)
        }
      }

      const addCommand = () => {
        setDraft(prev => ({ ...prev, commands: [...(prev.commands || []), {
          id: localId('c'), trigger: '', match: 'exact', mode: 'ai', text: '',
        }] }))
        markDirty()
      }
      const updateCommand = (index, patch) => {
        setDraft(prev => ({
          ...prev,
          commands: (prev.commands || []).map((item, at) => at === index ? { ...item, ...patch } : item),
        }))
        markDirty()
      }
      const removeCommand = index => {
        setDraft(prev => ({ ...prev, commands: (prev.commands || []).filter((_, at) => at !== index) }))
        markDirty()
      }

      const addSocial = () => {
        setDraft(prev => ({ ...prev, socials: [...(prev.socials || []), {
          id: localId('s'), platform: '', handle: '', url: '', note: '',
        }] }))
        markDirty()
      }
      const updateSocial = (index, patch) => {
        setDraft(prev => ({
          ...prev,
          socials: (prev.socials || []).map((item, at) => at === index ? { ...item, ...patch } : item),
        }))
        markDirty()
      }
      const removeSocial = index => {
        setDraft(prev => ({ ...prev, socials: (prev.socials || []).filter((_, at) => at !== index) }))
        markDirty()
      }

      const applyDocAccount = account => {
        setAccounts(prev => prev.map(item => item.id === account.id
          ? { ...item, docs: account.docs || [] }
          : item))
        setDraft(prev => (prev && prev.id === account.id ? { ...prev, docs: account.docs || [] } : prev))
      }

      const uploadDocument = async () => {
        if (!draft?.id || !uploadFile) return
        if (uploadFile.size > 5 * 1024 * 1024) { fail(new Error(t('fileTooLarge'))); return }
        setDocUploading(true)
        clearFeedback()
        try {
          const dataUrl = await readFileAsDataUrl(uploadFile)
          const encoded = dataUrl.slice(dataUrl.indexOf(',') + 1)
          const data = await api('doc', {
            method: 'POST',
            body: {
              accountId: draft.id,
              title: uploadTitle.trim() || uploadFile.name,
              filename: uploadFile.name,
              mime: uploadFile.type || '',
              data: encoded,
            },
          })
          applyDocAccount(data.account)
          setUploadFile(null)
          setUploadTitle('')
          setFileInputKey(value => value + 1)
          notify(t('docSaved'))
        } catch (err) {
          fail(err)
        } finally {
          setDocUploading(false)
        }
      }

      const addTextDocument = async () => {
        if (!draft?.id || !pasteText.trim()) return
        setDocUploading(true)
        clearFeedback()
        try {
          const data = await api('doc', {
            method: 'POST',
            body: {
              accountId: draft.id,
              title: pasteTitle.trim() || '文档',
              filename: 'document.md',
              mime: 'text/markdown',
              text: pasteText,
            },
          })
          applyDocAccount(data.account)
          setPasteTitle('')
          setPasteText('')
          notify(t('docSaved'))
        } catch (err) {
          fail(err)
        } finally {
          setDocUploading(false)
        }
      }

      const removeDocument = async doc => {
        if (!draft?.id || !doc) return
        if (!window.confirm(t('deleteDocConfirm'))) return
        setDocUploading(true)
        clearFeedback()
        try {
          const data = await api('doc-delete', { method: 'POST', body: { accountId: draft.id, docId: doc.id } })
          applyDocAccount(data.account)
          notify(t('docDeleted'))
        } catch (err) {
          fail(err)
        } finally {
          setDocUploading(false)
        }
      }

      const runSearchTest = async () => {
        if (!draft?.id || !searchQuery.trim()) return
        setTesting(true)
        setTestError('')
        setTestResult(null)
        try {
          const data = await api('search-test', { method: 'POST', body: { accountId: draft.id, query: searchQuery.trim() } })
          setTestResult(data)
        } catch (err) {
          setTestError(err.message || String(err))
        } finally {
          setTesting(false)
        }
      }

      const countLabel = t('accountCount', accounts.length)

      return h('div', { className: 'dsa-page', ref: pageRef },
        h('style', null, CSS),
        h('div', { className: 'dsa-inner' },
          h('div', { className: 'dsa-header' },
            h('div', null,
              h('h1', { className: 'dsa-title' }, t('title')),
              h('p', { className: 'dsa-sub' }, t('subtitle')),
              h('p', { className: 'dsa-tiny', style: { margin: '4px 0 0' } }, t('boundary')),
              dataDir ? h('div', { className: 'dsa-data' }, `${t('dataDirLabel')}：${dataDir}`) : null),
            h('div', { className: 'dsa-row' },
              h('span', { className: 'dsa-badge' }, countLabel),
              h('button', {
                type: 'button', className: 'dsa-btn', disabled: loading || saving,
                onClick: refresh,
              }, loading ? t('refreshing') : t('refresh')),
              h('button', {
                type: 'button', className: 'dsa-btn dsa-btn-brand',
                disabled: loading || saving || selectedId === NEW_DRAFT_KEY,
                onClick: startNew,
              }, t('newAccount')))),

          h('div', { className: 'dsa-layout' },
            h('aside', { className: 'dsa-side' },
              h('div', { className: 'dsa-card dsa-side-card' },
                h('div', { className: 'dsa-side-head' },
                  h('span', { className: 'dsa-side-title' }, t('accounts')),
                  h('span', { className: 'dsa-tiny' }, countLabel)),
                accounts.length === 0
                  ? h('div', { className: 'dsa-empty' }, t('noAccounts'))
                  : h('div', { className: 'dsa-list' }, accounts.map(account => h('button', {
                    key: account.id, type: 'button',
                    className: `dsa-account${selectedId === account.id ? ' is-active' : ''}`,
                    'aria-current': selectedId === account.id ? 'true' : undefined,
                    onClick: () => selectAccount(account),
                  },
                  h('i', { className: `dsa-dot ${account.enabled !== false ? 'is-on' : 'is-off'}` }),
                  h(AccountAvatar, { name: account.name }),
                  h('span', { className: 'dsa-acct-main' },
                    h('span', { className: 'dsa-acct-name' },
                      h('b', null, account.name || account.id),
                      h('span', { className: 'dsa-badge' }, kindBadge(t, account.kind)),
                      account.enabled === false
                        ? h('span', { className: 'dsa-badge' }, t('disabledLabel'))
                        : null),
                    h('span', { className: 'dsa-acct-meta' },
                      h('span', null, account.platformId || '—'),
                      h('span', null, '·'),
                      h('span', null, t('docsShort', account.docs?.length || 0)))))))),
            h('main', { className: 'dsa-main' },
              loading
                ? h('div', { className: 'dsa-card dsa-empty' }, t('refreshing'))
                : draft
                  ? h(AccountEditor, {
                    t, draft, setDraft, dirty, saving, deleting, message, error, busy: docUploading, conflict,
                    onSave: () => save(false), onForceSave: () => save(true),
                    onDelete: removeAccount, onDiscard: discardChanges, onDirty: markDirty,
                    isNewAccount: selectedId === NEW_DRAFT_KEY, browserAvailable,
                    onAddCommand: addCommand, onUpdateCommand: updateCommand, onRemoveCommand: removeCommand,
                    onAddSocial: addSocial, onUpdateSocial: updateSocial, onRemoveSocial: removeSocial,
                    docMode, setDocMode, uploadFile, setUploadFile, uploadTitle, setUploadTitle,
                    docUploading, onUploadDoc: uploadDocument, pasteTitle, setPasteTitle, pasteText, setPasteText,
                    onAddTextDoc: addTextDocument, fileInputRef, fileInputKey,
                    onDeleteDoc: removeDocument,
                    searchQuery, setSearchQuery, onSearchTest: runSearchTest, testing, testResult, testError,
                  })
                  : accounts.length === 0
                    ? error
                      ? h('div', { className: 'dsa-card', style: { padding: 30, textAlign: 'center' } },
                        h('h2', { style: { margin: '0 0 8px', fontSize: 17, fontWeight: 650 } }, t('loadFailed')),
                        h('p', { className: 'dsa-banner is-error', role: 'alert', style: { textAlign: 'left' } }, error),
                        h('button', {
                          type: 'button', className: 'dsa-btn dsa-btn-brand', disabled: loading,
                          onClick: () => load({ restore: true }),
                        }, loading ? t('refreshing') : t('refresh')))
                      : h(EmptyState, { t, onCreate: startNew })
                    : h('div', { className: 'dsa-card', style: { padding: 34, textAlign: 'center' } },
                      h('h2', { style: { margin: '0 0 6px', fontSize: 17, fontWeight: 650 } }, t('selectAccount')),
                      h('p', { className: 'dsa-hint' }, t('selectAccountHint'))))))))
    }

    function AIPanelIcon({ size = 18 } = {}) {
      const edge = Number(size) || 18
      return h('svg', {
        width: edge, height: edge, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': 'true',
      },
      h('circle', { cx: '12', cy: '12', r: '8.6', stroke: 'currentColor', strokeWidth: '1.6' }),
      h('path', { d: 'M3.6 12h16.8M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6S14.4 18.2 12 20.6M12 3.4C9.6 5.8 8.4 8.7 8.4 12s1.2 6.2 3.6 8.6', stroke: 'currentColor', strokeWidth: '1.4', strokeLinecap: 'round' }),
      h('circle', { cx: '18.4', cy: '6.2', r: '2.5', fill: 'var(--dsw-alias-bg-base)', stroke: 'currentColor', strokeWidth: '1.5' }),
      h('path', { d: 'M18.4 5.2v2M17.4 6.2h2', stroke: 'currentColor', strokeWidth: '1.1', strokeLinecap: 'round' }))
    }

    function apply(ctx) {
      ctx.inject(['locale'], sctx => {
        sctx.effect(() => {
          const face = sctx.get('locale')
          localeFace = face
          let dispose = null
          if (typeof face?.register === 'function') {
            dispose = face.register(NS, { zh: UI_ZH, en: UI_EN })
          }
          try {
            labelTranslate = typeof face?.bind === 'function' ? face.bind(NS) : null
          } catch {
            labelTranslate = null
          }
          if (typeof face?.subscribe === 'function') {
            const unsubscribe = face.subscribe(updateLocale)
            updateLocale()
            return () => {
              unsubscribe?.()
              dispose?.()
              if (localeFace === face) localeFace = null
              if (labelTranslate) labelTranslate = null
            }
          }
          updateLocale()
          return () => {
            dispose?.()
            if (localeFace === face) localeFace = null
            if (labelTranslate) labelTranslate = null
          }
        }, 'ai accounts: locale')
      })

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: 'ai-accounts',
        order: 46,
        label: () => fallbackT('panelLabel'),
      }, AIPanelIcon))
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: 'ai-accounts',
        locale: NS,
      }, AIAccountPanel))
    }

    exports.name = 'dsh-ai-accounts'
    exports.inject = ['slots']
    exports.apply = apply
    return module.exports
  },
})
