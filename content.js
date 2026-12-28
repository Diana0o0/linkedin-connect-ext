(() => {
  'use strict';

  if (window.__laiConnectLoaded) return;
  window.__laiConnectLoaded = true;

  const norm = s => (s || '').replace(/\s+/g, ' ').trim();
  const txt = el => (el ? norm(el.innerText != null ? el.innerText : el.textContent) : '');
  const q = (root, sel) => { try { return root ? root.querySelector(sel) : null; } catch { return null; } };
  const qa = (root, sel) => { try { return root ? Array.from(root.querySelectorAll(sel)) : []; } catch { return []; } };
  const directP = el => (el ? Array.from(el.children).filter(c => c.tagName === 'P') : []);

  // 关系度 / 人脉数 / 分隔符等噪音行
  const JUNK = /^(·\s*)?(1st|2nd|3rd|\d+(st|nd|rd|th))$|^·$|^contact info$|^[\d,]+\+?\s*(connections?|followers?)$|^(connections?|followers?)$|^[\d,]+\+?$/i;

  // ==========================================
  // 3. 画像提取 —— 只要 About + 当前情况 + 轻量 activity 信号
  //    锚点一律用语义属性（componentkey / data-testid / href），
  //    不碰 LinkedIn 每次发版都会重排的哈希类名。
  // ==========================================
  function findTopcard() {
    return document.querySelector('[componentkey$="Topcard"]')
        || document.querySelector('[id$="Topcard"]')
        || document.querySelector('[componentkey*="Topcard"], [id*="Topcard"]')
        || document.querySelector('.pv-top-card')
        || document.querySelector('main:has(.pv-text-details__left-panel)')   // 旧版兜底
        || document.querySelector('.scaffold-layout__main')
        || document.querySelector('main');
  }

  // 从姓名节点向上找"左栏"：它同时挂着 headline / company / 地区行
  function findLeftColumn(nameEl, contactLink) {
    if (contactLink) {
      const locRow = contactLink.closest('div');
      if (locRow && locRow.parentElement) return locRow.parentElement;
    }
    let n = nameEl;
    for (let i = 0; i < 8 && n; i++) {
      n = n.parentElement;
      if (!n) break;
      // 关系度行只有 1 个 <p>（"· 3rd"）；真正的左栏有 headline + company
      if (directP(n).length >= 2) return n;
    }
    return null;
  }

  function readAbout() {
    const primary = q(document, 'main, [role="main"]') || document;
    const headingSelector = 'h2, h3, [role="heading"]';
    const aboutHeading = /^(?:about|acerca de|sobre|à propos|简介|關於|关于|tentang)$/i;
    const bodySelector = '[data-testid="expandable-text-box"], .inline-show-more-text';
    let card = q(primary, '[componentkey$="About" i], [id$="About" i]:not(#about)') ||
      q(primary, '#about')?.closest('section');
    if (!card) {
      const heading = qa(primary, headingSelector).find(node => aboutHeading.test(txt(node)));
      for (let parent = heading?.parentElement, depth = 0; parent && parent !== primary && depth < 4;
        parent = parent.parentElement, depth++) {
        if (qa(parent, headingSelector).length > 1) break;
        if (q(parent, `${bodySelector}, p`)) {
          card = parent;
          break;
        }
      }
    }
    if (!card) return '';
    const body = q(card, bodySelector) || q(card, 'p');
    if (!body) return '';
    const copy = body.cloneNode(true);
    qa(copy, 'button, [role="button"], .visually-hidden, .sr-only').forEach(node => node.remove());
    qa(copy, 'br').forEach(node => node.replaceWith(' '));
    const about = norm(copy.textContent);
    return aboutHeading.test(about) ? '' : about;
  }

  function scrapeProfile() {
    const p = {
      fullName: '', firstName: '', headline: '', company: '', location: '',
      about: '',
      currentRole: { title: '', company: '', dates: '', description: '' },
      activity: { hasPosts: false, snippet: '' },
      profileUrl: location.origin + LC.profileKey(location.href),
      region: '', city: '', country: ''
    };

    const topcard = findTopcard();
    if (!topcard) return p;

    // --- 姓名：topcard 内第一个标题元素 ---
    const nameEl = q(topcard, 'h1') || q(topcard, 'h2') || q(document, 'main h1');
    if (nameEl) {
      const raw = txt(nameEl);
      if (raw && !/^linkedin$/i.test(raw)) p.fullName = raw;
    }
    p.firstName = LC.detectName(p.fullName).firstName;

    // --- 地区：靠 "Contact info" 链接定位那一行，最稳 ---
    const contactLink = q(topcard, 'a[href*="/overlay/contact-info"]');
    if (contactLink) {
      for (const el of directP(contactLink.closest('div'))) {
        const t = txt(el);
        if (t && !JUNK.test(t)) { p.location = t; break; }
      }
    }

    // --- headline / company：左栏的直接子 <p>，按顺序 ---
    const leftCol = findLeftColumn(nameEl, contactLink);
    const lines = directP(leftCol).map(txt).filter(t => t && !JUNK.test(t));
    p.headline = txt(q(topcard, '.pv-text-details__left-panel .text-body-medium')) || lines[0] || '';
    p.company = txt(q(topcard, 'button[aria-label^="Current company"] .inline-show-more-text')) || lines[1] || '';
    if (p.company === p.location) p.company = '';
    p.location ||= txt(q(topcard, '.pv-text-details__left-panel .text-body-small.inline.t-black--light'));

    if (!p.location && leftCol) {
      for (const t of qa(leftCol, 'p').map(txt)) {
        if (t && t !== p.headline && t !== p.company && !JUNK.test(t) && /,/.test(t) && t.length < 90) {
          p.location = t; break;
        }
      }
    }

    if (!p.company) {
      const logo = q(topcard, '[aria-label^="Current company"] svg[aria-label$=" logo"], [aria-label^="Current company"] img[alt$=" logo"]');
      const label = logo ? (logo.getAttribute('aria-label') || logo.getAttribute('alt') || '') : '';
      p.company = norm(label.replace(/\s*logo$/i, ''));
    }

    Object.assign(p, parseLocation(p.location, topcard));

    p.about = readAbout();

    const expCard = document.querySelector('[componentkey$="ExperienceTopLevelSection"], [id$="ExperienceTopLevelSection"]')
      || document.getElementById('experience')?.closest('section');
    const modern = qa(expCard, '[componentkey^="entity-collection-item"]');
    const entries = modern.length ? modern : qa(expCard, 'li.artdeco-list__item');
    for (const entry of entries) {
      const desc = txt(q(entry, '[data-testid="expandable-text-box"], .inline-show-more-text'));
      const lines = qa(entry, modern.length ? 'p' : 'span[aria-hidden="true"]').map(txt).filter(t => t && t !== desc);
      const dateIndex = lines.findIndex(line => /(?:^|\s)[–—-]\s*(?:present|current|至今|现在|presente|actualidad|moment|aujourd’hui)(?:\s|$)/i.test(line));
      if (dateIndex !== 2) continue;
      const company = lines[1].split(/\s+[·•]\s+/)[0];
      p.currentRole = { title: lines[0], company, dates: lines[dateIndex], description: desc };
      p.company = company || p.company;
      break;
    }

    // --- Activity：只记"有没有 / 大概在聊什么"，不做深挖 ---
    //     必须限定在 Activity 卡片内。旧版全局扫 expandable-text-box，
    //     会把"工作经历描述"当成"近期动态"喂给模型。
    const actCard = document.querySelector('[componentkey$="Activity"], [id$="Activity"]');
    if (actCard && !/has no recent posts|no recent activity/i.test(txt(actCard))) {
      const post = qa(actCard, '[data-testid="expandable-text-box"]').map(txt).find(t => t.length > 40);
      if (post) { p.activity.hasPosts = true; p.activity.snippet = post.slice(0, 240); }
    }

    return p;
  }

  // ==========================================
  // 4. 信号性质（确定性部分，不花模型 token）
  //    只做客观标注：有什么、没什么、多深。
  //    据此写建联信的活儿交给大模型。
  // ==========================================
  function characterize(p) {
    const sig = {
      hasAbout: !!p.about,
      hasActivity: !!p.activity.snippet,
      hasRoleDetail: !!p.currentRole.description,
      tenureYears: null,
      depth: 'thin'
    };

    const y = (p.currentRole.dates || '').match(/(19|20)\d{2}/);
    if (y && /present|current|至今|现在/i.test(p.currentRole.dates)) {
      const years = new Date().getFullYear() - parseInt(y[0], 10);
      if (years >= 0 && years < 60) sig.tenureYears = years;
    }

    const score = (sig.hasAbout ? 2 : 0) + (sig.hasActivity ? 2 : 0)
                + (sig.hasRoleDetail ? 1 : 0) + (sig.tenureYears >= 3 ? 1 : 0);
    sig.depth = score >= 4 ? 'rich' : score >= 2 ? 'medium' : 'thin';
    return sig;
  }

  const countryNames = new Set();
  function isCountry(value) {
    if (!countryNames.size) {
      for (const locale of ['en', 'es', 'pt', 'zh', document.documentElement.lang].filter(Boolean)) {
        let names;
        try { names = new Intl.DisplayNames(locale, { type: 'region', fallback: 'none' }); } catch { continue; }
        for (let a = 65; a <= 90; a++) {
          for (let b = 65; b <= 90; b++) {
            const name = names.of(String.fromCharCode(a, b));
            if (name && !/^unknown region$/i.test(name)) countryNames.add(name.toLocaleLowerCase());
          }
        }
      }
      for (const alias of ['USA', 'US', 'UK', 'UAE', 'México', 'Vietnam', 'South Korea', 'Taiwan']) {
        countryNames.add(alias.toLowerCase());
      }
    }
    return countryNames.has(value.toLocaleLowerCase());
  }

  function parseLocation(location, topcard) {
    const parts = location.split(/[,，]/).map(part => part.trim()).filter(Boolean);
    const explicitCountry = txt(q(topcard, '[itemprop="addressCountry"]'));
    const last = parts.at(-1);
    const country = explicitCountry || (last && isCountry(last) ? last : '');
    if (last && (last === country || isCountry(last))) parts.pop();
    const area = /\b(?:greater|metropolitan|metro|area|province|state|region|district|territory|county)\b|省|自治区|都市圈/i;
    const locality = /\bcity\b|^ciudad de |^cidade de |^kota |市$/i;
    const city = txt(q(topcard, '[itemprop="addressLocality"]')) ||
      (parts[0] && !area.test(parts[0]) && (parts.length > 1 || locality.test(parts[0])) ? parts[0] : '');
    const region = txt(q(topcard, '[itemprop="addressRegion"]')) ||
      (parts.length > 1 ? parts.slice(1).join(', ') : area.test(parts[0] || '') || !city ? parts[0] || '' : '');
    return { region, city, country };
  }

  const inviteBoxSelector = [
    'textarea#custom-message', 'textarea[id*="custom-message"]', 'textarea#connect-cta-form__invitation',
    'textarea[aria-describedby*="invitation"]', '.send-invite textarea'
  ].join(', ');
  const dialogSelector = 'dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"], .artdeco-modal';
  const inviteText = /(?:add|include|personalize).{0,32}(?:note|invitation)|(?:send|your|personaliz\w*) (?:a |an )?(?:connection |connect )?invitation|invite .+ to connect|invita(?:r|ción)|adicionar (?:uma )?nota|邀请|邀請|添加备注|附加邀請訊息/i;
  const shadowHosts = /^(article|aside|blockquote|body|div|footer|h[1-6]|header|main|nav|p|section|span)$/;
  const shadowRoots = new Set();
  const observed = new WeakSet();
  const filled = new WeakMap();
  let overlayFrame;
  let badge;
  let badgeLabel;
  let badgeOverlay;
  let copyFeedback;
  let settings = { configured: false, model: '', maxChars: LC.defaults.maxChars };
  let configRequest = 0;
  let settingsReady = false;
  let contextLost = false;
  let stoppedProfile;
  const state = { key: '', profile: null, note: null, phase: 'idle', version: 0, pending: new Map() };

  const currentKey = () => LC.profileKey(location.href);
  const refreshMessage = '插件已重载，请刷新 LinkedIn 页面。';

  function showRefresh() {
    if (contextLost) return;
    contextLost = true;
    state.pending.clear();
    state.version++;
    state.note = null;
    observer.disconnect();
    clearInterval(poll);
    if (currentKey()) renderBadge('error', '刷新页面', refreshMessage);
  }

  async function send(action, fields) {
    const requestId = action === 'generateNote' ? crypto.randomUUID() : undefined;
    const key = currentKey();
    for (let attempt = 0; ; attempt++) {
      let result;
      try {
        if (!chrome.runtime?.id) throw new Error('Extension context invalidated.');
        result = await chrome.runtime.sendMessage({ action, requestId, ...fields });
      } catch (error) {
        if (!chrome.runtime?.id || /context invalidated/i.test(error.message)) {
          showRefresh();
          throw new Error(refreshMessage);
        }
        if (!/receiving end|message (?:port|channel) closed|could not establish connection/i.test(error.message)) {
          throw error;
        }
      }

      if (result?.ok) return result;
      if (result && !result.retryable) throw new Error(result.error || '插件后台返回了无效结果。');
      if (attempt || key !== currentKey()) {
        throw new Error(result?.error || '插件后台通信中断，请重载插件并刷新当前页面。');
      }
      await new Promise(resolve => setTimeout(resolve, 300));
      if (key !== currentKey()) throw new Error('候选人页面已切换，请重新生成。');
    }
  }

  function visible(element) {
    return element.isConnected && element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden' && !element.closest('[inert], [aria-hidden="true"]');
  }

  function overlayToggled(event) {
    if (event.target !== badge && event.target.matches?.('dialog, [popover]')) queueOverlay();
  }

  function watch(root) {
    if (observed.has(root)) return;
    observed.add(root);
    root.addEventListener('toggle', overlayToggled, true);
    observer.observe(root, {
      subtree: true, childList: true, attributes: true,
      attributeFilter: ['open', 'aria-hidden', 'aria-modal', 'hidden', 'inert']
    });
  }

  function discoverShadows(root) {
    const hosts = root instanceof Element ? [root, ...root.querySelectorAll('*')] : root.querySelectorAll('*');
    for (const host of hosts) {
      if (host === badge || (!shadowHosts.test(host.localName) && !host.localName.includes('-'))) continue;
      const shadow = host.shadowRoot || (!contextLost && chrome.dom?.openOrClosedShadowRoot?.(host));
      if (shadow && !shadowRoots.has(shadow)) {
        shadowRoots.add(shadow);
        watch(shadow);
        discoverShadows(shadow);
      }
    }
  }

  function composedParent(element) {
    return element.parentElement || element.getRootNode().host || null;
  }

  function contains(container, element) {
    for (let node = element; node; node = composedParent(node)) {
      if (node === container) return true;
    }
    return false;
  }

  function dialogName(dialog) {
    const label = dialog.getAttribute('aria-label') || '';
    const root = dialog.getRootNode();
    const linked = (dialog.getAttribute('aria-labelledby') || '').split(/\s+/)
      .map(id => id && txt(root.getElementById(id))).filter(Boolean).join(' ');
    return norm([label, linked, txt(q(dialog, 'h1,h2,h3,[role="heading"]'))].filter(Boolean).join(' '));
  }

  function recipientMatches(dialog, name) {
    if (!dialog) return true;
    const links = qa(dialog, 'a[href*="/in/"]').map(link => LC.profileKey(link.href)).filter(Boolean);
    if (links.length && !links.includes(state.key)) return false;
    const title = dialogName(dialog);
    const named = title.match(/(?:^|\s)invite (.+?) to connect|(?:^|\s)send (.+?) an invitation/i);
    return !named || norm(named[1] || named[2]).toLowerCase() === norm(name).toLowerCase();
  }

  function overlays() {
    const roots = [document, ...shadowRoots];
    const dialogs = roots.flatMap(root => qa(root, dialogSelector)).filter(visible);
    const popovers = roots.flatMap(root => qa(root, ':popover-open')).filter(el => el !== badge && visible(el));
    const active = document.activeElement;
    const native = dialogs.filter(dialog => dialog.matches(':modal'));
    const modal = native.findLast(dialog => contains(dialog, active) || contains(active, dialog)) ||
      native.at(-1);
    const invitations = dialogs.filter(dialog => inviteText.test(dialogName(dialog) + ' ' + txt(dialog).slice(0, 360)));
    const boxes = roots.flatMap(root => qa(root, 'textarea')).filter(box => {
      if (!visible(box) || box.disabled || box.readOnly) return false;
      if (modal && !contains(modal, box)) return false;
      const dialog = dialogs.findLast(item => contains(item, box));
      return recipientMatches(dialog, state.profile?.fullName) &&
        (box.matches(inviteBoxSelector) ||
          (dialog && (invitations.includes(dialog) || inviteText.test(box.placeholder + ' ' + box.getAttribute('aria-label')))));
    });
    const box = boxes.at(-1);
    const wrapper = modal || dialogs.findLast(dialog => box && contains(dialog, box)) || invitations.at(-1) ||
      popovers.findLast(popover => box && contains(popover, box));
    return { box, wrapper, top: popovers.at(-1) || modal || wrapper };
  }

  function tryAutoFill(note, { replace = false, box = overlays().box } = {}) {
    if (!note || !box || currentKey() !== state.key) return false;
    const original = filled.get(box);
    if (original && original.key !== state.key) return false;
    if (replace ? box.value.trim() && (!original || box.value !== original.value)
      : original || box.value.trim()) return false;
    const value = LC.fitNote(note, box.maxLength > 0 ? box.maxLength : settings.maxChars);
    if (value === box.value) return true;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, value);
    filled.set(box, { value, key: state.key });
    box.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    box.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    return true;
  }

  function updateOverlay() {
    if (!badge || !currentKey() || badge.hidden) return;
    for (const root of shadowRoots) {
      if (!root.host.isConnected) shadowRoots.delete(root);
    }
    const { box, wrapper, top } = overlays();
    const parent = wrapper || document.body || document.documentElement;
    if (badge.parentNode !== parent || badgeOverlay !== top) {
      badge.hidePopover();
      parent.append(badge);
      badgeOverlay = top;
    }
    if (!badge.matches(':popover-open')) badge.showPopover();
    if (!contextLost && state.note) tryAutoFill(state.note.text, { box });
  }

  function queueOverlay() {
    if (overlayFrame) return;
    overlayFrame = requestAnimationFrame(() => {
      overlayFrame = 0;
      updateOverlay();
    });
  }

  const observer = new MutationObserver(records => {
    if (!currentKey() || contextLost) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof Element && node !== badge) discoverShadows(node);
      }
    }
    queueOverlay();
  });

  function renderBadge(kind, label, tooltip = '') {
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'lai-topright-badge';
      badge.popover = 'manual';
      const root = badge.attachShadow({ mode: 'open' });
      const styles = new CSSStyleSheet();
      styles.replaceSync(`
        :host { position:fixed !important; inset:12px 16px auto auto !important; margin:0 !important;
          padding:0 !important; border:0 !important; background:none !important; overflow:visible !important;
          z-index:2147483647 !important; }
        :host::backdrop { background:transparent !important; pointer-events:none !important; }
        button { appearance:none; border:0; border-radius:999px; padding:6px 10px; min-height:28px;
          background:#1d4ed8; color:white; font:600 12px/1.2 system-ui,sans-serif; cursor:pointer;
          box-shadow:0 2px 12px #0004; white-space:nowrap; }
        button[data-kind="ready"] { background:#047857; }
        button[data-kind="error"] { background:#92400e; }
        button[data-kind="loading"] { cursor:progress; }
        button:focus-visible { outline:2px solid #60a5fa; outline-offset:2px; }
      `);
      root.adoptedStyleSheets = [styles];
      badgeLabel = document.createElement('button');
      badgeLabel.type = 'button';
      badgeLabel.addEventListener('click', event => {
        event.stopPropagation();
        if (contextLost) location.reload();
        else if (state.note && currentKey() === state.key) void copyNote();
        else if (state.phase !== 'generating') {
          if (!settingsReady) void readSettings({ automatic: true });
          else if (settings.configured) void generate({ apply: true }).catch(() => {});
          else renderBadge('idle', '配置模型', '请打开插件的「模型与 API」配置模型。');
        }
      });
      root.append(badgeLabel);
    }
    clearTimeout(copyFeedback);
    badge.hidden = false;
    badgeLabel.textContent = label;
    badgeLabel.dataset.kind = kind;
    badgeLabel.title = tooltip;
    updateOverlay();
  }

  function readyBadge() {
    const out = state.note;
    renderBadge('ready', '复制 Note', out.text + '\n\n' + out.chars + ' 字符' + (out.truncated ? '，已缩短' : ''));
  }

  async function copyNote() {
    const { key, note } = state;
    const box = overlays().box;
    const value = box?.maxLength > 0 ? LC.fitNote(note.text, box.maxLength) : note.text;
    tryAutoFill(note.text, { replace: true, box });
    let label;
    try {
      await navigator.clipboard.writeText(value);
      label = '已复制';
    } catch {
      label = '复制失败';
    }
    if (currentKey() !== key || state.note !== note || contextLost) return;
    badgeLabel.textContent = label;
    copyFeedback = setTimeout(readyBadge, 1300);
  }

  function profileData() {
    const profile = scrapeProfile();
    if (!profile.fullName || (stoppedProfile?.name === profile.fullName &&
        stoppedProfile.card === findTopcard())) return null;
    stoppedProfile = null;
    state.profile = profile;
    state.card = findTopcard();
    return profile;
  }

  async function generate({ model = settings.model, apply = false } = {}) {
    syncPage();
    const profile = profileData();
    if (!profile) {
      if (apply) renderBadge('error', '未读到姓名', '请等待主页加载后重试。');
      throw new Error('未读取到候选人姓名，请等待主页加载后重试。');
    }

    const key = state.key;
    const version = apply ? ++state.version : state.version;
    const fieldLimit = overlays().box?.maxLength;
    const matching = () => key === currentKey() && version === state.version;
    if (apply) {
      state.phase = 'generating';
      state.note = null;
      renderBadge('loading', profile.about ? '生成中…' : '读取简介…');
    }
    const requestKey = JSON.stringify([model, fieldLimit]);
    let request = state.pending.get(requestKey);
    if (!request) {
      request = (async () => {
        const deadline = state.entered + 2500;
        let candidate = profile;
        while (!candidate.about && performance.now() < deadline) {
          await new Promise(resolve => setTimeout(resolve, 150));
          if (key !== currentKey() || contextLost) throw new Error('候选人页面已切换，请重新生成。');
          candidate = profileData() || candidate;
        }
        if (key === currentKey() && state.phase === 'generating') renderBadge('loading', '生成中…');
        const result = await send('generateNote', {
          model, fieldLimit, profile: {
            fullName: candidate.fullName, company: candidate.company, title: candidate.currentRole.title,
            location: candidate.location, region: candidate.region, city: candidate.city, country: candidate.country,
            headline: candidate.headline, roleDetail: candidate.currentRole.description, about: candidate.about,
            recentActivity: candidate.activity.snippet
          }
        });
        return { result, candidate };
      })().finally(() => {
        if (state.pending.get(requestKey) === request) state.pending.delete(requestKey);
      });
      state.pending.set(requestKey, request);
    }
    try {
      const { result, candidate } = await request;
      if (key !== currentKey() || contextLost) throw new Error('候选人页面已切换，请重新生成。');
      if (apply && matching()) useNote(result);
      return { ...result, profileKey: key, data: candidate };
    } catch (error) {
      if (apply && matching() && !contextLost) {
        state.phase = 'error';
        renderBadge('error', '点击重试', error.message);
      }
      throw error;
    }
  }

  function useNote(note) {
    state.phase = 'ready';
    state.note = note;
    readyBadge();
    return tryAutoFill(note.text, { replace: true });
  }

  async function readSettings({ automatic = false } = {}) {
    const id = ++configRequest;
    try {
      const response = await send('pageSettings');
      if (id !== configRequest) return;
      settings = response;
      settingsReady = true;
      if (!currentKey()) return;
      if (automatic && state.phase === 'idle') start();
      else if (!automatic) {
        state.pending.clear();
        if (state.phase !== 'generating') {
          state.version++;
          state.note = null;
          state.phase = 'available';
          renderBadge('idle', settings.configured ? '生成 Note' : '配置模型');
        }
      }
    } catch (error) {
      if (currentKey() && !contextLost) renderBadge('error', '连接异常', error.message);
    }
  }

  function start() {
    if (!currentKey() || !settingsReady || state.phase !== 'idle') return;
    if (!settings.configured) {
      state.phase = 'available';
      renderBadge('idle', '配置模型', '请在「模型与 API」配置模型。');
      return;
    }
    if (profileData()) {
      void generate({ apply: true }).catch(() => {});
    } else if (performance.now() - state.entered > 12000) {
      state.phase = 'error';
      renderBadge('error', '未读到姓名', '请等主页加载完成后点击重试。');
    }
  }

  function syncPage() {
    const key = currentKey();
    if (key === state.key) return;
    const previous = state.profile;
    stoppedProfile = previous && { name: previous.fullName, card: state.card };
    Object.assign(state, { key, profile: null, phase: 'idle', note: null, entered: performance.now(), card: null });
    state.version++;
    state.pending.clear();
    settingsReady = false;
    if (key) {
      discoverShadows(document);
      void readSettings({ automatic: true });
    } else if (badge) {
      badge.hidePopover();
      badge.hidden = true;
    }
  }

  const poll = setInterval(() => {
    if (!chrome.runtime?.id) return showRefresh();
    syncPage();
    start();
    if (badge && currentKey()) queueOverlay();
  }, 700);

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id || contextLost) return;
    syncPage();
    if (message.action === 'settingsChanged') {
      void readSettings();
      return;
    }
    if (!state.key) return;
    if (message.action === 'getProfile') {
      const profile = profileData();
      reply({ ok: !!profile, data: profile, profileKey: state.key, note: state.note });
    } else if (message.action === 'generate') {
      if (message.profileKey !== state.key) {
        reply({ ok: false, error: '候选人页面已切换，请重新读取。' });
        return;
      }
      generate(message).then(data => reply({ ok: true, ...data }),
        error => reply({ ok: false, error: error.message }));
      return true;
    } else if (message.action === 'useNote') {
      if (message.profileKey !== state.key || !profileData()) {
        reply({ ok: false, error: '候选人页面已切换，请重新读取。' });
        return;
      }
      state.version++;
      const filled = useNote(message.note);
      reply({ ok: true, filled });
    }
  });

  function init() {
    const orphan = document.getElementById('lai-topright-badge');
    if (orphan && orphan !== badge) orphan.remove();
    watch(document);
    document.addEventListener('focusin', event => {
      if (currentKey() && !contextLost && event.target instanceof Element && event.target !== badge) {
        const host = event.target;
        if (host.shadowRoot || chrome.dom?.openOrClosedShadowRoot?.(host)) discoverShadows(host);
        queueOverlay();
      }
    }, true);
    document.addEventListener('click', () => {
      if (currentKey() && !contextLost) requestAnimationFrame(() => {
        discoverShadows(document);
        queueOverlay();
      });
    }, true);
    syncPage();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
