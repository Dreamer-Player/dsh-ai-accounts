/**
 * Data-mode browser: a short-lived headless Edge/Chrome controlled over the
 * Chrome DevTools Protocol. It returns text, links and form controls; it never
 * returns screenshots and it never keeps a login session. That is deliberate:
 * the AI asked for data, not for a visual desktop or a persistent social login.
 */

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { promises as dns } from 'node:dns'
import { isIP } from 'node:net'

const WINDOWS_CANDIDATES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
]

const POSIX_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
]

const KEY_CODES = {
  Enter: 13,
  Tab: 9,
  Escape: 27,
  ArrowDown: 40,
  ArrowUp: 38,
  Space: 32,
  Backspace: 8,
  Delete: 46,
}

export function findBrowserExecutable(config) {
  const explicit = String(config?.browserPath ?? '').trim() || String(process.env.DSH_AI_BROWSER_PATH ?? '').trim()
  if (explicit) return existsSync(explicit) ? explicit : ''
  for (const candidate of [...WINDOWS_CANDIDATES, ...POSIX_CANDIDATES]) {
    if (existsSync(candidate)) return candidate
  }
  return ''
}

export function browserAvailable(config) {
  return Boolean(findBrowserExecutable(config))
}

function ipv4Parts(address) {
  const parts = String(address).split('.').map(Number)
  return parts.length === 4 && parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) ? parts : null
}

export function isPrivateAddress(address) {
  const value = String(address ?? '').trim().replace(/^\[|\]$/g, '').toLowerCase()
  const version = isIP(value)
  if (version === 4) {
    const parts = ipv4Parts(value)
    if (!parts) return true
    const [a, b, c] = parts
    return a === 0 || a === 10 || a === 127 || a === 255
      || (a === 100 && b >= 64 && b <= 127)
      || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 0 && (c === 0 || c === 2))
      || (a === 192 && b === 168)
      || (a === 198 && (b === 18 || b === 19))
      || (a === 198 && b === 51 && c === 100)
      || (a === 203 && b === 0 && c === 113)
      || a >= 224
  }
  if (version === 6) {
    if (value === '::' || value === '::1') return true
    if (value.startsWith('::ffff:')) return isPrivateAddress(value.slice(7))
    const first = value.split(':')[0]
    const firstNumber = Number.parseInt(first, 16)
    if (Number.isFinite(firstNumber)) {
      if (firstNumber >= 0xfc00 && firstNumber <= 0xfdff) return true
      if (firstNumber >= 0xfe80 && firstNumber <= 0xfebf) return true
      if (firstNumber >= 0xff00) return true
    }
    return false
  }
  return true
}

function isLoopbackName(hostname) {
  const host = hostname.replace(/\.$/, '').toLowerCase()
  return host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')
}

/** Public http(s) only; this blocks the usual local-network SSRF targets. */
export async function assertPublicHttpUrl(value) {
  let url
  try { url = new URL(String(value ?? '').trim()) } catch { throw new Error('链接格式不正确') }
  if (!/^https?:$/.test(url.protocol)) throw new Error('内置浏览器只支持 http:// 或 https:// 链接')
  if (url.username || url.password) throw new Error('链接里不能带账号密码')
  const hostname = url.hostname.replace(/^\[|\]$/g, '')
  if (!hostname) throw new Error('链接没有主机名')
  if (isLoopbackName(hostname)) throw new Error('内置浏览器不允许访问本机或局域网地址')
  if (isIP(hostname)) {
    if (isPrivateAddress(hostname)) throw new Error('内置浏览器不允许访问本机或局域网地址')
    return url.href
  }
  let results = []
  try {
    results = await dns.lookup(hostname, { all: true, verbatim: true })
  } catch (err) {
    throw new Error(`域名解析失败：${hostname}（${err?.message ?? err}）`)
  }
  if (!results.length) throw new Error(`域名没有可用地址：${hostname}`)
  if (results.some((result) => isPrivateAddress(result.address))) {
    throw new Error('内置浏览器不允许访问本机或局域网地址')
  }
  return url.href
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, Number(ms) || 0)))
}

function withTimeout(promise, ms, message) {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms)
    }),
  ]).finally(() => clearTimeout(timer))
}

