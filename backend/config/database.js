const mariadb = require('mariadb');

// Own database, own credentials. mff-core provisions them and keeps them in
// its single App_backend/.env; this module only ever receives them through
// coreApi.getModuleConfig(), with its MODULE_<ID>_ prefix already stripped
// (see docs/MFF-Core_module-database-provisioning.md). This module has no
// .env of its own. backend/index.js shadows coreApi.pool with this pool.
module.exports = function createModulePool(coreApi) {
  const config = coreApi.getModuleConfig();

  return mariadb.createPool({
    host: config.DB_HOST || '127.0.0.1',
    user: config.DB_USER,
    password: config.DB_PASSWORD,
    database: config.DB_NAME,
    connectionLimit: Number(config.DB_CONNECTION_LIMIT) || 5,
    bigIntAsNumber: true,
    insertIdAsNumber: true
  });
};
