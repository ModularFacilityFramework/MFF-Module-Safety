// Example route file - delete/replace once this module has its own real routes.
// Everything this module needs from core comes through coreApi (passed into
// register() in ../index.js and down to here) - never via a relative require
// into an mff-core checkout. See docs/MFF-Core_module-core-api.md for the full contract.
const express = require('express');

// The detail of a server error goes to the log, never to the browser: it can
// name tables, hosts or database users.
function fail(res, error, err) {
  console.error(`[safety] ${error}:`, err);
  res.status(500).json({ error });
}

module.exports = function buildRouter(coreApi) {
  const router = express.Router();

  // GET /api/safety/things - needs read access to the Overview page
  router.get('/things', coreApi.authenticateToken, coreApi.requirePage('overview'), async (req, res) => {
    const conn = await coreApi.pool.getConnection();
    try {
      const rows = await conn.query(
        'SELECT id, name, owner_id, created_at FROM safety_things WHERE owner_id = ? ORDER BY created_at DESC',
        [req.user.id]
      );
      res.json(rows);
    } catch (err) {
      fail(res, 'Failed to fetch things', err);
    } finally {
      conn.release();
    }
  });

  // POST /api/safety/things - needs write access to the Administration page,
  // which is closed until granted on core's Access page
  router.post('/things', coreApi.authenticateToken, coreApi.requirePage('admin'), async (req, res) => {
    const { name } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.length > 255) {
      return res.status(400).json({ error: 'name is required (text, up to 255 characters)' });
    }

    const conn = await coreApi.pool.getConnection();
    try {
      const result = await conn.query(
        'INSERT INTO safety_things (name, owner_id) VALUES (?, ?)',
        [name, req.user.id]
      );
      // coreApi.pool is created with bigIntAsNumber/insertIdAsNumber (matching
      // core's own pool config) - result.insertId is already a plain Number.
      res.status(201).json({ id: result.insertId, name, owner_id: req.user.id });
    } catch (err) {
      fail(res, 'Failed to create thing', err);
    } finally {
      conn.release();
    }
  });

  return router;
};
