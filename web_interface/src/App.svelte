<script>
  import { onMount } from 'svelte';
  import { mountRecovered } from './recovered-workspace.js';

  let profileDetails = null;
  let observer;
  let enhancementFrame;
  let workspaceTarget;
  let discoveryView;
  let discoveryActive = false;
  let discoveryBreadcrumb = '';
  const discoveryHiddenState = new Map();
  const discoveryNavActiveState = new Map();
  const discoveryApi = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

  function profileFields() {
    return {
      education: document.querySelector('#taskflow-education')?.value?.trim() || '',
      occupation: document.querySelector('#taskflow-occupation')?.value?.trim() || '',
    };
  }

  function installProfileApiFields() {
    if (window.__taskflowProfileFetchInstalled) return;
    window.__taskflowProfileFetchInstalled = true;
    const originalFetch = window.fetch.bind(window);

    window.fetch = async (input, init = {}) => {
      const requestUrl = typeof input === 'string' ? input : input?.url || '';
      const method = (init.method || input?.method || 'GET').toUpperCase();
      let nextInit = init;

      try {
        const url = new URL(requestUrl, window.location.href);
        const isProfileRequest = /\/api\/v1\/profile\/?$/.test(url.pathname);
        if (isProfileRequest && method === 'PUT' && init.body) {
          const fields = profileFields();
          if (init.body instanceof FormData) {
            const body = new FormData();
            for (const [key, value] of init.body.entries()) body.append(key, value);
            for (const [key, value] of Object.entries(fields)) body.set(key, value);
            nextInit = { ...init, body };
          } else if (typeof init.body === 'string') {
            const body = JSON.parse(init.body);
            nextInit = { ...init, body: JSON.stringify({ ...body, ...fields }) };
          }
        }

        const response = await originalFetch(input, nextInit);
        if (isProfileRequest && ['GET', 'PUT'].includes(method) && response.ok) {
          const payload = await response.clone().json().catch(() => null);
          profileDetails = payload?.data || profileDetails;
          syncProfileFields();
        }
        if (requestUrl.startsWith('http://localhost:3000/api/v1/auth/login') && response.ok) {
          const payload = await response.clone().json().catch(() => null);
          if (payload?.data?.token) localStorage.setItem('folio_token', payload.data.token);
          if (payload?.data?.user) localStorage.setItem('folio_user', JSON.stringify(payload.data.user));
        }
        return response;
      } catch (error) {
        throw error;
      }
    };
  }

  function syncProfileFields() {
    const form = document.querySelector('.profile-layout form.profile-form:not(.password-form)');
    if (!form) return;

    let group = form.querySelector('.taskflow-profile-fields');
    if (!group) {
      group = document.createElement('div');
      group.className = 'taskflow-profile-fields';

      const educationLabel = document.createElement('label');
      educationLabel.htmlFor = 'taskflow-education';
      educationLabel.textContent = 'Pendidikan Terakhir';
      const educationInput = document.createElement('input');
      educationInput.id = 'taskflow-education';
      educationInput.name = 'education';
      educationInput.type = 'text';
      educationInput.maxLength = 500;
      educationInput.placeholder = 'Contoh: S1 Desain Komunikasi Visual';
      educationLabel.append(educationInput);

      const occupationLabel = document.createElement('label');
      occupationLabel.htmlFor = 'taskflow-occupation';
      occupationLabel.textContent = 'Role/Occupation';
      const occupationInput = document.createElement('input');
      occupationInput.id = 'taskflow-occupation';
      occupationInput.name = 'occupation';
      occupationInput.type = 'text';
      occupationInput.maxLength = 500;
      occupationInput.placeholder = 'Contoh: Product Designer';
      occupationLabel.append(occupationInput);

      group.append(educationLabel, occupationLabel);
      const formFoot = form.querySelector('.profile-form-foot');
      form.insertBefore(group, formFoot || null);
    }

    if (profileDetails) {
      const education = group.querySelector('#taskflow-education');
      const occupation = group.querySelector('#taskflow-occupation');
      if (education && document.activeElement !== education) education.value = profileDetails.education || '';
      if (occupation && document.activeElement !== occupation) occupation.value = profileDetails.occupation || '';
    }
  }

  function discoveryAvatarSource(url) {
    if (!url) return '';
    return url.startsWith('http') ? url : `${discoveryApi}${url}`;
  }

  function appendDiscoveryText(parent, tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text || '';
    parent.append(element);
    return element;
  }

  function renderDiscoveryResults(results, container) {
    container.replaceChildren();
    if (!results.length) {
      const empty = appendDiscoveryText(container, 'div', 'taskflow-discovery-empty', 'Belum ada portofolio yang cocok. Coba kata kunci lain.');
      return;
    }

    for (const result of results) {
      const card = document.createElement('a');
      card.className = 'taskflow-discovery-result';
      card.href = `/${encodeURIComponent(result.username)}`;
      if (result.avatarUrl) {
        const avatar = document.createElement('img');
        avatar.src = discoveryAvatarSource(result.avatarUrl);
        avatar.alt = '';
        avatar.loading = 'lazy';
        card.append(avatar);
      } else {
        appendDiscoveryText(card, 'span', 'taskflow-discovery-avatar', result.displayName?.slice(0, 1).toUpperCase() || '?');
      }

      const copy = document.createElement('div');
      copy.className = 'taskflow-discovery-result-copy';
      appendDiscoveryText(copy, 'strong', '', result.displayName || result.username);
      appendDiscoveryText(copy, 'span', '', `@${result.username || ''}`);
      const description = result.occupation || result.headline || result.bio;
      if (description) appendDiscoveryText(copy, 'p', '', description);
      const meta = document.createElement('small');
      const details = [];
      if (result.education) details.push(`Pendidikan: ${result.education}`);
      if (result.location) details.push(result.location);
      if (result.counts) {
        const countParts = [`${result.counts.projects || 0} proyek`];
        if (result.counts.certifications) countParts.push(`${result.counts.certifications} sertifikasi`);
        details.push(countParts.join(' · '));
      }
      meta.textContent = details.join(' · ');
      copy.append(meta);
      card.append(copy);
      const arrow = document.createElement('span');
      arrow.className = 'taskflow-discovery-result-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      card.append(arrow);
      container.append(card);
    }
  }

  async function searchWorkspaceDiscovery(event) {
    event.preventDefault();
    const view = discoveryView;
    const form = view?.querySelector('form');
    const input = form?.querySelector('input');
    const submit = form?.querySelector('button[type="submit"]');
    const status = view?.querySelector('.taskflow-discovery-status');
    const results = view?.querySelector('.taskflow-discovery-results');
    if (!input || !submit || !status || !results) return;

    const query = input.value.trim();
    if (query.length < 2 || query.length > 80) {
      status.textContent = 'Masukkan kata kunci sepanjang 2–80 karakter.';
      status.dataset.state = 'error';
      results.replaceChildren();
      return;
    }

    submit.disabled = true;
    status.textContent = 'Sedang mencari portofolio…';
    status.dataset.state = 'loading';
    results.replaceChildren();
    try {
      const response = await fetch(`${discoveryApi}/discovery/portfolios?q=${encodeURIComponent(query)}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || 'Pencarian belum bisa dilakukan. Coba lagi sebentar.');
      const matches = Array.isArray(payload.data) ? payload.data : [];
      renderDiscoveryResults(matches, results);
      status.textContent = `${matches.length} portofolio ditemukan`;
      status.dataset.state = matches.length ? 'success' : 'empty';
    } catch (error) {
      status.textContent = error.message || 'Pencarian belum bisa dilakukan. Coba lagi sebentar.';
      status.dataset.state = 'error';
    } finally {
      submit.disabled = false;
    }
  }

  function closeWorkspaceDiscovery() {
    if (!discoveryActive) return;
    for (const [element, previousState] of discoveryHiddenState) {
      if (element.isConnected) {
        element.hidden = previousState.hidden;
        element.style.display = previousState.display;
      }
    }
    discoveryHiddenState.clear();
    for (const [element, wasActive] of discoveryNavActiveState) {
      if (element.isConnected) element.classList.toggle('active', wasActive);
    }
    discoveryNavActiveState.clear();
    discoveryView?.remove();
    discoveryView = null;
    discoveryActive = false;
    const breadcrumb = document.querySelector('.breadcrumbs strong');
    if (breadcrumb) breadcrumb.textContent = discoveryBreadcrumb;
    const link = document.querySelector('[data-taskflow-discovery]');
    link?.classList.remove('active');
    link?.removeAttribute('aria-current');
  }

  function openWorkspaceDiscovery() {
    const pageWrap = document.querySelector('.main-area .page-wrap');
    if (!pageWrap) return;
    if (discoveryActive) {
      discoveryView?.querySelector('input')?.focus();
      return;
    }

    const footer = pageWrap.querySelector(':scope > .page-footer');
    for (const element of [...pageWrap.children]) {
      if (element === footer) continue;
      discoveryHiddenState.set(element, { hidden: element.hidden, display: element.style.display });
      element.hidden = true;
      element.style.display = 'none';
    }

    const nav = document.querySelector('.main-nav');
    discoveryNavActiveState.clear();
    for (const element of nav?.querySelectorAll('.active') || []) {
      discoveryNavActiveState.set(element, true);
      element.classList.remove('active');
    }

    discoveryBreadcrumb = document.querySelector('.breadcrumbs strong')?.textContent || 'Dashboard';
    discoveryView = document.createElement('section');
    discoveryView.className = 'taskflow-discovery-view';
    discoveryView.innerHTML = '<div class="taskflow-discovery-heading"><div><span>PORTOFOLIO PUBLIK</span><h1>Discovery</h1><p>Temukan kreator dan karya dari komunitas TaskFlow.</p></div><button type="button" class="button button-quiet taskflow-discovery-back">Kembali ke Dashboard</button></div><form class="taskflow-discovery-search"><label class="sr-only" for="taskflow-discovery-query">Cari portofolio</label><input id="taskflow-discovery-query" type="search" maxlength="80" placeholder="Cari nama, skill, atau judul proyek…" autocomplete="off"><button class="button button-dark" type="submit">Cari portofolio</button></form><p class="taskflow-discovery-status" aria-live="polite"></p><div class="taskflow-discovery-results"></div>';
    pageWrap.insertBefore(discoveryView, footer || null);
    discoveryView.querySelector('form').addEventListener('submit', searchWorkspaceDiscovery);
    discoveryView.querySelector('.taskflow-discovery-back').addEventListener('click', closeWorkspaceDiscovery);
    document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Discovery'));
    const link = document.querySelector('[data-taskflow-discovery]');
    link?.classList.add('active');
    link?.setAttribute('aria-current', 'page');
    discoveryActive = true;
    discoveryView.querySelector('input')?.focus();
  }

  function addDiscoveryLink() {
    const nav = document.querySelector('.main-nav');
    if (!nav) return;

    let link = nav.querySelector('[data-taskflow-discovery]');
    if (!link) {
      link = document.createElement('a');
      link.className = 'nav-link taskflow-discovery-link';
      link.dataset.taskflowDiscovery = 'true';
      link.href = '#discovery';
      link.setAttribute('aria-label', 'Discovery — cari portofolio publik');
      link.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="m15.7 8.3-2.4 5-5 2.4 2.4-5 5-2.4Z"></path></svg><span>Discovery</span>';
      const project = [...nav.querySelectorAll('.nav-link')].find((item) => item.textContent.trim() === 'Project');
      if (project) project.after(link);
      else nav.append(link);
    }

    if (!nav.dataset.taskflowDiscoveryHandler) {
      nav.dataset.taskflowDiscoveryHandler = 'true';
      nav.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target.closest('.nav-link') : null;
        if (target?.matches('[data-taskflow-discovery]')) {
          event.preventDefault();
          event.stopPropagation();
          openWorkspaceDiscovery();
        } else if (discoveryActive) {
          closeWorkspaceDiscovery();
        }
      });
    }
    const profileButton = nav.closest('.sidebar')?.querySelector('.sidebar-bottom button');
    if (profileButton && !profileButton.dataset.taskflowDiscoveryCloseHandler) {
      profileButton.dataset.taskflowDiscoveryCloseHandler = 'true';
      profileButton.addEventListener('click', closeWorkspaceDiscovery);
    }
  }

  function applyWorkspaceEnhancements() {
    addDiscoveryLink();
    syncProfileFields();
  }

  installProfileApiFields();

  onMount(() => {
    mountRecovered(workspaceTarget);
    enhancementFrame = requestAnimationFrame(() => {
      applyWorkspaceEnhancements();
      observer = new MutationObserver(applyWorkspaceEnhancements);
      observer.observe(document.getElementById('app'), { childList: true, subtree: true });
    });
    return () => {
      cancelAnimationFrame(enhancementFrame);
      observer?.disconnect();
    };
  });
</script>

<div bind:this={workspaceTarget}></div>

<style>
  :global(.taskflow-profile-fields) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    margin: 14px 0;
  }

  :global(.taskflow-profile-fields input) {
    width: 100%;
  }

  :global(.taskflow-discovery-link svg) {
    width: 17px;
    height: 17px;
    flex: 0 0 auto;
  }

  :global(.taskflow-discovery-view) {
    padding: 28px 0 38px;
  }

  :global(.taskflow-discovery-heading) {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    margin-bottom: 24px;
  }

  :global(.taskflow-discovery-heading > div > span) {
    color: #8b91a2;
    font-family: 'DM Mono', monospace;
    font-size: 10px;
    letter-spacing: .1em;
  }

  :global(.taskflow-discovery-heading h1) {
    margin: 8px 0;
    font-size: clamp(28px, 4vw, 38px);
    letter-spacing: -.04em;
  }

  :global(.taskflow-discovery-heading p) {
    margin: 0;
    color: #82889a;
    font-size: 14px;
  }

  :global(.taskflow-discovery-search) {
    display: flex;
    gap: 10px;
    max-width: 850px;
  }

  :global(.taskflow-discovery-view .sr-only) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  :global(.taskflow-discovery-search input) {
    flex: 1;
    min-width: 0;
    height: 46px;
    padding: 0 14px;
    border: 1px solid #e3e6ee;
    border-radius: 8px;
    background: #fff;
    color: #252a39;
    font: inherit;
    font-size: 13px;
  }

  :global(.taskflow-discovery-search button) {
    flex: 0 0 auto;
    white-space: nowrap;
  }

  :global(.taskflow-discovery-status) {
    min-height: 22px;
    margin: 16px 0 12px;
    color: #858b9c;
    font-size: 13px;
  }

  :global(.taskflow-discovery-status[data-state="error"]) {
    color: #c24e5a;
  }

  :global(.taskflow-discovery-results) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  :global(.taskflow-discovery-result) {
    min-width: 0;
    padding: 16px;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    border: 1px solid #e7e9ef;
    border-radius: 10px;
    background: #fff;
    color: inherit;
    text-decoration: none;
  }

  :global(.taskflow-discovery-result > img),
  :global(.taskflow-discovery-avatar) {
    width: 42px;
    height: 42px;
    flex: 0 0 42px;
    border-radius: 50%;
    object-fit: cover;
  }

  :global(.taskflow-discovery-avatar) {
    display: grid;
    place-items: center;
    background: #eef2ff;
    color: #5d75e8;
    font-weight: 700;
  }

  :global(.taskflow-discovery-result-copy) {
    min-width: 0;
    flex: 1;
  }

  :global(.taskflow-discovery-result-copy > strong),
  :global(.taskflow-discovery-result-copy > span) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :global(.taskflow-discovery-result-copy > span),
  :global(.taskflow-discovery-result-copy > small) {
    margin-top: 4px;
    color: #8b91a0;
    font-size: 11px;
  }

  :global(.taskflow-discovery-result-copy > p) {
    margin: 8px 0 0;
    color: #626a7d;
    font-size: 12px;
  }

  :global(.taskflow-discovery-result-arrow) {
    color: #7e8ce0;
  }

  :global(.taskflow-discovery-empty) {
    grid-column: 1 / -1;
    padding: 32px;
    border: 1px dashed #dfe3ec;
    border-radius: 10px;
    color: #7d8496;
    text-align: center;
  }

  @media (max-width: 700px) {
    :global(.taskflow-discovery-results) {
      grid-template-columns: minmax(0, 1fr);
    }

    :global(.taskflow-discovery-heading) {
      align-items: flex-start;
      flex-direction: column;
    }
  }

  @media (max-width: 540px) {
    :global(.taskflow-profile-fields) {
      grid-template-columns: minmax(0, 1fr);
    }

    :global(.taskflow-discovery-search) {
      flex-direction: column;
    }
  }
</style>
