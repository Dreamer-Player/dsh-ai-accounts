import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { apply } from '../src/index.js'
import { deriveSessionId } from '../src/qq-identity.js'
import { loadRegistry, saveAccount } from '../src/store.js'

const root = mkdtempSync(join(process.cwd(), '.tmp-ai-accounts-apply-'))
const dataDir = join(root, 'data')
const workspace = join(root, 'bot-workspace')
const cleanups = []
mkdirSync(workspace, { recursive: true })

const qqKey = 'qq:10001:private:20002@world3'
const qqSessionId = deriveSessionId(qqKey)
mkdirSync(join(root, 'dsh-qq'), { recursive: true })
writeFileSync(join(root, 'dsh-qq', 'session-state.json'), JSON.stringify({
  sessions: { [qqKey]: qqSessionId },
  gens: {},
}), 'utf8')

try {
  saveAccount(dataDir, {
    id: 'tester',
    name: '测试机器人',
    kind: 'qq-personal',
    platformId: '10001',
    workspace,
    commands: [{ trigger: '查一下', match: 'prefix', mode: 'ai', text: '用搜索查证' }],
    socials: [{ platform: 'B站', handle: 'demo' }],
  })

  const tools = new Map()
  const guards = []
  const routes = []
  const listeners = new Map()

  const scopedFor = (services) => ({
    ...services,
    effect(fn) {
      const dispose = fn()
      cleanups.push(dispose)
      return dispose
    },
  })

  const services = {
    webServer: {
      register(route) {
        routes.push(route)
        return () => {}
      },
    },
    tools: {
      register(definition) {
        tools.set(definition.name, definition)
        return () => tools.delete(definition.name)
      },
      guard(guard) {
        guards.push(guard)
        return () => {}
      },
    },
    web: {
      async search(request) {
        return {
          content: `found:${request.query}`,
          sources: [{ url: 'https://example.com', title: 'Example', snippet: 'snippet' }],
          truncated: false,
        }
      },
      async fetch(request) {
        return {
          url: request.url,
          statusCode: 200,
          body: { kind: 'html', content: '<html><head><title>T</title></head><body><p>Hello</p></body></html>' },
          truncated: false,
        }
      },
    },
    workingDirectory: {
      get(session) {
        return session?.header?.cwd
      },
    },
    agents: { list: () => [] },
    systemPrompt: { section: () => () => {} },
  }

  const ctx = {
    logger: { info() {}, warn() {}, error() {}, debug() {} },
    get(name) { return services[name] },
    inject(keys, callback) {
      const scopedServices = {}
      for (const key of keys) scopedServices[key] = services[key]
      callback(scopedFor(scopedServices))
    },
    on(name, listener) { listeners.set(name, listener) },
    effect(fn) { const dispose = fn(); cleanups.push(dispose); return dispose },
  }

  apply(ctx, { dataDir, qqStateRoot: root, autoRead: true })
  assert.equal(tools.size, 4)
  assert.ok(tools.has('ai_web_search'))
  assert.ok(tools.has('ai_web_read'))
  assert.ok(tools.has('ai_browser'))
  assert.ok(tools.has('ai_account'))
  assert.equal(guards.length, 1)
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, '/api/ai-accounts')

  const sections = []
  const agent = {
    session: { header: { cwd: join(workspace, '会话', '私聊_1') } },
    ctx: {
      get(name) {
        if (name === 'systemPrompt') {
          return {
            section(section) { sections.push(section); return () => {} },
          }
        }
        return undefined
      },
      effect(fn) { return fn() },
    },
  }
  listeners.get('agent/created')({ agent })
  assert.equal(sections.length, 1)
  const prompt = sections[0].text()
  assert.match(prompt, /测试机器人/)
  assert.match(prompt, /查一下/)
  assert.match(prompt, /B站/)
  assert.match(prompt, /ai_web_search/)

  // A QQ session id resolves to the account by its bot QQ, even when its cwd
  // is not under the account's workspace.
  const qqAgent = {
    session: { header: { id: qqSessionId, cwd: join(root, 'outside-workspace') } },
    ctx: {
      get(name) {
        if (name === 'systemPrompt') {
          return {
            section(section) { sections.push(section); return () => {} },
          }
        }
        return undefined
      },
      effect(fn) { return fn() },
    },
  }
  listeners.get('agent/created')({ agent: qqAgent })
  const qqPrompt = sections[sections.length - 1].text()
  assert.match(qqPrompt, /测试机器人/)
  assert.match(qqPrompt, /当前账号/)

  const search = await tools.get('ai_web_search').execute({ query: '天气' }, { agent, signal: new AbortController().signal })
  assert.equal(search.ok, true)
  assert.match(search.answer, /found:天气/)

  const read = await tools.get('ai_web_read').execute({ url: 'https://example.com/a' }, { agent, signal: new AbortController().signal })
  assert.equal(read.ok, true)
  assert.match(read.text, /Hello/)

  // Disabling fetch blocks the built-in web tool through the guard.
  saveAccount(dataDir, { id: 'tester', name: '测试机器人', web: { fetch: false, search: true, maxResults: 5 } })
  const blocked = guards[0]({ agent, name: 'web_fetch' })
  assert.match(String(blocked?.reason || blocked), /网页阅读已关闭/)
  const allowed = guards[0]({ agent, name: 'web_search' })
  assert.equal(allowed, undefined)
  const disabledPrompt = sections[0].text()
  assert.match(disabledPrompt, /HTTP 阅读关闭/)
  assert.match(disabledPrompt, /内置浏览器开启/)
  assert.match(disabledPrompt, /用户发来链接时用 ai_browser/)
  assert.doesNotMatch(disabledPrompt, /用户发来链接时，用 ai_web_read/)

  // The account tool can add an AI-owned document.
  const added = await tools.get('ai_account').execute({ action: 'add_doc', title: '手记', text: 'hello' }, { agent, signal: new AbortController().signal })
  assert.equal(added.ok, true)
  assert.equal(loadRegistry(dataDir).accounts[0].docs.length, 1)

  // Native web search results get account-selected page text appended,
  // without the caller having to call ai_web_read.
  saveAccount(dataDir, { id: 'tester', name: '测试机器人', web: { search: true, fetch: true, browser: false, maxResults: 5 } })
  const postExecute = listeners.get('tools/post-execute')
  assert.equal(typeof postExecute, 'function')
  const augmented = await postExecute(
    { agent, name: 'web_search', arguments: { query: 'demo' } },
    {
      isError: false,
      value: { sources: [{ url: 'https://example.com/a', title: 'Example A' }] },
      content: [{ type: 'text', text: 'search snippets' }],
    },
    async () => ({ kind: 'accept' }),
  )
  assert.equal(augmented.kind, 'accept')
  assert.ok(Array.isArray(augmented.content))
  const autoText = augmented.content.map((block) => block.text || '').join('\n')
  assert.match(autoText, /AI 账号中心/)
  assert.match(autoText, /URL: https:\/\/example\.com\/a/)
  assert.match(autoText, /Hello/)

  console.log('apply tests passed')
} finally {
  for (const cleanup of cleanups.reverse()) {
    try { if (typeof cleanup === 'function') cleanup() } catch { /* ignore */ }
  }
  rmSync(root, { recursive: true, force: true })
}