class CdpConnection {
  constructor(ws) {
    this.ws = ws
    this.nextId = 0
    this.pending = new Map()
    this.listeners = new Map()
    this.closed = false
    ws.addEventListener('message', (event) => this.#onMessage(event))
    ws.addEventListener('close', () => this.#fail(new Error('浏览器连接已关闭')))
    ws.addEventListener('error', () => this.#fail(new Error('浏览器连接失败')))
  }

  #onMessage(event) {
    let message
    try { message = JSON.parse(String(event.data)) } catch { return }
    if (message.id && this.pending.has(message.id)) {
      const pending = this.pending.get(message.id)
      this.pending.delete(message.id)
      if (message.error) pending.reject(new Error(message.error.message || 'CDP 命令失败'))
      else pending.resolve(message.result)
      return
    }
    if (message.method && this.listeners.has(message.method)) {
      for (const listener of [...this.listeners.get(message.method)]) {
        try { listener(message.params) } catch { /* listener errors must not kill the socket */ }
      }
    }
  }

  #fail(error) {
    if (this.closed) return
    this.closed = true
    for (const pending of this.pending.values()) pending.reject(error)
    this.pending.clear()
  }

  send(method, params = {}, timeoutMs = 15000) {
    if (this.closed) return Promise.reject(new Error('浏览器连接已关闭'))
    const id = ++this.nextId
    return withTimeout(new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    }), timeoutMs, `浏览器命令超时：${method}`)
  }

  waitForEvent(method, timeoutMs = 15000) {
    return withTimeout(new Promise((resolve) => {
      const listener = (params) => {
        const list = this.listeners.get(method)
        list?.delete(listener)
        resolve(params)
      }
      if (!this.listeners.has(method)) this.listeners.set(method, new Set())
      this.listeners.get(method).add(listener)
    }), timeoutMs, `等待浏览器事件超时：${method}`)
  }

  close() {
    this.#fail(new Error('浏览器已关闭'))
    try { this.ws.close() } catch { /* ignore */ }
  }
}

async function connectCdp(url) {
  if (typeof WebSocket === 'undefined') throw new Error('当前 Node 没有 WebSocket，无法驱动内置浏览器')
  const ws = new WebSocket(url)
  await withTimeout(new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', () => reject(new Error('连接浏览器调试端口失败')), { once: true })
  }), 8000, '连接浏览器调试端口超时')
  return new CdpConnection(ws)
}

async function waitForDevTools(profile, proc, timeoutMs) {
  const file = join(profile, 'DevToolsActivePort')
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) throw new Error(`内置浏览器启动后退出（code ${proc.exitCode}）`)
    try {
      const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/)
      if (lines[0] && Number(lines[0]) > 0) return Number(lines[0])
    } catch { /* not written yet */ }
    await sleep(100)
  }
  throw new Error('内置浏览器启动超时（没有找到调试端口）')
}

function killBrowser(proc) {
  if (!proc || proc.exitCode !== null) return
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
    } else {
      proc.kill('SIGKILL')
    }
  } catch { /* best effort */ }
}

async function evaluate(client, expression, awaitPromise = false) {
  const result = await client.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise,
    userGesture: true,
  }, 20000)
  if (result?.exceptionDetails) {
    const text = result.exceptionDetails.exception?.description || result.exceptionDetails.text || '页面脚本失败'
    throw new Error(String(text))
  }
  return result?.result?.value
}

function actionResultIsOk(value) {
  return value && typeof value === 'object' ? value.ok !== false : true
}

function actionError(value) {
  return String(value?.reason || value?.error || '操作没有找到目标')
}

function clickExpression(action) {
  return `(() => {
    const selector = ${JSON.stringify(String(action?.selector ?? ''))};
    const text = ${JSON.stringify(String(action?.text ?? ''))};
    let element = null;
    if (selector) {
      try { element = document.querySelector(selector); } catch { return { ok: false, reason: '选择器格式不对' }; }
    }
    if (!element && text) {
      const needle = text.toLowerCase();
      const candidates = [...document.querySelectorAll('a, button, [role="button"], input[type="button"], input[type="submit"], summary, label')];
      element = candidates.find((node) => ((node.innerText || node.value || node.getAttribute('aria-label') || node.getAttribute('title') || '') + '').toLowerCase().includes(needle)) || null;
    }
    if (!element) return { ok: false, reason: '没有找到可点击的元素' };
    if (element.disabled) return { ok: false, reason: '元素被禁用' };
    element.scrollIntoView({ block: 'center', inline: 'center' });
    element.click();
    return { ok: true, label: (element.innerText || element.value || element.getAttribute('aria-label') || '').trim().slice(0, 100) };
  })()`
}

function fillExpression(action) {
  return `(() => {
    const selector = ${JSON.stringify(String(action?.selector ?? ''))};
    const value = ${JSON.stringify(String(action?.value ?? ''))};
    let element = null;
    try { element = document.querySelector(selector); } catch { return { ok: false, reason: '选择器格式不对' }; }
    if (!element) return { ok: false, reason: '没有找到要填写的元素' };
    if (element.type === 'password') return { ok: false, reason: '数据模式浏览器不填写密码框' };
    if (element.tagName === 'SELECT') {
      element.value = value;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true };
    }
    if (!('value' in element) && !element.isContentEditable) return { ok: false, reason: '这个元素不能填写' };
    element.focus();
    if (element.isContentEditable) {
      element.textContent = value;
    } else {
      const prototype = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
      if (setter) setter.call(element, value);
      else element.value = value;
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    return { ok: true };
  })()`
}

