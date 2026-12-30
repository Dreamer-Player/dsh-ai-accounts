/**
 * File-backed account registry.
 *
 * The registry is intentionally shared by every DSH host that loads this
 * bundle, so the desktop page can manage the accounts used by separate QQ
 * bot profiles. Every operation re-reads the file: an account save from one
 * host is visible to the next tool call in another host without a restart.
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
  statSync,
  realpathSync,
} from 'node:fs'
import { basename, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'

export const KINDS = ['qq-personal', 'qq-official', 'custom']
export const MAX_DOC_BYTES = 5 * 1024 * 1024
export const MAX_READ_CHARS = 24_000
export const MAX_ACCOUNT_ID = 64

const TEXT_EXTENSIONS = new Set([
  '.md', '.markdown', '.txt', '.json', '.jsonl', '.yaml', '.yml', '.csv', '.tsv',
  '.log', '.html', '.htm', '.xml', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.py', '.toml', '.ini', '.rst', '.tex', '.sql',
])

const MIME_BY_EXTENSION = {
  '.md': 'text/markdown',
  '.markdown': 'text/markdown',
  '.txt': 'text/plain',
  '.json': 'application/json',
  '.jsonl': 'application/x-ndjson',
  '.yaml': 'application/yaml',
  '.yml': 'application/yaml',
  '.csv': 'text/csv',
  '.tsv': 'text/tab-separated-values',
  '.log': 'text/plain',
  '.html': 'text/html',
  '.htm': 'text/html',
  '.xml': 'application/xml',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.cjs': 'text/javascript',
  '.ts': 'text/plain',
  '.tsx': 'text/plain',
  '.jsx': 'text/plain',
  '.py': 'text/x-python',
  '.toml': 'application/toml',
  '.ini': 'text/plain',
  '.rst': 'text/plain',
  '.tex': 'text/plain',
  '.sql': 'application/sql',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

const DEFAULT_WEB = { search: false, fetch: false, browser: false, maxResults: 5 }

function nowIso() {
  return new Date().toISOString()
}

function clean(value, max = 2000) {
  return String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max)
}

/** Fields that feed the prompt as data must stay single-line. */
function oneLine(value, max = 500) {
  return clean(String(value ?? '').replace(/\s+/g, ' '), max)
}

function clampInt(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

/** Expand `~` and resolve a configured data directory. */
export function resolveDataDir(config) {
  let configured = clean(config?.dataDir, 2000)
  if (!configured) {
    const home = process.env.DSH_HOME || join(homedir(), '.dsh')
    return join(home, 'ai-accounts')
  }
  if (configured === '~') configured = homedir()
  else if (configured.startsWith('~/') || configured.startsWith('~\\')) {
    configured = join(homedir(), configured.slice(2))
  }
  return resolve(configured)
}

export function registryFile(dataDir) {
  return join(dataDir, 'registry.json')
}

export function docsDir(dataDir, accountId) {
  return join(dataDir, 'docs', accountId)
}

export function emptyRegistry() {
  return { version: 1, accounts: [] }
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
    web: { ...DEFAULT_WEB },
    commands: [],
    socials: [],
    docs: [],
    createdAt: '',
    updatedAt: '',
  }
}

function cleanId(value) {
  return clean(value, 80).replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '')
}

function safeFilename(value) {
  const raw = basename(String(value ?? '').replace(/\\/g, '/'))
  const cleaned = raw
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/^\.+/, '')
    .trim()
    .slice(0, 120)
  return cleaned || 'document'
}

function normalizeWeb(value, fallback = DEFAULT_WEB) {
  const source = value && typeof value === 'object' ? value : {}
  return {
    search: source.search === undefined ? Boolean(fallback.search) : Boolean(source.search),
    fetch: source.fetch === undefined ? Boolean(fallback.fetch) : Boolean(source.fetch),
    browser: source.browser === undefined ? Boolean(fallback.browser) : Boolean(source.browser),
    maxResults: clampInt(source.maxResults, 1, 10, clampInt(fallback.maxResults, 1, 10, 5)),
  }
}

