<script>
  import {
    ArrowRight, ArrowUpRight, Award, CalendarDays, Check, ChevronRight, CircleCheck,
    Clock3, Command, Compass, Flag, FolderKanban, LayoutDashboard,
    ListTodo, LoaderCircle, MapPin, Menu, Search, Sparkles, User, X,
  } from '@lucide/svelte';

  let menuOpen = false;
  let portfolioQuery = '';
  let portfolioResults = [];
  let isSearching = false;
  let hasSearched = false;
  let searchError = '';
  const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

  async function searchPortfolios(event) {
    event?.preventDefault();
    const query = portfolioQuery.trim();
    if (query.length < 2) {
      searchError = 'Masukkan minimal 2 karakter untuk mencari.';
      portfolioResults = [];
      hasSearched = false;
      return;
    }
    isSearching = true;
    searchError = '';
    hasSearched = true;
    try {
      const response = await fetch(`${API}/discovery/portfolios?q=${encodeURIComponent(query)}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || 'Pencarian belum bisa dilakukan. Coba lagi sebentar.');
      portfolioResults = Array.isArray(payload.data) ? payload.data : [];
    } catch (error) {
      searchError = error.message || 'Pencarian belum bisa dilakukan. Coba lagi sebentar.';
      portfolioResults = [];
    } finally {
      isSearching = false;
    }
  }

  function avatarSource(url) {
    if (!url) return '';
    return url.startsWith('http') ? url : `${API}${url}`;
  }

  const features = [
    { icon: FolderKanban, number: '01', title: 'Proyek tetap terarah', description: 'Simpan detail proyek, status, teknologi, dan progresnya dalam satu ruang yang rapi.' },
    { icon: ListTodo, number: '02', title: 'Roadmap yang terasa ringan', description: 'Pecah rencana besar menjadi tahapan dan task yang lebih mudah dituntaskan.' },
    { icon: Flag, number: '03', title: 'Prioritas lebih jelas', description: 'Atur prioritas, tanggal target, dan status agar tahu langkah berikutnya.' },
    { icon: LayoutDashboard, number: '04', title: 'Dashboard yang informatif', description: 'Pantau task aktif, pekerjaan minggu ini, tenggat, dan proyek terbaru sekilas.' },
    { icon: Compass, number: '05', title: 'Discovery portofolio publik', description: 'Temukan kreator, skill, dan proyek publik lain langsung dari ruang kerjamu.' },
    { icon: Award, number: '06', title: 'Profil & sertifikasi terverifikasi', description: 'Lengkapi latar belakang, role, serta sertifikasi profesional di halaman portofoliomu.' },
  ];

  const steps = [
    { number: '01', title: 'Buat ruang kerjamu', description: 'Daftar dan siapkan profil kreatormu.' },
    { number: '02', title: 'Masukkan proyek dan sertifikasi', description: 'Tambah proyek, roadmap, task, serta sertifikasi pendukung.' },
    { number: '03', title: 'Lihat progresnya tumbuh', description: 'Perbarui status dan bagikan portofolio saat siap.' },
  ];
</script>

<svelte:head>
  <title>TaskFlow — Satu ruang untuk semua progres</title>
  <meta name="description" content="Kelola proyek, roadmap, task, profil, dan sertifikasi portofolio dalam satu workspace yang rapi." />
</svelte:head>

<main class="landing-page">
  <header class="landing-header">
    <a class="landing-brand" href="/" aria-label="TaskFlow beranda">
      <span class="landing-brand-mark"><Command size={19} strokeWidth={2.2} /></span>
      <span>TaskFlow<span class="landing-brand-dot">.</span></span>
    </a>
    <nav class:open={menuOpen} class="landing-nav" aria-label="Navigasi utama">
      <a href="#cari-portofolio" onclick={() => menuOpen = false}>Cari portofolio</a>
      <a href="#fitur" onclick={() => menuOpen = false}>Fitur</a>
      <a href="#cara-kerja" onclick={() => menuOpen = false}>Cara kerja</a>
      <a class="landing-mobile-login" href="/login" onclick={() => menuOpen = false}>Masuk <ArrowUpRight size={15} /></a>
    </nav>
    <div class="landing-header-actions">
      <a class="landing-login" href="/login">Masuk</a>
      <a class="landing-signup" href="/register">Mulai gratis <ArrowRight size={15} /></a>
    </div>
    <button class="landing-menu-toggle" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} onclick={() => menuOpen = !menuOpen}>
      {#if menuOpen}<X size={21} />{:else}<Menu size={21} />{/if}
    </button>
  </header>

  <section class="landing-hero">
    <div class="hero-copy">
      <div class="hero-eyebrow"><span class="hero-eyebrow-dot"></span> WORKSPACE UNTUK KARYA YANG TERUS TUMBUH</div>
      <h1>Ide bagus layak punya <span>alur yang jelas.</span></h1>
      <p class="hero-description">Kelola proyek, pecah jadi langkah kecil, dan kumpulkan semua karyamu dalam satu ruang yang terasa ringan.</p>
      <div class="hero-actions">
        <a class="hero-primary" href="/register">Mulai workspace gratis <ArrowRight size={17} /></a>
        <a class="hero-secondary" href="#fitur">Jelajahi fitur <ChevronRight size={16} /></a>
      </div>
      <div class="hero-reassurance"><span><Check size={14} /> Proyek dan task terorganisir</span><span><Check size={14} /> Portofolio dalam kendalimu</span></div>
    </div>

    <div class="hero-visual" aria-label="Contoh tampilan dashboard TaskFlow">
      <div class="visual-glow"></div>
      <div class="dashboard-preview">
        <div class="preview-sidebar">
          <div class="preview-brand"><span><Command size={13} /></span> TaskFlow</div>
          <div class="preview-nav-item active"><LayoutDashboard size={13} /> Dashboard</div>
          <div class="preview-nav-item"><FolderKanban size={13} /> Project</div>
          <div class="preview-nav-item"><Compass size={13} /> Discovery</div>
          <div class="preview-nav-item"><User size={13} /> Profile</div>
          <div class="preview-user"><span>U</span><i></i></div>
        </div>
        <div class="preview-main">
          <div class="preview-topline"><span>Ruang kerja <b>/</b> Dashboard</span><span class="preview-avatar">U</span></div>
          <div class="preview-heading"><div><h2>My Dashboard</h2><p>Wednesday, May 20, 2026</p></div><span class="preview-chip"><Sparkles size={12} /> Your workspace</span></div>
          <div class="preview-stat-grid">
            <div class="preview-stat"><span>In Progress</span><strong>3</strong><small>tasks</small></div>
            <div class="preview-stat"><span>Due This Week</span><strong>5</strong><small>tasks</small></div>
            <div class="preview-stat"><span>Not Started</span><strong>2</strong><small>tasks</small></div>
          </div>
          <div class="preview-content-grid">
            <div class="preview-task-card">
              <div class="preview-card-title">Tasks Due This Week <span>View all <ArrowUpRight size={11} /></span></div>
              <div class="preview-table-head"><span>Name</span><span>Priority</span><span>Status</span></div>
              <div class="preview-task-row"><span><i class="task-project-label">Portfolio refresh</i>Build project page</span><b class="priority-high">High</b><em>In progress</em></div>
              <div class="preview-task-row"><span><i class="task-project-label">Mobile app</i>Review onboarding</span><b class="priority-medium">Medium</b><em>Not started</em></div>
              <div class="preview-task-row"><span><i class="task-project-label">Portfolio refresh</i>Polish visual details</span><b class="priority-low">Low</b><em>In progress</em></div>
            </div>
          </div>
        </div>
      </div>
      <div class="floating-note"><span class="floating-note-icon"><CircleCheck size={17} /></span><span><b>Progress, in view</b><small>Small steps add up.</small></span></div>
      <div class="preview-caption">PREVIEW WORKSPACE <span>·</span> SAMPLE DATA</div>
    </div>
    <a class="hero-scroll" href="#fitur" aria-label="Lihat fitur"><span></span></a>
  </section>

  <section class="landing-proofline" aria-label="Jenis karya yang bisa dikelola">
    <span>SEMUA YANG KAMU BANGUN, DALAM SATU ALUR</span>
    <div><span><FolderKanban size={16} /> Projects</span><i></i><span><ListTodo size={16} /> Roadmaps &amp; tasks</span><i></i><span><Compass size={16} /> Discovery</span><i></i><span><Award size={16} /> Certifications</span></div>
  </section>

  <section class="discovery-section" id="cari-portofolio">
    <div class="discovery-intro"><span class="section-eyebrow">TEMUKAN KARYA BERIKUTNYA</span><h2>Jelajahi portofolio<br /><em>komunitas TaskFlow.</em></h2><p>Cari kreator, proyek, atau sertifikasi publik yang ingin kamu lihat.</p></div>
    <form class="discovery-search" onsubmit={searchPortfolios}>
      <Search size={19} aria-hidden="true" />
      <input aria-label="Cari portofolio" bind:value={portfolioQuery} placeholder="Coba nama, skill, atau judul proyek..." maxlength="80" />
      <button type="submit" disabled={isSearching}>{#if isSearching}<LoaderCircle class="search-spinner" size={16} />{:else}Cari portofolio <ArrowRight size={15} />{/if}</button>
    </form>
    {#if searchError}<p class="discovery-message error-message" role="alert">{searchError}</p>{/if}
    {#if hasSearched && !searchError}
      <div class="discovery-results" aria-live="polite">
        {#if isSearching}<p class="discovery-message">Sedang mencari portofolio…</p>
        {:else if portfolioResults.length}
          <p class="discovery-result-count">{portfolioResults.length} portofolio ditemukan</p>
          <div class="discovery-result-grid">
            {#each portfolioResults as result (result.username)}
              <a class="discovery-result-card" href={`/${encodeURIComponent(result.username)}`}>
                {#if result.avatarUrl}<img src={avatarSource(result.avatarUrl)} alt="" loading="lazy" />{:else}<span class="discovery-avatar-fallback">{result.displayName.slice(0, 1).toUpperCase()}</span>{/if}
                <div class="discovery-result-copy"><strong>{result.displayName}</strong><span>@{result.username}</span>{#if result.occupation}<p>{result.occupation}</p>{:else if result.headline}<p>{result.headline}</p>{:else if result.bio}<p>{result.bio}</p>{/if}<div class="discovery-result-meta">{#if result.education}<span>Pendidikan · {result.education}</span>{/if}{#if result.location}<span><MapPin size={12} /> {result.location}</span>{/if}<span>{result.counts.projects} proyek{#if result.counts.certifications} · {result.counts.certifications} sertifikasi{/if}</span></div></div>
                <ArrowUpRight class="discovery-result-arrow" size={17} />
              </a>
            {/each}
          </div>
        {:else}<div class="discovery-empty"><span class="discovery-empty-icon"><Search size={19} /></span><strong>Belum ada portofolio yang cocok.</strong><p>Coba kata kunci lain, seperti nama atau skill.</p></div>{/if}
      </div>
    {/if}
  </section>

  <section class="features-section" id="fitur">
    <div class="section-intro"><span class="section-eyebrow">RUANG KERJA YANG LEBIH TERARAH</span><h2>Lebih sedikit yang tercecer.<br /><em>Lebih banyak yang selesai.</em></h2><p>Semua alat sederhana yang dibutuhkan untuk merawat ide dari rencana pertama sampai jadi karya.</p></div>
    <div class="feature-grid">
      {#each features as feature}
        <article class="feature-card"><div class="feature-card-top"><span class="feature-icon"><svelte:component this={feature.icon} size={19} strokeWidth={1.8} /></span><span class="feature-number">{feature.number}</span></div><h3>{feature.title}</h3><p>{feature.description}</p><div class="feature-underline"></div></article>
      {/each}
    </div>
  </section>

  <section class="workflow-section" id="cara-kerja">
    <div class="workflow-copy"><span class="section-eyebrow">MULAI DARI YANG KECIL</span><h2>Dari “nanti dikerjakan” jadi <em>selangkah lebih dekat.</em></h2><p>TaskFlow membantu menjaga fokus tetap pada hal yang penting: langkah berikutnya yang bisa kamu lakukan sekarang.</p><a href="/register" class="workflow-link">Buat ruang kerjamu <ArrowUpRight size={16} /></a></div>
    <div class="workflow-steps">
      {#each steps as step, index}
        <article class="workflow-step"><div class="step-marker"><span>{step.number}</span>{#if index < steps.length - 1}<i></i>{/if}</div><div><h3>{step.title}</h3><p>{step.description}</p></div></article>
      {/each}
    </div>
    <div class="workflow-decoration"><CalendarDays size={28} /><div><span>THIS WEEK</span><strong>Make room for progress.</strong><i><b></b></i></div><Clock3 size={18} /></div>
  </section>

  <section class="landing-cta">
    <div class="cta-sparkle sparkle-one"><Sparkles size={21} /></div><div class="cta-sparkle sparkle-two"><Sparkles size={14} /></div>
    <div class="cta-content"><span class="section-eyebrow">RUANGMU DIMULAI DI SINI</span><h2>Siap merapikan ide<br />dan mulai melangkah?</h2><p>Buat workspace-mu. Sisanya, satu langkah pada satu waktu.</p><a class="cta-button" href="/register">Mulai gratis sekarang <ArrowRight size={16} /></a><small>Sudah punya akun? <a href="/login">Masuk di sini</a></small></div>
  </section>

  <footer class="landing-footer"><a class="landing-brand" href="/" aria-label="TaskFlow"><span class="landing-brand-mark"><Command size={17} /></span><span>TaskFlow<span class="landing-brand-dot">.</span></span></a><span>Ruang untuk merawat proses, bukan hanya hasil.</span><div><a href="#fitur">Fitur</a><a href="/login">Masuk</a><a href="/register">Daftar</a></div><small>© {new Date().getFullYear()} TaskFlow</small></footer>
</main>

<style>
  :global(html) { scroll-behavior: smooth; }
  :global(body) { background: #fff; }
  :global(body:has(.landing-page)) { background: #fff; }
  .landing-page { --blue: #5575f5; --blue-dark: #405fe0; --ink: #191c2b; --muted: #777d90; --line: #e8eaf1; --soft-blue: #f5f7ff; overflow: hidden; color: var(--ink); background: #fff; font-family: 'DM Sans', sans-serif; }
  .landing-header { position: relative; z-index: 5; width: min(100% - 64px, 1220px); height: 78px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #eef0f5; }
  .landing-brand { display: inline-flex; align-items: center; gap: 9px; color: #202438; font-size: 21px; font-weight: 700; letter-spacing: -.9px; }
  .landing-brand-mark { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px; background: var(--blue); color: #fff; box-shadow: 0 5px 12px #5575f534; }
  .landing-brand-dot { color: #7188ff; }
  .landing-nav { position: absolute; left: 50%; display: flex; align-items: center; gap: 36px; transform: translateX(-50%); }
  .landing-nav a, .landing-login { color: #6f7588; font-size: 13px; transition: color .18s; }
  .landing-nav a:hover, .landing-login:hover { color: var(--blue-dark); }
  .landing-header-actions { display: flex; align-items: center; gap: 22px; }
  .landing-signup, .hero-primary, .cta-button { min-height: 42px; padding: 0 16px; display: inline-flex; align-items: center; justify-content: center; gap: 10px; border: 1px solid var(--blue); border-radius: 6px; background: var(--blue); color: #fff; font-size: 12px; font-weight: 600; box-shadow: 0 5px 12px #5575f522; transition: background .18s, transform .18s, box-shadow .18s; }
  .landing-signup:hover, .hero-primary:hover, .cta-button:hover { transform: translateY(-2px); background: var(--blue-dark); box-shadow: 0 8px 20px #5575f540; }
  .landing-menu-toggle, .landing-mobile-login { display: none; }
  .landing-hero { position: relative; width: min(100% - 64px, 1220px); min-height: 650px; margin: 0 auto; padding: 65px 0 77px; display: grid; grid-template-columns: minmax(340px, .82fr) minmax(0, 1.18fr); align-items: center; gap: 46px; }
  .hero-copy { position: relative; z-index: 1; padding-bottom: 23px; }
  .hero-eyebrow, .section-eyebrow { display: inline-flex; align-items: center; gap: 9px; color: #798095; font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: .11em; }
  .hero-eyebrow-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--blue); box-shadow: 0 0 0 4px #edf0ff; }
  .hero-copy h1 { max-width: 570px; margin: 24px 0 17px; color: #191c2b; font-size: clamp(48px, 5.1vw, 68px); line-height: 1.04; font-weight: 600; letter-spacing: -3.8px; }
  .hero-copy h1 span { color: var(--blue); }
  .hero-description { max-width: 465px; margin: 0; color: #777d8c; font-size: 15px; line-height: 1.8; }
  .hero-actions { margin-top: 26px; display: flex; align-items: center; flex-wrap: wrap; gap: 14px; }
  .hero-primary { min-height: 47px; padding: 0 18px; font-size: 13px; }
  .hero-secondary { min-height: 42px; padding: 0 7px; display: inline-flex; align-items: center; gap: 4px; color: #656c80; font-size: 12px; font-weight: 600; }
  .hero-secondary:hover { color: var(--blue); }
  .hero-reassurance { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 16px; color: #8b90a0; font-size: 10px; }
  .hero-reassurance span { display: inline-flex; align-items: center; gap: 5px; }
  .hero-reassurance :global(svg) { color: #6a83f4; }
  .hero-visual { position: relative; min-width: 0; padding: 18px 0 30px 12px; }
  .visual-glow { position: absolute; z-index: 0; inset: 8% -9% 3% 3%; border-radius: 50%; background: radial-gradient(ellipse, #e6ebff 0%, #f4f6ff 45%, #fff 72%); filter: blur(18px); }
  .dashboard-preview { position: relative; z-index: 1; min-height: 372px; overflow: hidden; display: grid; grid-template-columns: 118px minmax(0,1fr); border: 1px solid #e3e6ef; border-radius: 12px; background: #fff; box-shadow: 0 24px 70px #252d5418, 0 5px 15px #252d5409; transform: perspective(1200px) rotateY(-4deg) rotateX(1deg); transform-origin: center; }
  .preview-sidebar { min-height: 372px; padding: 18px 10px 12px; display: flex; flex-direction: column; gap: 5px; border-right: 1px solid #eef0f5; background: #fbfcff; }
  .preview-brand { margin-bottom: 19px; display: flex; align-items: center; gap: 6px; color: #2a2e42; font-size: 11px; font-weight: 700; }
  .preview-brand>span { width: 22px; height: 22px; display: grid; place-items: center; border-radius: 6px; background: var(--blue); color: #fff; }
  .preview-nav-item { height: 27px; padding: 0 8px; display: flex; align-items: center; gap: 8px; border-radius: 5px; color: #9096a6; font-size: 8px; }
  .preview-nav-item.active { background: var(--blue); color: #fff; }
  .preview-user { position: relative; margin-top: auto; display: flex; align-items: center; gap: 7px; border-top: 1px solid #eceef4; padding: 10px 2px 0; }
  .preview-user>span { width: 23px; height: 23px; display: grid; place-items: center; border-radius: 50%; background: #eaf0ff; color: #5976f4; font-size: 9px; font-weight: 700; }
  .preview-user i { width: 48px; height: 5px; border-radius: 6px; background: #e6e8ef; }
  .preview-main { min-width: 0; padding: 16px 17px 17px; }
  .preview-topline { display: flex; align-items: center; justify-content: space-between; color: #9ba0ae; font-size: 8px; }
  .preview-topline b { margin: 0 5px; color: #c2c5cf; font-weight: 400; }
  .preview-avatar { width: 23px; height: 23px; display: grid; place-items: center; border: 1px solid #dfe5f4; border-radius: 50%; background: #eff3ff; color: #5976f4; font-size: 9px; font-weight: 700; }
  .preview-heading { margin: 17px 0 11px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .preview-heading h2 { margin: 0 0 3px; color: #202438; font-size: 16px; font-weight: 700; letter-spacing: -.4px; }
  .preview-heading p { margin: 0; color: #9a9eac; font-size: 8px; }
  .preview-chip { padding: 6px 8px; display: inline-flex; align-items: center; gap: 5px; border: 1px solid #e8ebf5; border-radius: 20px; color: #747d9a; font-size: 7px; white-space: nowrap; }
  .preview-chip :global(svg) { color: #7188ef; }
  .preview-stat-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 7px; }
  .preview-stat { min-height: 75px; padding: 8px; display: flex; flex-direction: column; border: 1px solid #e7e9ef; border-radius: 6px; background: #fff; }
  .preview-stat>span { color: #606679; font-size: 7px; }
  .preview-stat>strong { margin-top: 6px; color: #22263a; font-size: 21px; line-height: 1; font-weight: 600; }
  .preview-stat>small { color: #a0a4b0; font-size: 7px; }
  .preview-content-grid { margin-top: 8px; display: grid; grid-template-columns: minmax(0,1fr); gap: 8px; align-items: start; }
  .preview-task-card { min-width: 0; padding: 9px 8px; border: 1px solid #e7e9ef; border-radius: 6px; background: #fff; }
  .preview-card-title { min-height: 19px; display: flex; align-items: flex-start; justify-content: space-between; gap: 4px; color: #34394b; font-size: 8px; font-weight: 600; }
  .preview-card-title>span { display: inline-flex; align-items: center; color: #7485e3; font-size: 6px; font-weight: 500; white-space: nowrap; }
  .preview-table-head, .preview-task-row { display: grid; grid-template-columns: minmax(0,1fr) 43px 52px; align-items: center; gap: 3px; }
  .preview-table-head { height: 20px; border-bottom: 1px solid #eceef3; color: #9297a5; font-size: 6px; }
  .preview-task-row { min-height: 40px; border-bottom: 1px solid #f0f1f5; color: #3f4352; font-size: 7px; }
  .preview-task-row:last-child { border-bottom: 0; }
  .preview-task-row>span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .preview-task-row .task-project-label { display: block; overflow: hidden; color: #a0a4b1; font-size: 5px; font-style: normal; text-overflow: ellipsis; }
  .preview-task-row>b { font-size: 6px; font-weight: 600; }
  .priority-high { color: #e54853; }.priority-medium { color: #d49413; }.priority-low { color: #2da882; }
  .preview-task-row>em { color: #666c7e; font-size: 6px; font-style: normal; }
  .floating-note { position: absolute; z-index: 2; right: -13px; bottom: 54px; padding: 10px 13px 10px 10px; display: flex; align-items: center; gap: 9px; border: 1px solid #e9ebf1; border-radius: 8px; background: #fff; box-shadow: 0 12px 30px #232a4618; }
  .floating-note-icon { width: 29px; height: 29px; display: grid; place-items: center; border-radius: 8px; background: #edf2ff; color: #5575f5; }
  .floating-note>span:last-child { display: flex; flex-direction: column; gap: 3px; }
  .floating-note b { color: #363b4d; font-size: 9px; font-weight: 600; }
  .floating-note small { color: #989dad; font-size: 8px; }
  .preview-caption { position: absolute; right: 4px; bottom: 8px; color: #9ba1b1; font-family: 'DM Mono', monospace; font-size: 7px; letter-spacing: .1em; }
  .preview-caption span { padding: 0 4px; color: #c1c5d0; }
  .hero-scroll { position: absolute; bottom: 19px; left: 50%; width: 22px; height: 32px; display: grid; justify-items: center; padding-top: 7px; border: 1px solid #e0e4f1; border-radius: 14px; }
  .hero-scroll span { width: 3px; height: 7px; border-radius: 4px; background: #8c9bea; animation: scroll-down 1.4s infinite; }
  @keyframes scroll-down { 0%,100%{transform:translateY(0);opacity:.5} 50%{transform:translateY(5px);opacity:1} }
  .landing-proofline { min-height: 91px; padding: 20px max(32px, calc((100% - 1220px)/2)); display: flex; align-items: center; justify-content: space-between; gap: 22px; border-top: 1px solid #eef0f5; border-bottom: 1px solid #eef0f5; background: #fbfcff; }
  .landing-proofline>span { color: #969bad; font-family: 'DM Mono', monospace; font-size: 8px; letter-spacing: .08em; }
  .landing-proofline>div { display: flex; align-items: center; gap: clamp(12px,2.8vw,34px); }
  .landing-proofline>div>span { display: inline-flex; align-items: center; gap: 7px; color: #5f667b; font-size: 10px; white-space: nowrap; }
  .landing-proofline :global(svg) { color: #7187ed; }
  .landing-proofline i { width: 3px; height: 3px; border-radius: 50%; background: #c6cad5; }
  .discovery-section { width: min(100% - 64px, 1120px); margin: 0 auto; padding: 88px 0 92px; border-bottom: 1px solid #eef0f5; }
  .discovery-intro { max-width: 660px; margin-bottom: 27px; }
  .discovery-intro h2 { margin: 14px 0 10px; color: #202335; font-size: clamp(33px, 4vw, 45px); line-height: 1.13; font-weight: 600; letter-spacing: -1.8px; }
  .discovery-intro h2 em { color: var(--blue); font-family: 'Newsreader', serif; font-weight: 400; }
  .discovery-intro>p { margin: 0; color: #858a99; font-size: 13px; line-height: 1.8; }
  .discovery-search { min-height: 64px; padding: 8px 9px 8px 19px; display: flex; align-items: center; gap: 13px; border: 1px solid #e4e7f0; border-radius: 10px; background: #fff; box-shadow: 0 9px 30px #28335d0b; color: #8590aa; }
  .discovery-search:focus-within { border-color: #aebcf8; box-shadow: 0 0 0 3px #617af014, 0 9px 30px #28335d0b; }
  .discovery-search> :global(svg) { flex: 0 0 auto; }
  .discovery-search input { width: 100%; min-width: 0; height: 44px; border: 0; outline: 0; background: transparent; color: #34394b; font: inherit; font-size: 13px; }
  .discovery-search input::placeholder { color: #a3a8b7; }
  .discovery-search button { min-height: 43px; padding: 0 17px; display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; gap: 8px; border: 1px solid var(--blue); border-radius: 7px; background: var(--blue); color: #fff; font: inherit; font-size: 11px; font-weight: 600; cursor: pointer; transition: background .16s, transform .16s; }
  .discovery-search button:hover:not(:disabled) { background: #4b63d5; transform: translateY(-1px); }
  .discovery-search button:disabled { opacity: .68; cursor: wait; }
  :global(.search-spinner) { animation: search-spin .8s linear infinite; }
  @keyframes search-spin { to { transform: rotate(360deg); } }
  .discovery-message { margin: 14px 0 0; color: #777f96; font-size: 11px; }
  .error-message { color: #bd4b59; }
  .discovery-results { margin-top: 24px; }
  .discovery-result-count { margin: 0 0 11px; color: #858a99; font-size: 10px; }
  .discovery-result-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; }
  .discovery-result-card { min-width: 0; min-height: 110px; padding: 17px; display: flex; align-items: flex-start; gap: 13px; border: 1px solid #e9ebf2; border-radius: 9px; background: #fff; color: inherit; text-decoration: none; transition: border-color .16s, box-shadow .16s, transform .16s; }
  .discovery-result-card:hover { border-color: #cbd4fc; box-shadow: 0 9px 24px #2936600d; transform: translateY(-2px); }
  .discovery-result-card>img, .discovery-avatar-fallback { width: 43px; height: 43px; flex: 0 0 43px; border-radius: 50%; object-fit: cover; }
  .discovery-avatar-fallback { display: grid; place-items: center; background: #eef2ff; color: #5d75e8; font-size: 16px; font-weight: 700; }
  .discovery-result-copy { min-width: 0; flex: 1; display: flex; flex-direction: column; align-items: flex-start; }
  .discovery-result-copy>strong { max-width: 100%; overflow: hidden; color: #34394b; font-size: 12px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
  .discovery-result-copy>span { margin-top: 3px; color: #9398a7; font-size: 10px; }
  .discovery-result-copy>p { display: -webkit-box; margin: 9px 0 0; overflow: hidden; color: #73798b; font-size: 10px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .discovery-result-meta { width: 100%; margin-top: 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; color: #9196a5; font-size: 8px; }
  .discovery-result-meta span { display: inline-flex; align-items: center; gap: 3px; }
  :global(.discovery-result-arrow) { flex: 0 0 auto; color: #97a2d8; }
  .discovery-empty { min-height: 145px; padding: 24px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1px dashed #e0e4f0; border-radius: 9px; background: #fbfcff; text-align: center; }
  .discovery-empty-icon { width: 36px; height: 36px; margin-bottom: 11px; display: grid; place-items: center; border-radius: 50%; background: #f0f3ff; color: #7185e5; }
  .discovery-empty strong { color: #4e5365; font-size: 11px; font-weight: 600; }
  .discovery-empty p { margin: 5px 0 0; color: #9297a5; font-size: 10px; }
  .features-section { width: min(100% - 64px, 1120px); margin: 0 auto; padding: 105px 0 112px; }
  .section-intro { max-width: 660px; margin-bottom: 42px; }
  .section-intro h2, .workflow-copy h2 { margin: 16px 0 12px; color: #202335; font-size: clamp(34px, 4vw, 48px); line-height: 1.13; font-weight: 600; letter-spacing: -2px; }
  .section-intro h2 em, .workflow-copy h2 em { color: var(--blue); font-family: 'Newsreader', serif; font-weight: 400; }
  .section-intro>p, .workflow-copy>p { max-width: 550px; margin: 0; color: #858a99; font-size: 13px; line-height: 1.8; }
  .feature-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); border-top: 1px solid var(--line); border-left: 1px solid var(--line); }
  .feature-card { position: relative; min-height: 190px; padding: 23px 22px 20px; overflow: hidden; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); background: #fff; transition: background .2s; }
  .feature-card:hover { background: #fafbff; }
  .feature-card-top { display: flex; align-items: center; justify-content: space-between; }
  .feature-icon { width: 36px; height: 36px; display: grid; place-items: center; border: 1px solid #e1e7ff; border-radius: 9px; background: #f2f5ff; color: #607af0; }
  .feature-number { color: #b0b4c0; font-family: 'DM Mono', monospace; font-size: 9px; }
  .feature-card h3 { margin: 19px 0 7px; color: #313548; font-size: 14px; font-weight: 600; letter-spacing: -.2px; }
  .feature-card p { max-width: 290px; margin: 0; color: #878c9b; font-size: 11px; line-height: 1.7; }
  .feature-underline { position: absolute; bottom: 0; left: 22px; width: 0; height: 2px; background: var(--blue); transition: width .2s; }
  .feature-card:hover .feature-underline { width: 40px; }
  .workflow-section { position: relative; width: min(100% - 64px, 1120px); min-height: 425px; margin: 0 auto 105px; padding: 61px 65px; display: grid; grid-template-columns: 1fr .85fr; align-items: center; gap: 55px; overflow: hidden; border: 1px solid #e4e8f5; border-radius: 13px; background: linear-gradient(118deg,#f7f8ff 0%,#fbfcff 62%,#f1f5ff 100%); }
  .workflow-copy h2 { max-width: 500px; font-size: clamp(33px,3.5vw,43px); }
  .workflow-copy>p { max-width: 440px; }
  .workflow-link { margin-top: 22px; display: inline-flex; align-items: center; gap: 8px; color: #536fe8; font-size: 12px; font-weight: 600; }
  .workflow-link:hover { color: #354fc1; }
  .workflow-steps { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 0; }
  .workflow-step { min-height: 79px; display: grid; grid-template-columns: 43px 1fr; gap: 14px; }
  .step-marker { position: relative; display: flex; justify-content: center; }
  .step-marker span { position: relative; z-index: 1; width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid #dce3ff; border-radius: 50%; background: #fff; color: #6178e9; font-family: 'DM Mono',monospace; font-size: 9px; }
  .step-marker i { position: absolute; top: 33px; bottom: 0; left: 50%; width: 1px; background: #dbe1f5; }
  .workflow-step h3 { margin: 3px 0 5px; color: #33384b; font-size: 13px; font-weight: 600; }
  .workflow-step p { margin: 0; color: #8a8fa0; font-size: 10px; line-height: 1.6; }
  .workflow-decoration { position: absolute; right: 36px; bottom: 0; display: flex; align-items: center; gap: 14px; color: #dbe2ff; opacity: .55; transform: translateY(12px); }
  .workflow-decoration>div { width: 185px; height: 82px; padding: 14px; display: flex; flex-direction: column; gap: 7px; border: 1px solid #dfe5fb; border-bottom: 0; border-radius: 8px 8px 0 0; background: #fff; }
  .workflow-decoration span { color: #9da8d0; font-family: 'DM Mono',monospace; font-size: 7px; letter-spacing: .08em; }
  .workflow-decoration strong { color: #6f799e; font-size: 9px; font-weight: 500; }
  .workflow-decoration i { height: 4px; overflow: hidden; border-radius: 5px; background: #edf0f9; }
  .workflow-decoration i b { width: 58%; height: 100%; display: block; background: #8ea0f4; }
  .landing-cta { position: relative; width: min(100% - 64px, 1120px); min-height: 370px; margin: 0 auto 83px; padding: 54px 25px; display: grid; place-items: center; overflow: hidden; border-radius: 14px; background: radial-gradient(ellipse at 50% 115%,#7790ff 0%,#607cf4 35%,#4c68df 100%); color: #fff; text-align: center; }
  .landing-cta:before, .landing-cta:after { position: absolute; width: 340px; height: 340px; border: 1px solid #ffffff20; border-radius: 50%; content: ''; }
  .landing-cta:before { top: -243px; left: -105px; }.landing-cta:after { right: -110px; bottom: -250px; }
  .cta-content { position: relative; z-index: 1; }
  .cta-content .section-eyebrow { color: #e4e9ff; }
  .cta-content h2 { margin: 14px 0 10px; color: #fff; font-size: clamp(34px,4.5vw,48px); line-height: 1.12; font-weight: 600; letter-spacing: -1.8px; }
  .cta-content>p { margin: 0; color: #e4e9ff; font-size: 12px; }
  .cta-button { min-height: 45px; margin-top: 22px; border-color: #fff; background: #fff; color: #4d68dc; box-shadow: 0 8px 22px #253da333; }
  .cta-button:hover { border-color: #f2f4ff; background: #f2f4ff; color: #3d55c5; }
  .cta-content>small { margin-top: 13px; display: block; color: #e4e9ff; font-size: 10px; }
  .cta-content>small a { color: #fff; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
  .cta-sparkle { position: absolute; display: grid; place-items: center; color: #ffffff55; }.sparkle-one { top: 48px; left: 12%; }.sparkle-two { right: 15%; bottom: 58px; }
  .landing-footer { width: min(100% - 64px, 1220px); min-height: 90px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 18px; border-top: 1px solid #eceef4; }
  .landing-footer .landing-brand { font-size: 16px; }.landing-footer .landing-brand-mark { width: 28px; height: 28px; border-radius: 8px; }.landing-footer .landing-brand-mark :global(svg) { width: 15px; }
  .landing-footer>span { color: #9297a5; font-size: 10px; }
  .landing-footer>div { display: flex; gap: 19px; }.landing-footer>div a { color: #777d8c; font-size: 10px; }.landing-footer>div a:hover { color: var(--blue); }
  .landing-footer>small { color: #a0a4b0; font-size: 9px; }
  @media (min-width: 1500px) { .landing-hero { min-height: 710px; }.dashboard-preview { transform: perspective(1400px) rotateY(-4deg) rotateX(1deg) scale(1.04); } }
  @media (max-width: 1000px) { .landing-hero { min-height: 590px; grid-template-columns: minmax(300px,.88fr) minmax(0,1.12fr); gap: 24px; }.hero-copy h1 { font-size: clamp(44px,5.2vw,58px); letter-spacing: -3px; }.dashboard-preview { grid-template-columns: 96px minmax(0,1fr); }.preview-sidebar { padding-right: 7px; padding-left: 7px; }.preview-main { padding-right: 11px; padding-left: 11px; }.floating-note { right: -6px; }.workflow-section { padding: 48px 40px; gap: 28px; } }
  @media (max-width: 760px) { .landing-header { width: min(100% - 38px, 600px); height: 68px; }.landing-nav { position: absolute; top: 68px; right: -19px; left: -19px; padding: 9px 20px 16px; display: none; align-items: stretch; flex-direction: column; gap: 0; border-bottom: 1px solid #e8eaf1; background: #fff; box-shadow: 0 14px 22px #2029440c; transform: none; }.landing-nav.open { display: flex; }.landing-nav>a { min-height: 43px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f0f1f5; }.landing-nav>a:last-child { border-bottom: 0; }.landing-mobile-login { display: inline-flex !important; color: var(--blue) !important; font-weight: 600; }.landing-header-actions { margin-left: auto; margin-right: 12px; gap: 14px; }.landing-menu-toggle { width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid #e8eaf1; border-radius: 7px; background: #fff; color: #626a80; }.landing-hero { width: min(100% - 40px, 620px); padding: 54px 0 68px; grid-template-columns: 1fr; gap: 33px; }.hero-copy { padding-bottom: 0; }.hero-copy h1 { max-width: 570px; font-size: clamp(48px,8.5vw,65px); }.hero-description { max-width: 530px; }.hero-visual { padding: 8px 9px 30px 0; }.dashboard-preview { min-height: 370px; transform: none; }.preview-sidebar { min-height: 370px; }.floating-note { right: -1px; bottom: 53px; }.preview-caption { right: 8px; }.hero-scroll { display: none; }.landing-proofline { min-height: 0; padding: 21px 22px; align-items: flex-start; flex-direction: column; gap: 15px; }.landing-proofline>div { width: 100%; justify-content: space-between; gap: 7px; }.landing-proofline>div>span { gap: 5px; font-size: 9px; }.landing-proofline>div>span :global(svg) { width: 14px; }.landing-proofline i { display: none; }.discovery-section, .features-section, .workflow-section, .landing-cta { width: min(100% - 40px, 620px); }.discovery-section { padding: 66px 0 70px; }.discovery-result-grid { grid-template-columns: 1fr; }.features-section { padding: 78px 0 82px; }.feature-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }.feature-card { min-height: 184px; padding: 19px 17px; }.feature-underline { left: 17px; }.workflow-section { min-height: 0; margin-bottom: 78px; padding: 40px 28px 48px; grid-template-columns: 1fr; gap: 30px; }.workflow-steps { max-width: 440px; }.workflow-decoration { right: 18px; opacity: .35; }.landing-cta { min-height: 340px; margin-bottom: 54px; }.landing-footer { width: min(100% - 40px, 620px); padding: 17px 0; flex-wrap: wrap; }.landing-footer>span { order: 2; width: calc(100% - 125px); }.landing-footer>small { order: 3; }.landing-footer>div { margin-left: auto; } }
  @media (max-width: 480px) { .landing-header { width: calc(100% - 32px); }.landing-brand { gap: 7px; font-size: 19px; }.landing-brand-mark { width: 31px; height: 31px; }.landing-header-actions { gap: 9px; margin-right: 8px; }.landing-login { font-size: 11px; }.landing-signup { min-height: 35px; padding: 0 9px; gap: 5px; font-size: 10px; }.landing-signup :global(svg) { width: 13px; }.landing-menu-toggle { width: 31px; height: 31px; }.landing-hero { width: calc(100% - 36px); padding-top: 44px; gap: 24px; }.hero-eyebrow { font-size: 7px; letter-spacing: .08em; }.hero-copy h1 { margin-top: 20px; font-size: clamp(43px,12vw,57px); letter-spacing: -2.8px; }.hero-description { font-size: 13px; }.hero-actions { margin-top: 21px; gap: 7px; }.hero-primary { min-height: 43px; padding: 0 12px; font-size: 11px; }.hero-secondary { font-size: 11px; }.hero-reassurance { flex-direction: column; gap: 8px; font-size: 9px; }.hero-visual { margin: 0 -5px; padding-right: 0; }.dashboard-preview { grid-template-columns: 72px minmax(0,1fr); min-height: 310px; border-radius: 9px; }.preview-sidebar { min-height: 310px; padding: 12px 5px 8px; }.preview-brand { gap: 4px; font-size: 8px; }.preview-brand>span { width: 18px; height: 18px; }.preview-nav-item { height: 24px; padding: 0 4px; gap: 4px; font-size: 6px; }.preview-nav-item :global(svg) { width: 11px; }.preview-main { padding: 11px 8px; }.preview-heading { margin: 12px 0 8px; }.preview-heading h2 { font-size: 12px; }.preview-heading p { font-size: 6px; }.preview-chip { padding: 5px; font-size: 0; }.preview-chip :global(svg) { width: 12px; }.preview-stat-grid { gap: 4px; }.preview-stat { min-height: 65px; padding: 6px 5px; }.preview-stat>span { font-size: 5px; }.preview-stat>strong { font-size: 18px; }.preview-content-grid { grid-template-columns: minmax(0,1fr); gap: 5px; }.preview-task-card { padding: 7px 5px; }.preview-card-title { font-size: 6px; }.preview-card-title>span { font-size: 5px; }.preview-table-head, .preview-task-row { grid-template-columns: minmax(0,1fr) 32px 40px; gap: 2px; }.preview-table-head { font-size: 5px; }.preview-task-row { min-height: 36px; font-size: 6px; }.preview-task-row>b, .preview-task-row>em { font-size: 5px; }.preview-user>span { width: 19px; height: 19px; }.floating-note { right: -7px; bottom: 51px; padding: 7px; gap: 5px; }.floating-note-icon { width: 24px; height: 24px; }.floating-note b { font-size: 7px; }.floating-note small { font-size: 6px; }.preview-caption { font-size: 6px; }.landing-proofline { padding: 18px; }.landing-proofline>span { font-size: 7px; }.landing-proofline>div { flex-wrap: wrap; justify-content: flex-start; column-gap: 15px; row-gap: 11px; }.landing-proofline>div>span { font-size: 8px; }.discovery-section, .features-section, .workflow-section, .landing-cta { width: calc(100% - 36px); }.discovery-section { padding: 56px 0 60px; }.discovery-intro h2 { font-size: 33px; letter-spacing: -1.5px; }.discovery-search { min-height: 56px; padding: 6px 6px 6px 12px; gap: 8px; }.discovery-search input { font-size: 11px; }.discovery-search button { min-height: 40px; padding: 0 10px; gap: 5px; font-size: 9px; }.discovery-result-card { padding: 13px; gap: 10px; }.discovery-result-card>img, .discovery-avatar-fallback { width: 37px; height: 37px; flex-basis: 37px; }.features-section { padding: 66px 0 70px; }.section-intro { margin-bottom: 28px; }.section-intro h2, .workflow-copy h2 { font-size: 34px; letter-spacing: -1.6px; }.section-intro>p, .workflow-copy>p { font-size: 12px; }.feature-grid { grid-template-columns: 1fr; }.feature-card { min-height: 157px; padding: 17px; }.feature-card h3 { margin-top: 13px; }.workflow-section { margin-bottom: 60px; padding: 32px 21px 41px; }.workflow-step { min-height: 74px; }.workflow-decoration { right: 7px; transform: translateY(30px); }.landing-cta { min-height: 330px; margin-bottom: 40px; padding-right: 18px; padding-left: 18px; }.cta-content h2 { font-size: 35px; }.cta-content>p { max-width: 280px; margin: auto; font-size: 11px; line-height: 1.6; }.sparkle-one { left: 8%; }.sparkle-two { right: 8%; }.landing-footer { width: calc(100% - 36px); gap: 12px; }.landing-footer>span { font-size: 9px; }.landing-footer>div { gap: 12px; }.landing-footer>div a { font-size: 9px; }.landing-footer>small { font-size: 8px; } }
  @media (prefers-reduced-motion: reduce) { :global(html) { scroll-behavior: auto; } *, *:before, *:after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; } }
</style>
