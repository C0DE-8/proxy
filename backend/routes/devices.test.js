import test from 'node:test';
import assert from 'node:assert/strict';
import { createStationReader } from './devices.routes.js';

const config = { SITE_A_USERNAME: 'test', SITE_A_PASSWORD: 'demo' };
const success = data => Response.json({ code: 200, data });

test('shares one sign-in, loads all pages, and returns only station fields', async () => {
  let calls = 0;
  const read = createStationReader(config, async url => {
    calls++;
    if (url.endsWith('/login')) return success({ token: 'private' });
    const params = new URL(url).searchParams;
    assert.equal(params.get('token'), 'private');
    const id = Number(params.get('page'));
    return success({ total: 2, list: [{ id, online_status: id === 1 ? 1 : 0,
      borrow: 0, back: 2, last_online_time: 1700000000, normal_url: 'private' }] });
  });
  const [rows, other] = await Promise.all([read(), read()]);
  assert.deepEqual(rows, other);
  assert.deepEqual(rows.map(d => d.online), [true, false]);
  assert.equal(rows[0].available, 0);
  assert.equal(rows[0].lastOnline, 1700000000000);
  assert.ok(!JSON.stringify(rows).includes('private'));
  await read();
  assert.equal(calls, 3);
});

test('renews a rejected session once and retries the same page', async () => {
  let logins = 0;
  let lists = 0;
  const read = createStationReader(config, async url => {
    if (url.endsWith('/login')) return success({ token: String(++logins) });
    if (++lists === 1) throw new Error('connection lost');
    if (lists === 2) return new Response(null, { status: 401 });
    assert.equal(new URL(url).searchParams.get('token'), '2');
    return success({ total: 0, list: [] });
  });
  await assert.rejects(read(), /connection lost/);
  assert.deepEqual(await read(), []);
  assert.equal(logins, 2);
});

test('missing credentials and partial lists fail closed', async () => {
  await assert.rejects(createStationReader({}, () => assert.fail())(), /configuration/);
  const read = createStationReader(config, async url =>
    success(url.endsWith('/login') ? { token: 'sample' } : { total: 1, list: [] }));
  await assert.rejects(read(), /Incomplete/);
});
