'use strict';

const $ = id => document.getElementById(id);
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const presets = {
  advisor: 'I’m Alex from TeleAI. We build conversational voice AI for enterprises and are expanding into new markets. [[Mention their work at {company} if it fits.]] Ask whether they’d be open to exploring an advisory opportunity.',
  regional: 'I’m Alex from TeleAI. We build conversational voice AI for enterprises and are expanding into new markets. [[Acknowledge their experience in {region} if relevant.]] Ask whether they’d be open to discussing a regional growth opportunity or collaboration.',
  enterprise: 'I’m Alex from TeleAI. We help enterprises automate outbound calls and customer interactions with voice AI and are expanding internationally. Ask if they’d be open to discussing a potential partnership around customer operations.',
  tech: 'I’m Alex from TeleAI. We build conversational voice AI agents for enterprise customer operations and are expanding into new markets. Ask whether they’d be interested in discussing a potential technical collaboration or other relevant opportunity.'
};

let saved = LC.settings({});
let pool = [];
let catalog = [];
let catalogEndpoint = '';
let catalogKey = '';
let defaultModel = '';
let compareSelection = new Set();
let activeTab;
let candidateKey = '';
let workBusy = false;
let apiBusy = false;
let reading = false;
let profileReady = false;

function status(id, message = '', kind = '') {
  $(id).textContent = message;
  $(id).dataset.kind = kind;
}

function selectPanel(tab, focus = false) {
  for (const button of tabs) {
    const selected = button === tab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
    $(button.getAttribute('aria-controls')).hidden = !selected;
  }
  if (focus) tab.focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectPanel(tab));
  tab.addEventListener('keydown', event => {
    const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectPanel(tabs[next], true);
  });
});

function options(select, values, selected, empty) {
  select.replaceChildren(...(values.length ? values.map(model => new Option(model, model)) : [new Option(empty, '')]));
  select.value = values.includes(selected) ? selected : values[0] || '';
  select.disabled = !values.length;
}

function checkbox(model, checked, change) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => change(input.checked));
  label.append(input, model);
  return label;
}

function currentCatalogEndpoint() {
  try { return LC.endpoint($('apiEndpoint').value).list; } catch { return ''; }
}

function renderEndpointHistory() {
  const recent = LC.recentEndpoints([saved.apiEndpoint, ...LC.models(saved.endpointHistory)]);
  $('endpointHistory').replaceChildren(...recent.map(address => new Option(address, address)));
  return recent;
}

function completeApiEndpoint() {
  const field = $('apiEndpoint');
  if (!field.value.trim() && saved.apiEndpoint) field.value = saved.apiEndpoint;
  const endpoint = LC.endpoint(field.value);
  field.value = endpoint.address;
  let savedOrigin;
  try { savedOrigin = new URL(LC.endpoint(saved.apiEndpoint).address).origin; } catch {}
  if (saved.apiKey && $('apiKey').value === saved.apiKey && new URL(endpoint.address).origin !== savedOrigin) {
    $('apiKey').value = '';
    renderModelList();
    throw new Error('已切换 API 服务，请填写该地址的 API Key。');
  }
  renderModelList();
  return endpoint;
}

function renderModelList() {
  const query = $('modelSearch').value.trim().toLowerCase();
  const available = catalogEndpoint === currentCatalogEndpoint() && catalogKey === $('apiKey').value.trim() ? catalog : [];
  const all = LC.models([...pool, ...available]);
  const matching = all.filter(model => model.toLowerCase().includes(query));
  $('modelList').replaceChildren(...matching.map(model => checkbox(model, pool.includes(model), checked => {
    void updatePool(model, checked);
  })));
  $('modelHint').hidden = matching.length > 0;
  $('modelHint').textContent = all.length ? '没有匹配的模型。' : '可从 API 拉取模型，或手动添加模型 ID。';
}

function renderPoolChips() {
  $('poolChips').replaceChildren(...pool.map(model => {
    const chip = document.createElement('span');
    chip.className = 'chip';
    const name = document.createElement('span');
    name.textContent = model;
    name.title = model;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.title = `从常用模型池移除 ${model}`;
    remove.setAttribute('aria-label', `移除 ${model}`);
    remove.addEventListener('click', () => void updatePool(model, false));
    chip.append(name, remove);
    return chip;
  }));
}

