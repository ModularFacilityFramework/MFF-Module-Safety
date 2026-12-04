// This module's top-level content - the component actually passed to
// registerDashboardTab/registerMenuPage in frontend/index.js. Renders inside
// core's own Dashboard content wrapper (registerDashboardTab case) or inside
// the persistent shell (registerMenuPage case) - either way core already
// applies the outer page padding/background, so this component starts
// directly with its own sub-tab bar, no full-page wrapper of its own. See
// docs/MFF-Core_module-ui-guide.md (sub-tab bar pattern) for where these style values
// come from - they're not invented, they match core's own Setup tab
// (Preferences/File Upload) exactly, so this stays visually native.
//
// Add a new tab here for every real page/section this module grows -
// OverviewTab is this template's one example tab, PageAccessTab is a
// genuinely reusable pattern (gate this module's own tabs by role), not
// template filler - keep it as new tabs get added.
import React, { useEffect, useState } from 'react';
import OverviewTab from './OverviewTab';
import PageAccessTab from './PageAccessTab';

// 'page-access' is deliberately not in here - it's shown to staff
// (canManageUsers), not something the access list itself can grant/revoke.
// Who may save on it is the server's decision (see PageAccessTab.js).
const TABS = [
  { key: 'overview', label: 'Overview', component: OverviewTab }
];

// Where each tab's help is, in docs/help/safety/. The Overview tab shares
// overview.md with the module's introduction; other tabs have a page each.
// Give every new tab its help page.
const HELP = {
  'overview': { page: 'overview', anchor: 'overview-tab' },
  'page-access': { page: 'page-access' }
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

const contentPanelStyle = {};

const helpIconStyle = { marginLeft: 'auto', alignSelf: 'center', paddingRight: '8px' };

const loadingStyle = { textAlign: 'center', padding: '20px' };

function Dashboard({ coreApi }) {
  const { api, useAuth, useRoles } = coreApi;
  const { userData } = useAuth();
  const { canManageUsers, roles: userRoles } = useRoles(userData);

  // PageAccessTab.js writes this same config - staff always see every tab
  // (same as elsewhere in this module), everyone else only sees a tab once
  // one of their roles has been explicitly granted it there.
  const [access, setAccess] = useState(null);
  // Remembered per user across leaving the page, reload and logout. A saved
  // tab this user can no longer see falls back to the first visible one below.
  const [activeTab, setActiveTab] = coreApi.usePageState(
    'safety.dashboard.tab', null, [null, ...TABS.map(tab => tab.key), 'page-access']
  );

  useEffect(() => {
    api.get('/safety/page-access')
      .then(res => setAccess(res.data.access))
      .catch(() => setAccess({}));
  }, [api]);

  if (access === null) return <div style={loadingStyle}>Loading...</div>;

  const visibleTabs = TABS.filter(
    tab => canManageUsers || (access[tab.key] || []).some(role => userRoles.includes(role))
  );
  if (canManageUsers) visibleTabs.push({ key: 'page-access', label: 'Page Access', component: PageAccessTab });

  const currentTab = visibleTabs.find(t => t.key === activeTab) || visibleTabs[0];
  if (!currentTab) return <div style={loadingStyle}>You don't have access to any tab in this module.</div>;
  const ActiveComponent = currentTab.component;
  const HelpIcon = (coreApi.ui && coreApi.ui.HelpIcon) || NoHelpIcon;

  return (
    <div>
      <div style={tabBarStyle}>
        {visibleTabs.map(tab => (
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
      <div style={contentPanelStyle}>
        <ActiveComponent coreApi={coreApi} />
      </div>
    </div>
  );
}

export default Dashboard;
