/** Helpers for account-aware automatic page reading after web tools. */

const MEDIA_EXTENSION = /\.(?:png|jpe?g|gif|webp|svg|ico|bmp|avif|mp4|webm|mov|mp3|wav|m4a|ogg|zip|rar|7z|pdf)(?:[?#]|$)/i
const URL_IN_TEXT = /https?:\/\/[^\s<>"'`)\]]+/gi
const CHALLENGE_TEXT = /验证码|安全验证|访问验证|人机验证|请稍候|请启用\s*JavaScript|enable\s+JavaScript|Just a moment|Checking your browser|Cloudflare|DDOS-GUARD/i

export function cleanHttpUrl(value) {
  let text = String(value ?? '').trim()
  if (!text) return ''
  text = text.replace(/[),.;]+$/, '')
  try {
    const url = new URL(text)
    return /^https?:$/i.test(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function isReadableUrl(value) {
  const url = cleanHttpUrl(value)
  if (!url) return false
  return !MEDIA_EXTENSION.test(url)
}

export function urlFromArguments(args) {
  if (!args || typeof args !== 'object') {
    if (typeof args === 'string') {
      const match = String(args).match(URL_IN_TEXT)
      return match ? cleanHttpUrl(match[0]) : ''
    }
    return ''
  }
  for (const key of ['url', 'href', 'link', 'target']) {
    const value = args[key]
    if (typeof value === 'string' && isReadableUrl(value)) return cleanHttpUrl(value)
  }
  return ''
}

export function collectResultUrls(result, limit = 4) {
  const found = []
  const seen = new Set()
  const max = Math.max(0, Math.min(10, Number(limit) || 0))
  if (!max) return found
  let visited = 0

  const add = (value) => {
    if (found.length >= max) return
    if (!isReadableUrl(value)) return
    const url = cleanHttpUrl(value)
    if (!url || seen.has(url)) return
    seen.add(url)
    found.push(url)
  }

  const walk = (value, depth) => {
    if (value == null || found.length >= max || depth > 6 || visited > 4000) return
    visited += 1
    if (typeof value === 'string') {
      if (/^https?:\/\//i.test(value.trim())) add(value)
      return
    }
    if (Array.isArray(value)) {
      for (const item of value) walk(item, depth + 1)
      return
    }
    if (typeof value !== 'object') return
    for (const key of ['url', 'href', 'link', 'uri']) {
      if (typeof value[key] === 'string') add(value[key])
    }
    for (const key of ['sources', 'results', 'items', 'citations', 'pages']) {
      if (value[key] != null) walk(value[key], depth + 1)
    }
    for (const [key, child] of Object.entries(value)) {
      if (['url', 'href', 'link', 'uri', 'sources', 'results', 'items', 'citations', 'pages', 'content'].includes(key)) continue
      walk(child, depth + 1)
    }
  }

  walk(result?.value, 0)
  if (found.length < max && Array.isArray(result?.content)) {
    const text = result.content
      .filter((block) => block?.type === 'text')
      .map((block) => String(block.text ?? ''))
      .join('\n')
    for (const raw of text.match(URL_IN_TEXT) ?? []) add(raw)
  }
  return found
}

export function resultText(result) {
  const chunks = []
  if (typeof result?.value === 'string') chunks.push(result.value)
  if (result?.value && typeof result.value === 'object') {
    for (const key of ['text', 'content', 'answer', 'message', 'body']) {
      if (typeof result.value[key] === 'string') chunks.push(result.value[key])
    }
  }
  if (Array.isArray(result?.content)) {
    for (const block of result.content) {
      if (block?.type === 'text' && typeof block.text === 'string') chunks.push(block.text)
    }
  }
  return chunks.join('\n').trim()
}

export function isWeakFetchResult(result, minChars = 300) {
  if (!result) return true
  if (result.isError) return true
  const value = result.value && typeof result.value === 'object' ? result.value : null
  if (value?.ok === false) return true
  const status = Number(value?.statusCode)
  if (Number.isFinite(status) && status >= 400) return true
  const text = resultText(result)
  if (text.length < Math.max(0, Number(minChars) || 0)) return true
  return CHALLENGE_TEXT.test(text)
}

export function looksLikeChallenge(text) {
  return CHALLENGE_TEXT.test(String(text ?? ''))
}