function sameSavedConnection() {
  if (!saved.apiEndpoint) return false;
  try {
    return LC.endpoint($('apiEndpoint').value).address === LC.endpoint(saved.apiEndpoint).address &&
      $('apiKey').value.trim() === saved.apiKey;
  } catch {
    return false;
  }
}

async function syncPoolStorage(feedback) {
  if (!sameSavedConnection()) {
    status('apiStatus', '模型池已修改，请点击「保存配置」生效。');
    return;
  }
  if (!defaultModel || !pool.length) {
    status('apiStatus', '模型池已清空，请勾选或添加一个模型后再保存。', 'error');
    return;
  }
  const orderedPool = LC.models([defaultModel, ...pool]);
  const data = { apiModel: defaultModel, modelPool: orderedPool };
  await chrome.storage.local.set(data);
  saved = LC.settings({ ...saved, ...data });
  renderWorkModels(true);
  status('apiStatus', feedback, 'success');
}

async function updatePool(model, checked) {
  pool = checked ? LC.models([...pool, model]) : pool.filter(value => value !== model);
  if (!pool.includes(defaultModel)) defaultModel = pool[0] || '';
  renderDefaultModel();
  renderPoolChips();
  renderModelList();
  try {
    await syncPoolStorage(checked ? `已加入模型 ${model}。` : `已移除模型 ${model}。`);
  } catch (error) {
    status('apiStatus', error.message, 'error');
  }
}

function renderDefaultModel() {
  options($('defaultModel'), pool, defaultModel, '请先勾选或添加模型');
}

function renderRecentErrors(errors) {
  const list = Array.isArray(errors) ? errors : [];
  $('errorLogBox').hidden = !list.length;
  $('errorLogSummary').textContent = `最近报错 (${list.length})`;
  $('errorLogList').replaceChildren(...list.map(entry => {
    const item = document.createElement('div');
    item.className = 'error-item';
    const meta = document.createElement('div');
    meta.className = 'error-meta';
    const time = entry.time ? new Date(entry.time).toLocaleTimeString('zh-CN', { hour12: false }) : '';
    meta.textContent = [time, entry.model, entry.action].filter(Boolean).join(' · ');
    const msg = document.createElement('div');
    msg.dataset.kind = 'error';
    msg.textContent = entry.error || '';
    item.append(meta, msg);
    return item;
  }));
}

function workControls() {
  const configured = !!(saved.apiEndpoint && saved.apiModel);
  $('workConfigHint').hidden = configured;
  $('btnScrape').disabled = reading || workBusy;
  $('btnGenerate').disabled = !profileReady || !configured || workBusy || reading;
  $('btnCompare').disabled = !configured || saved.modelPool.length < 2 || workBusy || reading;
  $('btnCompareRun').disabled = !profileReady || workBusy || reading || compareSelection.size < 2;
  $('workModel').disabled = workBusy || !saved.modelPool.length;
}

function renderWorkModels(preferDefault = false) {
  if (compareSelection.size === 0) compareSelection = new Set(saved.modelPool.slice(0, 2));
  compareSelection = new Set(saved.modelPool.filter(model => compareSelection.has(model)));
  const target = preferDefault ? saved.apiModel : ($('workModel').value || saved.apiModel);
  options($('workModel'), saved.modelPool, target, '未设置模型');
  $('compareModels').replaceChildren(...saved.modelPool.map(model => checkbox(model, compareSelection.has(model), checked => {
    if (checked) compareSelection.add(model);
    else compareSelection.delete(model);
    workControls();
  })));
  if (saved.modelPool.length < 2) {
    $('compareOptions').hidden = true;
    $('btnCompare').setAttribute('aria-expanded', 'false');
  }
  workControls();
}

