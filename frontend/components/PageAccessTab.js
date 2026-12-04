import React, { useEffect, useState } from 'react';

// Colours are core's theme variables, never hex (docs/MFF-Core_module-ui-guide.md,
// "Theme and layout"); core already pads the page, so no outer margins here.
const wrapperStyle = { border: '1px solid var(--line)', borderRadius: '4px', overflow: 'auto' };
const tableStyle = { width: '100%', borderCollapse: 'collapse', color: 'var(--ink)' };
const theadStyle = { backgroundColor: 'var(--surface-alt)' };
const thStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid var(--line)', fontSize: '13px' };
const tdStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid var(--line)', fontSize: '13px' };
const loadingStyle = { textAlign: 'center', padding: '20px' };
const errorStyle = { textAlign: 'center', padding: '20px', color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: '4px' };
const hintStyle = { fontSize: '12px', color: 'var(--ink-muted)', backgroundColor: 'var(--surface-alt)', border: '1px solid var(--line)', borderRadius: '4px', padding: '8px 12px', display: 'inline-block', marginBottom: '8px' };
const saveButtonStyle = { padding: '5px 10px', color: 'var(--on-chrome)', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', backgroundColor: 'var(--brand)', marginTop: '8px' };
const savedChipStyle = { display: 'inline-block', padding: '2px 6px', margin: '0 0 0 10px', borderRadius: '3px', fontSize: '11px', color: 'var(--on-chrome)', backgroundColor: 'var(--status-ok)' };

// Order-independent form of an access map, to tell whether it differs from
// what the server holds.
const accessSnapshot = (access) => JSON.stringify(
  Object.keys(access).sort().map(key => [key, [...access[key]].sort()])
);
// Stands in for coreApi.useHoldReload on cores that don't have it.
const useNoReloadHold = () => {};
// Stands in for coreApi.ui.HelpTip on cores that don't have it.
const NoHelpTip = ({ children }) => children || null;

function PageAccessTab({ coreApi }) {
  const { api } = coreApi;
  // null until the server has said whether this user may save.
  const [canSave, setCanSave] = useState(null);
  const [pages, setPages] = useState([]);
  const [roles, setRoles] = useState([]);
  const [access, setAccess] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [storedSnapshot, setStoredSnapshot] = useState(null);

  // Unsaved ticks are not page state, so stop core's automatic reload after an
  // update from discarding them.
  const useHoldReload = typeof coreApi.useHoldReload === 'function' ? coreApi.useHoldReload : useNoReloadHold;
  const unsaved = storedSnapshot !== null && accessSnapshot(access) !== storedSnapshot;
  useHoldReload(unsaved, 'Safety: unsaved page access changes');

  // Core's shared natural sorting (see "Sortable tables" in
  // docs/MFF-Core_module-core-api.md). Must stay above the early returns.
  const { SortHeader } = coreApi.ui;
  // Field tips come from docs/help/safety/tips.md, section "page-access".
  const HelpTip = coreApi.ui.HelpTip || NoHelpTip;
  const tip = (tipKey, children) => <HelpTip module="safety" tab="page-access" tipKey={tipKey}>{children}</HelpTip>;
  const columns = { page: (page) => page.label };
  for (const role of roles) {
    columns[`role:${role}`] = (page) => (access[page.key] || []).includes(role);
  }
  const table = coreApi.useSortedRows(pages, columns, { rememberAs: 'safety.pageAccess.table' });

  useEffect(() => {
    api.get('/safety/page-access')
      .then(res => {
        setPages(res.data.pages);
        setRoles(res.data.roles);
        setAccess(res.data.access);
        setStoredSnapshot(accessSnapshot(res.data.access));
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [api]);

  useEffect(() => {
    api.get('/safety/page-access/can-save')
      .then(() => setCanSave(true))
      .catch(() => setCanSave(false));
  }, [api]);

  function toggleRole(pageKey, role) {
    if (!canSave) return;
    setSaved(false);
    setAccess(prev => {
      const current = prev[pageKey] || [];
      const next = current.includes(role) ? current.filter(r => r !== role) : [...current, role];
      return { ...prev, [pageKey]: next };
    });
  }

  function handleSave() {
    setSaving(true);
    setError('');
    const sent = accessSnapshot(access);
    api.put('/safety/page-access', { access })
      .then(() => { setSaved(true); setStoredSnapshot(sent); })
      .catch(err => setError(err.message))
      .finally(() => setSaving(false));
  }

  if (loading || canSave === null) return <div style={loadingStyle}>Loading...</div>;
  if (error) return <div style={errorStyle}>{error}</div>;

  return (
    <div>
      {!canSave && <p style={hintStyle}>Read-only - you cannot change page access.</p>}
      <div style={wrapperStyle}>
        <table style={tableStyle}>
          <thead style={theadStyle}>
            <tr>
              <SortHeader table={table} column="page" label="Page" style={thStyle}>{tip('page', 'Page')}</SortHeader>
              {roles.map(role => <SortHeader key={role} table={table} column={`role:${role}`} label={role} style={thStyle}>{tip('role', role)}</SortHeader>)}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(page => (
              <tr key={page.key}>
                <td style={tdStyle}>{page.label}</td>
                {roles.map(role => (
                  <td key={role} style={tdStyle}>
                    <input type="checkbox" checked={(access[page.key] || []).includes(role)} disabled={!canSave} onChange={() => toggleRole(page.key, role)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canSave && (
        <div>
          <button style={saveButtonStyle} onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          {' '}{tip('save')}
          {saved && <span style={savedChipStyle}>Saved</span>}
        </div>
      )}
    </div>
  );
}
export default PageAccessTab;
