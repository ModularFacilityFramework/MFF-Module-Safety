// This module's top-level content - the component passed to
// registerDashboardTab/registerMenuPage in frontend/index.js. Core already
// applies the outer page padding/background, so this component starts
// directly with its own sub-tab bar. See docs/MFF-Core_module-ui-guide.md
// (sub-tab bar pattern). The tab bar uses core's shared mff-tabs styles.
//
// Add a new tab here for every real page/section this module grows.
// Who may use what is core's decision only (core's Access page): this module
// keeps no access setting, role list or gate of its own. Each tab is a page
// under "pages" in module.manifest.json, with none/read/write access: guard its
// routes with coreApi.requirePage, and hide or disable edit buttons when
// coreApi.useModuleAccess('safety').canWrite(key) is false. See docs/MFF-Core_module-access.md.
import React from 'react';
import OverviewTab from './OverviewTab';

const TABS = [
  { key: 'overview', label: 'Overview', component: OverviewTab }
];

// Where each tab's help is, in docs/help/safety/. The Overview tab shares
// overview.md with the module's introduction; other tabs have a page each.
// Give every new tab its help page.
const HELP = {
  overview: { page: 'overview', anchor: 'overview-tab' }
};

const helpIconStyle = { marginLeft: 'auto', alignSelf: 'center', paddingRight: '8px' };

function Dashboard({ coreApi }) {
  // Remembered per user across leaving the page, reload and logout. A saved
  // tab that no longer exists falls back to the first one.
  const [activeTab, setActiveTab] = coreApi.usePageState(
    'safety.dashboard.tab', null, [null, ...TABS.map(tab => tab.key)]
  );

  const currentTab = TABS.find(t => t.key === activeTab) || TABS[0];
  const ActiveComponent = currentTab.component;
  const { HelpIcon } = coreApi.ui;

  return (
    <div>
      <div className="mff-tabs" role="tablist">
        {TABS.map(tab => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            className="mff-tab"
            aria-selected={tab.key === currentTab.key}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
        <div style={helpIconStyle}>
          <HelpIcon module="safety" {...HELP[currentTab.key]} label={currentTab.label} />
        </div>
      </div>
      <ActiveComponent coreApi={coreApi} />
    </div>
  );
}

export default Dashboard;
