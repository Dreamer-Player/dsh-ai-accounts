/**
 * Read-only QQ identity hints from dsh-qq-onebot's local session ledger.
 *
 * dsh-qq derives each session id from `qq:<bot QQ>:<scope>:<peer>@worldN`
 * and keeps a small session-state.json. We only use that to answer "which bot
 * QQ is this session?". No QR codes, message contents, tokens, or account
 * data are read here.
 */

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const DEFAULT_WORLDS = ['world3', 'world2', 'world1']

export function deriveSessionId(key) {
  const hex = createHash('sha256').update(String(key)).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

export function parseQqKey(key) {
  const match = /^qq:([^:]+):(private|group):(.+)@(world\d+)(?:#\d+)?$/.exec(String(key ?? ''))
  if (!match) return null
  return {
    selfId: match[1],
    scope: match[2],
    peerId: match[3],
    world: match[4],
  }
}

/** The peer directory dsh-qq creates: 私聊_<QQ> or 群_<group>. */
export function peerFromCwd(cwd) {
  const value = String(cwd ?? '').trim()
  if (!value) return null
  const base = value.split(/[\\/]+/).filter(Boolean).pop() || ''
  const match = /^(私聊|群)_(.+)$/.exec(base)
  if (!match) return null
  return {
    scope: match[1] === '群' ? 'group' : 'private',
    peerId: match[2],
  }
}

export function listQqStateFiles(root) {
  const files = []
  if (!root) return files
  let entries
  try {
    entries = readdirSync(root, { withFileTypes: true })
  } catch {
    return files
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (entry.name !== 'dsh-qq' && !entry.name.startsWith('dsh-qq-')) continue
    const file = join(root, entry.name, 'session-state.json')
    if (existsSync(file)) files.push(file)
  }
  return files
}

/**
 * Build a lookup from session ids (and their deterministic hashes) to bot QQ.
 * The file format is owned by dsh-qq-onebot; every read is best-effort.
 */
export function readQqSessionIndex(root) {
  const bySession = new Map()
  const scopeBySession = new Map()
  const worlds = new Set(DEFAULT_WORLDS)
  const files = listQqStateFiles(root)
  for (const file of files) {
    let data
    try {
      data = JSON.parse(readFileSync(file, 'utf8'))
    } catch {
      continue
    }
    for (const [key, value] of Object.entries(data?.sessions ?? {})) {
      const parsed = parseQqKey(key)
      if (!parsed) continue
      worlds.add(parsed.world)
      const sessionId = String(value ?? '').trim()
      if (sessionId) {
        bySession.set(sessionId, parsed.selfId)
        scopeBySession.set(sessionId, parsed.scope)
      }
    }
    for (const [key, rawCount] of Object.entries(data?.gens ?? {})) {
      const parsed = parseQqKey(key)
      if (!parsed) continue
      worlds.add(parsed.world)
      const count = Math.max(0, Math.min(50, Number(rawCount) || 0))
      for (let generation = 0; generation <= count; generation += 1) {
        const generationKey = generation === 0 ? key : `${key}#${generation}`
        const sessionId = deriveSessionId(generationKey)
        bySession.set(sessionId, parsed.selfId)
        scopeBySession.set(sessionId, parsed.scope)
      }
    }
  }
  return { bySession, scopeBySession, worlds, files }
}

function normalizedIds(ids) {
  return [...new Set((Array.isArray(ids) ? ids : []).map((value) => String(value ?? '').trim()).filter(Boolean))]
}

/**
 * Find the bot QQ for an agent session. Prefer an exact session-ledger entry,
 * then match the deterministic id from the peer directory and candidate bots.
 */
export function resolveQqIdentity({ sessionId, cwd, root, candidateIds = [], index }) {
  const raw = String(sessionId ?? '').trim()
  if (!raw) return ''
  const data = index || readQqSessionIndex(root)
  const direct = data.bySession.get(raw)
  if (direct) return direct

  const withoutSuffix = raw.replace(/-r[0-9a-z]+$/i, '')
  if (withoutSuffix !== raw) {
    const suffixHit = data.bySession.get(withoutSuffix)
    if (suffixHit) return suffixHit
  }

  const peer = peerFromCwd(cwd)
  if (!peer) return ''
  for (const selfId of normalizedIds(candidateIds)) {
    for (const world of data.worlds) {
      const derived = deriveSessionId(`qq:${selfId}:${peer.scope}:${peer.peerId}@${world}`)
      if (derived === raw || derived === withoutSuffix) return selfId
    }
  }
  return ''
}
