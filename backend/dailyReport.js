// This module's part of core's daily report ("A module's part of the daily
// report" in docs/MFF-Core_module-core-api.md).
//
// The module records nothing about safety yet, so there is nothing to say:
// null makes core list it under "Nothing to report". When it holds real
// records, build one plain sentence here from the day that ended.
async function build() {
  return null;
}

// Never lets a fault stop the module. Older cores have no daily report.
module.exports = function registerDailyReport(coreApi) {
  try {
    if (coreApi.registerDailyReport) coreApi.registerDailyReport(build, { area: 'people' });
  } catch (err) {
    console.error('[safety] could not register the daily report:', err);
  }
};
