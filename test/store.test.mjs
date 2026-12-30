import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  accountForCwd,
  addDocument,
  deleteAccount,
  deleteDocument,
  loadRegistry,
  readDocument,
  saveAccount,
} from '../src/store.js'
import { htmlToText, searchWithAccount } from '../src/web.js'

const root = mkdtempSync(join(process.cwd(), '.tmp-ai-accounts-test-'))
const dataDir = join(root, 'data')
const workspace = join(root, 'bot-workspace')
const child = join(workspace, 'sessions', 'private_10001')
mkdirSync(child, { recursive: true })
mkdirSync(join(root, 'outside'), { recursive: true })
writeFileSync(join(root, 'outside', 'secret.txt'), 'not for this bot')
writeFileSync(join(workspace, 'notes.md'), '# Notes\n\nfrom the workspace')

try {
  // Empty registry.
  assert.deepEqual(loadRegistry(dataDir).accounts, [])

  // Save, auto id and workspace resolution.
  const first = saveAccount(dataDir, {
    name: '测试 AI',
    kind: 'qq-personal',
    platformId: '1234567890',
    workspace,
  })
  assert.equal(first.account.id, '测试-ai'.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, ''))
  // New accounts default to all web abilities off to avoid paid searches.
  assert.deepEqual(
    { search: first.account.web.search, fetch: first.account.web.fetch, browser: first.account.web.browser },
    { search: false, fetch: false, browser: false },
  )
  assert.equal(accountForCwd(loadRegistry(dataDir), workspace)?.id, first.account.id)
  assert.equal(accountForCwd(loadRegistry(dataDir), child)?.id, first.account.id)

  // Explicit id, commands and socials survive a re-read.
  const second = saveAccount(dataDir, {
    id: 'second',
    name: 'Second',
    kind: 'qq-official',
    platformId: 'bot-1',
    appId: 'app-1',
    workspace: join(root, 'second-workspace'),
    commands: [{ trigger: '查一下', match: 'prefix', mode: 'ai', text: '用搜索查' }],
    socials: [{ platform: 'B站', handle: 'demo', url: 'https://example.com' }],
  })
  const reloaded = loadRegistry(dataDir)
  assert.equal(reloaded.accounts.length, 2)
  assert.equal(reloaded.accounts[1].commands[0].trigger, '查一下')
  assert.equal(reloaded.accounts[1].socials[0].platform, 'B站')
  // Reading the registry must not manufacture a new version; otherwise every
  // optimistic save would look stale.
  assert.equal(reloaded.accounts[1].updatedAt, second.account.updatedAt)
  assert.equal(loadRegistry(dataDir).accounts[1].updatedAt, second.account.updatedAt)
  assert.throws(() => saveAccount(dataDir, {
    id: second.account.id, name: 'Stale overwrite',
  }, { expectedUpdatedAt: '1999-01-01T00:00:00.000Z' }), /别处被修改/)

  // Legacy rows without a version use their createdAt, stably, and can be saved.
  const legacyDir = join(root, 'legacy')
  mkdirSync(legacyDir, { recursive: true })
  writeFileSync(join(legacyDir, 'registry.json'), JSON.stringify({
    version: 1,
    accounts: [{ id: 'legacy', name: 'Legacy', createdAt: '2020-01-01T00:00:00.000Z' }],
  }))
  assert.equal(loadRegistry(legacyDir).accounts[0].updatedAt, '2020-01-01T00:00:00.000Z')
  assert.equal(loadRegistry(legacyDir).accounts[0].updatedAt, '2020-01-01T00:00:00.000Z')
  saveAccount(legacyDir, { id: 'legacy', name: 'Legacy updated' }, {
    create: false,
    expectedUpdatedAt: '2020-01-01T00:00:00.000Z',
  })
  assert.equal(loadRegistry(legacyDir).accounts[0].name, 'Legacy updated')
  const secondVersion = loadRegistry(dataDir).accounts[1].updatedAt
  saveAccount(dataDir, { id: second.account.id, name: 'Second' }, { expectedUpdatedAt: secondVersion })
  assert.throws(() => saveAccount(dataDir, {
    id: second.account.id, name: 'Duplicate create',
  }, { create: true }), /已经存在/)
  assert.throws(() => saveAccount(dataDir, {
    id: 'does-not-exist', name: 'Update missing',
  }, { create: false }), /删除或移动/)

  // Documents from text and from a file inside the allowed root.
  const textDoc = addDocument(dataDir, first.account.id, {
    title: '粘贴说明', filename: '说明.md', text: '第一行\n第二行',
  }, { source: 'ui' })
  assert.match(textDoc.doc.path, /说明\.md$/)

  const fileDoc = addDocument(dataDir, first.account.id, {
    title: '工作区文件', path: join(workspace, 'notes.md'),
  }, { source: 'ai', allowedRoots: [workspace] })
  assert.equal(readDocument(dataDir, first.account.id, fileDoc.doc.id).text, '# Notes\n\nfrom the workspace')

  // An AI may not pull an arbitrary file into its library.
  assert.throws(() => addDocument(dataDir, first.account.id, {
    path: join(root, 'outside', 'secret.txt'),
  }, { source: 'ai', allowedRoots: [workspace] }), /工作区/)

  // A browser save cannot inject doc metadata.
  saveAccount(dataDir, {
    id: second.account.id,
    name: 'Second',
    docs: [{ id: 'fake', title: 'fake', path: 'C:/Windows/win.ini', filename: 'x' }],
  })
  assert.equal(loadRegistry(dataDir).accounts.find((entry) => entry.id === 'second').docs.length, 0)

  // Missing document cleanup and account deletion.
  const afterDelete = deleteDocument(dataDir, first.account.id, textDoc.doc.id)
  assert.equal(afterDelete.account.docs.length, 1)
  deleteAccount(dataDir, second.account.id)
  assert.equal(loadRegistry(dataDir).accounts.length, 1)

  // HTML reader: scripts and style bodies do not leak, titles are extracted.
  const html = '<html><head><title>标题</title><style>.x{}</style></head><body><h1>Hello</h1><p>One &amp; two</p><script>evil()</script><p>段落</p></body></html>'
  const out = htmlToText(html)
  assert.equal(out.title, '标题')
  assert.match(out.text, /Hello/)
  assert.match(out.text, /One & two/)
  assert.doesNotMatch(out.text, /evil|\.x\{\}/)

  // Search results with a non-http scheme never reach a clickable link.
  const searched = await searchWithAccount({
    async search() {
      return {
        sources: [
          { url: 'javascript:alert(1)', title: 'bad' },
          { url: 'data:text/html,hi', title: 'bad2' },
          { url: 'https://example.com/good', title: 'good' },
        ],
      }
    },
  }, { ...first.account, web: { ...first.account.web, search: true } }, 'test')
  assert.deepEqual(searched.sources.map((item) => item.url), ['https://example.com/good'])

  console.log('store tests passed')
} finally {
  rmSync(root, { recursive: true, force: true })
}
