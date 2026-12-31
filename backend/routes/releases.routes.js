import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.middleware.js';

const positive = value => Number.isSafeInteger(value) && value > 0;
const validPrice = price => positive(price) && price <= 100000000;
const releaseFields = new Set(['stationId', 'slot', 'battery', 'price', 'requestId', 'device', 'accountId']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createReleaseRouter(db, stations) {
  const router = Router();
  async function getPrice() {
    const [[row]] = await db.query('SELECT price FROM release_pricing WHERE id=1');
    return row.price;
  }

  router.put('/releases/price', requireAdmin, async (req, res) => {
    const price = req.body?.price;
    if (!validPrice(price)) return res.status(400).json({ error: 'Enter a positive whole naira price up to ₦100,000,000.' });
    await db.query('UPDATE release_pricing SET price=?, updated_by=? WHERE id=1', [price, req.user.id]);
    res.json({ price });
  });

  router.get('/devices/:id/slots', requireAuth, async (req, res) => {
    const id = Number(req.params.id);
    if (!positive(id)) return res.sendStatus(400);
    const info = await stations.slots(id).catch(() => null);
    if (!info) return res.status(409).json({ error: 'Station unavailable. Refresh the station list.' });
    const [held] = await db.query(
      `SELECT slot_no, status FROM bank_releases WHERE station_id=? AND (active_slot IS NOT NULL
       OR (status='released' AND created_at > NOW() - INTERVAL 60 SECOND))`, [id]);
    for (const slot of info.slots) {
      const hold = held.find(row => row.slot_no === slot.number);
      if (hold) slot.state = hold.status === 'released' ? 'Just released' : 'In review';
    }
    res.json({ slots: info.slots, price: await getPrice() });
  });

  router.post('/releases', requireAuth, async (req, res) => {
    const { stationId, slot, battery, price, requestId, device, accountId } = req.body || {};
    if (Object.keys(req.body || {}).some(key => !releaseFields.has(key)) ||
        !positive(stationId) || !positive(slot) || !validPrice(price) || accountId !== req.user.id ||
        typeof battery !== 'string' || !battery || battery.length > 128 ||
        typeof device !== 'string' || !device || device.length > 128 ||
        typeof requestId !== 'string' || !uuid.test(requestId)) {
      return res.status(400).json({ error: 'Invalid release. Reopen the station and choose one battery.' });
    }

    const live = await stations.slots(stationId).catch(() => null);
    const selected = live?.slots.find(item => item.number === slot);
    if (selected?.state !== 'Ready' || selected.battery !== battery || String(live.station.device) !== device) {
      return res.status(409).json({ error: 'Station or battery unavailable. Refresh to check the slot.' });
    }

    // The unique active slot prevents concurrent dispatch. Save the server price before sending.
    let id;
    try {
      const [result] = await db.execute(
        `INSERT INTO bank_releases (request_id, user_id, username, station_id, device, slot_no, battery, price, active_slot)
         SELECT ?, u.id, u.username, ?, ?, ?, ?, p.price, ?
         FROM users u JOIN release_pricing p ON p.id=1
         WHERE u.id=? AND u.disabled=0 AND p.price=?`,
        [requestId, stationId, device, slot, battery, stationId + ':' + slot, req.user.id, price],
      );
      if (!result.affectedRows) return res.status(409).json({ error: 'Price or account changed. Reopen the station to confirm.' });
      id = result.insertId;
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') throw error;
      return res.status(409).json({ error: 'Release already requested or slot under review. Check Releases.' });
    }

    let status = 'failed';
    const [recent] = await db.query(
      `SELECT id FROM bank_releases WHERE station_id=? AND slot_no=? AND status='released'
       AND created_at > NOW() - INTERVAL 60 SECOND LIMIT 1`, [stationId, slot]);
    if (!recent.length) {
      status = await stations.release(live.station, selected).catch(() => 'review');
    }
    await db.query(
      `UPDATE bank_releases SET status=?, active_slot=IF(?='review',active_slot,NULL)
       WHERE id=? AND status='pending'`, [status, status, id]);
    res.json({ id, status, price });
  });

  router.put('/releases/:id/resolve', requireAdmin, async (req, res) => {
    const status = req.body?.status;
    if (!positive(Number(req.params.id)) || !['released', 'failed'].includes(status)) return res.sendStatus(400);
    const [result] = await db.query(
      `UPDATE bank_releases SET status=?, resolved_by=?, resolved_at=NOW(), active_slot=NULL
       WHERE id=? AND (status='review' OR (status='pending' AND created_at < NOW() - INTERVAL 5 MINUTE))`,
      [status, req.user.id, req.params.id]);
    if (!result.affectedRows) return res.status(409).json({ error: 'This attempt is no longer awaiting review.' });
    res.json({ status });
  });

  router.get('/releases', requireAuth, async (req, res) => {
    const admin = req.user.role === 'admin';
    const account = admin ? Number(req.query.account || 0) : req.user.id;
    const page = Number(req.query.page || 1);
    if ((!positive(account) && account !== 0) || !positive(page) || page > 1000000) return res.sendStatus(400);
    const [accounts] = await db.query(
      `SELECT r.user_id AS id, COALESCE(u.username,MAX(r.username)) AS username,
       SUM(r.status='released') AS quantity, SUM(IF(r.status='released',r.price,0)) AS total,
       COUNT(*) AS attempts, SUM(r.status IN ('pending','review')) AS unresolved
       FROM bank_releases r LEFT JOIN users u ON u.id=r.user_id
       WHERE ? OR r.user_id=? GROUP BY r.user_id,u.username ORDER BY username`, [admin, req.user.id]);
    if (admin) {
      const [unused] = await db.query(
        `SELECT id, username, 0 AS quantity, 0 AS total, 0 AS attempts, 0 AS unresolved
         FROM users u WHERE NOT EXISTS (SELECT 1 FROM bank_releases r WHERE r.user_id=u.id)
         ORDER BY username`);
      accounts.push(...unused);
    }
    const [history] = await db.query(
      `SELECT id, user_id, username, device, slot_no, battery, price, created_at, resolved_by,
       IF(status='pending' AND created_at < NOW() - INTERVAL 5 MINUTE,'review',status) AS status
       FROM bank_releases WHERE ?=0 OR user_id=? ORDER BY id DESC LIMIT 20 OFFSET ?`,
      [account, account, (page - 1) * 20]);
    res.json({ accounts, history, price: await getPrice() });
  });
  return router;
}
