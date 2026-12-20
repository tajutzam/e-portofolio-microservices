<script>
  import { onMount, tick } from 'svelte';
  import {
    ArrowDown,
    ArrowUpRight,
    Check,
    Command,
    ExternalLink,
    Link2,
    X,
  } from '@lucide/svelte';

  const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';
  const pathSegments = window.location.pathname.split('/').filter(Boolean);
  let username = decodeURIComponent(pathSegments[0] === 'portfolio' ? (pathSegments[1] || '') : (pathSegments[0] || ''));

  let data = null;
  let error = '';
  let loading = true;
  let avatarVersion = Date.now();
  let latestAvatarUpdate = null;

  let selectedTech = 'Semua';
  let copied = false;
  let copyTimer;
  let activeCertification = null;
  let closeCertButton;
  let lastCertTrigger = null;

  const STATUS_META = {
    completed: { label: 'Selesai', tone: 'completed' },
    active: { label: 'Berjalan', tone: 'active' },
    planning: { label: 'Perencanaan', tone: 'planning' },
    on_hold: { label: 'Ditunda', tone: 'hold' },
  };

  $: if (typeof document !== 'undefined') {
    document.body.style.overflow = activeCertification ? 'hidden' : '';
  }

  $: projects = data?.projects || [];
  $: certifications = data?.certifications || [];

  $: allTechs = (() => {
    const seen = new Map();
    for (const project of projects) {
      for (const raw of project.techStack || []) {
        const tech = String(raw || '').trim();
        if (!tech) continue;
        const key = tech.toLowerCase();
        if (!seen.has(key)) seen.set(key, tech);
      }
    }
    return [...seen.values()];
  })();

  $: filteredProjects = selectedTech === 'Semua'
    ? projects
    : projects.filter((project) =>
        (project.techStack || []).some((tech) => String(tech).trim().toLowerCase() === selectedTech.toLowerCase())
      );

  $: profileSpecs = [
    data?.profile?.occupation ? { label: 'PERAN', value: data.profile.occupation } : null,
    data?.profile?.education ? { label: 'PENDIDIKAN', value: data.profile.education } : null,
    data?.profile?.location ? { label: 'LOKASI', value: data.profile.location } : null,
  ].filter(Boolean);

  function statusInfo(status) {
    return STATUS_META[status] || { label: (status || 'Proyek').replace(/_/g, ' '), tone: 'planning' };
  }

  function formatDate(value) {
    if (!value) return '';
    return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(new Date(value));
  }

  function formatFullDate(value) {
    if (!value) return '';
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
  }

  function projectPeriod(project) {
    const start = formatDate(project.startDate);
    const end = formatDate(project.endDate);
    if (start && end) return `${start} – ${end}`;
    if (start) return `Mulai ${start}`;
    if (end) return `Selesai ${end}`;
    return '';
  }

  function projectPeriodTitle(project) {
    const start = formatFullDate(project.startDate) || 'belum ditentukan';
    const end = formatFullDate(project.endDate) || 'belum ditentukan';
    return `Periode proyek: ${start} – ${end}`;
  }

  function avatarSrc(url) {
    if (!url) return '';
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}v=${avatarVersion}`;
  }

  async function readImage(url) {
    const response = await fetch(`${API}${url}`, { cache: 'no-store' });
    if (!response.ok) return '';
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function copyPortfolioLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      copied = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copied = false;
      }, 2200);
    } catch {
      copied = false;
    }
  }

  async function openCertification(cert, trigger) {
    lastCertTrigger = trigger || null;
    activeCertification = cert;
    await tick();
    closeCertButton?.focus();
  }

  function closeCertification() {
    activeCertification = null;
    lastCertTrigger?.focus?.();
  }

  function onWindowKey(event) {
    if (event.key === 'Escape' && activeCertification) {
      closeCertification();
    }
  }

  async function load() {
    try {
      const portfolioPath = pathSegments[0] === 'portfolio'
        ? `/portfolio/${encodeURIComponent(username)}`
        : `/${encodeURIComponent(username)}`;
      const response = await fetch(`${API}${portfolioPath}`, { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Portofolio tidak ditemukan.');
      data = payload.data;

      if (latestAvatarUpdate?.username === username && latestAvatarUpdate.avatarUrl) {
        avatarVersion = latestAvatarUpdate.updatedAt || Date.now();
        data = {
          ...data,
          profile: {
            ...data.profile,
            avatarUrl: `${API}${avatarSrc(latestAvatarUpdate.avatarUrl)}`,
          },
        };
      }

      if (data.profile?.avatarUrl?.startsWith('/profile/media/')) {
        data.profile.avatarUrl = `${API}${avatarSrc(data.profile.avatarUrl)}`;
      }

      const certList = data.certifications || [];
      await Promise.all(
        certList.map(async (certification) => {
          if (certification.imageUrl?.startsWith('/profile/certifications/media/')) {
            certification.imageUrl = await readImage(certification.imageUrl);
          }
        })
      );
      data = { ...data, certifications: [...certList] };
    } catch (e) {
      error = e.message || 'Portofolio tidak ditemukan.';
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    load();
    const syncProfileUpdate = (event) => {
      try {
        const update = JSON.parse(event.newValue || 'null');
        if (update?.username === username && update.avatarUrl) {
          latestAvatarUpdate = update;
          avatarVersion = update.updatedAt || Date.now();
          if (data?.profile) {
            data = {
              ...data,
              profile: {
                ...data.profile,
                avatarUrl: `${API}${avatarSrc(update.avatarUrl)}`,
              },
            };
          }
        }
      } catch {
        /* Ignore malformed cross-tab updates. */
      }
    };
    window.addEventListener('storage', syncProfileUpdate);
    return () => {
      clearTimeout(copyTimer);
      document.body.style.overflow = '';
      window.removeEventListener('storage', syncProfileUpdate);
    };
  });
</script>

<svelte:window onkeydown={onWindowKey} />

<svelte:head>
  <title>{data ? `${data.profile.displayName} — Portofolio` : `${username} — Portofolio`}</title>
  <meta name="description" content={data?.profile.bio || data?.profile.headline || `Portofolio ${username}`} />
</svelte:head>

<div class="pf-page">
  <header class="pf-header">
    <div class="pf-header-inner">
      <div class="pf-brand-group">
        <a class="pf-brand" href="/" aria-label="TaskFlow beranda">
          <span class="pf-brand-mark"><Command size={15} strokeWidth={2.2} /></span>
          <span>TaskFlow<span class="pf-brand-dot">.</span></span>
        </a>
        {#if data}
          <span class="pf-brand-sep" aria-hidden="true">/</span>
          <span class="pf-handle">@{data.profile.username}</span>
        {/if}
      </div>

      <nav class="pf-nav" aria-label="Navigasi portofolio">
        {#if projects.length}
          <a href="#pf-projects">Proyek <span>({String(projects.length).padStart(2, '0')})</span></a>
        {/if}
        {#if certifications.length}
          <a href="#pf-certifications">Sertifikasi <span>({String(certifications.length).padStart(2, '0')})</span></a>
        {/if}
      </nav>

      <div class="pf-header-actions">
        {#if data}
          <button
            type="button"
            class="pf-copy-link"
            class:copied
            onclick={copyPortfolioLink}
            aria-label="Salin tautan portofolio"
          >
            {#if copied}
              <Check size={14} />
              <span>Tersalin</span>
            {:else}
              <Link2 size={14} />
              <span>Salin tautan</span>
            {/if}
          </button>
        {/if}
        <a class="pf-header-cta" href="/register">
          <span>Buat portofolio</span>
          <ArrowUpRight size={14} />
        </a>
      </div>
    </div>
  </header>

  <main class="pf-main">
    {#if loading}
      <section class="pf-container pf-skeleton" aria-label="Memuat portofolio">
        <div class="pf-sk-grid">
          <div class="pf-sk-copy">
            <div class="pf-sk-bar small"></div>
            <div class="pf-sk-bar title"></div>
            <div class="pf-sk-bar wide"></div>
            <div class="pf-sk-bar medium"></div>
          </div>
          <div class="pf-sk-photo"></div>
        </div>
      </section>
    {:else if error}
      <section class="pf-container pf-error">
        <span class="pf-mono-label">404 / TIDAK DITEMUKAN</span>
        <h1>Portofolio tidak ditemukan.</h1>
        <p>{error}</p>
        <div class="pf-error-actions">
          <a class="pf-btn-solid" href="/">Kembali ke Beranda</a>
          <a class="pf-btn-outline" href="/#cari-portofolio">Cari di Discovery</a>
        </div>
      </section>
    {:else if data}
      <!-- HERO -->
      <section class="pf-container pf-hero" id="pf-about">
        <div class="pf-hero-copy">
          <p class="pf-mono-label">PORTOFOLIO PUBLIK</p>
          <h1>{data.profile.displayName}<span class="pf-accent">.</span></h1>

          {#if data.profile.headline}
            <p class="pf-headline">{data.profile.headline}</p>
          {/if}

          {#if data.profile.bio}
            <p class="pf-bio">{data.profile.bio}</p>
          {/if}

          {#if profileSpecs.length}
            <dl class="pf-specs">
              {#each profileSpecs as spec}
                <div class="pf-spec-item">
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              {/each}
            </dl>
          {/if}

          <div class="pf-hero-actions">
            {#if projects.length}
              <a class="pf-btn-solid" href="#pf-projects">
                <span>Lihat proyek</span>
                <ArrowDown size={14} />
              </a>
            {/if}
            {#if certifications.length}
              <a class="pf-btn-outline" href="#pf-certifications">
                <span>Sertifikasi</span>
              </a>
            {/if}
          </div>
        </div>

        <figure class="pf-portrait">
          <div class="pf-portrait-frame">
            {#if data.profile.avatarUrl}
              <img
                class="pf-avatar"
                src={data.profile.avatarUrl}
                alt={`Foto profil ${data.profile.displayName}`}
                fetchpriority="high"
                loading="eager"
                decoding="async"
              />
            {:else}
              <div class="pf-avatar pf-avatar-fallback" aria-label={data.profile.displayName}>
                {data.profile.displayName.slice(0, 1).toUpperCase()}
              </div>
            {/if}
          </div>
          <figcaption class="pf-portrait-caption">
            <span>@{data.profile.username}</span>
            <span>
              {String(projects.length).padStart(2, '0')} PROYEK
              {#if certifications.length}
                · {String(certifications.length).padStart(2, '0')} SERTIFIKASI
              {/if}
            </span>
          </figcaption>
        </figure>
      </section>

      <!-- PROJECTS -->
      {#if projects.length}
        <section class="pf-container pf-section" id="pf-projects">
          <div class="pf-section-head">
            <div>
              <span class="pf-mono-label">01 / PROYEK</span>
              <h2>Karya <em>Pilihan</em></h2>
            </div>

            {#if allTechs.length > 1}
              <div class="pf-filter-tabs" role="group" aria-label="Filter proyek berdasarkan teknologi">
                <button
                  type="button"
                  class="pf-filter-tab"
                  class:active={selectedTech === 'Semua'}
                  onclick={() => (selectedTech = 'Semua')}
                >
                  Semua
                </button>
                {#each allTechs as tech}
                  <button
                    type="button"
                    class="pf-filter-tab"
                    class:active={selectedTech === tech}
                    onclick={() => (selectedTech = tech)}
                  >
                    {tech}
                  </button>
                {/each}
              </div>
            {:else if allTechs.length === 1}
              <span class="pf-section-note">{projects.length} proyek publik</span>
            {/if}
          </div>

          <div class="pf-project-list">
            {#each filteredProjects as project, i (project.id)}
              {@const badge = statusInfo(project.status)}
              {@const period = projectPeriod(project)}
              <article class="pf-project-row">
                <div class="pf-project-aside">
                  <span class="pf-row-num">{String(i + 1).padStart(2, '0')}</span>
                  <div class="pf-row-meta">
                    <span class="pf-status" data-tone={badge.tone}>
                      <i aria-hidden="true"></i>
                      {badge.label}
                    </span>
                    {#if period}
                      <span class="pf-row-period" title={projectPeriodTitle(project)}>
                        <time datetime={project.startDate || undefined}>{formatDate(project.startDate) || '…'}</time>
                        <span aria-hidden="true">–</span>
                        <time datetime={project.endDate || undefined}>{formatDate(project.endDate) || '…'}</time>
                      </span>
                    {/if}
                    <time class="pf-row-date">{formatDate(project.updatedAt || project.createdAt)}</time>
                  </div>
                </div>

                <div class="pf-project-content">
                  <h3>{project.name}</h3>
                  {#if project.description}
                    <p>{project.description}</p>
                  {/if}

                  {#if project.techStack?.length}
                    <ul class="pf-tech-list" aria-label="Teknologi yang digunakan">
                      {#each project.techStack as tech}
                        <li>{tech}</li>
                      {/each}
                    </ul>
                  {/if}
                </div>

                <div class="pf-project-links">
                  {#if project.demoUrl}
                    <a class="pf-text-link pf-text-link-primary" href={project.demoUrl} target="_blank" rel="noreferrer">
                      <span>Kunjungi</span>
                      <ArrowUpRight size={14} />
                    </a>
                  {/if}
                  {#if project.repoUrl}
                    <a class="pf-text-link" href={project.repoUrl} target="_blank" rel="noreferrer">
                      <span>Sumber</span>
                      <ArrowUpRight size={14} />
                    </a>
                  {/if}
                </div>
              </article>
            {/each}
          </div>
        </section>
      {/if}

      <!-- CERTIFICATIONS -->
      {#if certifications.length}
        <section class="pf-container pf-section" id="pf-certifications">
          <div class="pf-section-head">
            <div>
              <span class="pf-mono-label">{projects.length ? '02' : '01'} / SERTIFIKASI</span>
              <h2>Kredensial &amp; <em>Sertifikasi</em></h2>
            </div>
            <span class="pf-section-note">{certifications.length} dokumen terlampir</span>
          </div>

          <div class="pf-certs-grid" class:single={certifications.length === 1}>
            {#each certifications as certification, i (certification.id)}
              <article class="pf-cert-item" class:horizontal={certifications.length === 1}>
                <button
                  type="button"
                  class="pf-cert-frame"
                  onclick={(e) => openCertification(certification, e.currentTarget)}
                  aria-label={`Lihat sertifikat ${certification.title}`}
                >
                  <img
                    src={certification.imageUrl}
                    alt={`Sertifikat ${certification.title}`}
                    loading="lazy"
                    decoding="async"
                  />
                </button>

                <div class="pf-cert-body">
                  <div class="pf-cert-meta">
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {#if certification.createdAt}
                      <time>{formatDate(certification.createdAt)}</time>
                    {/if}
                  </div>
                  <h3>{certification.title}</h3>
                  {#if certification.description}
                    <p>{certification.description}</p>
                  {/if}
                  <button
                    type="button"
                    class="pf-cert-action"
                    onclick={(e) => openCertification(certification, e.currentTarget)}
                  >
                    <span>Lihat sertifikat</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </article>
            {/each}
          </div>
        </section>
      {/if}

      <!-- EMPTY STATE -->
      {#if !projects.length && !certifications.length}
        <section class="pf-container pf-section">
          <div class="pf-empty">
            <span class="pf-mono-label">BELUM ADA PUBLIKASI</span>
            <h2>Portofolio ini sedang disusun.</h2>
            <p>{data.profile.displayName} belum mempublikasikan proyek atau sertifikasi.</p>
          </div>
        </section>
      {/if}
    {/if}
  </main>

  <footer class="pf-footer">
    <div class="pf-container pf-footer-inner">
      <div class="pf-footer-left">
        <span>© {new Date().getFullYear()} {data?.profile?.displayName || username}</span>
        <span class="pf-footer-dot" aria-hidden="true">·</span>
        <a href="/#cari-portofolio">Discovery</a>
      </div>
      <a class="pf-footer-cta" href="/register">
        <span>Buat portofolio di TaskFlow</span>
        <ArrowUpRight size={13} />
      </a>
    </div>
  </footer>
</div>

{#if activeCertification}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="pf-modal-backdrop"
    onclick={(e) => {
      if (e.target === e.currentTarget) closeCertification();
    }}
  >
    <div class="pf-modal" role="dialog" aria-modal="true" aria-labelledby="pf-modal-title">
      <div class="pf-modal-head">
        <span class="pf-mono-label">
          SERTIFIKASI{#if activeCertification.createdAt} · {formatFullDate(activeCertification.createdAt)}{/if}
        </span>
        <div class="pf-modal-tools">
          {#if activeCertification.imageUrl}
            <a class="pf-modal-link" href={activeCertification.imageUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={14} />
              <span>Buka asli</span>
            </a>
          {/if}
          <button
            type="button"
            class="pf-modal-close"
            bind:this={closeCertButton}
            onclick={closeCertification}
            aria-label="Tutup pratinjau sertifikat"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div class="pf-modal-body">
        <div class="pf-modal-stage">
          <img src={activeCertification.imageUrl} alt={`Sertifikat ${activeCertification.title}`} />
        </div>
        <div class="pf-modal-caption">
          <h2 id="pf-modal-title">{activeCertification.title}</h2>
          {#if activeCertification.description}
            <p>{activeCertification.description}</p>
          {/if}
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  :global(html) {
    scroll-behavior: smooth;
    scroll-padding-top: 88px;
  }

  :global(html),
  :global(body) {
    margin: 0;
    padding: 0;
    background: #ffffff !important;
  }

  .pf-page {
    --blue: #5575f5;
    --blue-dark: #405fe0;
    --ink: #171a26;
    --ink-2: #3a4054;
    --muted: #6c7388;
    --subtle: #969cb0;
    --line: #e7e9f1;
    --line-strong: #d4d8e6;
    --tint: #f8f9fc;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    color: var(--ink);
    background: #ffffff;
    font-family: 'DM Sans', sans-serif;
  }

  .pf-main {
    flex: 1;
  }

  .pf-container {
    width: min(100% - 48px, 1080px);
    margin: 0 auto;
  }

  .pf-mono-label {
    margin: 0;
    display: inline-block;
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 10.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .pf-accent {
    color: var(--blue);
  }

  /* ---------- Top Header (matches Landing.svelte architectural hairline) ---------- */
  .pf-header {
    position: sticky;
    top: 0;
    z-index: 30;
    border-bottom: 1px solid #eef0f5;
    background: rgba(255, 255, 255, 0.92);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
  }

  .pf-header-inner {
    width: min(100% - 48px, 1080px);
    height: 70px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .pf-brand-group {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .pf-brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    color: var(--ink);
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.04em;
    white-space: nowrap;
    text-decoration: none;
  }

  .pf-brand-mark {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    background: var(--blue);
    color: #ffffff;
  }

  .pf-brand-dot {
    color: var(--blue);
  }

  .pf-brand-sep {
    color: #d0d4e2;
    font-weight: 300;
  }

  .pf-handle {
    color: var(--muted);
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pf-nav {
    display: flex;
    align-items: center;
    gap: 28px;
  }

  .pf-nav a {
    color: var(--muted);
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    text-decoration: none;
    transition: color 0.16s ease;
  }

  .pf-nav a span {
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 11px;
  }

  .pf-nav a:hover {
    color: var(--blue-dark);
  }

  .pf-header-actions {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-shrink: 0;
  }

  .pf-copy-link {
    padding: 6px 2px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 0;
    background: transparent;
    color: var(--muted);
    font-size: 12.5px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: color 0.16s ease;
  }

  .pf-copy-link:hover {
    color: var(--blue-dark);
  }

  .pf-copy-link.copied {
    color: #177b59;
  }

  .pf-header-cta {
    height: 36px;
    padding: 0 14px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid var(--blue);
    border-radius: 6px;
    background: var(--blue);
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    transition: background-color 0.16s ease, border-color 0.16s ease;
  }

  .pf-header-cta:hover {
    border-color: var(--blue-dark);
    background: var(--blue-dark);
  }

  /* ---------- Hero (Editorial Two-Column) ---------- */
  .pf-hero {
    padding: 72px 0 76px;
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(260px, 340px);
    align-items: start;
    gap: 72px;
    border-bottom: 1px solid var(--line);
  }

  .pf-hero-copy {
    min-width: 0;
    padding-top: 8px;
  }

  .pf-hero-copy h1 {
    margin: 18px 0 14px;
    color: var(--ink);
    font-family: 'DM Sans', sans-serif;
    font-size: clamp(46px, 6vw, 72px);
    line-height: 1.02;
    font-weight: 600;
    letter-spacing: -0.045em;
    overflow-wrap: anywhere;
  }

  .pf-headline {
    margin: 0;
    max-width: 560px;
    color: var(--ink-2);
    font-family: 'Newsreader', serif;
    font-size: clamp(22px, 2.3vw, 27px);
    line-height: 1.38;
    font-weight: 400;
  }

  .pf-bio {
    margin: 16px 0 0;
    max-width: 520px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.78;
    white-space: pre-line;
  }

  /* Ruled Swiss Metadata Ledger */
  .pf-specs {
    margin: 34px 0 0;
    padding: 20px 0 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 18px 28px;
    border-top: 1px solid var(--line);
  }

  .pf-spec-item {
    min-width: 0;
  }

  .pf-spec-item dt {
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.09em;
    margin-bottom: 5px;
  }

  .pf-spec-item dd {
    margin: 0;
    color: var(--ink);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.45;
  }

  .pf-hero-actions {
    margin-top: 34px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .pf-btn-solid {
    height: 42px;
    padding: 0 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: 1px solid var(--blue);
    border-radius: 6px;
    background: var(--blue);
    color: #ffffff;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    transition: background-color 0.16s ease, border-color 0.16s ease;
  }

  .pf-btn-solid:hover {
    border-color: var(--blue-dark);
    background: var(--blue-dark);
  }

  .pf-btn-outline {
    height: 42px;
    padding: 0 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: 1px solid #d5dffc;
    border-radius: 6px;
    background: #ffffff;
    color: var(--blue-dark);
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease;
  }

  .pf-btn-outline:hover {
    border-color: var(--blue);
    color: var(--blue-dark);
    background: #f2f5ff;
  }

  /* Clean Magazine Portrait (no halo, no floating card) */
  .pf-portrait {
    margin: 0;
    width: 100%;
  }

  .pf-portrait-frame {
    width: 100%;
    aspect-ratio: 4 / 5;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--tint);
  }

  .pf-avatar {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
    object-position: center 20%;
  }

  .pf-avatar-fallback {
    display: grid;
    place-items: center;
    background: #f2f4fa;
    color: var(--ink-2);
    font-family: 'Newsreader', serif;
    font-size: 96px;
    font-weight: 400;
  }

  .pf-portrait-caption {
    margin-top: 12px;
    padding-top: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-top: 1px solid var(--line);
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 10.5px;
    letter-spacing: 0.05em;
  }

  /* ---------- Sections ---------- */
  .pf-section {
    padding: 72px 0;
    border-bottom: 1px solid var(--line);
  }

  .pf-section:last-of-type {
    border-bottom: 0;
  }

  .pf-section-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 20px;
    margin-bottom: 36px;
  }

  .pf-section-head h2 {
    margin: 10px 0 0;
    color: var(--ink);
    font-family: 'DM Sans', sans-serif;
    font-size: clamp(28px, 3.4vw, 38px);
    line-height: 1.12;
    font-weight: 600;
    letter-spacing: -0.035em;
  }

  .pf-section-head h2 em {
    color: var(--blue);
    font-family: 'Newsreader', serif;
    font-style: italic;
    font-weight: 400;
  }

  .pf-section-note {
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 11px;
    letter-spacing: 0.04em;
  }

  /* Flat editorial filter tabs */
  .pf-filter-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
  }

  .pf-filter-tab {
    padding: 6px 0;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: color 0.16s ease, border-color 0.16s ease;
  }

  .pf-filter-tab:hover {
    color: var(--blue-dark);
  }

  .pf-filter-tab.active {
    color: var(--blue-dark);
    border-bottom-color: var(--blue);
  }

  /* ---------- Projects Editorial Index ---------- */
  .pf-project-list {
    border-top: 1px solid var(--line);
  }

  .pf-project-row {
    padding: 30px 12px;
    margin: 0;
    display: grid;
    grid-template-columns: 180px minmax(0, 1fr) auto;
    align-items: start;
    gap: 16px 36px;
    border-bottom: 1px solid var(--line);
    transition: background-color 0.16s ease;
  }

  .pf-project-row:hover {
    background: var(--tint);
  }

  .pf-project-aside {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-top: 3px;
  }

  .pf-row-num {
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    letter-spacing: 0.06em;
  }

  .pf-row-meta {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .pf-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--ink-2);
    font-size: 12.5px;
    font-weight: 500;
  }

  .pf-status i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--blue);
  }

  .pf-status[data-tone='completed'] i {
    background: #1d9a6c;
  }

  .pf-status[data-tone='hold'] i {
    background: #c88a12;
  }

  .pf-status[data-tone='planning'] i {
    background: #9299ad;
  }

  .pf-row-date {
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 11px;
  }

  .pf-row-period {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--ink-2);
    font-family: 'DM Mono', monospace;
    font-size: 10.5px;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }

  .pf-row-period time {
    color: inherit;
  }

  .pf-row-period span[aria-hidden] {
    color: var(--line-strong);
  }

  .pf-project-content {
    min-width: 0;
  }

  .pf-project-content h3 {
    margin: 0;
    color: var(--ink);
    font-size: 21px;
    line-height: 1.28;
    font-weight: 600;
    letter-spacing: -0.025em;
  }

  .pf-project-content p {
    margin: 10px 0 0;
    max-width: 580px;
    color: var(--muted);
    font-size: 14.5px;
    line-height: 1.72;
  }

  .pf-tech-list {
    margin: 16px 0 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pf-tech-list li {
    padding: 4px 9px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: #ffffff;
    color: var(--ink-2);
    font-family: 'DM Mono', monospace;
    font-size: 11px;
  }

  .pf-project-links {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    padding-top: 2px;
  }

  .pf-text-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--blue);
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    padding-bottom: 2px;
    transition: color 0.16s ease, border-color 0.16s ease;
  }

  .pf-text-link:hover {
    color: var(--blue-dark);
    border-bottom-color: var(--blue-dark);
  }

  .pf-text-link-primary {
    color: var(--blue-dark);
  }

  .pf-text-link-primary:hover {
    color: var(--blue-dark);
    border-bottom-color: var(--blue-dark);
  }

  /* ---------- Certifications Gallery ---------- */
  .pf-certs-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
  }

  .pf-certs-grid.single {
    grid-template-columns: minmax(0, 1fr);
  }

  .pf-cert-item {
    min-width: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
    transition: border-color 0.16s ease;
  }

  .pf-cert-item:hover {
    border-color: var(--line-strong);
  }

  .pf-cert-item.horizontal {
    display: grid;
    grid-template-columns: minmax(300px, 440px) minmax(0, 1fr);
  }

  .pf-cert-frame {
    width: 100%;
    padding: 18px;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: var(--tint);
    cursor: pointer;
    display: grid;
    place-items: center;
    overflow: hidden;
  }

  .pf-cert-item.horizontal .pf-cert-frame {
    border-bottom: 0;
    border-right: 1px solid var(--line);
  }

  .pf-cert-frame img {
    width: 100%;
    aspect-ratio: 16 / 10;
    display: block;
    object-fit: cover;
    border-radius: 4px;
    border: 1px solid rgba(20, 24, 38, 0.06);
  }

  @media (prefers-reduced-motion: no-preference) {
    .pf-cert-frame img {
      transition: transform 0.3s ease;
    }
    .pf-cert-frame:hover img {
      transform: scale(1.02);
    }
  }

  .pf-cert-body {
    padding: 24px 26px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
  }

  .pf-cert-item.horizontal .pf-cert-body {
    padding: 32px 36px;
    justify-content: center;
  }

  .pf-cert-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    color: var(--subtle);
    font-family: 'DM Mono', monospace;
    font-size: 11px;
  }

  .pf-cert-body h3 {
    margin: 0;
    color: var(--ink);
    font-size: 20px;
    line-height: 1.3;
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .pf-cert-item.horizontal .pf-cert-body h3 {
    font-size: 24px;
  }

  .pf-cert-body p {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    line-height: 1.72;
  }

  .pf-cert-action {
    margin-top: auto;
    padding: 12px 0 2px;
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: 0;
    border-bottom: 1px solid #cfd9fc;
    background: transparent;
    color: var(--blue-dark);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: color 0.16s ease, border-color 0.16s ease;
  }

  .pf-cert-action:hover {
    color: var(--blue);
    border-bottom-color: var(--blue);
  }

  /* ---------- Empty / Error / Skeleton ---------- */
  .pf-empty,
  .pf-error {
    padding: 72px 0;
  }

  .pf-empty h2,
  .pf-error h1 {
    margin: 14px 0 10px;
    font-size: clamp(28px, 4vw, 40px);
    font-weight: 600;
    letter-spacing: -0.035em;
  }

  .pf-empty p,
  .pf-error p {
    margin: 0;
    max-width: 480px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.75;
  }

  .pf-error-actions {
    margin-top: 26px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .pf-skeleton {
    padding: 72px 0;
  }

  .pf-sk-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(260px, 340px);
    gap: 72px;
  }

  .pf-sk-bar,
  .pf-sk-photo {
    border-radius: 6px;
    background: #f1f3f8;
  }

  .pf-sk-bar.small { width: 140px; height: 14px; margin-bottom: 20px; }
  .pf-sk-bar.title { width: 65%; height: 54px; margin-bottom: 18px; }
  .pf-sk-bar.wide { width: 85%; height: 22px; margin-bottom: 12px; }
  .pf-sk-bar.medium { width: 58%; height: 16px; }
  .pf-sk-photo { width: 100%; aspect-ratio: 4 / 5; }

  /* ---------- Quiet Editorial Footer ---------- */
  .pf-footer {
    margin-top: 32px;
    border-top: 1px solid var(--line);
    background: var(--tint);
  }

  .pf-footer-inner {
    min-height: 76px;
    padding: 18px 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 14px;
    color: var(--muted);
    font-size: 12.5px;
  }

  .pf-footer-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pf-footer-left a {
    color: var(--muted);
    text-decoration: none;
  }

  .pf-footer-left a:hover {
    color: var(--blue-dark);
  }

  .pf-footer-dot {
    color: var(--line-strong);
  }

  .pf-footer-cta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--blue-dark);
    font-weight: 600;
    text-decoration: none;
    transition: color 0.16s ease;
  }

  .pf-footer-cta:hover {
    color: var(--blue);
  }

  /* ---------- Minimal Lightbox Modal ---------- */
  .pf-modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 100;
    padding: 24px;
    display: grid;
    place-items: center;
    background: rgba(16, 19, 30, 0.72);
  }

  .pf-modal {
    width: min(100%, 820px);
    max-height: min(90vh, 860px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: #ffffff;
    box-shadow: 0 24px 64px rgba(10, 14, 28, 0.32);
  }

  .pf-modal-head {
    padding: 14px 18px 14px 22px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid var(--line);
    background: var(--tint);
  }

  .pf-modal-tools {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pf-modal-link {
    height: 32px;
    padding: 0 11px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid #d5dffc;
    border-radius: 6px;
    background: #ffffff;
    color: var(--blue-dark);
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
    transition: border-color 0.16s ease, background-color 0.16s ease;
  }

  .pf-modal-link:hover {
    border-color: var(--blue);
    background: #f2f5ff;
  }

  .pf-modal-close {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    background: #ffffff;
    color: var(--ink-2);
    cursor: pointer;
    transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
  }

  .pf-modal-close:hover {
    border-color: var(--blue);
    background: var(--blue);
    color: #ffffff;
  }

  .pf-modal-body {
    padding: 22px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .pf-modal-stage {
    padding: 14px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--tint);
  }

  .pf-modal-stage img {
    width: 100%;
    max-height: 58vh;
    object-fit: contain;
    display: block;
    margin: 0 auto;
  }

  .pf-modal-caption {
    margin-top: 18px;
  }

  .pf-modal-caption h2 {
    margin: 0 0 6px;
    color: var(--ink);
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.025em;
  }

  .pf-modal-caption p {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    line-height: 1.72;
  }

  /* ---------- Focus ---------- */
  .pf-page :is(a, button):focus-visible,
  .pf-modal :is(a, button):focus-visible {
    outline: 2px solid var(--blue);
    outline-offset: 2px;
  }

  /* ---------- Responsive ---------- */
  @media (max-width: 900px) {
    .pf-hero,
    .pf-sk-grid {
      grid-template-columns: 1fr;
      gap: 40px;
      padding: 48px 0 56px;
    }

    .pf-portrait {
      max-width: 320px;
    }

    .pf-project-row {
      grid-template-columns: 1fr;
      gap: 14px;
      padding: 28px 0;
      margin: 0;
    }

    .pf-project-aside {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
    }

    .pf-row-meta {
      flex-direction: row;
      align-items: center;
      gap: 14px;
    }

    .pf-project-links {
      flex-direction: row;
      align-items: center;
      gap: 18px;
      padding-top: 4px;
    }

    .pf-cert-item.horizontal {
      grid-template-columns: 1fr;
    }

    .pf-cert-item.horizontal .pf-cert-frame {
      border-right: 0;
      border-bottom: 1px solid var(--line);
    }

    .pf-cert-item.horizontal .pf-cert-body {
      padding: 24px;
    }
  }

  @media (max-width: 760px) {
    .pf-nav,
    .pf-brand-sep,
    .pf-handle {
      display: none;
    }

    .pf-header-inner,
    .pf-container {
      width: calc(100% - 32px);
    }

    .pf-header-inner {
      height: 62px;
    }

    .pf-copy-link span {
      display: none;
    }

    .pf-section {
      padding: 52px 0;
    }

    .pf-certs-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
