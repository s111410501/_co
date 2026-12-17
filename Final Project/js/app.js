(function () {
  const DATA = window.COURSE_DATA;
  const { escapeHtml, renderMarkdown, renderCodeTable } = window.MarkdownKit;
  const { mountLab } = window.InteractiveLabs;

  const state = {
    view: 'home',
    courseId: null,
    unitId: null,
    activeTab: 'readme',
    activeFileIdx: 0,
    overviewFilter: 'all',
    presentMode: false,
    sfxEnabled: false,
    lbZoom: 1,
  };

  /* =========================================================
     AUDIO: Mechanical Key-Click (Optional)
     ========================================================= */
  let audioCtx = null;
  function playClick(freq = 640) {
    if (!state.sfxEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.035);
      gain.gain.setValueAtTime(0.07, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.042);
    } catch (_) {}
  }

  /* =========================================================
     CINEMATIC STUDIO BOOT CURTAIN
     ========================================================= */
  function runBootCurtain() {
    const curtain = document.getElementById('boot-curtain');
    const pctEl = document.getElementById('boot-pct');
    const fill = document.getElementById('boot-bar-fill');
    const status = document.getElementById('boot-status');
    if (!curtain) return;

    const steps = [
      [28, 'LOADING ALG-1151 (14 WKS)...'],
      [64, 'LOADING CO-1151 (CH 01–12)...'],
      [100, 'SYSTEM READY // ENTER'],
    ];
    let idx = 0;
    const timer = setInterval(() => {
      if (idx < steps.length) {
        const [p, msg] = steps[idx++];
        pctEl.textContent = String(p).padStart(2, '0') + '%';
        fill.style.width = p + '%';
        status.textContent = msg;
      } else {
        clearInterval(timer);
        setTimeout(() => {
          curtain.classList.add('done');
          document.body.classList.remove('is-booting');
        }, 160);
      }
    }, 140);
  }

  /* =========================================================
     BACKGROUND LOGIC PARTICLE CANVAS
     ========================================================= */
  function initLogicCanvas() {
    const canvas = document.getElementById('logic-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const glyphs = ['0', '1', 'λ', '⊕', '∧', '¬', '0x', '∑'];
    let W = 0, H = 0;
    const mouse = { x: -999, y: -999 };
    const nodes = [];

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      const target = Math.min(48, Math.floor((W * H) / 28000));
      while (nodes.length < target) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.38,
          vy: (Math.random() - 0.5) * 0.38,
          g: glyphs[Math.floor(Math.random() * glyphs.length)],
          yellow: Math.random() < 0.24,
        });
      }
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    resize();

    function frame() {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 135) {
            ctx.strokeStyle = `rgba(255,255,255,${(1 - d / 135) * 0.09})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (dm < 170) {
          ctx.strokeStyle = `rgba(248,230,0,${(1 - dm / 170) * 0.28})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }

        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillStyle = a.yellow ? 'rgba(248,230,0,0.42)' : 'rgba(255,255,255,0.24)';
        ctx.fillText(a.g, a.x, a.y);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* =========================================================
     MORPHING CUSTOM CURSOR (GAZE DIFFERENCE DOT -> LABEL ORB)
     ========================================================= */
  function initCustomCursor() {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const cursor = document.getElementById('custom-cursor');
    const label = document.getElementById('cursor-label');
    if (!cursor) return;

    let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
    let cx = tx, cy = ty;

    document.addEventListener('mousemove', e => {
      tx = e.clientX;
      ty = e.clientY;
      cursor.classList.add('visible');

      const hit = e.target.closest('.cursor-target');
      if (hit && hit.dataset.cursor) {
        label.textContent = hit.dataset.cursor;
        cursor.classList.add('expanded');
      } else {
        cursor.classList.remove('expanded');
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => cursor.classList.remove('visible'));

    function loop() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursor.style.left = cx + 'px';
      cursor.style.top = cy + 'px';
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* =========================================================
     HERO WORD CYCLER, 3D CARD TILT, REVEAL & SCROLL TOP RING
     ========================================================= */
  function initEditorialMotion() {
    const cycleWord = (elId, words, intervalMs) => {
      const el = document.getElementById(elId);
      if (!el) return;
      let idx = 0;
      setInterval(() => {
        el.classList.add('cycling');
        setTimeout(() => {
          idx = (idx + 1) % words.length;
          el.textContent = words[idx];
          el.classList.remove('cycling');
        }, 320);
      }, intervalMs);
    };
    cycleWord('hero-cycle-word', ['detail', 'algorithms', 'architecture', 'logic'], 2900);
    cycleWord('pillar-cycle-word', ['Systems', 'Algorithms', 'Circuits', 'Compilers'], 3200);

    // 3D Tilt on Course Portals
    document.querySelectorAll('.tilt-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -5;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 5;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });

    // Scroll Reveal Observer
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) en.target.classList.add('in-view');
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));

    // Scroll Top Button + Header Scroll State + Circular Ring Progress
    const topBtn = document.getElementById('btn-scroll-top');
    const ring = document.getElementById('top-ring-progress');
    const header = document.getElementById('studio-header');
    const circumference = 2 * Math.PI * 29; // ~182.2

    function onScroll() {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, y / max);
      if (ring) ring.style.strokeDashoffset = String(circumference * (1 - pct));
      if (topBtn) topBtn.classList.toggle('show', y > 260);
      if (header) header.classList.toggle('scrolled', y > 40);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (topBtn) {
      topBtn.addEventListener('click', () => {
        playClick(760);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /* =========================================================
     HOME STATS & NAVIGATION
     ========================================================= */
  function hydrateHomeStats() {
    const alg = DATA.courses.alg.stats;
    const co = DATA.courses.co.stats;
    document.getElementById('stat-alg-units').textContent = alg.units;
    document.getElementById('stat-alg-files').textContent = alg.codeFiles;
    document.getElementById('stat-alg-docs').textContent = alg.docs;
    document.getElementById('stat-alg-labs').textContent = alg.labs;

    document.getElementById('stat-co-units').textContent = co.units;
    document.getElementById('stat-co-files').textContent = co.codeFiles;
    document.getElementById('stat-co-imgs').textContent = co.images;
    document.getElementById('stat-co-labs').textContent = co.labs;
  }

  function syncHash() {
    let h = '#home';
    if (state.view === 'course' && state.courseId) {
      h = state.unitId ? `#${state.courseId}/${state.unitId}` : `#${state.courseId}`;
    }
    if (window.location.hash !== h) history.replaceState(null, '', h);
  }

  function updateHeaderNavState() {
    document.querySelectorAll('[data-nav-action="home"]').forEach(b => {
      b.classList.toggle('active', state.view === 'home');
    });
    document.querySelectorAll('[data-switch-course]').forEach(b => {
      b.classList.toggle('active', state.view === 'course' && b.dataset.switchCourse === state.courseId);
    });
  }

  function goHome() {
    playClick(480);
    state.view = 'home';
    state.courseId = null;
    state.unitId = null;
    setPresentMode(false);
    document.body.classList.remove('theme-alg', 'theme-co');
    document.body.classList.add('theme-home');
    document.getElementById('view-home').classList.remove('hidden');
    document.getElementById('view-course').classList.add('hidden');
    document.getElementById('search-wrap').classList.add('hidden');
    document.getElementById('btn-present-mode').classList.add('hidden');
    updateHeaderNavState();
    syncHash();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openCourse(courseId, unitId = null, preferredTab = null) {
    if (!DATA.courses[courseId]) return;
    playClick(720);
    const switchingCourse = state.courseId !== courseId;
    state.view = 'course';
    state.courseId = courseId;
    state.unitId = unitId;
    state.activeFileIdx = 0;
    if (switchingCourse) state.overviewFilter = 'all';

    if (unitId) {
      const unit = DATA.courses[courseId].units.find(u => u.id === unitId);
      if (unit) {
        state.activeTab = preferredTab || (unit.readme ? 'readme' : (unit.files.length ? 'code' : 'gallery'));
      }
    }

    document.body.classList.remove('theme-home', 'theme-alg', 'theme-co');
    document.body.classList.add(courseId === 'alg' ? 'theme-alg' : 'theme-co');

    document.getElementById('view-home').classList.add('hidden');
    document.getElementById('view-course').classList.remove('hidden');
    document.getElementById('search-wrap').classList.remove('hidden');
    document.getElementById('btn-present-mode').classList.remove('hidden');

    updateHeaderNavState();
    renderSidebar();
    if (state.unitId) renderUnitView();
    else renderCourseOverview();
    updatePresentationBar();
    syncHash();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* =========================================================
     SIDEBAR HARDWARE RAIL
     ========================================================= */
  function renderSidebar() {
    const course = DATA.courses[state.courseId];
    document.getElementById('sidebar-badge').textContent = `MODULE ${course.slot} // ${course.code}`;
    document.getElementById('sidebar-name').textContent = course.name;
    document.getElementById('sidebar-en').textContent = course.enName.toLowerCase();
    document.getElementById('sidebar-repo-link').href = course.repoUrl;
    document.getElementById('sidebar-issues-link').href = course.issuesUrl;

    const listEl = document.getElementById('sidebar-list');
    const midtermUnits = course.units.filter(u => u.phase === 'midterm');
    const finalUnits = course.units.filter(u => u.phase === 'final');

    const renderUnitKey = u => {
      const pills = [];
      if (u.files.length) pills.push(`<span class="uk-pill">${u.files.length}F</span>`);
      if (u.images.length) pills.push(`<span class="uk-pill">IMG</span>`);
      if (u.labId) pills.push(`<span class="uk-pill pill-lab">LAB</span>`);
      return `
        <button class="unit-key cursor-target ${state.unitId === u.id ? 'active' : ''}" data-unit-id="${u.id}" data-cursor="open">
          <div class="uk-top">
            <span class="uk-addr">${u.code} · ${u.weekLabel.split(' · ')[0]}</span>
            <span class="uk-badges">${pills.join('')}</span>
          </div>
          <div class="uk-title">${escapeHtml(u.shortTitle)}</div>
        </button>
      `;
    };

    listEl.innerHTML = `
      <button class="unit-key cursor-target ${state.unitId === null ? 'active' : ''}" data-unit-id="__overview__" data-cursor="all">
        <div class="uk-top">
          <span class="uk-addr">0x00 · OVERVIEW</span>
          <span class="uk-badges"><span class="uk-pill">總覽</span></span>
        </div>
        <div class="uk-title">課程總架構與全部單元</div>
      </button>

      <div class="side-section-label">MIDTERM // 期中篇 (${midtermUnits.length})</div>
      ${midtermUnits.map(renderUnitKey).join('')}

      <div class="side-section-label">FINAL // 期末篇 (${finalUnits.length})</div>
      ${finalUnits.map(renderUnitKey).join('')}
    `;

    listEl.querySelectorAll('.unit-key').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.unitId;
        openCourse(state.courseId, uid === '__overview__' ? null : uid);
      });
    });

    const activeBtn = listEl.querySelector('.unit-key.active');
    if (activeBtn) activeBtn.scrollIntoView({ block: 'nearest' });
  }

  /* =========================================================
     COURSE OVERVIEW (EDITORIAL HERO + FILTER PILLS + MASONRY)
     ========================================================= */
  function renderCourseOverview() {
    const course = DATA.courses[state.courseId];
    const vp = document.getElementById('course-viewport');

    const roadmapLayers = state.courseId === 'co'
      ? [
          { num: 'LAYER 5', name: 'OS + Compiler (Ch 10–12)', sub: 'Jack 物件導向語言編譯器 (jack_compiler.py) + Jack 八大作業系統模組', jump: 'co-w12' },
          { num: 'LAYER 4', name: 'VM 虛擬機 + Assembler (Ch 6–8)', sub: '堆疊機 VM 翻譯器 (即時互動網頁版) + Two-Pass Hack 組譯器 (assembler.py)', jump: 'co-w11' },
          { num: 'LAYER 3', name: 'Machine: CPU + Memory + ISA (Ch 4–5)', sub: 'Hack 組合語言 (Mult/Fill)、手繪 CPU 電路圖、Computer.hdl 完整計算機', jump: 'co-w07' },
          { num: 'LAYER 2', name: '時序邏輯與記憶體金字塔 (Ch 3)', sub: 'DFF → Bit → Register → RAM8 → RAM64 → RAM512 → RAM4K → RAM16K + PC', jump: 'co-w04' },
          { num: 'LAYER 1', name: '邏輯閘與 16-bit ALU (Ch 1–2)', sub: '從單一 Nand 閘打造 15 顆基礎閘、加法器、16-bit ALU 與迪摩根證明', jump: 'co-w03' },
        ]
      : [
          { num: 'STAGE 4', name: '計算理論與形式化驗證 (W12–W14)', sub: '自動機、圖靈機、停機問題 → Lean 4 型別證明 → Lean 4 重構 λ-演算', jump: 'alg-w14' },
          { num: 'STAGE 3', name: '最佳化、狀態搜尋與隨機演算法 (W08–W11)', sub: 'TSP 五種最佳化、DFS/BFS/A*/IC 繞線五大搜尋問題、蒙地卡羅百維積分', jump: 'alg-w08' },
          { num: 'STAGE 2', name: '遞迴、函數式、λ-演算與動態規劃 (W05–W07)', sub: '河內塔雙解、符號微分、純 FP 排序、λ-演算解譯器、LCS DP vs 暴力', jump: 'alg-w06' },
          { num: 'STAGE 1', name: '複雜度分析、查表、暴力與迭代 (W01–W04)', sub: '2ⁿ 四法實測、遞迴方程式手寫推導、SAT 真值表求解器、不動點迭代法', jump: 'alg-w01' },
        ];

    const filters = [
      { id: 'all', label: `ALL (${course.units.length})` },
      { id: 'midterm', label: `期中篇 MIDTERM (${course.units.filter(u => u.phase === 'midterm').length})` },
      { id: 'final', label: `期末篇 FINAL (${course.units.filter(u => u.phase === 'final').length})` },
      { id: 'lab', label: `⚡ 互動實驗室 (${course.units.filter(u => u.labId).length})` },
      { id: 'gallery', label: `🖼️ 手寫與電路圖 (${course.units.filter(u => u.images.length).length})` },
    ];

    const filtered = course.units.filter(u => {
      if (state.overviewFilter === 'midterm') return u.phase === 'midterm';
      if (state.overviewFilter === 'final') return u.phase === 'final';
      if (state.overviewFilter === 'lab') return Boolean(u.labId);
      if (state.overviewFilter === 'gallery') return u.images.length > 0;
      return true;
    });

    vp.innerHTML = `
      <section class="ov-hero">
        <div class="eyebrow">MODULE ${course.slot} // ${course.code} · 115 學年上學期</div>
        <h1 class="ov-display">
          ${escapeHtml(course.name)} <em class="serif-accent">${escapeHtml(course.enName.toLowerCase())}</em>
        </h1>
        <p class="ov-tagline">${escapeHtml(course.tagline)}</p>
        <div class="ov-actions">
          <button class="studio-btn studio-btn-yellow cursor-target" id="ov-start-first" data-cursor="go">▶ 從第一個單元開始介紹</button>
          <button class="studio-btn cursor-target" id="ov-start-present" data-cursor="play">▣ 進入簡報聚焦模式</button>
          <a class="studio-btn" href="${course.repoUrl}" target="_blank" rel="noopener">GitHub 學生專案 ↗</a>
          <a class="studio-btn" href="${course.issuesUrl}" target="_blank" rel="noopener">GitHub 老師每週作業 ↗</a>
        </div>
      </section>

      <section class="arch-block">
        <h2 class="block-label">${state.courseId === 'co' ? '01 // ARCHITECTURE STACK — 計算機五層架構（點擊直達單元）' : '01 // KNOWLEDGE ROADMAP — 演算法四階段脈絡（點擊直達單元）'}</h2>
        <div class="stack-rows">
          ${roadmapLayers.map(l => `
            <div class="stack-row cursor-target" data-jump-unit="${l.jump}" data-cursor="jump" tabindex="0" role="button">
              <span class="sr-num">${l.num}</span>
              <div>
                <div class="sr-name">${escapeHtml(l.name)}</div>
                <div class="sr-sub">${escapeHtml(l.sub)}</div>
              </div>
              <span class="sr-arrow">OPEN →</span>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="arch-block">
        <h2 class="block-label">02 // THAT'S OUR WORK — 全部週次單元作品牆</h2>
        <div class="filter-pills">
          ${filters.map(f => `
            <button class="filter-pill cursor-target ${state.overviewFilter === f.id ? 'active' : ''}" data-filter="${f.id}" data-cursor="filter">
              ${f.label}
            </button>
          `).join('')}
        </div>

        <div class="work-masonry">
          ${filtered.map(u => {
            const thumbHtml = u.images.length
              ? `<img src="${u.images[0].src}" alt="${escapeHtml(u.title)}" loading="lazy" />`
              : `<div class="wc-code-poster">
                  <div class="wc-poster-top">
                    <span>${u.code}</span>
                    <span>${escapeHtml(u.weekLabel)}</span>
                  </div>
                  <div class="wc-poster-big">${escapeHtml(u.shortTitle)}</div>
                  <div class="wc-poster-files">${u.files.length ? u.files.slice(0, 3).map(f => f.name).join(' · ') : u.tags.slice(0, 3).join(' · ')}</div>
                </div>`;
            return `
              <button class="work-card cursor-target" data-jump-unit="${u.id}" data-cursor="view">
                <div class="wc-thumb">
                  ${thumbHtml}
                  <div class="wc-view-orb"><span>view</span></div>
                </div>
                <div class="wc-body">
                  <div class="wc-meta-line">
                    <span style="color:var(--yellow);font-weight:700;">${u.code} · ${escapeHtml(u.weekLabel)}</span>
                    <span>${escapeHtml(u.category)}</span>
                  </div>
                  <div class="wc-title">${escapeHtml(u.title)}</div>
                  <div class="wc-summary">${escapeHtml(u.summary)}</div>
                  <div class="wc-tags">
                    <span>DOC ✓</span>
                    ${u.files.length ? `<span>CODE: ${u.files.length} 檔</span>` : ''}
                    ${u.images.length ? `<span>圖片: ${u.images.length} 張</span>` : ''}
                    ${u.labId ? `<span class="wc-lab-flag">⚡ 互動實驗室</span>` : ''}
                  </div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;

    vp.querySelector('#ov-start-first').addEventListener('click', () => {
      openCourse(state.courseId, course.units[0].id);
    });
    vp.querySelector('#ov-start-present').addEventListener('click', () => {
      openCourse(state.courseId, course.units[0].id);
      setPresentMode(true);
    });
    vp.querySelectorAll('[data-filter]').forEach(b => {
      b.addEventListener('click', () => {
        playClick(660);
        state.overviewFilter = b.dataset.filter;
        renderCourseOverview();
      });
    });
    vp.querySelectorAll('[data-jump-unit]').forEach(el => {
      el.addEventListener('click', () => openCourse(state.courseId, el.dataset.jumpUnit));
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCourse(state.courseId, el.dataset.jumpUnit);
        }
      });
    });
  }

  /* =========================================================
     UNIT DETAIL STUDIO VIEW
     ========================================================= */
  function renderUnitView() {
    const course = DATA.courses[state.courseId];
    const idx = course.units.findIndex(u => u.id === state.unitId);
    if (idx === -1) return renderCourseOverview();

    const unit = course.units[idx];
    const prevUnit = idx > 0 ? course.units[idx - 1] : null;
    const nextUnit = idx < course.units.length - 1 ? course.units[idx + 1] : null;

    const availableTabs = [];
    if (unit.readme) availableTabs.push({ id: 'readme', label: '01 / 完整說明文件', count: null });
    if (unit.files.length) availableTabs.push({ id: 'code', label: '02 / 完整程式碼', count: unit.files.length });
    if (unit.images.length) availableTabs.push({ id: 'gallery', label: '03 / 手寫筆記與電路圖', count: unit.images.length });
    if (unit.labId) availableTabs.push({ id: 'lab', label: '⚡ 互動演示實驗室', count: 'LIVE', isLab: true });

    if (!availableTabs.some(t => t.id === state.activeTab)) {
      state.activeTab = availableTabs[0]?.id || 'readme';
    }
    if (state.activeFileIdx >= unit.files.length) state.activeFileIdx = 0;

    const vp = document.getElementById('course-viewport');
    vp.innerHTML = `
      <section class="unit-hero">
        <div class="uh-top-row">
          <div class="uh-meta">
            <span class="uh-addr">${unit.code}</span>
            <span class="uh-week">${escapeHtml(unit.weekLabel)}</span>
            <span class="uh-cat">// ${escapeHtml(unit.category)}</span>
          </div>
          <div class="uh-nav-btns">
            <button class="studio-btn" id="unit-prev-btn" ${prevUnit ? '' : 'disabled'}>← 上一週</button>
            <button class="studio-btn" id="unit-ov-btn">全部單元</button>
            <button class="studio-btn studio-btn-yellow" id="unit-next-btn" ${nextUnit ? '' : 'disabled'}>下一週 →</button>
          </div>
        </div>

        <h1 class="uh-title">${escapeHtml(unit.title)}</h1>
        <p class="uh-summary">${escapeHtml(unit.summary)}</p>

        <div class="uh-bottom-row">
          <div class="uh-tags">
            ${unit.tags.map(t => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join('')}
          </div>
          <div class="uh-links">
            <a class="studio-btn" href="${unit.githubDir}" target="_blank" rel="noopener">GitHub 原始檔案 ↗</a>
            ${unit.issue ? `<a class="studio-btn" href="${unit.issue.url}" target="_blank" rel="noopener">老師作業 Issue #${unit.issue.number} ↗</a>` : ''}
          </div>
        </div>
      </section>

      <section class="talking-card">
        <div class="talking-header">🎤 口頭介紹重點 // PRESENTATION KEY TALKING POINTS</div>
        <ol class="talking-list">
          ${unit.talkingPoints.map(pt => `<li>${escapeHtml(pt)}</li>`).join('')}
        </ol>
      </section>

      ${unit.issue ? `
        <details class="issue-panel">
          <summary>
            <span><span class="issue-badge">ISSUE #${unit.issue.number}</span>老師本週作業題目：${escapeHtml(unit.issue.title)}</span>
            <span class="issue-toggle-hint">展開 / 收合原題 ▾</span>
          </summary>
          <div class="issue-body md-body">
            ${unit.issue.body ? renderMarkdown(unit.issue.body) : `<p>本週老師於 Issue 標題直接指定作業要求，請參考 <a href="${unit.issue.url}" target="_blank" rel="noopener">GitHub Issue #${unit.issue.number}</a>。</p>`}
          </div>
        </details>
      ` : ''}

      <div class="content-tabs" role="tablist">
        ${availableTabs.map(t => `
          <button
            class="ctab-btn cursor-target ${t.isLab ? 'tab-lab' : ''} ${state.activeTab === t.id ? 'active' : ''}"
            data-tab="${t.id}"
            data-cursor="${t.isLab ? 'run' : 'tab'}"
            role="tab"
            aria-selected="${state.activeTab === t.id}"
          >
            <span>${t.label}</span>
            ${t.count !== null ? `<span class="tab-count">${t.count}</span>` : ''}
          </button>
        `).join('')}
      </div>

      <div id="tab-content-mount"></div>
    `;

    if (prevUnit) vp.querySelector('#unit-prev-btn').addEventListener('click', () => openCourse(state.courseId, prevUnit.id));
    if (nextUnit) vp.querySelector('#unit-next-btn').addEventListener('click', () => openCourse(state.courseId, nextUnit.id));
    vp.querySelector('#unit-ov-btn').addEventListener('click', () => openCourse(state.courseId, null));

    vp.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        playClick(680);
        state.activeTab = btn.dataset.tab;
        renderUnitView();
      });
    });

    const mount = vp.querySelector('#tab-content-mount');
    if (state.activeTab === 'readme') {
      mount.innerHTML = `<article class="prose-panel md-body">${renderMarkdown(unit.readme)}</article>`;
    } else if (state.activeTab === 'code') {
      renderCodePanel(unit, mount);
    } else if (state.activeTab === 'gallery') {
      renderGalleryPanel(unit, mount);
    } else if (state.activeTab === 'lab') {
      mountLab(unit.labId, mount);
    }
  }

  function renderCodePanel(unit, mount) {
    const file = unit.files[state.activeFileIdx] || unit.files[0];
    if (!file) {
      mount.innerHTML = '<div class="prose-panel"><p>此單元無程式碼檔案。</p></div>';
      return;
    }

    mount.innerHTML = `
      <div class="code-panel">
        <div class="code-file-bar">
          ${unit.files.map((f, i) => `
            <button class="file-pill ${i === state.activeFileIdx ? 'active' : ''}" data-file-idx="${i}" title="${escapeHtml(f.path)}">
              ${escapeHtml(f.name)}
            </button>
          `).join('')}
        </div>
        <div class="code-meta-bar">
          <div>
            <strong style="color:#fff;">${escapeHtml(file.path)}</strong>
            &nbsp;·&nbsp; ${file.lang.toUpperCase()}
            &nbsp;·&nbsp; ${file.lines} 行
            &nbsp;·&nbsp; ${(file.bytes / 1024).toFixed(1)} KB
          </div>
          <div class="code-actions">
            <button class="studio-btn" id="btn-copy-code">📋 複製程式碼</button>
            <a class="studio-btn" href="${file.githubUrl}" target="_blank" rel="noopener">GitHub 檢視 ↗</a>
          </div>
        </div>
        <div class="code-scroll">${renderCodeTable(file.content, file.lang)}</div>
      </div>
    `;

    mount.querySelectorAll('[data-file-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        playClick(740);
        state.activeFileIdx = Number(btn.dataset.fileIdx);
        renderCodePanel(unit, mount);
      });
    });

    const copyBtn = mount.querySelector('#btn-copy-code');
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(file.content);
        copyBtn.textContent = '✔ 已複製';
        setTimeout(() => { copyBtn.textContent = '📋 複製程式碼'; }, 1600);
      } catch (_) {
        copyBtn.textContent = '複製失敗';
      }
    });
  }

  function renderGalleryPanel(unit, mount) {
    mount.innerHTML = `
      <div class="gallery-grid">
        ${unit.images.map((img, i) => `
          <figure class="gallery-card" style="margin:0;">
            <div class="gallery-thumb cursor-target" data-lb-idx="${i}" data-cursor="zoom">
              <img src="${img.src}" alt="${escapeHtml(img.title)}" loading="lazy" />
              <span class="zoom-pill">🔍 點擊放大檢視</span>
            </div>
            <figcaption class="gallery-info">
              <h4>${escapeHtml(img.title)}</h4>
              <p>${escapeHtml(img.caption)}</p>
            </figcaption>
          </figure>
        `).join('')}
      </div>
    `;

    mount.querySelectorAll('[data-lb-idx]').forEach(el => {
      el.addEventListener('click', () => openLightbox(unit.images[Number(el.dataset.lbIdx)]));
    });
  }

  /* =========================================================
     LIGHTBOX MODAL
     ========================================================= */
  function openLightbox(img) {
    state.lbZoom = 1;
    document.getElementById('lightbox-title').textContent = img.title;
    document.getElementById('lightbox-caption').textContent = img.caption;
    const im = document.getElementById('lightbox-img');
    im.src = img.src;
    im.alt = img.title;
    im.style.transform = 'scale(1)';
    document.getElementById('lb-zoom-reset').textContent = '100%';
    document.getElementById('lightbox').classList.remove('hidden');
  }
  function closeLightbox() { document.getElementById('lightbox').classList.add('hidden'); }
  function setLbZoom(z) {
    state.lbZoom = Math.min(3, Math.max(0.5, z));
    document.getElementById('lightbox-img').style.transform = `scale(${state.lbZoom})`;
    document.getElementById('lb-zoom-reset').textContent = Math.round(state.lbZoom * 100) + '%';
  }

  /* =========================================================
     PRESENTATION MODE
     ========================================================= */
  function setPresentMode(on) {
    state.presentMode = Boolean(on);
    document.body.classList.toggle('present-mode', state.presentMode);
    document.getElementById('present-bar').classList.toggle('hidden', !state.presentMode || state.view !== 'course');
    document.getElementById('btn-present-mode').classList.toggle('active', state.presentMode);
    updatePresentationBar();
  }

  function updatePresentationBar() {
    if (state.view !== 'course' || !state.courseId) return;
    const course = DATA.courses[state.courseId];
    document.getElementById('pres-course-tag').textContent = course.name;
    if (!state.unitId) {
      document.getElementById('pres-step-text').textContent = `0 / ${course.units.length} · 課程總覽`;
    } else {
      const idx = course.units.findIndex(u => u.id === state.unitId);
      const u = course.units[idx];
      document.getElementById('pres-step-text').textContent = `${idx + 1} / ${course.units.length} · ${u.shortTitle}`;
    }
  }

  function stepUnit(delta) {
    if (state.view !== 'course' || !state.courseId) return;
    const units = DATA.courses[state.courseId].units;
    if (state.unitId === null) {
      if (delta > 0) openCourse(state.courseId, units[0].id);
      return;
    }
    const idx = units.findIndex(u => u.id === state.unitId);
    const nextIdx = idx + delta;
    if (nextIdx < 0) openCourse(state.courseId, null);
    else if (nextIdx < units.length) openCourse(state.courseId, units[nextIdx].id);
  }

  /* =========================================================
     GLOBAL SEARCH
     ========================================================= */
  function setupSearch() {
    const input = document.getElementById('global-search');
    const clearBtn = document.getElementById('search-clear');
    const dropdown = document.getElementById('search-results');

    function doSearch(q) {
      const term = q.trim().toLowerCase();
      clearBtn.classList.toggle('hidden', !term);
      if (!term) {
        dropdown.classList.add('hidden');
        dropdown.innerHTML = '';
        return;
      }

      const hits = [];
      for (const cid of ['alg', 'co']) {
        const course = DATA.courses[cid];
        for (const u of course.units) {
          const hay = [
            u.title, u.shortTitle, u.weekLabel, u.summary, u.category,
            u.tags.join(' '), u.files.map(f => f.name).join(' '),
            u.readme, u.issue?.title || '',
          ].join(' ').toLowerCase();
          if (hay.includes(term)) hits.push({ cid, courseName: course.name, unit: u });
        }
      }

      if (!hits.length) {
        dropdown.innerHTML = `<div class="search-item"><span class="search-item-snippet">找不到與「${escapeHtml(q)}」相符的課程單元</span></div>`;
      } else {
        dropdown.innerHTML = hits.slice(0, 12).map(h => `
          <button class="search-item" data-s-course="${h.cid}" data-s-unit="${h.unit.id}">
            <div class="search-item-top">
              <span style="color:var(--yellow);font-weight:700;">[${h.courseName}]</span>
              <span style="color:#a6a7ad;">${h.unit.code} · ${escapeHtml(h.unit.weekLabel)}</span>
            </div>
            <div class="search-item-title">${escapeHtml(h.unit.title)}</div>
            <div class="search-item-snippet">${escapeHtml(h.unit.summary.slice(0, 72))}...</div>
          </button>
        `).join('');

        dropdown.querySelectorAll('.search-item[data-s-course]').forEach(btn => {
          btn.addEventListener('click', () => {
            openCourse(btn.dataset.sCourse, btn.dataset.sUnit);
            dropdown.classList.add('hidden');
            input.value = '';
            clearBtn.classList.add('hidden');
          });
        });
      }
      dropdown.classList.remove('hidden');
    }

    input.addEventListener('input', () => doSearch(input.value));
    clearBtn.addEventListener('click', () => { input.value = ''; doSearch(''); input.focus(); });
    document.addEventListener('click', e => {
      if (!e.target.closest('#search-wrap')) dropdown.classList.add('hidden');
    });
  }

  /* =========================================================
     16-BIT PROGRAMMER CALCULATOR DRAWER
     ========================================================= */
  function setupCalculator() {
    const drawer = document.getElementById('calc-drawer');
    const disp = document.getElementById('calc-display');
    const exprEl = document.getElementById('calc-expr');
    const hexEl = document.getElementById('calc-hex');
    const decEl = document.getElementById('calc-dec');
    const binEl = document.getElementById('calc-bin');
    const octEl = document.getElementById('calc-oct');
    const bitsEl = document.getElementById('calc-bits');

    let cur = 0, acc = null, pendingOp = null, fresh = true;
    const mask16 = v => (v & 0xffff) >>> 0;
    const toS16 = v => { const u = mask16(v); return u >= 0x8000 ? u - 0x10000 : u; };

    function renderCalc() {
      const u = mask16(cur);
      const s = toS16(u);
      disp.textContent = String(s);
      hexEl.textContent = '0x' + u.toString(16).toUpperCase().padStart(4, '0');
      decEl.textContent = `${u} (S16: ${s})`;
      binEl.textContent = u.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim();
      octEl.textContent = u.toString(8).padStart(6, '0');
      exprEl.textContent = pendingOp !== null ? `${toS16(acc)} ${pendingOp}` : "16-BIT TWO'S COMPLEMENT";

      const bitBtns = [];
      for (let b = 15; b >= 0; b--) {
        const on = (u >> b) & 1;
        bitBtns.push(`<button class="bit-btn ${on ? 'on' : ''}" data-bit="${b}"><span class="b-idx">${b}</span><span>${on}</span></button>`);
      }
      bitsEl.innerHTML = bitBtns.join('');
      bitsEl.querySelectorAll('[data-bit]').forEach(btn => {
        btn.addEventListener('click', () => {
          playClick(820);
          cur = mask16(cur ^ (1 << Number(btn.dataset.bit)));
          fresh = true;
          renderCalc();
        });
      });
    }

    function applyOp(a, b, op) {
      const sa = toS16(a), sb = toS16(b);
      switch (op) {
        case '+': return mask16(sa + sb);
        case '-': return mask16(sa - sb);
        case '*': return mask16(sa * sb);
        case '/': return sb === 0 ? 0 : mask16(Math.trunc(sa / sb));
        case 'AND': return mask16(a & b);
        case 'OR': return mask16(a | b);
        case 'XOR': return mask16(a ^ b);
        default: return mask16(b);
      }
    }

    document.getElementById('calc-keypad').addEventListener('click', e => {
      const btn = e.target.closest('[data-calc]');
      if (!btn) return;
      playClick(640);
      const k = btn.dataset.calc;
      if (/^\d$/.test(k)) {
        const digit = Number(k);
        cur = fresh ? mask16(digit) : mask16(toS16(cur) * 10 + (toS16(cur) < 0 ? -digit : digit));
        fresh = false;
      } else if (k === 'AC') { cur = 0; acc = null; pendingOp = null; fresh = true; }
      else if (k === 'BS') { cur = mask16(Math.trunc(toS16(cur) / 10)); }
      else if (k === 'NEG') { cur = mask16(-toS16(cur)); }
      else if (k === 'NOT') { cur = mask16(~cur); fresh = true; }
      else if (k === 'SHL') { cur = mask16(cur << 1); fresh = true; }
      else if (k === 'SHR') { cur = mask16(cur >>> 1); fresh = true; }
      else if (k === '=') {
        if (pendingOp !== null && acc !== null) {
          cur = applyOp(acc, cur, pendingOp);
          acc = null; pendingOp = null; fresh = true;
        }
      } else {
        if (pendingOp !== null && acc !== null && !fresh) cur = applyOp(acc, cur, pendingOp);
        acc = cur; pendingOp = k; fresh = true;
      }
      renderCalc();
    });

    document.getElementById('btn-calc-toggle').addEventListener('click', () => {
      playClick(700);
      drawer.classList.toggle('hidden');
      if (!drawer.classList.contains('hidden')) {
        clampDrawerToViewport();
        renderCalc();
      }
    });
    document.getElementById('calc-close').addEventListener('click', () => drawer.classList.add('hidden'));

    // Smooth Pointer Dragging for Calculator Header
    const dragHandle = document.getElementById('calc-drag-handle');
    let dragState = null;

    function clampDrawerToViewport() {
      if (drawer.classList.contains('hidden')) return;
      if (!drawer.style.left && !drawer.style.top) return;
      const rect = drawer.getBoundingClientRect();
      const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
      const maxTop = Math.max(8, window.innerHeight - Math.min(rect.height, 140) - 8);
      const nextLeft = Math.min(maxLeft, Math.max(8, rect.left));
      const nextTop = Math.min(maxTop, Math.max(8, rect.top));
      drawer.style.left = nextLeft + 'px';
      drawer.style.top = nextTop + 'px';
      drawer.style.maxHeight = `calc(100vh - ${Math.round(nextTop) + 12}px)`;
    }

    if (dragHandle) {
      dragHandle.addEventListener('pointerdown', e => {
        if (e.target.closest('#calc-close')) return;
        const rect = drawer.getBoundingClientRect();
        drawer.style.left = rect.left + 'px';
        drawer.style.top = rect.top + 'px';
        drawer.style.right = 'auto';
        dragState = {
          pointerId: e.pointerId,
          offsetX: e.clientX - rect.left,
          offsetY: e.clientY - rect.top,
          width: rect.width,
        };
        drawer.classList.add('dragging');
        dragHandle.setPointerCapture(e.pointerId);
      });

      dragHandle.addEventListener('pointermove', e => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const maxLeft = Math.max(8, window.innerWidth - dragState.width - 8);
        const maxTop = Math.max(8, window.innerHeight - 120);
        const left = Math.min(maxLeft, Math.max(8, e.clientX - dragState.offsetX));
        const top = Math.min(maxTop, Math.max(8, e.clientY - dragState.offsetY));
        drawer.style.left = left + 'px';
        drawer.style.top = top + 'px';
        drawer.style.maxHeight = `calc(100vh - ${Math.round(top) + 12}px)`;
      });

      const endDrag = e => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        drawer.classList.remove('dragging');
        try { dragHandle.releasePointerCapture(e.pointerId); } catch (_) {}
        dragState = null;
      };
      dragHandle.addEventListener('pointerup', endDrag);
      dragHandle.addEventListener('pointercancel', endDrag);
      window.addEventListener('resize', clampDrawerToViewport);
    }

    renderCalc();
  }

  /* =========================================================
     INIT & GLOBAL WIRING
     ========================================================= */
  function init() {
    runBootCurtain();
    initLogicCanvas();
    initCustomCursor();
    initEditorialMotion();
    hydrateHomeStats();
    setupSearch();
    setupCalculator();

    // Home Course Portal Cards & Hero/Closing Enter Buttons
    ['alg', 'co'].forEach(cid => {
      const card = document.getElementById(`card-${cid}`);
      if (card) {
        card.addEventListener('click', () => openCourse(cid, null));
        card.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCourse(cid, null); }
        });
      }
    });
    document.querySelectorAll('[data-enter-course]').forEach(btn => {
      btn.addEventListener('click', () => openCourse(btn.dataset.enterCourse, null));
    });
    document.querySelectorAll('[data-jump-direct]').forEach(el => {
      el.addEventListener('click', () => {
        const [cid, uid] = el.dataset.jumpDirect.split(':');
        openCourse(cid, uid);
      });
    });

    // Header nav buttons
    document.getElementById('btn-home-brand').addEventListener('click', goHome);
    document.querySelectorAll('[data-nav-action="home"]').forEach(b => b.addEventListener('click', goHome));
    document.querySelectorAll('[data-switch-course]').forEach(b => {
      b.addEventListener('click', () => openCourse(b.dataset.switchCourse, null));
    });

    // Presentation controls
    document.getElementById('btn-present-mode').addEventListener('click', () => {
      playClick(580);
      setPresentMode(!state.presentMode);
    });
    document.getElementById('pres-prev').addEventListener('click', () => stepUnit(-1));
    document.getElementById('pres-next').addEventListener('click', () => stepUnit(1));
    document.getElementById('pres-exit').addEventListener('click', () => setPresentMode(false));

    // SFX toggle
    document.getElementById('btn-audio-toggle').addEventListener('click', e => {
      state.sfxEnabled = !state.sfxEnabled;
      const btn = e.currentTarget;
      btn.setAttribute('aria-pressed', String(state.sfxEnabled));
      btn.classList.toggle('active', state.sfxEnabled);
      document.getElementById('audio-label').textContent = state.sfxEnabled ? 'SFX ON' : 'SFX';
      if (state.sfxEnabled) playClick(880);
    });

    // Lightbox controls
    document.getElementById('lb-close').addEventListener('click', closeLightbox);
    document.getElementById('lb-zoom-in').addEventListener('click', () => setLbZoom(state.lbZoom + 0.3));
    document.getElementById('lb-zoom-out').addEventListener('click', () => setLbZoom(state.lbZoom - 0.3));
    document.getElementById('lb-zoom-reset').addEventListener('click', () => setLbZoom(1));
    document.getElementById('lightbox').addEventListener('click', e => {
      if (e.target.id === 'lightbox-stage') closeLightbox();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
      if (e.key === 'Escape') {
        if (!document.getElementById('lightbox').classList.contains('hidden')) closeLightbox();
        else if (state.presentMode) setPresentMode(false);
        else if (!document.getElementById('calc-drawer').classList.contains('hidden')) document.getElementById('calc-drawer').classList.add('hidden');
        else if (state.view === 'course' && !typing) goHome();
        return;
      }
      if (typing) return;
      if (e.key === '/' && state.view === 'course') {
        e.preventDefault();
        document.getElementById('global-search').focus();
      } else if (e.key === '1' && state.view === 'home') openCourse('alg', null);
      else if (e.key === '2' && state.view === 'home') openCourse('co', null);
      else if ((e.key === 'f' || e.key === 'F') && state.view === 'course') setPresentMode(!state.presentMode);
      else if (e.key === 'ArrowRight' && state.view === 'course') stepUnit(1);
      else if (e.key === 'ArrowLeft' && state.view === 'course') stepUnit(-1);
    });

    updateHeaderNavState();

    // Restore hash route
    const hash = window.location.hash.replace(/^#/, '');
    if (hash && hash !== 'home') {
      const [cid, uid] = hash.split('/');
      if (DATA.courses[cid]) openCourse(cid, uid || null);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
