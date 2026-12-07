import test from 'node:test';
import assert from 'node:assert/strict';
import { getProjectHost, parseTcpTarget, validateTcpHost } from '../src/features/platform/utils/tcpHost.mjs';

test('extracts only the hostname from a project URL', () => {
  assert.equal(getProjectHost('https://user:secret@example.com:8443/path?q=1#part'), 'example.com');
  assert.equal(getProjectHost('not a URL'), '');
  assert.equal(getProjectHost('file:///etc/passwd'), '');
});

test('accepts public DNS names and public IP addresses', () => {
  assert.equal(validateTcpHost('db.example.com'), null);
  assert.equal(validateTcpHost('8.8.8.8'), null);
  assert.equal(validateTcpHost('2606:4700:4700::1111'), null);
});

test('rejects private, loopback, link-local and local host targets', () => {
  for (const host of ['localhost', 'db.internal', '10.0.0.4', '172.16.4.2', '192.168.1.4', '169.254.1.2', '127.0.0.1', '[::1]', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1']) {
    assert.ok(validateTcpHost(host), `${host} should be blocked`);
  }
});

test('parses host and port including bracketed IPv6', () => {
  assert.deepEqual(parseTcpTarget('db.example.com:5432'), { host: 'db.example.com', port: 5432 });
  assert.deepEqual(parseTcpTarget('[2606:4700:4700::1111]:443'), { host: '[2606:4700:4700::1111]', port: 443 });
  assert.equal(parseTcpTarget('db.example.com:65536'), null);
  assert.equal(parseTcpTarget('10.0.0.1:5432'), null);
});