function scrollExpression(action) {
  const amount = Math.max(-10000, Math.min(10000, Number(action?.amount) || 800))
  return `(() => { window.scrollBy(0, ${JSON.stringify(amount)}); return { ok: true }; })()`
}

async function pressKey(client, action) {
  const selector = String(action?.selector ?? '').trim()
  if (selector) {
    const focused = await evaluate(client, `(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element) return { ok: false, reason: '没有找到输入框' };
      element.focus();
      return { ok: true };
    })()`)
    if (!actionResultIsOk(focused)) throw new Error(actionError(focused))
  }
  const key = String(action?.key ?? 'Enter')
  const code = KEY_CODES[key] ?? (key.length === 1 ? 0 : 0)
  const common = { key, code: key === 'Space' ? 'Space' : key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code }
  await client.send('Input.dispatchKeyEvent', { type: 'keyDown', ...common, ...(key === 'Enter' ? { text: '\r' } : {}) }, 8000)
  await client.send('Input.dispatchKeyEvent', { type: 'keyUp', ...common }, 8000)
}

function collectExpression() {
  return `(() => {
    const absolute = (href) => {
      try {
        const url = new URL(href, location.href);
        return /^https?:$/.test(url.protocol) ? url.href : '';
      } catch { return ''; }
    };
    const cssPath = (element) => {
      if (!element || !element.tagName) return '';
      if (element.id) return '#' + CSS.escape(element.id);
      const name = element.getAttribute('name');
      if (name) return element.tagName.toLowerCase() + '[name="' + name.replace(/["\\\\]/g, '\\\\$&') + '"]';
      const parts = [];
      let node = element;
      while (node && node.nodeType === 1 && node !== document.body && parts.length < 6) {
        let index = 1;
        let sibling = node.previousElementSibling;
        while (sibling) { if (sibling.tagName === node.tagName) index += 1; sibling = sibling.previousElementSibling; }
        parts.unshift(node.tagName.toLowerCase() + ':nth-of-type(' + index + ')');
        node = node.parentElement;
      }
      return parts.length ? parts.join(' > ') : element.tagName.toLowerCase();
    };
    const labelOf = (element) => {
      const labels = element.labels ? [...element.labels].map((item) => (item.innerText || '').trim()).filter(Boolean) : [];
      if (labels.length) return labels.join(' / ').slice(0, 160);
      return String(element.getAttribute('aria-label') || element.getAttribute('placeholder') || element.getAttribute('title') || '').trim().slice(0, 160);
    };
    const textOf = (element) => String(element.innerText || element.value || element.getAttribute('aria-label') || element.getAttribute('title') || '').replace(/\\s+/g, ' ').trim().slice(0, 160);
    const links = [];
    const seenLinks = new Set();
    for (const anchor of [...document.querySelectorAll('a[href]')]) {
      const url = absolute(anchor.getAttribute('href') || anchor.href || '');
      if (!url || seenLinks.has(url)) continue;
      seenLinks.add(url);
      links.push({ url, text: textOf(anchor) });
      if (links.length >= 80) break;
    }
    const fields = [...document.querySelectorAll('input, textarea, select')]
      .filter((element) => element.type !== 'hidden')
      .map((element) => ({
        tag: element.tagName.toLowerCase(),
        type: String(element.getAttribute('type') || (element.tagName === 'SELECT' ? 'select' : element.tagName === 'TEXTAREA' ? 'textarea' : 'text')),
        name: String(element.getAttribute('name') || ''),
        label: labelOf(element),
        selector: cssPath(element),
        password: element.type === 'password',
      }))
      .filter((field) => field.selector)
      .slice(0, 50);
    const buttons = [...document.querySelectorAll('button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"]')]
      .filter((element) => !element.disabled)
      .map((element) => textOf(element))
      .filter(Boolean)
      .slice(0, 40);
    return {
      title: String(document.title || ''),
      url: String(location.href || ''),
      text: String(document.body?.innerText || document.documentElement?.innerText || ''),
      links,
      fields,
      buttons,
    };
  })()`
}

async function readPage(client) {
  return evaluate(client, collectExpression())
}

/**
 * Open one URL in a fresh headless browser, optionally click/fill/scroll,
 * then return the page's text/links/controls. The browser profile is temporary
 * and is removed before this function returns.
 */
