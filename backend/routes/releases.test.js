import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import express from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseConfig } from '../config/database.js';
import { createReleaseRouter } from './releases.routes.js';
import { createStationReader } from './devices.routes.js';

test('only the selected battery goes to the standard single release operation', async () => {
  const requests = [];
  const stations = createStationReader({ SITE_A_USERNAME: 'demo', SITE_A_PASSWORD: 'test' }, async (url, options) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/login')) return Response.json({ code: 200, data: { token: 'sample' } });
    if (path.endsWith('/getCabinetList')) return Response.json({ code: 200, data: { total: 1,
      list: [{ id: 5, online_status: 1, imei: 'test' }] } });
    if (path.endsWith('/getSlotListByBoxNumber')) return Response.json({ code: 200, data: { slot_num: 4, list: [
      { slot_id: 1, bat_id: 'one', bat_inf_online: 1, battery_user_error: 1 },
      { slot_id: 2, bat_id: 'two', operator_error: 1, bat_inf_online: 1 },
      { slot_id: 3, bat_id: 'three', bat_inf_online: 0 },
    ] } });
    requests.push({ path, body: JSON.parse(options.body) });
    throw new Error('timeout');
  });
  const { station, slots } = await stations.slots(5);
  assert.deepEqual(slots.map(s => s.state), ['Ready', 'Faulty', 'Offline', 'Empty']);
  await assert.rejects(stations.release(station, slots[0]), /timeout/);
  assert.deepEqual(requests, [{ path: '/admin/cabinet/popupBattery',
    body: { slot_id: 1, bat_id: 'one', imei: 'test', token: 'sample' } }]);
});

test('account isolation, historical prices, duplicates and manual reconciliation', {
  skip: process.env.TEST_RELEASE_DB !== '1',
}, async t => {
  const db = await mysql.createConnection(getDatabaseConfig());
  t.after(() => db.end());
  // Connection-local tables shadow the application tables and vanish on disconnect.
  await db.query('CREATE TEMPORARY TABLE users (id INT PRIMARY KEY, username VARCHAR(40), disabled INT DEFAULT 0)');
  await db.query("INSERT INTO users (id,username) VALUES (1,'admin'),(2,'worker'),(3,'other')");
  const sql = await readFile(new URL('../sql/releases.sql', import.meta.url), 'utf8');
  for (const stmt of sql.split(';').filter(s => s.trim())) {
    await db.query(stmt.replace('CREATE TABLE IF NOT EXISTS', 'CREATE TEMPORARY TABLE'));
  }
  let commands = 0;
  const stations = {
    slots: async () => ({ station: { device: 'demo' },
      slots: [1, 2, 3, 4].map(number => ({ number, battery: 'b' + number, state: 'Ready' })) }),
    release: async (_, slot) => {
      commands++;
      if (slot.number === 3) throw new Error('timeout');
      return 'released';
    },
  };
  const app = express();
  app.use(express.json(), (req, res, next) => {
    const id = +req.headers.account;
    req.session = { user: { id, role: id === 1 ? 'admin' : 'worker' } };
    next();
  }, createReleaseRouter(db, stations));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  async function api(account, method, path, body, expected = 200) {
    const r = await fetch('http://127.0.0.1:' + server.address().port + '/releases' + path, {
      method, headers: { account, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    assert.equal(r.status, expected);
    return r.json();
  }
  const attempt = (slot, price) => ({ requestId: randomUUID(), device: 'demo', stationId: 1,
    slot, price, accountId: 2, battery: 'b' + slot });
  await api(2, 'PUT', '/price', { price: 500 }, 403);
  await api(1, 'PUT', '/price', { price: 500 });
  const first = attempt(1, 500);
  for (const extra of [{ slot: [1, 2] }, { quantity: 2 }, { releaseAll: true }, { force: true }]) {
    await api(2, 'POST', '', { ...first, ...extra }, 400);
  }
  assert.equal(commands, 0);
  await api(2, 'POST', '', first);
  await api(2, 'POST', '', first, 409);
  await api(1, 'PUT', '/price', { price: 700 });
  await api(2, 'POST', '', attempt(2, 500), 409);
  await api(2, 'POST', '', { ...attempt(2, 700), battery: 'changed' }, 409);
  await api(2, 'POST', '', attempt(2, 700));
  const review = await api(2, 'POST', '', attempt(3, 700));
  assert.equal(review.status, 'review');
  await api(2, 'POST', '', attempt(3, 700), 409);
  assert.equal(commands, 3);
  const report = await api(1, 'GET', '');
  assert.equal(report.accounts.find(a => a.id === 3).quantity, 0);
  assert.equal(+report.accounts[0].total, 1200);
  assert.equal(+report.accounts[0].quantity, 2);
  assert.deepEqual(report.history.map(r => r.price), [700, 700, 500]);
  assert.equal((await api(3, 'GET', '?account=2')).history.length, 0);
  const path = '/' + review.id + '/resolve';
  await api(2, 'PUT', path, { status: 'released' }, 403);
  await api(1, 'PUT', path, { status: 'released' });
  await api(1, 'PUT', path, { status: 'failed' }, 409);
  assert.equal(+(await api(2, 'GET', '')).accounts[0].total, 1900);
  assert.equal(commands, 3);
});
