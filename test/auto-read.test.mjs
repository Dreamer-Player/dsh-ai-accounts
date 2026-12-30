import assert from 'node:assert/strict'
import {
  cleanHttpUrl,
  collectResultUrls,
  isReadableUrl,
  isWeakFetchResult,
  resultText,
  urlFromArguments,
} from '../src/auto-read.js'

assert.equal(cleanHttpUrl('https://example.com/a).'), 'https://example.com/a')
assert.equal(cleanHttpUrl('ftp://example.com/a'), '')
assert.equal(isReadableUrl('https://example.com/image.png'), false)
assert.equal(isReadableUrl('https://example.com/article'), true)

const searchResult = {
  isError: false,
  value: {
    answer: 'summary',
    sources: [
      { url: 'https://example.com/a', title: 'A' },
      { url: 'https://example.com/a', title: 'A again' },
      { url: 'https://example.com/image.jpg', title: 'image' },
      { url: 'https://example.com/b', title: 'B' },
    ],
  },
  content: [{ type: 'text', text: 'https://example.com/c' }],
}
assert.deepEqual(collectResultUrls(searchResult, 5), [
  'https://example.com/a',
  'https://example.com/b',
  'https://example.com/c',
])
assert.deepEqual(collectResultUrls(searchResult, 1), ['https://example.com/a'])

assert.deepEqual(collectResultUrls({
  isError: false,
  value: null,
  content: [{
    type: 'text',
    text: 'Sources: https://example.com/one and https://example.com/two)',
  }],
}, 2), ['https://example.com/one', 'https://example.com/two'])

assert.equal(urlFromArguments({ url: 'https://example.com/page' }), 'https://example.com/page')
assert.equal(urlFromArguments('{"url":"https://example.com/page"}'), 'https://example.com/page')
assert.equal(urlFromArguments({ query: 'no url here' }), '')

const good = {
  isError: false,
  value: { statusCode: 200, text: 'A full article with enough text. '.repeat(20) },
  content: [],
}
assert.equal(isWeakFetchResult(good), false)
assert.equal(resultText(good).length > 300, true)
assert.equal(isWeakFetchResult({ isError: true, value: null, content: [] }), true)
assert.equal(isWeakFetchResult({ isError: false, value: { statusCode: 403, text: 'blocked'.repeat(100) }, content: [] }), true)
assert.equal(isWeakFetchResult({ isError: false, value: { text: '请完成安全验证后继续' }, content: [] }), true)
assert.equal(isWeakFetchResult({ isError: false, value: { text: 'short' }, content: [] }), true)

console.log('auto-read tests passed')
