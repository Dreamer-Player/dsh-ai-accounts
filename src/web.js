/** Web search and link reading on top of the Host's shared `web` service. */

const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  laquo: '«',
  raquo: '»',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
}

function decodeEntities(value) {
  return String(value ?? '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const hex = code[1]?.toLowerCase() === 'x'
      const digits = hex ? code.slice(2) : code.slice(1)
      const number = Number.parseInt(digits, hex ? 16 : 10)
      if (!Number.isFinite(number) || number <= 0 || number > 0x10ffff) return match
      try { return String.fromCodePoint(number) } catch { return match }
    }
    return ENTITIES[code.toLowerCase()] ?? match
  })
}

/** A deliberately simple reader: enough for articles, docs, and issue pages. */
export function htmlToText(html) {
  const source = String(html ?? '')
  const titleMatch = source.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const title = titleMatch ? decodeEntities(titleMatch[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : ''
  const text = source
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|canvas|template)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(?:br|hr)\b[^>]*>/gi, '\n')
    .replace(/<\/(?:p|div|section|article|main|header|footer|li|tr|h[1-6]|blockquote|pre|table)\s*>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { title, text: decodeEntities(text) }
}

function httpUrl(value) {
  try {
    const url = new URL(String(value ?? '').trim())
    return /^https?:$/.test(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export async function searchWithAccount(web, account, query, signal) {
  if (!web || typeof web.search !== 'function') {
    throw new Error('宿主的 web 服务不可用，无法搜索')
  }
  if (!account?.web?.search) {
    throw new Error('这个账号的网页搜索已关闭，请先在侧栏「AI 账号」里打开')
  }
  const cleanQuery = String(query ?? '').trim()
  if (!cleanQuery) throw new Error('搜索词不能为空')
  const result = await web.search({
    query: cleanQuery,
    maxResults: Math.min(10, Math.max(1, Number(account.web.maxResults) || 5)),
  }, signal)
  return {
    answer: String(result?.content ?? '').trim(),
    sources: (Array.isArray(result?.sources) ? result.sources : [])
      .map((item) => {
        if (!item || typeof item !== 'object') return null
        const url = httpUrl(item.url)
        if (!url) return null
        return {
          url,
          title: String(item.title ?? ''),
          snippet: String(item.snippet ?? item.summary ?? ''),
          publishedAt: String(item.publishedAt ?? ''),
        }
      })
      .filter(Boolean),
    truncated: Boolean(result?.truncated),
  }
}

export async function fetchWithAccount(web, account, url, options = {}) {
  if (!web || typeof web.fetch !== 'function') {
    throw new Error('宿主的 web 服务不可用，无法阅读网页')
  }
  if (!account?.web?.fetch) {
    throw new Error('这个账号的网页阅读已关闭，请先在侧栏「AI 账号」里打开')
  }
  let parsed
  try { parsed = new URL(String(url ?? '').trim()) } catch { throw new Error('链接格式不正确') }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error('只支持 http:// 或 https:// 链接')
  const result = await web.fetch({ url: parsed.href }, options.signal)
  const statusCode = Number(result?.statusCode) || 0
  const body = result?.body
  const raw = String(body?.content ?? '')
  const isHttp = body?.kind === 'html' || /text\/html|application\/xhtml/i.test(String(result?.contentType ?? ''))
  const extracted = isHttp ? htmlToText(raw) : { title: '', text: raw.trim() }
  const limit = Math.max(1000, Number(options.maxChars) || 16_000)
  const text = extracted.text.length > limit ? extracted.text.slice(0, limit) : extracted.text
  return {
    url: String(result?.url ?? parsed.href),
    statusCode,
    title: extracted.title,
    text,
    truncated: Boolean(result?.truncated) || extracted.text.length > limit,
  }
}
