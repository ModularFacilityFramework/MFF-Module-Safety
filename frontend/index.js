// Module entry point. mff-core's auto-loader (App_frontend/src/core/moduleLoader.js)
// finds this file and calls register(coreApi) once at app startup - see
// docs/MFF-Core_module-core-api.md for the full coreApi contract. This file is the ONLY place
// this module's frontend talks to core.
//
// The Dashboard tab and the left-menu entry are one page (the user's rule for
// every module): both registrations must keep the same label and the same
// component. The menu registration also gives the page its own path.
// pageKey makes core hide both from someone with no access to the Overview
// page. When a second tab is added, filter tabs in Dashboard.js instead.
import Dashboard from './components/Dashboard';
import manifest from '../module.manifest.json';

export function register(coreApi) {
  const Page = () => <Dashboard coreApi={coreApi} />;

  coreApi.registerDashboardTab(manifest.id, {
    key: manifest.id,
    label: manifest.label,
    icon: 'SC', // shown in the left menu (1-2 characters); older cores ignore it
    component: Page,
    pageKey: 'overview'
  });

  coreApi.registerMenuPage(manifest.id, {
    key: manifest.id,
    label: manifest.label,
    icon: 'SC',
    path: `/${manifest.id}`,
    component: Page,
    pageKey: 'overview'
  });
}
