const DEFAULT_URL = 'https://cleartab.freebird2913.tech/';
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

function showPausedScreen(targetUrl) {
  const render = () => {
    const view = document.getElementById('paused-view');
    const link = document.getElementById('open-link');
    const enableBtn = document.getElementById('enable-btn');

    if (link) {
      link.setAttribute('href', targetUrl);
    }
    if (view) {
      view.classList.add('visible');
    }
    if (enableBtn) {
      enableBtn.addEventListener('click', () => {
        try {
          localStorage.setItem(CACHE_ENABLED_KEY, 'true');
        } catch {
          // ignore
        }
        const storage = getStorageApi();
        if (storage) {
          storage.set({ enabled: true, targetUrl }, () => {
            window.location.replace(targetUrl);
          });
        } else {
          window.location.replace(targetUrl);
        }
      });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render, { once: true });
  } else {
    render();
  }
}

function redirectFast() {
  let cachedEnabled = 'true';
  let cachedUrl = DEFAULT_URL;

  try {
    const storedEnabled = localStorage.getItem(CACHE_ENABLED_KEY);
    if (storedEnabled !== null) cachedEnabled = storedEnabled;
    const storedUrl = localStorage.getItem(CACHE_URL_KEY);
    if (storedUrl) cachedUrl = sanitizeUrl(storedUrl);
  } catch {
    // ignore storage errors
  }

  // Sync latest settings in background for next tab open
  const storage = getStorageApi();
  if (storage) {
    storage.get({ enabled: true, targetUrl: DEFAULT_URL }, (items) => {
      const nextEnabled = items && typeof items.enabled === 'boolean' ? items.enabled : true;
      const nextUrl = sanitizeUrl(items && items.targetUrl ? items.targetUrl : DEFAULT_URL);
      try {
        localStorage.setItem(CACHE_ENABLED_KEY, String(nextEnabled));
        localStorage.setItem(CACHE_URL_KEY, nextUrl);
      } catch {
        // ignore
      }

      // If cached state was paused, honor freshly fetched setting
      if (cachedEnabled === 'false') {
        if (nextEnabled) {
          window.location.replace(nextUrl);
        } else {
          showPausedScreen(nextUrl);
        }
      }
    });
  } else if (cachedEnabled === 'false') {
    showPausedScreen(cachedUrl);
    return;
  }

  // Instant tick-0 redirect when enabled (avoids async storage latency flash)
  if (cachedEnabled !== 'false') {
    window.location.replace(cachedUrl);
  }
}

redirectFast();
