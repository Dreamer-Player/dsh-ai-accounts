import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  deriveSessionId,
  parseQqKey,
  peerFromCwd,
  readQqSessionIndex,
  resolveQqIdentity,
} from '../src/qq-identity.js'

const root = mkdtempSync(join(process.cwd(), '.tmp-qq-identity-'))
const botId = '1234567890'
const privateKey = `qq:${botId}:private:10001@world3`
const groupKey = `qq:${botId}:group:20002@world3`

try {
  assert.deepEqual(parseQqKey(privateKey), {
    selfId: botId,
    scope: 'private',
    peerId: '10001',
    world: 'world3',
  })
  assert.equal(parseQqKey('not-a-qq-key'), null)
  assert.deepEqual(peerFromCwd('D:/bots/bot-a/私聊_10001'), { scope: 'private', peerId: '10001' })
  assert.deepEqual(peerFromCwd('D:/bots/bot-a/群_20002'), { scope: 'group', peerId: '20002' })
  assert.equal(peerFromCwd('D:/bots/bot-a'), null)

  // A convention-derived session id works even before dsh-qq has written its ledger.
  const derivedPrivate = deriveSessionId(privateKey)
  assert.equal(
    resolveQqIdentity({
      sessionId: derivedPrivate,
      cwd: 'D:/bots/bot-a/私聊_10001',
      root,
      candidateIds: ['999999', botId],
    }),
    botId,
  )

  // A dsh-qq ledger entry wins over cwd guesses; a real session id can carry a shell suffix.
  mkdirSync(join(root, 'dsh-qq'), { recursive: true })
  const ledger = {
    sessions: {
      [groupKey]: 'actual-group-session-rmx1abc',
      [privateKey]: derivedPrivate,
    },
    gens: {
      [`qq:${botId}:group:30003@world2`]: 2,
    },
  }
  writeFileSync(join(root, 'dsh-qq', 'session-state.json'), JSON.stringify(ledger), 'utf8')

  const index = readQqSessionIndex(root)
  assert.equal(index.bySession.get('actual-group-session-rmx1abc'), botId)
  assert.equal(index.scopeBySession.get('actual-group-session-rmx1abc'), 'group')
  assert.equal(index.scopeBySession.get(derivedPrivate), 'private')
  assert.equal(index.bySession.get(deriveSessionId(`qq:${botId}:group:30003@world2#2`)), botId)
  assert.equal(index.scopeBySession.get(deriveSessionId(`qq:${botId}:group:30003@world2#2`)), 'group')
  assert.equal(
    resolveQqIdentity({
      sessionId: 'actual-group-session-rmx1abc',
      cwd: 'unrelated',
      root,
      candidateIds: [],
    }),
    botId,
  )
  assert.equal(
    resolveQqIdentity({
      sessionId: deriveSessionId(`qq:${botId}:group:30003@world2#2`),
      cwd: 'unrelated',
      root,
      candidateIds: [],
    }),
    botId,
  )

  // An internal DSH session is not a QQ session and must not resolve by accident.
  assert.equal(
    resolveQqIdentity({
      sessionId: 'session-00000000-0000-4000-8000-000000000000',
      cwd: 'D:/work/default-workspace',
      root,
      candidateIds: [botId],
    }),
    '',
  )

  console.log('qq identity tests passed')
} finally {
  rmSync(root, { recursive: true, force: true })
}
