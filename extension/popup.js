const DEFAULT_URL = 'https://cleartab.freebird2913.tech/';
const CACHE_URL_KEY = 'cleartab_ext_url';
const CACHE_ENABLED_KEY = 'cleartab_ext_enabled';

const enabledToggle = document.getElementById('enabled-toggle');
const urlInput = document.getElementById('url-input');
const form = document.getElementById('settings-form');
const resetBtn = document.getElementById('reset-btn');
const openNowBtn = document.getElementById('open-now-btn');
const messageEl = document.getElementById('message');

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

function persistSettings(enabled, targetUrl, feedbackText) {
  try {
    localStorage.setItem(CACHE_ENABLED_KEY, String(enabled));
    localStorage.setItem(CACHE_URL_KEY, targetUrl);
  } catch {
    // ignore
  }

  const storage = getStorageApi();
  if (storage) {
    storage.set({ enabled, targetUrl }, () => {
      if (feedbackText) showMessage(feedbackText);
    });
  } else if (feedbackText) {
    showMessage(feedbackText);
  }
}

function init() {
  const storage = getStorageApi();
  if (storage) {
    storage.get({ enabled: true, targetUrl: DEFAULT_URL }, (items) => {
      const enabled = items && typeof items.enabled === 'boolean' ? items.enabled : true;
      const targetUrl = items && items.targetUrl ? items.targetUrl : DEFAULT_URL;
      if (enabledToggle) enabledToggle.checked = enabled;
      if (urlInput) urlInput.value = targetUrl;
    });
  } else {
    if (enabledToggle) enabledToggle.checked = true;
    if (urlInput) urlInput.value = DEFAULT_URL;
  }

  if (enabledToggle) {
    enabledToggle.addEventListener('change', () => {
      const checked = Boolean(enabledToggle.checked);
      const current = validateUrl(urlInput ? urlInput.value : DEFAULT_URL);
      const targetUrl = current.ok ? current.url : DEFAULT_URL;
      persistSettings(
        checked,
        targetUrl,
        checked ? '已开启：新建标签页将自动打开初晴起始页' : '已暂停：新建标签页暂不自动跳转'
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
      persistSettings(enabled, result.url, '设置已保存，新建标签页立即生效');
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (urlInput) urlInput.value = DEFAULT_URL;
      if (enabledToggle) enabledToggle.checked = true;
      persistSettings(true, DEFAULT_URL, '已恢复默认地址');
    });
  }

  if (openNowBtn) {
    openNowBtn.addEventListener('click', () => {
      const result = validateUrl(urlInput ? urlInput.value : DEFAULT_URL);
      const targetUrl = result.ok ? result.url : DEFAULT_URL;
      const tabs = getTabsApi();
      if (tabs && typeof tabs.create === 'function') {
        tabs.create({ url: targetUrl });
      }
    });
  }
}

init();
