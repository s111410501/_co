(function () {
  function mountLab(labId, container) {
    if (!container) return;
    switch (labId) {
      case 'power2n': return renderPower2nLab(container);
      case 'sat': return renderSatLab(container);
      case 'tsp': return renderTspLab(container);
      case 'search': return renderSearchLab(container);
      case 'alu': return renderAluLab(container);
      case 'vm-translator': return renderVmTranslatorLab(container);
      case 'fullstack': return renderFullstackLab(container);
      default:
        container.innerHTML = '<div class="lab-panel"><p>此單元無互動實驗。</p></div>';
    }
  }

  /* =========================================================
     LAB 1: ALG W01 — power2n Complexity & Call Count Simulator
     ========================================================= */
  function renderPower2nLab(el) {
    el.innerHTML = `
      <div class="lab-panel">
        <div class="lab-head">
          <div>
            <h3 class="lab-title">⚡ 互動實驗室：2ⁿ 四種實作方法呼叫次數與複雜度對比</h3>
            <p class="lab-desc">拖曳滑桿改變 n（最高 n = 100），現場展示為何方法 2a 會指數爆炸，而查表法（方法 3）只需線性時間！</p>
          </div>
          <div class="lab-controls" style="margin:0;">
            <button class="keycap-mini" data-preset-n="10">n = 10</button>
            <button class="keycap-mini" data-preset-n="30">n = 30</button>
            <button class="keycap-mini keycap-amber" data-preset-n="100">作業指定 n = 100</button>
          </div>
        </div>
        <div class="lab-controls">
          <label style="font-family:var(--font-mono);font-size:14px;">輸入 n = <strong id="p2n-n-val" style="color:var(--cyan);font-size:18px;">30</strong></label>
          <input id="p2n-slider" type="range" min="1" max="100" value="30" style="flex:1;min-width:200px;accent-color:var(--cyan);" />
        </div>
        <div class="lab-lcd" style="margin-bottom:14px;">
          <div style="font-size:11px;color:#6ee7b7;margin-bottom:4px;">EXACT RESULT (BigInt) // 2^<span id="p2n-exp">30</span> =</div>
          <div id="p2n-exact" style="font-size:16px;color:#34d399;word-break:break-all;font-weight:700;"></div>
        </div>
        <div class="md-table-wrap">
          <table style="width:100%;border-collapse:collapse;font-family:var(--font-mono);font-size:13px;background:#090e15;">
            <thead>
              <tr style="background:#161f2e;color:var(--cyan);">
                <th style="padding:10px;border:1px solid #243146;text-align:left;">方法</th>
                <th style="padding:10px;border:1px solid #243146;text-align:left;">核心寫法</th>
                <th style="padding:10px;border:1px solid #243146;text-align:left;">複雜度</th>
                <th style="padding:10px;border:1px solid #243146;text-align:right;">函數呼叫次數</th>
                <th style="padding:10px;border:1px solid #243146;text-align:left;">狀態預估</th>
              </tr>
            </thead>
            <tbody id="p2n-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const slider = el.querySelector('#p2n-slider');
    const nVal = el.querySelector('#p2n-n-val');
    const expSpan = el.querySelector('#p2n-exp');
    const exactDiv = el.querySelector('#p2n-exact');
    const tbody = el.querySelector('#p2n-tbody');

    function update(n) {
      nVal.textContent = n;
      expSpan.textContent = n;
      slider.value = n;
      const bigVal = 1n << BigInt(n);
      exactDiv.textContent = bigVal.toString();

      const naiveCalls = (1n << BigInt(n + 1)) - 1n;
      const naiveStatus = n <= 22 ? '🟢 瞬間完成' : n <= 32 ? '🟡 明顯卡頓 (數秒~數分鐘)' : '🔴 指數爆炸 (超過宇宙年齡)';
      const rows = [
        ['方法 1 (直接運算)', '2 ** n', 'O(1) / O(log n)', '1', '🟢 最快 (瞬時)'],
        ['方法 2a (雙支遞迴)', 'f(n-1) + f(n-1)', 'O(2ⁿ)', naiveCalls.toString().length > 18 ? naiveCalls.toString().slice(0, 6) + '... (' + naiveCalls.toString().length + ' 位數)' : naiveCalls.toLocaleString(), naiveStatus],
        ['方法 2b (單支遞迴)', '2 * f(n-1)', 'O(n)', String(n + 1), '🟢 極快 (微秒級)'],
        ['方法 3 (遞迴+查表)', 'memo[n] = f(n-1)+f(n-1)', 'O(n)', String(2 * n + 1) + ' (實算 ' + (n + 1) + ')', '🟢 查表成功化解爆炸'],
      ];
      tbody.innerHTML = rows.map(r => `
        <tr>
          <td style="padding:9px 10px;border:1px solid #243146;font-weight:700;color:#fff;">${r[0]}</td>
          <td style="padding:9px 10px;border:1px solid #243146;color:#7dd3fc;">${r[1]}</td>
          <td style="padding:9px 10px;border:1px solid #243146;color:#fbbf24;">${r[2]}</td>
          <td style="padding:9px 10px;border:1px solid #243146;text-align:right;color:#e2e8f0;">${r[3]}</td>
          <td style="padding:9px 10px;border:1px solid #243146;">${r[4]}</td>
        </tr>
      `).join('');
    }

    slider.addEventListener('input', () => update(Number(slider.value)));
    el.querySelectorAll('[data-preset-n]').forEach(b => {
      b.addEventListener('click', () => update(Number(b.dataset.presetN)));
    });
    update(30);
  }

  /* =========================================================
     LAB 2: ALG W03 — SAT Truth Table Enumerator
     ========================================================= */
  function renderSatLab(el) {
    const presets = [
      {
        name: '範例 1 (3 變數可滿足)',
        vars: ['x1', 'x2', 'x3'],
        text: '(x1 ∨ ¬x2) ∧ (¬x1 ∨ x3) ∧ (x2 ∨ ¬x3)',
        clauses: [[1, -2], [-1, 3], [2, -3]],
      },
      {
        name: '範例 2 (唯一解)',
        vars: ['A', 'B', 'C'],
        text: '(A) ∧ (¬B) ∧ (B ∨ C)',
        clauses: [[1], [-2], [2, 3]],
      },
      {
        name: '範例 3 (UNSAT 矛盾無解)',
        vars: ['p', 'q'],
        text: '(p ∨ q) ∧ (p ∨ ¬q) ∧ (¬p ∨ q) ∧ (¬p ∨ ¬q)',
        clauses: [[1, 2], [1, -2], [-1, 2], [-1, -2]],
      },
    ];

    el.innerHTML = `
      <div class="lab-panel">
        <div class="lab-head">
          <div>
            <h3 class="lab-title">⚡ 互動實驗室：SAT 布林可滿足性真值表暴力列舉器</h3>
            <p class="lab-desc">模擬 <code>sat.py</code> 的二進位計數器，窮舉 2ⁿ 種指派並即時檢查每個 CNF 子句是否全為真。</p>
          </div>
        </div>
        <div class="lab-controls" id="sat-presets">
          ${presets.map((p, idx) => `<button class="keycap-mini ${idx === 0 ? 'active' : ''}" data-sat-idx="${idx}">${p.name}</button>`).join('')}
        </div>
        <div class="lab-lcd" style="margin-bottom:14px;">
          <div style="font-size:11px;color:#7dd3fc;">CNF FORMULA //</div>
          <div id="sat-formula" style="font-size:17px;color:#fff;font-weight:700;margin:4px 0;"></div>
          <div id="sat-verdict" style="font-size:13px;font-weight:700;"></div>
        </div>
        <div class="md-table-wrap" id="sat-table-wrap"></div>
      </div>
    `;

    function runSat(idx) {
      const p = presets[idx];
      el.querySelectorAll('[data-sat-idx]').forEach((b, i) => b.classList.toggle('active', i === idx));
      el.querySelector('#sat-formula').textContent = p.text;

      const n = p.vars.length;
      const total = 1 << n;
      let satCount = 0;
      const rows = [];

      for (let mask = 0; mask < total; mask++) {
        const vals = [];
        for (let b = 0; b < n; b++) {
          vals.push(((mask >> (n - 1 - b)) & 1) === 1);
        }
        const clauseRes = p.clauses.map(cl =>
          cl.some(lit => (lit > 0 ? vals[lit - 1] : !vals[-lit - 1]))
        );
        const ok = clauseRes.every(Boolean);
        if (ok) satCount++;
        rows.push({ mask, vals, ok });
      }

      const verdict = el.querySelector('#sat-verdict');
      verdict.innerHTML = satCount > 0
        ? `<span style="color:var(--emerald);">✔ SATISFIABLE — 共檢查 ${total} 組指派，找到 ${satCount} 組解答</span>`
        : `<span style="color:var(--rose);">✘ UNSATISFIABLE — 共檢查 ${total} 組指派，沒有任何組合能讓公式成立</span>`;

      const ths = ['#', '二進位', ...p.vars, '結果'].map(h => `<th style="padding:8px 10px;border:1px solid #243146;">${h}</th>`).join('');
      const trs = rows.map(r => {
        const bg = r.ok ? 'background:rgba(52,211,153,0.14);' : '';
        const bin = r.mask.toString(2).padStart(n, '0');
        return `<tr style="${bg}">
          <td style="padding:7px 10px;border:1px solid #243146;color:#94a3b8;">${r.mask}</td>
          <td style="padding:7px 10px;border:1px solid #243146;color:#7dd3fc;">${bin}</td>
          ${r.vals.map(v => `<td style="padding:7px 10px;border:1px solid #243146;color:${v ? '#34d399' : '#94a3b8'};">${v ? 'T (1)' : 'F (0)'}</td>`).join('')}
          <td style="padding:7px 10px;border:1px solid #243146;font-weight:700;color:${r.ok ? '#34d399' : '#fb7185'};">${r.ok ? '✔ SAT' : '✘ FALSE'}</td>
        </tr>`;
      }).join('');

      el.querySelector('#sat-table-wrap').innerHTML = `
        <table style="width:100%;border-collapse:collapse;font-family:var(--font-mono);font-size:13px;background:#090e15;">
          <thead><tr style="background:#161f2e;color:var(--cyan);">${ths}</tr></thead>
          <tbody>${trs}</tbody>
        </table>
      `;
    }

    el.querySelectorAll('[data-sat-idx]').forEach(b => {
      b.addEventListener('click', () => runSat(Number(b.dataset.satIdx)));
    });
    runSat(0);
  }

  /* =========================================================
     LAB 3: ALG W08 — TSP Optimization Canvas Visualizer
     ========================================================= */
  function renderTspLab(el) {
    // 10 cities in a 460x280 box
    let cities = [
      { x: 60, y: 70, n: 'A' }, { x: 180, y: 45, n: 'B' }, { x: 310, y: 55, n: 'C' },
      { x: 410, y: 110, n: 'D' }, { x: 380, y: 225, n: 'E' }, { x: 265, y: 240, n: 'F' },
      { x: 145, y: 220, n: 'G' }, { x: 55, y: 175, n: 'H' }, { x: 215, y: 140, n: 'I' },
      { x: 325, y: 150, n: 'J' },
    ];

    function dist(a, b) {
      return Math.hypot(a.x - b.x, a.y - b.y);
    }
    function tourLen(order) {
      let s = 0;
      for (let i = 0; i < order.length; i++) {
        s += dist(cities[order[i]], cities[order[(i + 1) % order.length]]);
      }
      return s;
    }

    function solveRandom() {
      const arr = cities.map((_, i) => i);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    function solveGreedy() {
      const visited = new Set([0]);
      const tour = [0];
      while (tour.length < cities.length) {
        const cur = tour[tour.length - 1];
        let best = -1, bestD = Infinity;
        for (let i = 0; i < cities.length; i++) {
          if (!visited.has(i)) {
            const d = dist(cities[cur], cities[i]);
            if (d < bestD) { bestD = d; best = i; }
          }
        }
        visited.add(best);
        tour.push(best);
      }
      return tour;
    }
    function solve2Opt(initial) {
      let tour = initial.slice();
      let improved = true;
      while (improved) {
        improved = false;
        for (let i = 1; i < tour.length - 1; i++) {
          for (let j = i + 1; j < tour.length; j++) {
            const candidate = tour.slice(0, i).concat(tour.slice(i, j + 1).reverse(), tour.slice(j + 1));
            if (tourLen(candidate) + 1e-6 < tourLen(tour)) {
              tour = candidate;
              improved = true;
            }
          }
        }
      }
      return tour;
    }
    function solveSA() {
      let cur = solveRandom();
      let curL = tourLen(cur);
      let best = cur.slice(), bestL = curL;
      let T = 300;
      for (let step = 0; step < 3000; step++) {
        const i = 1 + Math.floor(Math.random() * (cur.length - 2));
        const j = i + 1 + Math.floor(Math.random() * (cur.length - 1 - i));
        const cand = cur.slice(0, i).concat(cur.slice(i, j + 1).reverse(), cur.slice(j + 1));
        const candL = tourLen(cand);
        if (candL < curL || Math.random() < Math.exp((curL - candL) / T)) {
          cur = cand; curL = candL;
          if (curL < bestL) { best = cur.slice(); bestL = curL; }
        }
        T *= 0.997;
      }
      return best;
    }

    el.innerHTML = `
      <div class="lab-panel">
        <div class="lab-head">
          <div>
            <h3 class="lab-title">⚡ 互動實驗室：TSP 旅行推銷員最佳化路線視覺化</h3>
            <p class="lab-desc">現場切換不同演算法比較總路徑長度，看 2-Opt 與模擬退火如何消除路線交叉！</p>
          </div>
        </div>
        <div class="lab-controls">
          <button class="keycap-mini" data-tsp="random">隨機路線</button>
          <button class="keycap-mini" data-tsp="greedy">貪婪最近鄰</button>
          <button class="keycap-mini" data-tsp="sa">模擬退火 (SA)</button>
          <button class="keycap-mini keycap-amber" data-tsp="2opt">2-Opt 改良法</button>
          <button class="keycap-mini" data-tsp="shuffle">↻ 隨機重排城市</button>
        </div>
        <div class="lab-grid-2">
          <div class="lab-canvas-wrap">
            <canvas id="tsp-canvas" width="460" height="280" style="max-width:100%;height:auto;"></canvas>
          </div>
          <div class="lab-lcd" style="display:flex;flex-direction:column;justify-content:center;gap:10px;">
            <div style="font-size:11px;color:#7dd3fc;">ACTIVE ALGORITHM //</div>
            <div id="tsp-algo" style="font-size:20px;color:#fde68a;font-weight:800;">—</div>
            <div style="font-size:11px;color:#6ee7b7;margin-top:6px;">TOTAL TOUR DISTANCE //</div>
            <div id="tsp-dist" style="font-size:28px;color:#34d399;font-weight:800;">0.00</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:6px;">VISIT ORDER //</div>
            <div id="tsp-order" style="font-size:13px;color:#e2e8f0;word-break:break-word;">—</div>
          </div>
        </div>
      </div>
    `;

    const canvas = el.querySelector('#tsp-canvas');
    const ctx = canvas.getContext('2d');

    function draw(order, label) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // subtle grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }
      // edges
      ctx.strokeStyle = '#F8E600';
      ctx.lineWidth = 2;
      ctx.beginPath();
      order.forEach((ci, idx) => {
        const c = cities[ci];
        if (idx === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      ctx.closePath();
      ctx.stroke();

      // nodes
      cities.forEach((c, idx) => {
        ctx.fillStyle = idx === order[0] ? '#F8E600' : '#ffffff';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#061017';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.n, c.x, c.y);
      });

      el.querySelector('#tsp-algo').textContent = label;
      el.querySelector('#tsp-dist').textContent = tourLen(order).toFixed(2) + ' px';
      el.querySelector('#tsp-order').textContent = order.map(i => cities[i].n).join(' → ') + ' → ' + cities[order[0]].n;
    }

    el.querySelectorAll('[data-tsp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.tsp;
        if (mode === 'shuffle') {
          cities = cities.map((c, i) => ({
            n: String.fromCharCode(65 + i),
            x: 36 + Math.floor(Math.random() * 388),
            y: 32 + Math.floor(Math.random() * 216),
          }));
          draw(solve2Opt(solveGreedy()), '2-Opt 改良法 (新地圖)');
        } else if (mode === 'random') {
          draw(solveRandom(), '隨機路線 (基準線)');
        } else if (mode === 'greedy') {
          draw(solveGreedy(), '貪婪最近鄰 (Nearest Neighbor)');
        } else if (mode === 'sa') {
          draw(solveSA(), '模擬退火 (Simulated Annealing)');
        } else if (mode === '2opt') {
          draw(solve2Opt(solveRandom()), '2-Opt 改良法 (消除交叉)');
        }
      });
    });

    draw(solve2Opt(solveGreedy()), '2-Opt 改良法 (預設最佳)');
  }

  /* =========================================================
     LAB 4: ALG W09 — Search Algorithm (DFS vs BFS vs A*) Grid
     ========================================================= */
  function renderSearchLab(el) {
    // 0 = open, 1 = wall
    const maze = [
      [0,0,0,1,0,0,0,0,0,1,0],
      [1,1,0,1,0,1,1,1,0,1,0],
      [0,0,0,0,0,0,0,1,0,0,0],
      [0,1,1,1,1,1,0,1,1,1,0],
      [0,0,0,0,0,1,0,0,0,0,0],
      [0,1,1,1,0,1,1,1,0,1,1],
      [0,0,0,1,0,0,0,0,0,0,0],
      [1,1,0,1,1,1,0,1,1,1,0],
      [0,0,0,0,0,0,0,1,0,0,0],
    ];
    const R = maze.length, C = maze[0].length;
    const start = [0, 0], goal = [R - 1, C - 1];

    function solve(algo) {
      const visitedOrder = [];
      const visited = new Set();
      const parent = new Map();
      const key = (r, c) => `${r},${c}`;
      const h = (r, c) => Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
      const dirs = [[0,1],[1,0],[0,-1],[-1,0]];

      if (algo === 'dfs') {
        const stack = [start];
        while (stack.length) {
          const [r, c] = stack.pop();
          const k = key(r, c);
          if (visited.has(k)) continue;
          visited.add(k);
          visitedOrder.push([r, c]);
          if (r === goal[0] && c === goal[1]) break;
          for (const [dr, dc] of dirs.slice().reverse()) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < R && nc >= 0 && nc < C && maze[nr][nc] === 0 && !visited.has(key(nr, nc))) {
              if (!parent.has(key(nr, nc))) parent.set(key(nr, nc), [r, c]);
              stack.push([nr, nc]);
            }
          }
        }
      } else if (algo === 'bfs') {
        const q = [start];
        visited.add(key(start[0], start[1]));
        while (q.length) {
          const [r, c] = q.shift();
          visitedOrder.push([r, c]);
          if (r === goal[0] && c === goal[1]) break;
          for (const [dr, dc] of dirs) {
            const nr = r + dr, nc = c + dc;
            const nk = key(nr, nc);
            if (nr >= 0 && nr < R && nc >= 0 && nc < C && maze[nr][nc] === 0 && !visited.has(nk)) {
              visited.add(nk);
              parent.set(nk, [r, c]);
              q.push([nr, nc]);
            }
          }
        }
      } else {
        // A*
        const gScore = new Map([[key(0, 0), 0]]);
        const open = [[h(0, 0), 0, 0]];
        while (open.length) {
          open.sort((a, b) => a[0] - b[0]);
          const [, r, c] = open.shift();
          const k = key(r, c);
          if (visited.has(k)) continue;
          visited.add(k);
          visitedOrder.push([r, c]);
          if (r === goal[0] && c === goal[1]) break;
          for (const [dr, dc] of dirs) {
            const nr = r + dr, nc = c + dc;
            const nk = key(nr, nc);
            if (nr >= 0 && nr < R && nc >= 0 && nc < C && maze[nr][nc] === 0 && !visited.has(nk)) {
              const ng = (gScore.get(k) ?? Infinity) + 1;
              if (ng < (gScore.get(nk) ?? Infinity)) {
                gScore.set(nk, ng);
                parent.set(nk, [r, c]);
                open.push([ng + h(nr, nc), nr, nc]);
              }
            }
          }
        }
      }

      const path = [];
      let cur = goal;
      while (cur) {
        path.push(cur);
        if (cur[0] === start[0] && cur[1] === start[1]) break;
        cur = parent.get(key(cur[0], cur[1]));
      }
      path.reverse();
      return { visitedOrder, path };
    }

    el.innerHTML = `
      <div class="lab-panel">
        <div class="lab-head">
          <div>
            <h3 class="lab-title">⚡ 互動實驗室：DFS vs BFS vs A* 搜尋策略對比</h3>
            <p class="lab-desc">在相同迷宮上比較三種搜尋法的「探索格數」與「路徑長度」，直觀體會啟發式搜尋 A* 的威力。</p>
          </div>
        </div>
        <div class="lab-controls">
          <button class="keycap-mini" data-srch="dfs">執行 DFS (深度優先)</button>
          <button class="keycap-mini" data-srch="bfs">執行 BFS (廣度優先)</button>
          <button class="keycap-mini keycap-amber" data-srch="astar">執行 A* (啟發式搜尋)</button>
        </div>
        <div class="lab-grid-2">
          <div class="lab-canvas-wrap" style="padding:16px;">
            <div id="maze-grid" style="display:grid;grid-template-columns:repeat(${C}, 30px);gap:3px;"></div>
          </div>
          <div class="lab-lcd" style="display:flex;flex-direction:column;justify-content:center;gap:8px;">
            <div style="font-size:11px;color:#7dd3fc;">SEARCH STRATEGY //</div>
            <div id="srch-name" style="font-size:20px;color:#fde68a;font-weight:800;">—</div>
            <div style="font-size:13px;color:#a7f3d0;">展開節點數 (Visited)：<strong id="srch-vis" style="font-size:18px;color:#38bdf8;">0</strong> 格</div>
            <div style="font-size:13px;color:#a7f3d0;">找到路徑長度 (Steps)：<strong id="srch-len" style="font-size:18px;color:#34d399;">0</strong> 步</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:8px;">
              🟩 起點 S &nbsp; 🟨 終點 G &nbsp; 🟦 探索過 &nbsp; 🟢 最終路徑
            </div>
          </div>
        </div>
      </div>
    `;

    const gridEl = el.querySelector('#maze-grid');
    function renderGrid(algo) {
      const { visitedOrder, path } = solve(algo);
      const visSet = new Set(visitedOrder.map(([r, c]) => `${r},${c}`));
      const pathSet = new Set(path.map(([r, c]) => `${r},${c}`));
      const labelMap = { dfs: 'DFS 深度優先搜尋', bfs: 'BFS 廣度優先搜尋 (保證最短)', astar: 'A* 啟發式搜尋 (最短 + 少探索)' };
      el.querySelector('#srch-name').textContent = labelMap[algo];
      el.querySelector('#srch-vis').textContent = visitedOrder.length;
      el.querySelector('#srch-len').textContent = path.length - 1;

      const cells = [];
      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          const k = `${r},${c}`;
          let bg = '#131b26', text = '';
          if (maze[r][c] === 1) bg = '#24252c';
          else if (r === start[0] && c === start[1]) { bg = '#34d399'; text = 'S'; }
          else if (r === goal[0] && c === goal[1]) { bg = '#F8E600'; text = 'G'; }
          else if (pathSet.has(k)) { bg = '#F8E600'; text = '•'; }
          else if (visSet.has(k)) { bg = 'rgba(255, 255, 255, 0.16)'; }
          cells.push(`<div style="width:30px;height:30px;border-radius:4px;background:${bg};display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:12px;font-weight:800;color:#050b10;">${text}</div>`);
        }
      }
      gridEl.innerHTML = cells.join('');
    }

    el.querySelectorAll('[data-srch]').forEach(b => {
      b.addEventListener('click', () => renderGrid(b.dataset.srch));
    });
    renderGrid('astar');
  }

  /* =========================================================
     LAB 5: CO W03 — Interactive 16-bit Hack ALU Simulator
     ========================================================= */
  function renderAluLab(el) {
    const state = { x: 15, y: 6, zx: 0, nx: 1, zy: 0, ny: 0, f: 1, no: 1 }; // Default: Week 03 Q4 proof (x - y)!

    const presets = [
      { label: '作業題4: x − y', bits: [0, 1, 0, 0, 1, 1] },
      { label: 'x + y', bits: [0, 0, 0, 0, 1, 0] },
      { label: 'y − x', bits: [0, 0, 0, 1, 1, 1] },
      { label: 'x & y', bits: [0, 0, 0, 0, 0, 0] },
      { label: 'x | y', bits: [0, 1, 0, 1, 0, 1] },
      { label: '!x', bits: [0, 0, 1, 1, 0, 1] },
      { label: '0', bits: [1, 0, 1, 0, 1, 0] },
      { label: '-1', bits: [1, 1, 1, 0, 1, 0] },
    ];

    const formulaMap = {
      '101010': '0', '111111': '1', '111010': '-1',
      '001100': 'x', '110000': 'y', '001101': '!x', '110001': '!y',
      '001111': '-x', '110011': '-y', '011111': 'x + 1', '110111': 'y + 1',
      '001110': 'x - 1', '110010': 'y - 1', '000010': 'x + y',
      '010011': 'x - y', '000111': 'y - x', '000000': 'x & y', '010101': 'x | y',
    };

    el.innerHTML = `
      <div class="lab-panel">
        <div class="lab-head">
          <div>
            <h3 class="lab-title">⚡ 互動實驗室：Hack 16-bit ALU 硬體控制開關模擬器</h3>
            <p class="lab-desc">即時撥動 6 個控制位元 <code>zx, nx, zy, ny, f, no</code>，現場驗證第 3 週作業第 4 題（<code>010011 → x - y</code>）與全部 18 種 ALU 運算！</p>
          </div>
        </div>

        <div class="lab-controls">
          <label style="font-family:var(--font-mono);font-size:13px;">X (16-bit): <input id="alu-x" type="number" value="15" min="-32768" max="32767" style="width:90px;background:#080d14;border:1px solid #334155;color:#38bdf8;padding:5px 8px;border-radius:5px;font-family:var(--font-mono);font-weight:700;" /></label>
          <label style="font-family:var(--font-mono);font-size:13px;">Y (16-bit): <input id="alu-y" type="number" value="6" min="-32768" max="32767" style="width:90px;background:#080d14;border:1px solid #334155;color:#34d399;padding:5px 8px;border-radius:5px;font-family:var(--font-mono);font-weight:700;" /></label>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${presets.map((p, i) => `<button class="keycap-mini ${i === 0 ? 'keycap-amber' : ''}" data-alu-preset="${i}">${p.label}</button>`).join('')}
          </div>
        </div>

        <div class="dip-bank" id="alu-dips"></div>

        <div class="lab-lcd">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-size:11px;color:#94a3b8;">ALU FUNCTION //</div>
              <div id="alu-fn-name" style="font-size:22px;color:#fde68a;font-weight:800;">x - y</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#6ee7b7;">OUTPUT (SIGNED 16-BIT) //</div>
              <div id="alu-out-dec" style="font-size:28px;color:#34d399;font-weight:800;">9</div>
            </div>
          </div>
          <div id="alu-steps" style="font-size:12.5px;color:#cbd5e1;line-height:1.7;border-top:1px dashed rgba(52,211,153,0.25);padding-top:10px;"></div>
        </div>
      </div>
    `;

    const toS16 = v => {
      const u = v & 0xffff;
      return u >= 0x8000 ? u - 0x10000 : u;
    };
    const toBin16 = v => (v & 0xffff).toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim();

    function update() {
      const keys = ['zx', 'nx', 'zy', 'ny', 'f', 'no'];
      const desc = ['歸零 x', '反相 x', '歸零 y', '反相 y', '1:加 0:AND', '反相輸出'];
      el.querySelector('#alu-dips').innerHTML = keys.map((k, idx) => `
        <button class="dip-switch ${state[k] ? 'on' : ''}" data-dip="${k}">
          <span class="dip-name">${k}</span>
          <span class="dip-val">${state[k]}</span>
          <span style="font-size:10px;color:#94a3b8;">${desc[idx]}</span>
        </button>
      `).join('');

      el.querySelectorAll('[data-dip]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.dip;
          state[k] = state[k] ? 0 : 1;
          update();
        });
      });

      const x0 = toS16(state.x);
      const y0 = toS16(state.y);
      const x1 = state.zx ? 0 : x0;
      const x2 = state.nx ? toS16(~x1) : x1;
      const y1 = state.zy ? 0 : y0;
      const y2 = state.ny ? toS16(~y1) : y1;
      const fout = state.f ? toS16(x2 + y2) : toS16(x2 & y2);
      const out = state.no ? toS16(~fout) : fout;
      const zr = out === 0 ? 1 : 0;
      const ng = out < 0 ? 1 : 0;

      const sig = keys.map(k => state[k]).join('');
      el.querySelector('#alu-fn-name').textContent = `${formulaMap[sig] || '自訂控制組合'}  [${sig}]`;
      el.querySelector('#alu-out-dec').textContent = `${out}  (zr=${zr}, ng=${ng})`;
      el.querySelector('#alu-steps').innerHTML = `
        <div>1. x 前處理：x=${x0} → (zx=${state.zx}) → ${x1} → (nx=${state.nx}) → <strong>${x2}</strong> <code>[${toBin16(x2)}]</code></div>
        <div>2. y 前處理：y=${y0} → (zy=${state.zy}) → ${y1} → (ny=${state.ny}) → <strong>${y2}</strong> <code>[${toBin16(y2)}]</code></div>
        <div>3. 核心運算 (f=${state.f ? 'Add16' : 'And16'})：<strong>${fout}</strong> → (no=${state.no}) → 最終輸出 <strong style="color:#34d399;">${out}</strong> <code>[${toBin16(out)}]</code></div>
      `;
    }

    el.querySelector('#alu-x').addEventListener('input', e => { state.x = Number(e.target.value) || 0; update(); });
    el.querySelector('#alu-y').addEventListener('input', e => { state.y = Number(e.target.value) || 0; update(); });
    el.querySelectorAll('[data-alu-preset]').forEach(b => {
      b.addEventListener('click', () => {
        const bits = presets[Number(b.dataset.aluPreset)].bits;
        ['zx', 'nx', 'zy', 'ny', 'f', 'no'].forEach((k, i) => { state[k] = bits[i]; });
        update();
      });
    });

    update();
  }

  /* =========================================================
     LAB 6: CO W11 — Student's OWN Live VM Translator Web App!
     ========================================================= */
  function renderVmTranslatorLab(el) {
    el.innerHTML = `
      <div class="lab-panel">
        <div class="lab-head">
          <div>
            <h3 class="lab-title">⚡ 互動實驗室：學生親手打造的 Nand2Tetris VM Translator 網頁版 (即時運作)</h3>
            <p class="lab-desc">直接嵌入本學期第 11 週作品 <code>week_11/index.html</code>，現場輸入或上傳 <code>.vm</code> 程式碼即可即時翻譯為 Hack 組合語言！</p>
          </div>
          <a href="assets/apps/vm-translator.html" target="_blank" rel="noopener" class="keycap-mini keycap-amber" style="text-decoration:none;">新分頁全螢幕開啟 ↗</a>
        </div>
        <div class="lab-iframe-wrap">
          <iframe class="lab-iframe" src="assets/apps/vm-translator.html" title="Nand2Tetris VM Translator"></iframe>
        </div>
      </div>
    `;
  }

  /* =========================================================
     LAB 7: CO W14 — 5-Layer Full-Stack Abstraction Stepper
     ========================================================= */
  function renderFullstackLab(el) {
    const layers = [
      {
        num: 'LAYER 5',
        name: '高階語言 Jack + OS / 編譯器 (Ch 10–12)',
        file: 'Main.jack → jack_compiler.py',
        code: `// Jack 原始碼\nclass Main {\n  function void main() {\n    var int x;\n    let x = 2 + 3;\n    return;\n  }\n}`,
        note: 'Tokenizer 拆出 Token，CompilationEngine 遞迴下降剖析並查符號表（x = local 0），以後序走訪輸出堆疊式 VM 中間碼。',
      },
      {
        num: 'LAYER 4',
        name: '虛擬機中間碼 VM (Ch 7–8 · week_11)',
        file: 'Main.vm → VM Translator',
        code: `function Main.main 1\npush constant 2\npush constant 3\nadd\npop local 0\npush constant 0\nreturn`,
        note: '不依賴任何特定 CPU 暫存器！所有運算都在堆疊（SP）頂端進行：先將 2 與 3 推入堆疊，add 彈出相加推回 5，再 pop 存進 local 0。',
      },
      {
        num: 'LAYER 3',
        name: 'Hack 組合語言 ASM (Ch 4 & Ch 6 · week_10)',
        file: 'Main.asm → assembler.py',
        code: `// push constant 2 & 3, add\n@2\nD=A\n@SP\nA=M\nM=D\n@SP\nM=M+1\n// ... (add 展開)\n@SP\nAM=M-1\nD=M\nA=A-1\nM=M+D`,
        note: 'VM 翻譯器將每條抽象堆疊指令展開為具體的 A-指令與 C-指令，操作實體記憶體指標 RAM[0] (SP) 與 RAM[1] (LCL)。',
      },
      {
        num: 'LAYER 2',
        name: '16-bit Hack 機器碼 Binary (Ch 6)',
        file: 'Main.hack → ROM32K',
        code: `0000000000000010   // @2 (A-instruction)\n1110110000010000   // D=A (C-instruction)\n0000000000000000   // @SP\n1111110000100000   // A=M\n1110001100001000   // M=D\n1111000010001000   // M=M+D (ALU f=1, d3=1)`,
        note: '組譯器（assembler.py）兩階段解析符號後，將每條組語精準編碼成 16 個 0 與 1，燒錄進 ROM32K 等待 CPU 取指。',
      },
      {
        num: 'LAYER 1',
        name: 'CPU + ALU + RAM + Nand 邏輯閘 (Ch 1–5)',
        file: 'Computer.hdl → CPU.hdl → ALU.hdl → Add16 → Nand',
        code: `// CPU 收到 1111000010001000 (M=M+D):\n// bit[15]=1 (C-inst), a=1 (ALU y 選 inM)\n// c1..c6 = 000010 → ALU 執行 Add16(D, inM)\n//   → 16 顆 FullAdder → HalfAdder → Xor/And → Nand\n// d3=1 → writeM=1，於下個 Clock 上升緣寫入 RAM16K 的 DFF！`,
        note: '最終所有高階邏輯都化為高低電位在 Nand 閘與 DFF 正反器之間傳遞——這就是從 Compiler 到 Logic Gate 的完整貫通！',
      },
    ];

    let active = 0;

    el.innerHTML = `
      <div class="lab-panel">
        <div class="lab-head">
          <div>
            <h3 class="lab-title">⚡ 互動實驗室：一行 <code>let x = 2 + 3;</code> 的五層全棧貫通追蹤</h3>
            <p class="lab-desc">依序點擊第 5 層到第 1 層，向全班一步步示範高階程式碼如何貫穿整台計算機抵達 Nand 邏輯閘！</p>
          </div>
          <div class="lab-controls" style="margin:0;">
            <button id="fs-prev" class="keycap-mini">↑ 上一層</button>
            <button id="fs-next" class="keycap-mini keycap-amber">↓ 往下貫通一層</button>
          </div>
        </div>
        <div id="fs-steps" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;"></div>
        <div class="lab-lcd">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <span id="fs-badge" style="color:#fde68a;font-weight:800;"></span>
            <span id="fs-file" style="color:#7dd3fc;font-size:12px;"></span>
          </div>
          <pre style="margin:0 0 12px;padding:12px;background:#04080c;border:1px solid #1f332c;border-radius:6px;overflow-x:auto;color:#a7f3d0;font-size:13px;line-height:1.6;"><code id="fs-code"></code></pre>
          <div id="fs-note" style="font-family:var(--font-sans);font-size:14px;color:#e2e8f0;line-height:1.65;"></div>
        </div>
      </div>
    `;

    function render() {
      el.querySelector('#fs-steps').innerHTML = layers.map((l, idx) => `
        <button class="keycap-mini ${idx === active ? 'active' : ''}" data-fs-idx="${idx}">
          ${l.num}: ${l.name.split(' ')[0]}
        </button>
      `).join('');
      el.querySelectorAll('[data-fs-idx]').forEach(b => {
        b.addEventListener('click', () => { active = Number(b.dataset.fsIdx); render(); });
      });
      const cur = layers[active];
      el.querySelector('#fs-badge').textContent = `${cur.num} · ${cur.name}`;
      el.querySelector('#fs-file').textContent = cur.file;
      el.querySelector('#fs-code').textContent = cur.code;
      el.querySelector('#fs-note').textContent = cur.note;
    }

    el.querySelector('#fs-prev').addEventListener('click', () => {
      active = (active - 1 + layers.length) % layers.length;
      render();
    });
    el.querySelector('#fs-next').addEventListener('click', () => {
      active = (active + 1) % layers.length;
      render();
    });
    render();
  }

  window.InteractiveLabs = { mountLab };
})();
