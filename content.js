let syncTimer = null;

function syncStoredPreference(forceReload = false) {
  chrome.storage.local.get({ method: 'preference', activeTheme: null }, ({ method, activeTheme }) => {
    if (method === 'url' || (activeTheme !== 'dark' && activeTheme !== 'light')) return;

    try {
      const preferenceChanged = localStorage.getItem('igt') !== activeTheme;
      if (preferenceChanged) localStorage.setItem('igt', activeTheme);

      const url = new URL(location.href);
      const hadThemeParameter = url.searchParams.has('theme');
      if (hadThemeParameter) {
        url.searchParams.delete('theme');
        history.replaceState(history.state, '', url.href);
      }

      if (forceReload || preferenceChanged || hadThemeParameter) location.reload();
    } catch {
      // Leave the page usable if Instagram storage is unavailable.
    }
  });
}

syncStoredPreference();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || (!changes.activeTheme && !changes.method)) return;
  if (changes.activeTheme?.newValue || changes.method) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncStoredPreference(true), 75);
  }
});