function normalizeCommands(value) {
  const list = Array.isArray(value) ? value : []
  return list
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const trigger = clean(item.trigger, 80)
      if (!trigger) return null
      return {
        id: cleanId(item.id) || randomUUID().slice(0, 8),
        trigger,
        match: item.match === 'prefix' ? 'prefix' : 'exact',
        mode: item.mode === 'reply' || item.mode === 'silent' ? item.mode : 'ai',
        text: clean(item.text, 2000),
      }
    })
    .filter(Boolean)
    .slice(0, 80)
}

function normalizeSocials(value) {
  const list = Array.isArray(value) ? value : []
  return list
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const platform = oneLine(item.platform, 80)
      const handle = oneLine(item.handle, 100)
      const url = oneLine(item.url, 500)
      if (!platform && !handle && !url) return null
      return {
        id: cleanId(item.id) || randomUUID().slice(0, 8),
        platform: platform || '账号',
        handle,
        url,
        note: oneLine(item.note, 500),
      }
    })
    .filter(Boolean)
    .slice(0, 80)
}

function normalizeDoc(item) {
  if (!item || typeof item !== 'object') return null
  const id = cleanId(item.id)
  const path = clean(item.path, 2000)
  if (!id || !path) return null
  return {
    id,
    title: oneLine(item.title, 160) || safeFilename(item.filename || basename(path)) || '文档',
    filename: safeFilename(item.filename || basename(path)),
    mime: clean(item.mime, 120) || 'application/octet-stream',
    size: Math.max(0, Number(item.size) || 0),
    path,
    source: ['ui', 'ai', 'path'].includes(item.source) ? item.source : 'ui',
    createdAt: clean(item.createdAt, 60) || nowIso(),
  }
}

function normalizeAccount(raw, existing = undefined, options = {}) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const base = existing ? { ...emptyAccount(), ...existing } : emptyAccount()
  const docs = existing
    ? (Array.isArray(existing.docs) ? existing.docs.map(normalizeDoc).filter(Boolean) : [])
    : (options.trustDocs && Array.isArray(source.docs) ? source.docs.map(normalizeDoc).filter(Boolean) : [])
  const id = existing ? existing.id : cleanId(source.id)
  if (!id) throw new Error('账号 ID 不能为空')
  if (id.length > MAX_ACCOUNT_ID) throw new Error('账号 ID 太长')
  const kind = KINDS.includes(source.kind) ? source.kind : base.kind
  const name = clean(source.name, 120)
  if (!name) throw new Error('账号名称不能为空')
  return {
    ...base,
    id,
    name,
    kind,
    platformId: clean(source.platformId ?? base.platformId, 160),
    appId: clean(source.appId ?? base.appId, 160),
    enabled: source.enabled === undefined ? Boolean(base.enabled) : Boolean(source.enabled),
    workspace: clean(source.workspace ?? base.workspace, 1000),
    notes: clean(source.notes ?? base.notes, 8000),
    web: normalizeWeb(source.web ?? base.web, base.web),
    commands: Array.isArray(source.commands) ? normalizeCommands(source.commands) : (base.commands || []),
    socials: Array.isArray(source.socials) ? normalizeSocials(source.socials) : (base.socials || []),
    docs,
    createdAt: existing?.createdAt || clean(source.createdAt, 60) || nowIso(),
    // A missing updatedAt must stay stable across reads; inventing a fresh one
    // on every load would make the optimistic check reject every write. An
    // empty value deliberately disables the check until the first save.
    updatedAt: existing?.updatedAt || clean(source.updatedAt, 60) || clean(source.createdAt, 60) || '',
  }
}

export function normalizeRegistry(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const accounts = []
  const seen = new Set()
  for (const item of Array.isArray(source.accounts) ? source.accounts : []) {
    let platformId = ''
    let kind = 'custom'
    let name = ''
    try {
      const account = normalizeAccount({ ...item, id: cleanId(item?.id) || generateId(item, new Set()) }, undefined, { trustDocs: true })
      if (seen.has(account.id)) continue
      seen.add(account.id)
      accounts.push(account)
      platformId = account.platformId
      kind = account.kind
      name = account.name
    } catch {
      // Ignore a broken row rather than making the whole registry unusable.
      void platformId
      void kind
      void name
    }
  }
  return { version: 1, accounts }
}