function renderProfile(profile) {
  $('profileCard').hidden = !profile;
  if (!profile) return;
  $('profileName').textContent = profile.fullName;
  $('profileRole').textContent = [profile.currentRole.title, profile.company].filter(Boolean).join(' · ') || profile.headline;
  $('profileLocation').textContent = profile.location;
  $('profileAbout').hidden = !profile.about;
  $('profileAboutText').textContent = profile.about?.slice(0, 1600) || '';
}

function makeResult(model, waiting = false) {
  const card = document.createElement('article');
  card.className = 'card';
  const header = document.createElement('div');
  header.className = 'row';
  const title = document.createElement('h2');
  title.className = 'grow';
  title.style.overflowWrap = 'anywhere';
  title.textContent = model;
  header.append(title);
  const text = document.createElement('p');
  text.className = 'note';
  text.textContent = waiting ? '生成中…' : '';
  card.append(header, text);
  $('results').append(card);

  return {
    error(message) {
      text.textContent = message;
      text.dataset.kind = 'error';
    },
    ready(note, key) {
      text.textContent = note.text;
      const stats = document.createElement('small');
      stats.textContent = [
        note.chars + ' 字符', note.elapsedMs ? (note.elapsedMs / 1000).toFixed(1) + ' 秒' : '',
        note.truncated ? '已缩短' : ''
      ].filter(Boolean).join(' · ');
      header.append(stats);
      const button = document.createElement('button');
      button.textContent = '复制并用于邀请';
      button.addEventListener('click', async () => {
        button.disabled = true;
        try {
          const copy = navigator.clipboard.writeText(note.text);
          const [, res] = await Promise.all([copy, sendToPage('useNote', { note, profileKey: key })]);
          button.textContent = res.ok ? '已复制并设为待填 Note' : '已复制';
          if (!res.ok) status('workStatus', res.error, 'error');
        } catch (error) {
          status('workStatus', error.message, 'error');
        } finally {
          button.disabled = false;
        }
      });
      card.append(button);
    }
  };
}

async function sendToPage(action, fields) {
  if (!activeTab?.id || !LC.profileKey(activeTab.url)) throw new Error('请打开 LinkedIn 候选人个人主页。');
  let response;
  try {
    response = await chrome.tabs.sendMessage(activeTab.id, { action, ...fields });
  } catch {
    throw new Error('请刷新 LinkedIn 页面后重试。');
  }
  if (!response) throw new Error('请刷新 LinkedIn 页面后重试。');
  return response;
}

async function readProfile() {
  if (reading) return;
  reading = true;
  workControls();
  try {
    const response = await sendToPage('getProfile');
    if (!response.ok) throw new Error('未读取到候选人姓名，请等主页加载后再试。');
    profileReady = true;
    candidateKey = response.profileKey;
    renderProfile(response.data);
    $('results').replaceChildren();
    if (response.note) makeResult(response.note.model).ready(response.note, candidateKey);
    status('workStatus');
  } catch (error) {
    profileReady = false;
    candidateKey = '';
    renderProfile(null);
    $('results').replaceChildren();
    status('workStatus', error.message, 'error');
  } finally {
    reading = false;
    workControls();
  }
}

async function runModels(models, apply) {
  if (workBusy || !profileReady || !models.length) return;
  const key = candidateKey;
  workBusy = true;
  workControls();
  status('workStatus');
  $('results').replaceChildren();
  try {
    await Promise.all(models.map(async model => {
      const card = makeResult(model, true);
      try {
        const result = await sendToPage('generate', { model, apply, profileKey: key });
        if (!result.ok) throw new Error(result.error);
        if (result.profileKey !== key) throw new Error('候选人页面已切换，请重新读取。');
        renderProfile(result.data);
        const { text, chars, elapsedMs, truncated } = result;
        card.ready({ text, chars, elapsedMs, truncated, model }, key);
      } catch (error) {
        card.error(error.message);
      }
    }));
  } finally {
    workBusy = false;
    workControls();
  }
}

function apiForm() {
  return { apiEndpoint: $('apiEndpoint').value.trim(), apiKey: $('apiKey').value.trim(), model: defaultModel };
}

