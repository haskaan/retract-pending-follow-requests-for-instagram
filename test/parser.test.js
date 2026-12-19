import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRequests } from '../extension/parser.js';

const garble = (s) => Buffer.from(s, 'utf8').toString('latin1');
const rec = (username, timestamp, name = '') => ({
  timestamp, media: [], label_values: [
    { label: garble('İnternet Adresi (URL)'), value: 'http://example.com/' },
    { label: 'Ad', value: garble(name) },
    { label: garble('Kullanıcı adı'), value: username },
  ],
});

test('yeni biçim: Türkçe karakter, sıralama, tekrar', () => {
  const { requests, invalid } = parseRequests([rec('b.b', 20, 'Betül 🌸'), rec('a_a', 10), rec('a_a', 5), rec('../x', 1)]);
  assert.deepEqual(requests, [
    { username: 'a_a', name: '', timestamp: 10 },
    { username: 'b.b', name: 'Betül 🌸', timestamp: 20 },
  ]);
  assert.equal(invalid, 1);
});

test('eski biçim', () => {
  const { requests } = parseRequests({ relationships_follow_requests_sent: [
    { title: '', string_list_data: [{ href: 'https://www.instagram.com/_u/eski', timestamp: 3 }] },
  ] });
  assert.equal(requests[0].username, 'eski');
});

test('yanlış dosya reddedilir', () => {
  assert.throws(() => parseRequests({ relationships_following: [] }));
  assert.throws(() => parseRequests([]));
});