export function loadRegistry(dataDir) {
  const file = registryFile(dataDir)
  if (!existsSync(file)) return emptyRegistry()
  const text = readFileSync(file, 'utf8')
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (err) {
    throw new Error(`账号数据文件无法解析：${file}（${err?.message ?? err}）`)
  }
  return normalizeRegistry(parsed)
}

export function storeRegistry(dataDir, registry) {
  mkdirSync(dataDir, { recursive: true })
  const file = registryFile(dataDir)
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`
  writeFileSync(temp, `${JSON.stringify(normalizeRegistry(registry), null, 2)}\n`, 'utf8')
  try {
    renameSync(temp, file)
  } catch (err) {
    // Windows can reject replacing a file opened by another process. Fall back
    // to a direct write; the next successful save will restore the atomic path.
    try {
      writeFileSync(file, `${JSON.stringify(normalizeRegistry(registry), null, 2)}\n`, 'utf8')
    } finally {
      try { rmSync(temp, { force: true }) } catch { /* ignore */ }
    }
    if (!existsSync(file)) throw err
  }
}

function slug(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

function generateId(item, taken) {
  const source = item && typeof item === 'object' ? item : {}
  const kindPrefix = source.kind === 'qq-official' ? 'qqbot' : source.kind === 'qq-personal' ? 'qq' : 'ai'
  const platform = slug(source.platformId)
  const fromName = slug(source.name)
  let base = fromName || (platform ? `${kindPrefix}-${platform}` : `${kindPrefix}-${randomUUID().slice(0, 6)}`)
  base = base.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'account'
  let candidate = base.slice(0, MAX_ACCOUNT_ID)
  let index = 2
  while (taken.has(candidate)) {
    candidate = `${base.slice(0, Math.max(1, MAX_ACCOUNT_ID - 4))}-${index}`
    index += 1
  }
  return candidate
}

/**
 * Upsert one account. Documents are host-owned metadata and are never accepted
 * from the browser. The panel passes the `updatedAt` it loaded; if another
 * host or the AI has changed the account since then, reject the stale save
 * instead of silently reverting commands/socials/web settings.
 */
export function saveAccount(dataDir, payload, options = {}) {
  const registry = loadRegistry(dataDir)
  const payloadId = cleanId(payload?.id)
  const existing = payloadId ? registry.accounts.find((entry) => entry.id === payloadId) : undefined
  const creating = options.create === true
  const updating = options.create === false
  if (creating && existing) throw new Error(`账号 ID「${payloadId}」已经存在`)
  if (updating && !existing) throw new Error('这个账号已经被删除或移动，请刷新后再保存')
  const expectedUpdatedAt = clean(options.expectedUpdatedAt, 80)
  if (existing && expectedUpdatedAt && existing.updatedAt && existing.updatedAt !== expectedUpdatedAt) {
    const error = new Error('这个账号刚刚在别处被修改过；当前草稿可以覆盖保存，或刷新查看最新内容。')
    error.code = 'VERSION_CONFLICT'
    throw error
  }
  if (!existing) {
    const taken = new Set(registry.accounts.map((entry) => entry.id))
    const id = payloadId || generateId(payload, taken)
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(id)) {
      throw new Error('账号 ID 只能包含英文、数字、短横线和下划线，且以英文或数字开头')
    }
    if (taken.has(id)) throw new Error(`账号 ID「${id}」已经存在`)
    payload = { ...payload, id }
  }
  const account = { ...normalizeAccount(payload, existing), updatedAt: nowIso() }
  const accounts = existing
    ? registry.accounts.map((entry) => (entry.id === existing.id ? account : entry))
    : [...registry.accounts, account]
  storeRegistry(dataDir, { version: 1, accounts })
  return { account, registry: { version: 1, accounts } }
}

export function deleteAccount(dataDir, accountId) {
  const registry = loadRegistry(dataDir)
  const id = cleanId(accountId)
  const exists = registry.accounts.some((entry) => entry.id === id)
  if (!exists) throw new Error('账号不存在')
  const accounts = registry.accounts.filter((entry) => entry.id !== id)
  storeRegistry(dataDir, { version: 1, accounts })
  try { rmSync(docsDir(dataDir, id), { recursive: true, force: true }) } catch { /* ignore */ }
  return { registry: { version: 1, accounts } }
}

function normalizedPath(value) {
  const raw = resolve(String(value ?? ''))
  try { return realpathSync.native(raw) } catch { return raw }
}

function samePath(a, b) {
  return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b
}

function inside(root, target) {
  const rel = relative(root, target)
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel) && rel.split(sep)[0] !== '..')
}

function workspaceRoots(account) {
  const roots = []
  for (const part of String(account?.workspace ?? '').split(/[\r\n,;]+/)) {
    const value = part.trim()
    if (value) roots.push(value)
  }
  return roots
}

/**
 * Choose the account whose workspace contains the agent's cwd. Longest root
 * wins, so a profile root and a nested per-peer directory can coexist.
 */
export function accountForCwd(registry, cwd, options = {}) {
  if (!cwd) return undefined
  const target = normalizedPath(cwd)
  let best
  let bestLength = -1
  for (const account of registry.accounts) {
    if (!account.enabled && options.includeDisabled !== true) continue
    for (const rootValue of workspaceRoots(account)) {
      const root = normalizedPath(rootValue)
      if (!inside(root, target)) continue
      if (root.length > bestLength) {
        best = account
        bestLength = root.length
      }
    }
  }
  return best
}

export function accountById(registry, id) {
  return registry.accounts.find((account) => account.id === cleanId(id))
}

export function isTextExtension(filename) {
  return TEXT_EXTENSIONS.has(extname(String(filename ?? '')).toLowerCase())
}

export function mimeFor(filename, fallback = 'application/octet-stream') {
  return MIME_BY_EXTENSION[extname(String(filename ?? '')).toLowerCase()] || fallback
}

function decodeBase64(value) {
  const text = String(value ?? '')
  if (!text) return Buffer.alloc(0)
  const raw = text.replace(/^data:[^;,]+;base64,/, '')
  return Buffer.from(raw, 'base64')
}

function readSourceBytes(path, allowedRoots) {
  const absolute = resolve(path)
  const real = normalizedPath(absolute)
  if (activeAllowedRoots(allowedRoots).length > 0) {
    const allowed = activeAllowedRoots(allowedRoots)
    if (!allowed.some((root) => inside(normalizedPath(root), real))) {
      throw new Error('只能把当前 AI 工作区里的文件加入资料库')
    }
  }
  let stat
  try {
    stat = statSync(real)
  } catch {
    throw new Error(`文件不存在：${path}`)
  }
  if (!stat.isFile()) throw new Error('这不是一个文件')
  if (stat.size > MAX_DOC_BYTES) throw new Error('文档超过 5 MB，先放在工作区里用 read 工具读取')
  return { bytes: readFileSync(real), filename: basename(real), mime: mimeFor(real) }
}

function activeAllowedRoots(value) {
  if (!Array.isArray(value)) return []
  return value.map((item) => String(item ?? '').trim()).filter(Boolean)
}

/** Add a document from browser bytes, pasted text, or an allowed local path. */
export function addDocument(dataDir, accountId, input, options = {}) {
  const registry = loadRegistry(dataDir)
  const account = accountById(registry, accountId)
  if (!account) throw new Error('账号不存在')
  const source = ['ui', 'ai', 'path'].includes(options.source) ? options.source : 'ui'
  let bytes
  let filename
  let mime
  if (input?.path) {
    const read = readSourceBytes(String(input.path), options.allowedRoots)
    bytes = read.bytes
    filename = clean(input.filename, 200) || read.filename
    mime = clean(input.mime, 120) || read.mime
  } else if (input?.data !== undefined) {
    bytes = decodeBase64(input.data)
    filename = clean(input.filename, 200) || 'document.bin'
    mime = clean(input.mime, 120) || mimeFor(filename)
  } else {
    const text = String(input?.text ?? '')
    bytes = Buffer.from(text, 'utf8')
    filename = clean(input?.filename, 200) || 'document.md'
    mime = clean(input?.mime, 120) || mimeFor(filename, 'text/markdown')
  }
  if (bytes.length > MAX_DOC_BYTES) throw new Error('文档超过 5 MB，没有保存')
  const filenameSafe = safeFilename(filename)
  const targetDir = docsDir(dataDir, account.id)
  mkdirSync(targetDir, { recursive: true })
  const docId = `d${randomUUID().slice(0, 10)}`
  const target = join(targetDir, `${docId}-${filenameSafe}`)
  writeFileSync(target, bytes)
  const doc = normalizeDoc({
    id: docId,
    title: clean(input?.title, 160) || filenameSafe,
    filename: filenameSafe,
    mime,
    size: bytes.length,
    path: target,
    source,
    createdAt: nowIso(),
  })
  // Documents are a separate resource. They are preserved by saveAccount and
  // deliberately do not advance updatedAt, so adding a document from the AI or
  // the panel never invalidates an in-progress account-fields draft.
  const next = {
    ...account,
    docs: [...account.docs, doc].slice(0, 200),
  }
  const accounts = registry.accounts.map((entry) => (entry.id === account.id ? next : entry))
  storeRegistry(dataDir, { version: 1, accounts })
  return { account: next, doc, registry: { version: 1, accounts } }
}

export function deleteDocument(dataDir, accountId, docId) {
  const registry = loadRegistry(dataDir)
  const account = accountById(registry, accountId)
  if (!account) throw new Error('账号不存在')
  const id = cleanId(docId)
  const doc = account.docs.find((entry) => entry.id === id)
  if (!doc) throw new Error('文档不存在')
  const root = resolve(docsDir(dataDir, account.id))
  const file = resolve(doc.path)
  if (inside(root, normalizePathForDelete(file))) {
    try { rmSync(file, { force: true }) } catch { /* ignore */ }
  }
  const next = { ...account, docs: account.docs.filter((entry) => entry.id !== id) }
  const accounts = registry.accounts.map((entry) => (entry.id === account.id ? next : entry))
  storeRegistry(dataDir, { version: 1, accounts })
  return { account: next, registry: { version: 1, accounts } }
}

function normalizePathForDelete(file) {
  try { return realpathSync.native(file) } catch { return file }
}

export function readDocument(dataDir, accountId, docId, maxChars = MAX_READ_CHARS) {
  const registry = loadRegistry(dataDir)
  const account = accountById(registry, accountId)
  if (!account) throw new Error('账号不存在')
  const doc = account.docs.find((entry) => entry.id === cleanId(docId))
  if (!doc) throw new Error('文档不存在')
  const isText = isTextExtension(doc.filename)
  if (!isText) {
    return {
      doc,
      text: '',
      binary: true,
      truncated: false,
      message: '这是二进制文档，已给出本机路径；请用对应工具打开。',
    }
  }
  const text = readFileSync(doc.path, 'utf8')
  const truncated = text.length > maxChars
  return {
    doc,
    text: truncated ? text.slice(0, maxChars) : text,
    binary: false,
    truncated,
    message: truncated ? `只显示前 ${maxChars} 个字符` : '',
  }
}

export function accountSummary(account) {
  return {
    id: account.id,
    name: account.name,
    kind: account.kind,
    platformId: account.platformId,
    appId: account.appId,
    enabled: account.enabled,
    workspace: account.workspace,
    web: account.web,
    commands: account.commands.length,
    socials: account.socials.length,
    docs: account.docs.length,
    updatedAt: account.updatedAt,
  }
}

export { normalizeAccount, workspaceRoots, inside }
