import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';

function station(row) {
  return {
    id: row.id,
    device: row.box_number || row.id,
    imei: row.imei,
    iccid: row.iccid,
    online: Number(row.online_status) === 1,
    lastOnline: row.last_online_time ? Number(row.last_online_time) * 1000 : null,
    venue: row.outlets_name,
    address: row.outlets_address,
    agent: row.agent_name,
    available: row.borrow,
    empty: row.back,
    slots: row.slot_num,
    created: row.created_at,
  };
}

export function createStationReader(env = process.env, request = fetch) {
  let token;
  let cached;
  let pending;
  let expires = 0;

  async function call(path, options = {}) {
    const response = await request('https://api.heycharge.global/admin/' + path, {
      ...options, redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    if ([401, 403].includes(response.status)) return { code: response.status };
    if (!response.ok) throw new Error('Site A unavailable');
    return response.json();
  }

  async function load() {
    if (env.SITE_A_URL && new URL(env.SITE_A_URL).origin !== 'https://admin.heycharge.global') {
      throw new Error('Unsupported Site A origin');
    }
    const username = env.SITE_A_USERNAME;
    const password = env.SITE_A_PASSWORD;
    if (!username || !password) throw new Error('Missing configuration');

    const devices = [];

    let renewed = false;
    for (let page = 1; page <= 100; page++) {
      if (!token) {
        const login = await call('account/login', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify({ username, password, token: '' }),
        });
        if (login.code !== 200 || !login.data?.token) throw new Error('Site A sign-in failed');
        token = login.data.token;
        renewed = true;
      }
      const query = new URLSearchParams({ page, page_size: 100, fast_filter: '', token });
      const result = await call('cabinet/getCabinetList?' + query);
      if (result.code !== 200) {
        token = undefined;
        if (renewed) throw new Error('Site A denied access');
        page--;
        continue;
      }
      const { list, total: count } = result.data;
      const total = Number(count);
      if (!Array.isArray(list) || !Number.isInteger(total) || total < 0) throw new Error('Invalid list');
      devices.push(...list.map(station));
      if (devices.length === total) return devices;
      if (!list.length || devices.length > total) break;
    }
    throw new Error('Incomplete list');
  }

  return async () => {
    if (expires > Date.now()) return cached;
    if (!pending) {
      pending = load().then(devices => {
        cached = devices;
        expires = Date.now() + 10000;
        return devices;
      }).finally(() => { pending = null; });
    }
    return pending;
  };
}

export function createDevicesRouter(read = createStationReader()) {
  const router = Router();
  router.get('/devices', requireAuth, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!['worker', 'admin'].includes(req.user.role)) return res.sendStatus(403);
    try {
      const devices = await read();
      return res.json({ devices });
    } catch {
      return res.status(502).json({ error: 'Unable to load stations from Site A. Retry or contact your administrator.' });
    }
  });
  return router;
}
