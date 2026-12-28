let worker;
let nextId = 0;
const pending = new Map();
const requests = new Map();

function getWorker() {
  if (worker) return worker;
  worker = new Worker('model-worker.js');
  worker.onmessage = ({ data }) => {
    const respond = pending.get(data.id);
    pending.delete(data.id);
    respond?.(data.result);
  };
  worker.onerror = () => {
    worker.terminate();
    worker = undefined;
    for (const respond of pending.values()) respond({ ok: false, error: '模型请求中断，请重试。' });
    pending.clear();
  };
  return worker;
}

function dispatch(operation, payload) {
  return new Promise((resolve, reject) => {
    const requestWorker = getWorker();
    const id = ++nextId;
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error('模型后台超时，请重试。'));
    }, 95000);
    pending.set(id, result => {
      clearTimeout(timeout);
      resolve(result);
    });
    try {
      requestWorker.postMessage({ id, operation, payload });
    } catch (error) {
      clearTimeout(timeout);
      pending.delete(id);
      reject(error);
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target !== 'model-worker' || sender.id !== chrome.runtime.id ||
      sender.tab || sender.url && sender.url !== chrome.runtime.getURL('background.js')) return;
  const { operation, payload, requestId } = message;
  const key = operation === 'generate' && requestId;
  let request = key && requests.get(key);
  if (!request) {
    request = dispatch(operation, payload).catch(error => ({ ok: false, error: error.message }));
    if (key) {
      requests.set(key, request);
      request.then(() => setTimeout(() => requests.delete(key), 120000));
    }
  }
  request.then(sendResponse);
  return true;
});
