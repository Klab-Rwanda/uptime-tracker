import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEmail, validateEmail, validateHttpUrl, validatePassword, validatePasswordConfirmation, validatePort, validateTcpHost } from './rules.mjs';

test('normalizes and validates email addresses', () => {
  assert.equal(normalizeEmail('  USER@Example.com '), 'user@example.com');
  assert.equal(validateEmail(' USER@Example.com '), '');
  assert.notEqual(validateEmail('bad-email'), '');
});

test('enforces password complexity and matching', () => {
  assert.notEqual(validatePassword('abc'), '');
  assert.notEqual(validatePassword('abcdefgh!'), '');
  assert.notEqual(validatePassword('Abcdefgh'), '');
  assert.equal(validatePassword('Abcdef1!'), '');
  assert.equal(validatePasswordConfirmation('Abcdef1!', 'other'), 'Passwords do not match.');
});

test('validates HTTP URLs, TCP hosts, and ports', () => {
  assert.equal(validateHttpUrl('https://example.com'), '');
  assert.notEqual(validateHttpUrl('ftp://example.com'), '');
  assert.equal(validateTcpHost('8.8.8.8'), '');
  assert.equal(validateTcpHost('2001:4860:4860::8888'), '');
  assert.notEqual(validateTcpHost('localhost'), '');
  assert.equal(validatePort('65535'), '');
  assert.notEqual(validatePort('65536'), '');
});
