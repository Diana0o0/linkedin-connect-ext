const compatibility = new Map();
const reasoningModel = /(?:^|[/:_.-])(?:o[134](?:[_.-]|$)|gpt-[56](?:[._-]|$)|claude-(?:(?:sonnet|opus|haiku)[-_.]?)?(?:3[._-]7|[4-9])(?:[._-]|$)|(?:deepseek-)?r1(?:[_.-]|$)|deepseek-reasoner|qwq(?:[_.-]|$)|qwen3(?:[_.-]|$)|glm-z1(?:[_.-]|$)|gemini-(?:2\.5|3|4|5|pro-orchestrator)(?:[_.-]|$)|grok-3-mini(?:[_.-]|$)|grok-4(?:[_.-]|$)|.*(?:reasoning|thinking)|.*-(?:low|medium|high|xhigh)$)/i;
const nonReasoningModel = /non[-_]?reasoning|no[-_]?think|flash-lite/i;
const nonChatModel = /(?:^|[/:_.-])(?:image|imagine|video|tts|whisper|embeddings?|moderation|rerank|dall-e|sora|veo|imagen|transcribe|speech|nano-banana)(?:[_.-]|$)/i;
const defaultOutputBudget = 4096;
const expandedOutputBudget = 8192;

function replyText(data) {
  const choice = data?.choices?.[0];
  const message = choice?.message;
  if (typeof message?.content === 'string') return message.content.trim();
  if (Array.isArray(message?.content)) {
    const text = message.content
      .filter(part => typeof part === 'string' || ['text', 'output_text'].includes(part?.type))
      .map(part => typeof part === 'string' ? part : (typeof part.text === 'string' ? part.text : part.text?.value || ''))
      .join('').trim();
    if (text) return text;
  }
  if (typeof choice?.text === 'string') return choice.text.trim();
  if (typeof data?.output_text === 'string') return data.output_text.trim();
  return '';
}

function errorMessage(data, response) {
  const validation = Array.isArray(data?.detail) ? data.detail.map(item =>
    [item?.loc?.join?.('.'), item?.msg].filter(Boolean).join(' ')).join(', ') : data?.detail;
  const raw = typeof data?.error === 'string' ? data.error : data?.error?.message;
  return String(raw || data?.message || validation || response.statusText || '接口返回错误').slice(0, 350);
}

function formatApiError(status, detail) {
  let hint = '';
  if (status === 402 || /balance exhausted|insufficient[_ ]?(?:quota|balance|credit)/i.test(detail)) {
    hint = '上游配额或余额不足';
  } else if (status === 401 || status === 403) {
    hint = '鉴权失败，请检查 API Key 或模型权限';
  } else if (status === 429) {
    hint = '请求频率超限，请稍后重试';
  } else if (status === 502 || status === 503 || status === 529 || /overloaded/i.test(detail)) {
    hint = '上游服务暂时过载或不可用';
  } else if (/model_not_found|not supported|not_in_accessible_catalog/i.test(detail)) {
    hint = '当前渠道不支持该模型';
  }
  return hint ? `${hint} (${status})：${detail}` : `API 错误 (${status})：${detail}`;
}

function isReasoningModel(model) {
  return reasoningModel.test(model) && !nonReasoningModel.test(model);
}

async function requestJson(url, options) {
  const response = await fetch(url, { ...options, credentials: 'omit', redirect: 'error' });
  const data = await response.json().catch(error => {
    if (options.signal.aborted) throw error;
    return null;
  });
  return { response, data };
}

