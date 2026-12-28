// The offscreen document owns API requests that may outlive the service worker's fetch window.
importScripts('shared.js');

const offscreenUrl = chrome.runtime.getURL('offscreen.html');
const profileFilter = { url: ['https://*.linkedin.com/in/*'] };
const maxErrorLog = 15;
let creatingDocument;

async function recordError(action, model, error) {
  const message = String(error || '未知错误').slice(0, 400);
  try {
    const { recentErrors } = await chrome.storage.local.get('recentErrors');
    const list = Array.isArray(recentErrors) ? recentErrors : [];
    list.unshift({ time: Date.now(), action, model: model || '', error: message });
    await chrome.storage.local.set({ recentErrors: list.slice(0, maxErrorLog) });
  } catch {}
}

async function prepareOffscreen() {
  if (creatingDocument) return creatingDocument;
  creatingDocument = (async () => {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [offscreenUrl]
    });
    if (!contexts.length) {
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['WORKERS'],
        justification: 'Run a dedicated worker for model requests with long response times.'
      });
    }
  })().finally(() => { creatingDocument = undefined; });
  return creatingDocument;
}

async function runRequest(operation, payload, requestId) {
  // Keep only the message reply alive. The separate worker handles the network timeout.
  const heartbeat = setInterval(() => chrome.runtime.getPlatformInfo().catch(() => {}), 15000);
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await prepareOffscreen();
      } catch {
        if (attempt === 0) {
          await new Promise(resolve => setTimeout(resolve, 200));
          continue;
        }
        return { ok: false, retryable: true, error: '模型后台暂时无法启动。' };
      }
      try {
        const result = await chrome.runtime.sendMessage({ target: 'model-worker', operation, payload, requestId });
        if (typeof result?.ok === 'boolean') return result;
        if (attempt === 0) {
          await new Promise(resolve => setTimeout(resolve, 200));
          continue;
        }
        return { ok: false, retryable: true, error: '模型后台没有返回结果。' };
      } catch {
        if (attempt === 0) {
          await new Promise(resolve => setTimeout(resolve, 200));
          continue;
        }
        return { ok: false, retryable: true, error: '模型后台的通信已中断。' };
      }
    }
  } finally {
    clearInterval(heartbeat);
  }
}

async function readSettings() {
  return LC.settings(await chrome.storage.local.get(Object.keys(LC.defaults)));
}

async function apiRequest(operation, data, requestId) {
  const { apiEndpoint, apiKey, model, messages } = data;
  const endpoint = LC.endpoint(apiEndpoint);
  if (!(await chrome.permissions.contains({ origins: [endpoint.origin] }))) {
    throw new Error('请在「模型与 API」授权此接口域名后重试。');
  }
  const result = await runRequest(operation, { endpoint, apiKey, model, messages }, requestId);
  if (!result.ok) await recordError(operation, model, result.error);
  return result;
}

chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }).catch(() => {});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !['apiEndpoint', 'apiKey', 'apiModel', 'modelPool', 'identity', 'maxChars']
    .some(key => key in changes)) return;
  chrome.tabs.query(profileFilter).then(tabs => {
    for (const tab of tabs) chrome.tabs.sendMessage(tab.id, { action: 'settingsChanged' }).catch(() => {});
  }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return;
  const fromPopup = sender.url === chrome.runtime.getURL('popup.html');
  const { action } = message || {};
  const fromProfile = sender.frameId === 0 && typeof sender.tab?.id === 'number' &&
    !!LC.profileKey(sender.url || sender.tab.url);
  let task;

  if ((action === 'pageSettings' || action === 'generateNote') && !fromProfile) {
    sendResponse({ ok: false, error: '当前页面的候选人身份无法确认，请重新打开 LinkedIn 个人主页。' });
    return;
  }

  if (action === 'pageSettings' && fromProfile) {
    task = readSettings().then(config => ({
      configured: Boolean(config.apiEndpoint && config.apiModel),
      model: config.apiModel, maxChars: config.maxChars
    }));
  } else if (action === 'generateNote' && fromProfile) {
    task = readSettings().then(config => {
      const model = message.model || config.apiModel;
      if (!model || !config.modelPool.includes(model)) throw new Error('请先在「模型与 API」设置模型。');
      const fieldLimit = Number(message.fieldLimit);
      const max = fieldLimit > 0 ? Math.min(fieldLimit, config.maxChars) : config.maxChars;
      return apiRequest('generate', {
        ...config, model, messages: LC.buildMessages(message.profile, config.identity, max)
      }, message.requestId).then(result => {
        if (!result.ok) return result;
        const note = LC.addressNote(LC.cleanNote(result.text), message.profile);
        if (!note) throw new Error('模型未返回可用的 Note。');
        const text = LC.fitNote(note, max);
        return { text, chars: text.length, truncated: text !== note, model, elapsedMs: result.elapsedMs };
      });
    });
  } else if (fromPopup && (action === 'listModels' || action === 'testApi')) {
    task = apiRequest(action, message.payload);
  } else if (fromPopup && action === 'reloadExtension') {
    sendResponse({ ok: true });
    setTimeout(() => chrome.runtime.reload(), 100);
    return;
  }

  if (task) {
    task.then(result => sendResponse({ ...result, ok: result.ok ?? true }),
      error => {
        if (action === 'generateNote' || action === 'testApi' || action === 'listModels') {
          void recordError(action, message?.model || message?.payload?.model, error.message);
        }
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }
});
