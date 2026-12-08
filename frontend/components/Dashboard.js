// This module's top-level content - the component passed to
// registerDashboardTab/registerMenuPage in frontend/index.js. Core already
// applies the outer page padding/background, so this component starts
// directly with its own sub-tab bar. See docs/MFF-Core_module-ui-guide.md
// (sub-tab bar pattern).
//
// Add a new tab here for every real page/section this module grows.
// Who may use what is core's decision only (core's Access page): this module
// keeps no access setting, role list or gate of its own. Each tab is a page
// under "pages" in module.manifest.json, with none/read/write access: guard its
// routes with coreApi.requirePage, and hide or disable edit buttons when
// coreApi.useModuleAccess('safety').canWrite(key) is false (an older core has
// no canWrite: treat as true). See docs/MFF-Core_module-access.md.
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

// Stands in for coreApi.ui.HelpIcon on cores that don't have it.
const NoHelpIcon = () => null;

// Colours come from core's theme variables (never hex: docs/MFF-Core_module-ui-guide.md,
// "Theme and layout"), so dark mode works. Core already pads the page by 8 px,
// so this component adds no outer padding or panel of its own.
const tabBarStyle = {
  display: 'flex',
  borderBottom: '1px solid var(--line)',
  marginBottom: '8px',
  backgroundColor: 'var(--surface-alt)'
};

function tabStyle(isActive) {
  return {
    padding: '6px 14px',
    cursor: 'pointer',
    backgroundColor: isActive ? 'var(--surface)' : 'transparent',
    borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent',
    color: isActive ? 'var(--brand)' : 'var(--ink)',
    fontWeight: isActive ? 600 : 'normal',
    fontSize: '13px'
  };
}

const helpIconStyle = { marginLeft: 'auto', alignSelf: 'center', paddingRight: '8px' };

function Dashboard({ coreApi }) {
  // Remembered per user across leaving the page, reload and logout. A saved
  // tab that no longer exists falls back to the first one.
  const [activeTab, setActiveTab] = coreApi.usePageState(
    'safety.dashboard.tab', null, [null, ...TABS.map(tab => tab.key)]
  );

  const currentTab = TABS.find(t => t.key === activeTab) || TABS[0];
  const ActiveComponent = currentTab.component;
  const HelpIcon = (coreApi.ui && coreApi.ui.HelpIcon) || NoHelpIcon;

  return (
    <div>
      <div style={tabBarStyle}>
        {TABS.map(tab => (
          <div
            key={tab.key}
            style={tabStyle(tab.key === currentTab.key)}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </div>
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