async function withApiPermission(callback) {
  if (apiBusy) return;
  apiBusy = true;
  const buttons = ['btnPull', 'testApiBtn', 'saveApiBtn'];
  buttons.forEach(id => { $(id).disabled = true; });
  try {
    const endpoint = completeApiEndpoint();
    const payload = apiForm();
    const granted = await chrome.permissions.request({ origins: [endpoint.origin] });
    if (!granted) throw new Error('请授权接口域名后重试。');
    await callback(payload, endpoint);
  } catch (error) {
    status('apiStatus', error.message, 'error');
  } finally {
    apiBusy = false;
    buttons.forEach(id => { $(id).disabled = false; });
  }
}

async function apiMessage(action, payload) {
  const result = await chrome.runtime.sendMessage({ action, payload });
  if (!result?.ok) throw new Error(result?.error || '插件后台没有响应。');
  return result;
}

$('apiEndpoint').addEventListener('input', renderModelList);
$('apiEndpoint').addEventListener('change', () => {
  if (!$('apiEndpoint').value.trim()) return;
  try { completeApiEndpoint(); } catch (error) { status('apiStatus', error.message, 'error'); }
});
$('apiKey').addEventListener('input', renderModelList);
$('modelSearch').addEventListener('input', renderModelList);
$('defaultModel').addEventListener('change', () => {
  defaultModel = $('defaultModel').value;
  void syncPoolStorage(`默认主模型已切换为 ${defaultModel}。`).catch(error => status('apiStatus', error.message, 'error'));
});
$('toggleApiKey').addEventListener('click', event => {
  const show = $('apiKey').type === 'password';
  $('apiKey').type = show ? 'text' : 'password';
  event.target.textContent = show ? '隐藏' : '显示';
  event.target.setAttribute('aria-pressed', String(show));
});

$('btnPull').addEventListener('click', () => withApiPermission(async (payload, endpoint) => {
  status('apiStatus', '正在拉取模型…');
  const result = await apiMessage('listModels', payload);
  if (currentCatalogEndpoint() !== endpoint.list || $('apiKey').value.trim() !== payload.apiKey) {
    status('apiStatus', 'API 地址或 Key 已修改，请重新拉取。');
    return;
  }
  catalog = result.models;
  catalogEndpoint = endpoint.list;
  catalogKey = payload.apiKey;
  $('modelSearch').value = '';
  renderModelList();
  const filtered = result.filteredCount > 0 ? `（已过滤 ${result.filteredCount} 个非文本模型）` : '';
  status('apiStatus', catalog.length ? `已拉取 ${catalog.length} 个对话模型${filtered}。勾选即可加入模型池。` : '接口返回空列表，可手动添加模型。', catalog.length ? 'success' : '');
}));

$('testApiBtn').addEventListener('click', () => withApiPermission(async payload => {
  if (!payload.model) throw new Error('请先勾选或手动添加主模型。');
  status('apiStatus', '正在测试主模型…');
  const result = await apiMessage('testApi', payload);
  status('apiStatus', `${result.model} 连接成功，耗时 ${(result.elapsedMs / 1000).toFixed(1)} 秒。`, 'success');
}));

$('saveApiBtn').addEventListener('click', () => withApiPermission(async ({ apiEndpoint, apiKey }, endpoint) => {
  if (!defaultModel) throw new Error('请先勾选或手动添加主模型。');
  const data = {
    apiEndpoint, apiKey, apiModel: defaultModel, modelPool: LC.models([defaultModel, ...pool]),
    endpointHistory: LC.recentEndpoints([apiEndpoint, saved.apiEndpoint, ...LC.models(saved.endpointHistory)]),
    modelCatalog: catalogEndpoint === endpoint.list && catalogKey === apiKey ? catalog : [],
    catalogEndpoint: endpoint.list
  };
  await chrome.storage.local.set(data);
  saved = LC.settings({ ...saved, ...data });
  pool = [...saved.modelPool];
  defaultModel = saved.apiModel;
  renderEndpointHistory();
  renderDefaultModel();
  renderPoolChips();
  renderModelList();
  renderWorkModels(true);
  status('apiStatus', '接口与模型配置已保存。', 'success');
}));

