const DEFAULT_URL = 'https://cleartab.freebird2913.tech/';
const CACHE_MODE_KEY = 'cleartab_ext_mode';
const CACHE_URL_KEY = 'cleartab_ext_url';
const CACHE_ENABLED_KEY = 'cleartab_ext_enabled';

function getStorageApi() {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    return chrome.storage.sync || chrome.storage.local;
  }
  if (typeof browser !== 'undefined' && browser.storage) {
    return browser.storage.sync || browser.storage.local;
  }
  return null;
}

const resumeBtn = document.getElementById('resume-btn');
const onlineLink = document.getElementById('online-link');

const storage = getStorageApi();
if (storage && onlineLink) {
  storage.get({ targetUrl: DEFAULT_URL }, (items) => {
    if (items && typeof items.targetUrl === 'string' && /^https?:\/\//i.test(items.targetUrl)) {
      onlineLink.setAttribute('href', items.targetUrl);
    }
  });
}

if (resumeBtn) {
  resumeBtn.addEventListener('click', () => {
    try {
      localStorage.setItem(CACHE_ENABLED_KEY, 'true');
      localStorage.setItem(CACHE_MODE_KEY, 'local');
    } catch {
      // ignore
    }

    if (storage) {
      storage.set({ enabled: true, mode: 'local' }, () => {
        window.location.replace('newtab.html');
      });
    } else {
      window.location.replace('newtab.html');
    }
  });
}
