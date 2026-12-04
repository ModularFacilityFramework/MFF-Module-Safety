// Which roles can see which of this module's tabs - staff (canManageUsers,
// checked frontend-side via coreApi.useRoles) always see every tab
// regardless of what's configured here; this only ever adds visibility for
// non-staff roles. Everything this module needs from core comes through
// coreApi - see docs/MFF-Core_module-core-api.md for the full contract.
const express = require('express');

// The detail of a server error goes to the log, never to the browser: it can
// name tables, hosts or database users.
function fail(res, error, err) {
  console.error(`[safety] ${error}:`, err);
  res.status(500).json({ error });
}

const KNOWN_PAGES = [
  { key: 'overview', label: 'Overview' }
];

module.exports = function buildRouter(coreApi) {
  const router = express.Router();
  // The one rule for who may change page access. The tab asks can-save instead
  // of guessing from roles, so what it offers always matches what PUT accepts.
  const mayEdit = coreApi.checkRole(['developer', 'administrator']);

  router.get('/page-access/can-save', coreApi.authenticateToken, mayEdit, (req, res) => res.json({ canSave: true }));

  router.get('/page-access', coreApi.authenticateToken, async (req, res) => {
    const conn = await coreApi.pool.getConnection();
    try {
      const roles = await coreApi.listRoles();
      const rows = await conn.query('SELECT page_key, role FROM safety_page_access');
      const access = {};
      for (const page of KNOWN_PAGES) access[page.key] = [];
      for (const row of rows) {
        if (!access[row.page_key]) access[row.page_key] = [];
        access[row.page_key].push(row.role);
      }
      res.json({ pages: KNOWN_PAGES, roles, access });
    } catch (err) {
      fail(res, 'Failed to fetch page access', err);
    } finally {
      conn.release();
    }
  });

  router.put('/page-access', coreApi.authenticateToken, mayEdit, async (req, res) => {
    const { access } = req.body || {};
    if (!access || typeof access !== 'object') return res.status(400).json({ error: 'access object is required' });

    const conn = await coreApi.pool.getConnection();
    try {
      const validRoles = await coreApi.listRoles();
      await conn.beginTransaction();
      await conn.query('DELETE FROM safety_page_access');
      for (const page of KNOWN_PAGES) {
        // A role sent twice would break the primary key.
        const requestedRoles = new Set(Array.isArray(access[page.key]) ? access[page.key] : []);
        for (const role of requestedRoles) {
          if (!validRoles.includes(role)) continue;
          await conn.query('INSERT INTO safety_page_access (page_key, role) VALUES (?, ?)', [page.key, role]);
        }
      }
      await conn.commit();
      res.json({ success: true });
    } catch (err) {
      await conn.rollback();
      fail(res, 'Failed to update page access', err);
    } finally {
      conn.release();
    }
  });

  return router;
};