$('manualModelForm').addEventListener('submit', event => {
  event.preventDefault();
  const model = $('manualModel').value.trim();
  if (!model) return;
  pool = LC.models([...pool, model]);
  defaultModel ||= model;
  $('manualModel').value = '';
  $('modelSearch').value = '';
  renderDefaultModel();
  renderPoolChips();
  renderModelList();
  void syncPoolStorage(`已添加模型 ${model}。`).catch(error => status('apiStatus', error.message, 'error'));
});

$('clearErrorsBtn').addEventListener('click', async () => {
  await chrome.storage.local.remove('recentErrors');
  renderRecentErrors([]);
});

document.querySelectorAll('[data-preset]').forEach(button => {
  button.addEventListener('click', () => {
    $('identity').value = presets[button.dataset.preset];
    status('promptStatus', '已载入预设，保存后生效。');
  });
});

$('resetPromptBtn').addEventListener('click', () => {
  $('identity').value = LC.defaults.identity;
  $('maxChars').value = LC.defaults.maxChars;
  status('promptStatus', '已载入默认提示词，保存后生效。');
});

$('savePromptBtn').addEventListener('click', async () => {
  const identity = $('identity').value.trim() || LC.defaults.identity;
  const maxChars = LC.limit($('maxChars').value);
  try {
    await chrome.storage.local.set({ identity, maxChars });
    $('identity').value = identity;
    $('maxChars').value = maxChars;
    status('promptStatus', '提示词已保存。', 'success');
  } catch (error) {
    status('promptStatus', error.message, 'error');
  }
});

$('btnScrape').addEventListener('click', readProfile);
$('workModel').addEventListener('change', async () => {
  const selected = $('workModel').value;
  if (!selected || selected === saved.apiModel) return;
  const orderedPool = LC.models([selected, ...saved.modelPool]);
  try {
    await chrome.storage.local.set({ apiModel: selected, modelPool: orderedPool });
    saved = LC.settings({ ...saved, apiModel: selected, modelPool: orderedPool });
    defaultModel = selected;
    pool = [...saved.modelPool];
    renderDefaultModel();
    renderPoolChips();
    renderModelList();
    status('workStatus', `已切换为 ${selected}。`, 'success');
  } catch (error) {
    status('workStatus', error.message, 'error');
  }
});
$('btnGenerate').addEventListener('click', () => runModels([$('workModel').value], true));
$('btnCompare').addEventListener('click', () => {
  $('compareOptions').hidden = !$('compareOptions').hidden;
  $('btnCompare').setAttribute('aria-expanded', String(!$('compareOptions').hidden));
});
$('btnCompareRun').addEventListener('click', () => runModels([...compareSelection], false));

$('reloadExtBtn').addEventListener('click', async event => {
  event.currentTarget.disabled = true;
  event.currentTarget.textContent = '重载中…';
  await chrome.runtime.sendMessage({ action: 'reloadExtension' }).catch(() => {});
});

async function init() {
  const stored = await chrome.storage.local.get([...Object.keys(LC.defaults), 'recentErrors']);
  saved = LC.settings(stored);
  pool = [...saved.modelPool];
  defaultModel = saved.apiModel;
  catalog = LC.models(saved.modelCatalog);
  catalogEndpoint = saved.catalogEndpoint;
  catalogKey = saved.apiKey;
  const recent = renderEndpointHistory();
  $('apiEndpoint').value = saved.apiEndpoint || recent[0] || '';
  $('apiKey').value = saved.apiKey;
  $('identity').value = saved.identity;
  $('maxChars').value = saved.maxChars;
  renderDefaultModel();
  renderPoolChips();
  renderModelList();
  renderWorkModels(true);
  renderRecentErrors(stored.recentErrors);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && 'recentErrors' in changes) renderRecentErrors(changes.recentErrors.newValue);
  });

  [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const key = LC.profileKey(activeTab?.url);
  $('pageHint').hidden = !!key;
  $('pageHint').textContent = '打开 LinkedIn 候选人个人主页即可生成 Note。';
  $('workActions').hidden = !key;
  if (key) await readProfile();
}

init().catch(error => status('workStatus', error.message, 'error'));
