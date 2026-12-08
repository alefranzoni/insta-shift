const DEFAULTS = { enabled: false, darkStart: '19:00', lightStart: '08:00' };
const ALARM_NAME = 'insta-shift-schedule';

function desiredTheme(settings, now = new Date()) {
  if (!settings.enabled) return null;

  const [darkHour, darkMinute] = settings.darkStart.split(':').map(Number);
  const [lightHour, lightMinute] = settings.lightStart.split(':').map(Number);
  const darkStart = darkHour * 60 + darkMinute;
  const lightStart = lightHour * 60 + lightMinute;
  const current = now.getHours() * 60 + now.getMinutes();
  const isDark = darkStart < lightStart
    ? current >= darkStart && current < lightStart
    : current >= darkStart || current < lightStart;

  return isDark ? 'dark' : 'light';
}

function themedUrl(rawUrl, theme) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:' || !/(^|\.)instagram\.com$/i.test(url.hostname)) return null;
    if (url.searchParams.get('theme') === theme) return null;
    url.searchParams.set('theme', theme);
    return url.href;
  } catch {
    return null;
  }
}

async function applyThemeToOpenTabs() {
  const settings = await chrome.storage.local.get(DEFAULTS);
  const theme = desiredTheme(settings);
  if (!theme) return;

  const tabs = await chrome.tabs.query({ url: ['https://*.instagram.com/*', 'https://instagram.com/*'] });
  await Promise.all(tabs.map(async (tab) => {
    if (!tab.id || !tab.url) return;
    const nextUrl = themedUrl(tab.url, theme);
    if (nextUrl) await chrome.tabs.update(tab.id, { url: nextUrl });
  }));
}

async function ensureAlarm() {
  await chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
}

chrome.runtime.onInstalled.addListener(() => {
  ensureAlarm();
  applyThemeToOpenTabs();
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  applyThemeToOpenTabs();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) applyThemeToOpenTabs();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.enabled || changes.darkStart || changes.lightStart)) {
    applyThemeToOpenTabs();
  }
});

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  let url;
  try { url = new URL(details.url); } catch { return; }
  if (!/(^|\.)instagram\.com$/i.test(url.hostname)) return;

  const settings = await chrome.storage.local.get(DEFAULTS);
  const theme = desiredTheme(settings);
  if (!theme) return;
  const nextUrl = themedUrl(details.url, theme);
  if (nextUrl) await chrome.tabs.update(details.tabId, { url: nextUrl });
});

ensureAlarm();