export async function browserRead(config, options = {}) {
  const executable = findBrowserExecutable(config)
  if (!executable) throw new Error('本机没有找到 Edge / Chrome；请在插件配置里设置 browserPath')
  const safeUrl = await assertPublicHttpUrl(options.url)
  const profile = mkdtempSync(join(tmpdir(), 'dsh-ai-browser-'))
  let proc
  let connection
  try {
    proc = spawn(executable, [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-sync',
      '--mute-audio',
      '--hide-scrollbars',
      '--window-size=1280,900',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ], { stdio: 'ignore', windowsHide: true })
    proc.on('error', () => {})
    const port = await waitForDevTools(profile, proc, 15000)
    let targets
    try {
      targets = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })).json()
    } catch (err) {
      throw new Error(`读取浏览器目标失败：${err?.message ?? err}`)
    }
    let pageTarget = Array.isArray(targets) ? targets.find((item) => item?.type === 'page') : undefined
    if (!pageTarget?.webSocketDebuggerUrl) {
      const created = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {
        method: 'PUT',
        signal: AbortSignal.timeout(5000),
      }).then((response) => response.json()).catch(() => null)
      pageTarget = created && created.webSocketDebuggerUrl ? created : undefined
    }
    if (!pageTarget?.webSocketDebuggerUrl) throw new Error('浏览器没有可用的页面目标')
    connection = await connectCdp(pageTarget.webSocketDebuggerUrl)
    await connection.send('Page.enable')
    await connection.send('Runtime.enable')
    const loaded = connection.waitForEvent('Page.loadEventFired', 15000).catch(() => undefined)
    const navigation = await connection.send('Page.navigate', { url: safeUrl }, 15000)
    if (navigation?.errorText) throw new Error(`页面打开失败：${navigation.errorText}`)
    await loaded
    await sleep(Math.max(600, Math.min(5000, Number(options.settleMs) || 800)))

    const actionResults = []
    const actions = Array.isArray(options.actions) ? options.actions.slice(0, 12) : []
    for (const action of actions) {
      const type = String(action?.type ?? '')
      if (type === 'click') {
        const result = await evaluate(connection, clickExpression(action))
        if (!actionResultIsOk(result)) throw new Error(`点击失败：${actionError(result)}`)
        actionResults.push({ type, ok: true })
        await sleep(500)
      } else if (type === 'fill') {
        const result = await evaluate(connection, fillExpression(action))
        if (!actionResultIsOk(result)) throw new Error(`填写失败：${actionError(result)}`)
        actionResults.push({ type, ok: true })
        await sleep(250)
      } else if (type === 'press') {
        await pressKey(connection, action)
        actionResults.push({ type, ok: true })
        await sleep(500)
      } else if (type === 'scroll') {
        await evaluate(connection, scrollExpression(action))
        actionResults.push({ type, ok: true })
        await sleep(350)
      } else if (type === 'wait') {
        const ms = Math.max(50, Math.min(5000, Number(action?.ms) || 500))
        await sleep(ms)
        actionResults.push({ type, ok: true, ms })
      } else {
        throw new Error(`未知的浏览器动作：${type}`)
      }
    }

    await sleep(Math.max(300, Math.min(5000, Number(options.waitMs) || 600)))
    // Give a click-triggered navigation a moment to reach readyState=complete.
    const readyDeadline = Date.now() + 5000
    while (Date.now() < readyDeadline) {
      try {
        const ready = await evaluate(connection, 'document.readyState')
        if (ready === 'complete') break
      } catch { /* navigation in progress */ }
      await sleep(200)
    }
    const finalUrl = String(await evaluate(connection, 'location.href') || safeUrl)
    await assertPublicHttpUrl(finalUrl)
    const pageData = await readPage(connection)
    const text = String(pageData?.text || '').trim()
    const maxChars = Math.max(2000, Math.min(60000, Number(options.maxChars) || 16000))
    return {
      url: finalUrl,
      title: String(pageData?.title || ''),
      text: text.slice(0, maxChars),
      truncated: text.length > maxChars,
      links: Array.isArray(pageData?.links) ? pageData.links.filter((link) => link && /^https?:/.test(link.url)).slice(0, 80) : [],
      fields: Array.isArray(pageData?.fields) ? pageData.fields.slice(0, 50) : [],
      buttons: Array.isArray(pageData?.buttons) ? pageData.buttons.slice(0, 40) : [],
      actions: actionResults,
    }
  } finally {
    try { connection?.close() } catch { /* ignore */ }
    killBrowser(proc)
    await sleep(350)
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 })
    } catch { /* Windows may keep a lock briefly; the temp dir can be cleaned later */ }
  }
}