async function complete(endpoint, options, model, messages) {
  if (!model) throw new Error('请先选择 API 测试模型。');
  const key = JSON.stringify([endpoint, model]);
  const reasoning = isReasoningModel(model);
  const known = compatibility.get(key);
  const state = {
    effort: reasoning,
    budget: /(?:^|\/)(?:o[134]|gpt-[56])(?:[._-]|$)/i.test(model) ? 'max_completion_tokens' : 'max_tokens',
    tokens: defaultOutputBudget,
    ...known
  };
  const tried = new Set();
  let effortRejected = false;
  let retriedLength = false;

  for (;;) {
    const body = { model, messages, [state.budget]: state.tokens };
    if (state.effort) body.reasoning_effort = 'low';
    tried.add(state.budget);
    const { response, data } = await requestJson(endpoint, {
      ...options, method: 'POST', body: JSON.stringify(body)
    });
    if (response.ok && !data?.error) {
      const text = replyText(data);
      if (!text) {
        const reason = data?.choices?.[0]?.finish_reason;
        if (reason === 'length' && !retriedLength) {
          retriedLength = true;
          state.tokens = Math.max(state.tokens, expandedOutputBudget);
          if (!state.effort && !effortRejected && !nonReasoningModel.test(model)) state.effort = true;
          continue;
        }
        throw new Error(reason === 'length'
          ? '模型思考用完输出额度，未返回 Note。请切换更轻量的模型或重试。'
          : '接口未返回可用的正文，请检查模型与接口配置。');
      }
      compatibility.set(key, state);
      return text;
    }

    const detail = errorMessage(data, response);
    if (response.status === 400 || response.status === 422) {
      const parameter = data?.error?.param || data?.error?.parameter || '';
      const unsupported = /unsupported|not supported|does not support|not allowed|unrecognized|unknown|unexpected|extra|invalid|not permitted|use .+ instead/i;
      if (state.effort && (parameter === 'reasoning_effort' ||
          /reasoning_effort/i.test(detail) || (/reasoning/i.test(detail) && unsupported.test(detail)))) {
        state.effort = false;
        effortRejected = true;
        continue;
      }
      const alternate = state.budget === 'max_tokens' ? 'max_completion_tokens' : 'max_tokens';
      if (!tried.has(alternate) && ((parameter === state.budget || detail.includes(state.budget)) &&
          unsupported.test(detail) || detail.includes(state.budget) && detail.includes(alternate))) {
        state.budget = alternate;
        continue;
      }
      if (state.tokens > 1024 && (parameter === state.budget || /max_(?:completion_)?tokens/i.test(detail)) &&
          /exceed|maximum|too large|must be <=|at most|less than/i.test(detail)) {
        state.tokens = 1024;
        continue;
      }
    }
    throw new Error(formatApiError(response.status, detail));
  }
}

async function execute(operation, { endpoint, apiKey, model, messages }) {
  const limit = { listModels: 18000, testApi: 30000, generate: 90000 }[operation];
  const start = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), limit);
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey?.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;
  const options = { headers, signal: controller.signal };

  try {
    if (operation === 'listModels') {
      const { response, data } = await requestJson(endpoint.list, options);
      if (!response.ok || data?.error) {
        throw new Error(`模型列表请求失败 (${response.status})：${errorMessage(data, response)}`);
      }
      if (!Array.isArray(data?.data)) throw new Error('接口未返回 OpenAI 兼容的模型列表，可手动添加模型 ID。');
      const all = [...new Set(data.data.map(item => item?.id).filter(id => typeof id === 'string' && id.trim())
        .map(id => id.trim()))].sort((a, b) => a.localeCompare(b));
      const chatModels = all.filter(id => !nonChatModel.test(id));
      const models = chatModels.length ? chatModels : all;
      return { models, filteredCount: all.length - models.length };
    }
    const prompt = operation === 'testApi' ? [{ role: 'user', content: 'Reply with OK.' }] : messages;
    const text = await complete(endpoint.chat, options, model, prompt);
    return { text, model, elapsedMs: Math.round(performance.now() - start) };
  } catch (error) {
    if (controller.signal.aborted) throw new Error(`API 请求超时（${limit / 1000} 秒）。`);
    if (error instanceof TypeError) throw new Error('无法连接 API，请检查地址、代理和接口是否发生重定向。');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

self.onmessage = ({ data: { id, operation, payload } }) => {
  execute(operation, payload).then(
    result => self.postMessage({ id, result: { ok: true, ...result } }),
    error => self.postMessage({ id, result: { ok: false, error: error.message } })
  );
};
