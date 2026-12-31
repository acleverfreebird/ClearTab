const DEFAULT_URL = 'https://cleartab.freebird2913.tech/';
const CACHE_MODE_KEY = 'cleartab_ext_mode';
const CACHE_URL_KEY = 'cleartab_ext_url';
const CACHE_ENABLED_KEY = 'cleartab_ext_enabled';

const enabledToggle = document.getElementById('enabled-toggle');
const modeLocalBtn = document.getElementById('mode-local-btn');
const modeOnlineBtn = document.getElementById('mode-online-btn');
const localHint = document.getElementById('local-hint');
const form = document.getElementById('settings-form');
const urlInput = document.getElementById('url-input');
const resetBtn = document.getElementById('reset-btn');
const openNowBtn = document.getElementById('open-now-btn');
const messageEl = document.getElementById('message');

let currentMode = 'local';

function getStorageApi() {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    return chrome.storage.sync || chrome.storage.local;
  }
  if (typeof browser !== 'undefined' && browser.storage) {
    return browser.storage.sync || browser.storage.local;
  }
  return null;
}

function getTabsApi() {
  if (typeof chrome !== 'undefined' && chrome.tabs) return chrome.tabs;
  if (typeof browser !== 'undefined' && browser.tabs) return browser.tabs;
  return null;
}

function getRuntimeApi() {
  if (typeof chrome !== 'undefined' && chrome.runtime) return chrome.runtime;
  if (typeof browser !== 'undefined' && browser.runtime) return browser.runtime;
  return null;
}

function showMessage(text, isError = false) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.classList.toggle('error', isError);
}

function validateUrl(raw) {
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return { ok: false, error: '请输入以 https:// 或 http:// 开头的有效网址' };
  }
  try {
    const parsed = new URL(trimmed);
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: '网址格式不正确，请检查后重试' };
  }
}

function updateModeUi(mode) {
  currentMode = mode === 'online' ? 'online' : 'local';
  if (modeLocalBtn) modeLocalBtn.classList.toggle('active', currentMode === 'local');
  if (modeOnlineBtn) modeOnlineBtn.classList.toggle('active', currentMode === 'online');
  if (localHint) localHint.classList.toggle('hidden', currentMode !== 'local');
  if (form) form.classList.toggle('hidden', currentMode !== 'online');
}

function persistSettings(enabled, mode, targetUrl, feedbackText) {
  try {
    localStorage.setItem(CACHE_ENABLED_KEY, String(enabled));
    localStorage.setItem(CACHE_MODE_KEY, mode);
    localStorage.setItem(CACHE_URL_KEY, targetUrl);
  } catch {
    // ignore
  }

  const storage = getStorageApi();
  if (storage) {
    storage.set({ enabled, mode, targetUrl }, () => {
      if (feedbackText) showMessage(feedbackText);
    });
  } else if (feedbackText) {
    showMessage(feedbackText);
  }
}

function getActiveUrl() {
  const res = validateUrl(urlInput ? urlInput.value : DEFAULT_URL);
  return res.ok ? res.url : DEFAULT_URL;
}

function init() {
  const storage = getStorageApi();
  if (storage) {
    storage.get({ enabled: true, mode: 'local', targetUrl: DEFAULT_URL }, (items) => {
      const enabled = items && typeof items.enabled === 'boolean' ? items.enabled : true;
      const mode = items && items.mode === 'online' ? 'online' : 'local';
      const targetUrl = items && items.targetUrl ? items.targetUrl : DEFAULT_URL;
      if (enabledToggle) enabledToggle.checked = enabled;
      if (urlInput) urlInput.value = targetUrl;
      updateModeUi(mode);
    });
  } else {
    if (enabledToggle) enabledToggle.checked = true;
    if (urlInput) urlInput.value = DEFAULT_URL;
    updateModeUi('local');
  }

  if (modeLocalBtn) {
    modeLocalBtn.addEventListener('click', () => {
      updateModeUi('local');
      const enabled = enabledToggle ? Boolean(enabledToggle.checked) : true;
      persistSettings(enabled, 'local', getActiveUrl(), '已切换为本地极速模式（内置 HTML 秒开）');
    });
  }

  if (modeOnlineBtn) {
    modeOnlineBtn.addEventListener('click', () => {
      updateModeUi('online');
      const enabled = enabledToggle ? Boolean(enabledToggle.checked) : true;
      persistSettings(enabled, 'online', getActiveUrl(), '已切换为在线网页模式');
    });
  }

  if (enabledToggle) {
    enabledToggle.addEventListener('change', () => {
      const checked = Boolean(enabledToggle.checked);
      persistSettings(
        checked,
        currentMode,
        getActiveUrl(),
        checked ? '已开启新标签页替换' : '已暂停新标签页替换'
      );
    });
  }

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = validateUrl(urlInput ? urlInput.value : '');
      if (!result.ok) {
        showMessage(result.error, true);
        return;
      }
      if (urlInput) urlInput.value = result.url;
      const enabled = enabledToggle ? Boolean(enabledToggle.checked) : true;
      persistSettings(enabled, 'online', result.url, '在线地址已保存，新标签页立即生效');
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (urlInput) urlInput.value = DEFAULT_URL;
      const enabled = enabledToggle ? Boolean(enabledToggle.checked) : true;
      persistSettings(enabled, 'online', DEFAULT_URL, '已恢复默认在线地址');
    });
  }

  if (openNowBtn) {
    openNowBtn.addEventListener('click', () => {
      const tabs = getTabsApi();
      const runtime = getRuntimeApi();
      if (!tabs || typeof tabs.create !== 'function') return;

      if (currentMode === 'local' && runtime && typeof runtime.getURL === 'function') {
        tabs.create({ url: runtime.getURL('newtab.html?force=local') });
      } else {
        tabs.create({ url: getActiveUrl() });
      }
    });
  }
}

init();
