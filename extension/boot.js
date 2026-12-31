const DEFAULT_URL = 'https://cleartab.freebird2913.tech/';
const CACHE_MODE_KEY = 'cleartab_ext_mode'; // 'local' | 'online'
const CACHE_URL_KEY = 'cleartab_ext_url';
const CACHE_ENABLED_KEY = 'cleartab_ext_enabled';

function sanitizeUrl(candidate) {
  if (typeof candidate !== 'string') return DEFAULT_URL;
  const trimmed = candidate.trim();
  if (!/^https?:\/\//i.test(trimmed)) return DEFAULT_URL;
  try {
    return new URL(trimmed).toString();
  } catch {
    return DEFAULT_URL;
  }
}

function getStorageApi() {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    return chrome.storage.sync || chrome.storage.local;
  }
  if (typeof browser !== 'undefined' && browser.storage) {
    return browser.storage.sync || browser.storage.local;
  }
  return null;
}

function bootNewTab() {
  // Allow explicit ?force=local preview from paused screen or popup
  let forceLocal = false;
  try {
    const params = new URLSearchParams(window.location.search);
    forceLocal = params.get('force') === 'local';
  } catch {
    // ignore
  }

  let cachedEnabled = 'true';
  let cachedMode = 'local';
  let cachedUrl = DEFAULT_URL;

  try {
    const storedEnabled = localStorage.getItem(CACHE_ENABLED_KEY);
    if (storedEnabled !== null) cachedEnabled = storedEnabled;
    const storedMode = localStorage.getItem(CACHE_MODE_KEY);
    if (storedMode === 'online' || storedMode === 'local') cachedMode = storedMode;
    const storedUrl = localStorage.getItem(CACHE_URL_KEY);
    if (storedUrl) cachedUrl = sanitizeUrl(storedUrl);
  } catch {
    // ignore
  }

  // Keep localStorage cache synchronized with chrome.storage.sync in background
  const storage = getStorageApi();
  if (storage) {
    storage.get({ enabled: true, mode: 'local', targetUrl: DEFAULT_URL }, (items) => {
      const nextEnabled = items && typeof items.enabled === 'boolean' ? items.enabled : true;
      const nextMode = items && items.mode === 'online' ? 'online' : 'local';
      const nextUrl = sanitizeUrl(items && items.targetUrl ? items.targetUrl : DEFAULT_URL);

      try {
        localStorage.setItem(CACHE_ENABLED_KEY, String(nextEnabled));
        localStorage.setItem(CACHE_MODE_KEY, nextMode);
        localStorage.setItem(CACHE_URL_KEY, nextUrl);
      } catch {
        // ignore
      }

      // If cached state was stale on first synced device boot, apply cleanly
      if (!forceLocal) {
        if (!nextEnabled && cachedEnabled !== 'false') {
          window.location.replace('paused.html');
        } else if (nextEnabled && nextMode === 'online' && cachedMode !== 'online') {
          window.location.replace(nextUrl);
        }
      }
    });
  }

  if (forceLocal) return;

  // Synchronous tick-0 decision:
  // - mode === 'local' (default): do NOTHING -> renders bundled local ClearTab immediately in 0ms!
  // - enabled === false: show lightweight local paused page
  // - mode === 'online': redirect immediately to deployed online URL
  if (cachedEnabled === 'false') {
    window.location.replace('paused.html');
    return;
  }

  if (cachedMode === 'online') {
    window.location.replace(cachedUrl);
  }
}

bootNewTab();
