import assert from 'node:assert/strict'
import { assertPublicHttpUrl, isPrivateAddress } from '../src/browser.js'

for (const address of [
  '10.0.0.1', '127.0.0.1', '169.254.1.1', '172.16.0.1', '192.168.1.1',
  '100.64.0.1', '::1', 'fc00::1', 'fe80::1', '::ffff:127.0.0.1',
]) {
  assert.equal(isPrivateAddress(address), true, `${address} should be blocked`)
}
for (const address of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) {
  assert.equal(isPrivateAddress(address), false, `${address} should be public`)
}

await assert.rejects(() => assertPublicHttpUrl('file:///etc/passwd'), /http/)
await assert.rejects(() => assertPublicHttpUrl('javascript:alert(1)'), /http/)
await assert.rejects(() => assertPublicHttpUrl('http://127.0.0.1:50177'), /本机或局域网/)
await assert.rejects(() => assertPublicHttpUrl('http://localhost:50177'), /本机或局域网/)
await assert.rejects(() => assertPublicHttpUrl('http://192.168.1.10'), /本机或局域网/)

console.log('browser security tests passed')
