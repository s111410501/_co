import fs from 'node:fs';
import path from 'node:path';

const SCRATCH_DATA = 'C:/Users/User/.gemini/antigravity/brain/85fa4d1f-df91-4762-9f1c-c38b6951e3a7/scratch/data';
const OUT_ROOT = 'C:/Users/User/.gemini/antigravity/scratch/cs-semester-showcase';
const ASSETS_IMG = path.join(OUT_ROOT, 'assets', 'images');
const ASSETS_APPS = path.join(OUT_ROOT, 'assets', 'apps');
const DATA_DIR = path.join(OUT_ROOT, 'data');

fs.mkdirSync(ASSETS_IMG, { recursive: true });
fs.mkdirSync(ASSETS_APPS, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const ALG_ROOT = path.join(SCRATCH_DATA, '_alg');
const CO_ROOT = path.join(SCRATCH_DATA, '_co');

const algIssuesRaw = JSON.parse(fs.readFileSync(path.join(SCRATCH_DATA, 'alg_issues.json'), 'utf8'));
const coIssuesRaw = JSON.parse(fs.readFileSync(path.join(SCRATCH_DATA, 'co_issues.json'), 'utf8'));

function findIssue(issues, num) {
  const iss = issues.find(i => i.number === num);
  if (!iss) return null;
  return {
    number: iss.number,
    title: iss.title,
    url: iss.html_url,
    body: (iss.body || '').trim(),
  };
}

function readText(fullPath) {
  if (!fs.existsSync(fullPath)) return '';
  return fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, '');
}

function copyImg(srcAbs, destName) {
  const destAbs = path.join(ASSETS_IMG, destName);
  fs.copyFileSync(srcAbs, destAbs);
  return `assets/images/${destName}`;
}

function collectFiles(repoRoot, repoUrlBase, relPaths, langOverride = null) {
  const result = [];
  for (const rel of relPaths) {
    const abs = path.join(repoRoot, rel);
    if (!fs.existsSync(abs)) {
      console.warn('Missing file:', abs);
      continue;
    }
    const content = readText(abs);
    const ext = path.extname(rel).toLowerCase();
    const langMap = {
      '.py': 'python',
      '.lean': 'lean',
      '.hdl': 'hdl',
      '.asm': 'asm',
      '.vm': 'vm',
      '.jack': 'jack',
      '.html': 'html',
      '.md': 'markdown',
      '.txt': 'text',
    };
    result.push({
      name: path.basename(rel),
      path: rel.replace(/\\/g, '/'),
      lang: langOverride || langMap[ext] || 'text',
      lines: content.split(/\r?\n/).length,
      bytes: Buffer.byteLength(content, 'utf8'),
      githubUrl: `${repoUrlBase}/blob/main/${rel.split('/').map(encodeURIComponent).join('/')}`,
      content,
    });
  }
  return result;
}

function listFilesByExt(dirAbs, baseRoot, exts) {
  if (!fs.existsSync(dirAbs)) return [];
  const out = [];
  function walk(d) {
    for (const ent of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (ent.name === '.DS_Store' || ent.name === '.git') continue;
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (exts.includes(path.extname(ent.name).toLowerCase())) {
        out.push(path.relative(baseRoot, p).replace(/\\/g, '/'));
      }
    }
  }
  walk(dirAbs);
  return out;
}

// Copy student handwritten images & diagrams
const imgAlg02_1 = copyImg(path.join(ALG_ROOT, 'homework/02/02-1.jpg'), 'alg-w02-proof-1.jpg');
const imgAlg02_2 = copyImg(path.join(ALG_ROOT, 'homework/02/02-2.jpg'), 'alg-w02-proof-2.jpg');
const imgCoW03_3 = copyImg(path.join(CO_ROOT, 'week_03/week3_03.jpg'), 'co-w03-demorgan.jpg');
const imgCoW03_4 = copyImg(path.join(CO_ROOT, 'week_03/week3_04.jpg'), 'co-w03-alu-proof.jpg');
const imgCoW03_5 = copyImg(path.join(CO_ROOT, 'week_03/week3_05.jpg'), 'co-w03-alu-circuit.jpg');
const imgCo02_snap = copyImg(path.join(CO_ROOT, '02/螢幕快照 2021-10-07 上午9.51.16.png'), 'co-02-alu-spec.png');
const imgCo05_cpu = copyImg(path.join(CO_ROOT, '05/05_cpu.jpg'), 'co-w06-hack-cpu.jpg');

// Copy Week 11 standalone VM Translator web app
fs.copyFileSync(path.join(CO_ROOT, 'week_11/index.html'), path.join(ASSETS_APPS, 'vm-translator.html'));

const ALG_REPO = 'https://github.com/s111410501/_alg';
const CO_REPO = 'https://github.com/s111410501/_co';

const algUnits = [
  {
    id: 'alg-w01',
    code: '0x01',
    weekLabel: 'WEEK 01',
    phase: 'midterm',
    title: '查表法與記憶化：計算 2ⁿ 效能實測',
    shortTitle: '查表法 (2ⁿ)',
    category: '基礎演算法與效能',
    tags: ['Memoization', '遞迴', 'O(2ⁿ) vs O(n)', 'Python'],
    githubDir: `${ALG_REPO}/tree/main/homework/01`,
    issue: findIssue(algIssuesRaw, 3),
    summary: '實作四種計算 2ⁿ 的方法（直接指數、雙重分支遞迴、線性遞迴、查表記憶化），在 n=100 下比較時間複雜度與效能瓶頸。',
    talkingPoints: [
      '方法 2a 重複呼叫兩次 power2n(n-1)，產生指數級呼叫樹 O(2ⁿ)，在 n=100 根本無法算完。',
      '方法 3 加上查表（Memoization）後，每個子問題只計算一次，複雜度瞬間從 O(2ⁿ) 降為 O(n)。',
      '體會「以空間換取時間」的核心概念，也是後面動態規劃（DP）的起點。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/01/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, [
      'homework/01/power2n.py',
      'homework/01/power2n1.py',
      'homework/01/power2n2a.py',
      'homework/01/power2n2b.py',
      'homework/01/power2n3.py',
    ]),
    images: [],
    labId: 'power2n',
  },
  {
    id: 'alg-w02',
    code: '0x02',
    weekLabel: 'WEEK 02',
    phase: 'midterm',
    title: '遞迴方程式與時間複雜度推導',
    shortTitle: '複雜度推導',
    category: '演算法分析',
    tags: ['Big-O', 'Recurrence', '手寫推導', '數學分析'],
    githubDir: `${ALG_REPO}/tree/main/homework/02`,
    issue: findIssue(algIssuesRaw, 4),
    summary: '以手寫代數展開法精確求解四道經典遞迴方程式，推導封閉解與對應的 Big-O 時間複雜度。',
    talkingPoints: [
      '題 1：T(n) = T(n-1) + 8 → 精確解 8n - 7 → O(n)（線性遞減）。',
      '題 2：T(n) = 2T(n-1) + 9 → 精確解 5·2ⁿ - 9 → O(2ⁿ)（指數爆炸，如河內塔）。',
      '題 3：T(n) = 2T(n/2) + 1 → 精確解 2n - 1 → O(n)（分治樹節點總和）。',
      '題 4：T(n) = T(n/2) + 1 → 精確解 1 + log₂n → O(log n)（二分搜尋）。',
    ],
    readme: `# Homework 2：遞迴方程式與時間複雜度手寫推導

本週以手寫展開（Iteration / Substitution Method）求解老師指定的四道遞迴方程式，算出精確封閉解並化簡為漸進符號 Big-O。

| 題號 | 遞迴方程式 | 邊界條件 | 精確封閉解 | Big-O 複雜度 | 對應演算法模型 |
| :---: | :--- | :---: | :--- | :---: | :--- |
| 1 | \`T(n) = T(n-1) + 8\` | \`T(1) = 1\` | \`T(n) = 8n - 7\` | **O(n)** | 線性迴圈 / 單支遞迴 |
| 2 | \`T(n) = 2T(n-1) + 9\` | \`T(1) = 1\` | \`T(n) = 5 · 2ⁿ - 9\` | **O(2ⁿ)** | 雙分支遞迴 / 河內塔 |
| 3 | \`T(n) = 2T(n/2) + 1\` | \`T(1) = 1\` | \`T(n) = 2n - 1\` | **O(n)** | 二元樹走訪 / 分治合併 O(1) |
| 4 | \`T(n) = T(n/2) + 1\` | \`T(1) = 1\` | \`T(n) = 1 + log₂n\` | **O(log n)** | 二分搜尋（Binary Search） |

> 請切換至上方 **「手寫筆記 / 圖片」** 分頁檢視完整手寫推導原稿（支援點擊放大）。`,
    files: [],
    images: [
      {
        src: imgAlg02_1,
        title: '手寫推導第 1、2 題',
        caption: 'T(n) = T(n-1) + 8 = 8n - 7 → O(n)；T(n) = 2T(n-1) + 9 = 5·2ⁿ - 9 → O(2ⁿ)',
      },
      {
        src: imgAlg02_2,
        title: '手寫推導第 3、4 題',
        caption: 'T(n) = 2T(n/2) + 1 = 2n - 1 → O(n)；T(n) = T(n/2) + 1 = 1 + log₂n → O(log n)',
      },
    ],
    labId: null,
  },
  {
    id: 'alg-w03',
    code: '0x03',
    weekLabel: 'WEEK 03',
    phase: 'midterm',
    title: '列舉＋暴力法：布林可滿足性 (SAT) 求解器',
    shortTitle: '暴力列舉 SAT',
    category: '暴力窮舉與邏輯',
    tags: ['SAT', 'CNF', 'Truth Table', 'NP-Complete'],
    githubDir: `${ALG_REPO}/tree/main/homework/03`,
    issue: findIssue(algIssuesRaw, 5),
    summary: '以二進位計數器系統性列舉 2ⁿ 組真值指派，對合取範式（CNF）逐一檢驗以找出所有可滿足解。',
    talkingPoints: [
      '用 CNF（合取範式：子句間 AND、子句內 OR）表示任意布林邏輯公式。',
      '透過 0 ~ 2ⁿ-1 的位元移位系統性產生完整真值表，絕不遺漏任何組合。',
      '展示 NP-Complete 代表問題 SAT 的暴力求解本質，以及變數增加時的指數牆。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/03/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, ['homework/03/sat.py']),
    images: [],
    labId: 'sat',
  },
  {
    id: 'alg-w04',
    code: '0x04',
    weekLabel: 'WEEK 04',
    phase: 'midterm',
    title: '迭代法：不動點逼近與通用迭代框架',
    shortTitle: '迭代法框架',
    category: '數值方法',
    tags: ['Fixed-Point', '希羅法', '數值收斂', 'Python'],
    githubDir: `${ALG_REPO}/tree/main/homework/04`,
    issue: findIssue(algIssuesRaw, 6),
    summary: '深入理解「重複修正狀態直到誤差收斂」的迭代法思想，實作不動點迭代方程式求解並整理通用框架說明。',
    talkingPoints: [
      '迭代法三大要素：初始猜測值、更新公式 x_{k+1} = g(x_k)、收斂終止條件 |Δ| < ε。',
      '與遞迴法對比：迭代法空間複雜度為 O(1)，無堆疊溢位風險，適合數值逼近與物理/AI 訓練。',
      '涵蓋希羅法求 √2、牛頓法與不動點迭代收斂條件分析。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/04/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, ['homework/04/iterative3.py']),
    images: [],
    labId: null,
  },
  {
    id: 'alg-w05',
    code: '0x05',
    weekLabel: 'WEEK 05',
    phase: 'midterm',
    title: '遞迴、符號微分與純函數式編程 (FP)',
    shortTitle: '遞迴與 FP',
    category: '遞迴與函數式',
    tags: ['河內塔', '符號微分', 'Map/Filter/Reduce', '無迴圈排序'],
    githubDir: `${ALG_REPO}/tree/main/homework/05`,
    issue: findIssue(algIssuesRaw, 7),
    summary: '完成河內塔（遞迴 vs 顯式堆疊迭代）、遞迴符號微分引擎 sym_diff，以及自製 map/filter/reduce 實作無迴圈泡泡排序。',
    talkingPoints: [
      '河內塔雙版本對照：遞迴版直覺精煉，迭代版利用柱子規則或堆疊完全消除遞迴。',
      '符號微分 sym_diff：將數學式拆成語法樹，遞迴套用加減乘除與連鎖律，輸出微分結果。',
      '純函數式實作：從零寫出 my_map、my_filter、my_reduce，不用 for/while 完成泡泡排序。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/05/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, [
      'homework/05/01-hanoi/hanoi_recursive.py',
      'homework/05/01-hanoi/hanoi_iterative.py',
      'homework/05/02-sym_diff/sym_diff_recursive.py',
      'homework/05/03-fp/map_filter_reduce_bubble.py',
    ]),
    images: [],
    labId: null,
  },
  {
    id: 'alg-w06',
    code: '0x06',
    weekLabel: 'WEEK 06',
    phase: 'midterm',
    title: 'Lambda Calculus (λ-演算) 完整解譯器',
    shortTitle: 'λ-Calculus',
    category: '程式語言理論',
    tags: ['λ-Calculus', 'AST', 'α-轉換', 'β-歸約', 'Church編碼'],
    githubDir: `${ALG_REPO}/tree/main/homework/06`,
    issue: findIssue(algIssuesRaw, 8),
    summary: '用 Python 實作完整的有名稱 λ-演算解譯器，支援詞法/語法解析、避免變數捕獲的代入、逐步 β-歸約追蹤與邱奇數運算。',
    talkingPoints: [
      '僅靠三種語法節點（Var、Abs、App）就能建構出圖靈完備的計算模型。',
      '實作自由變數分析與 α-重命名，防止代入時發生變數捕獲（Variable Capture）錯誤。',
      '逐步印出每一步 β-歸約過程，直觀展示 Church 布林值、自然數與加法乘法如何化簡。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/06/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, ['homework/06/01-lambda/lambda_calculus.py']),
    images: [],
    labId: null,
  },
  {
    id: 'alg-w07',
    code: '0x07',
    weekLabel: 'WEEK 07',
    phase: 'midterm',
    title: '動態規劃與文字算法：LCS 演算法對比',
    shortTitle: '動態規劃 LCS',
    category: '動態規劃',
    tags: ['Dynamic Programming', 'LCS', '字串比對', 'O(mn) vs O(2ⁿ)'],
    githubDir: `${ALG_REPO}/tree/main/homework/07`,
    issue: findIssue(algIssuesRaw, 11),
    summary: '以最長共同子序列（LCS）為題，同時實作動態規劃填表回溯與暴力枚舉子序列兩種解法，驗證複雜度差距。',
    talkingPoints: [
      '暴力法列舉所有 2ᵐ 個子序列再檢查，複雜度達 O(2ᵐ·n)，字串稍長就停擺。',
      '動態規劃利用「最佳子結構」與「重疊子問題」，建表 dp[i][j] 在 O(m·n) 內完成並回溯還原序列。',
      '這是 Git diff、DNA 序列比對等工具的核心演算法基礎。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/07/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, [
      'homework/07/lcs_dp.py',
      'homework/07/lcs_brute.py',
    ]),
    images: [],
    labId: null,
  },
  {
    id: 'alg-w08',
    code: '0x08',
    weekLabel: 'WEEK 08',
    phase: 'midterm',
    title: '最佳化演算法：五種策略求解旅行推銷員 (TSP)',
    shortTitle: 'TSP 最佳化',
    category: '組合最佳化',
    tags: ['TSP', 'Greedy', 'Hill Climbing', 'Simulated Annealing', '2-Opt'],
    githubDir: `${ALG_REPO}/tree/main/homework/08`,
    issue: findIssue(algIssuesRaw, 12),
    summary: '針對旅行推銷員問題（TSP），實作並比較貪婪法、爬山法、模擬退火、連續鬆弛梯度下降與 2-Opt 改良法五種最佳化策略。',
    talkingPoints: [
      '貪婪最近鄰速度快但容易受限於局部決策；爬山法容易卡在局部最佳解（Local Optimum）。',
      '模擬退火法（SA）以溫度機制的機率跳出局部陷阱，兼顧探索與收斂。',
      '2-Opt 改良法專門針對路線交叉進行反轉消除，在幾何 TSP 上收斂品質極佳。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/08/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, [
      'homework/08/01_greedy_nearest_neighbor.py',
      'homework/08/02_hill_climbing.py',
      'homework/08/03_simulated_annealing.py',
      'homework/08/04_gradient_descent_tsp.py',
      'homework/08/05_improved_2opt.py',
    ]),
    images: [],
    labId: 'tsp',
  },
  {
    id: 'alg-w09',
    code: '0x09',
    weekLabel: 'WEEK 09',
    phase: 'midterm',
    title: '搜尋演算法：五大經典狀態空間問題',
    shortTitle: '搜尋算法 (5題)',
    category: '圖論與狀態搜尋',
    tags: ['DFS', 'BFS', 'A*', 'Dijkstra', 'IC Routing'],
    githubDir: `${ALG_REPO}/tree/main/homework/09`,
    issue: findIssue(algIssuesRaw, 13),
    summary: '完整實作五個經典搜尋問題：老鼠走迷宮（DFS）、狼羊菜過河（BFS）、八皇后（DFS 回溯）、NPC 追擊（A*）與 IC 晶片繞線（Lee / A* / 多網繞線）。',
    talkingPoints: [
      'DFS 擅長深度探索與回溯剪枝（迷宮、八皇后）；BFS 保證在無權重圖找到最少步數解（過河問題）。',
      'A* 結合已知代價 g(n) 與曼哈頓啟發式估計 h(n)，大幅減少展開節點數。',
      'IC 繞線問題把搜尋法帶入真實 EDA 晶片設計場景，處理多訊號線避障與成本權衡。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/09/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, [
      'homework/09/01_maze_dfs.py',
      'homework/09/02_river_crossing_bfs.py',
      'homework/09/03_eight_queens_dfs.py',
      'homework/09/04_npc_astar.py',
      'homework/09/05_ic_routing.py',
    ]),
    images: [],
    labId: 'search',
  },
  {
    id: 'alg-w10',
    code: '0x0A',
    weekLabel: 'WEEK 10',
    phase: 'midterm',
    title: '期中作業檢核總表 (W01–W09)',
    shortTitle: '期中檢核表',
    category: '階段里程碑',
    tags: ['Midterm', 'W01–W09', '進度檢核'],
    githubDir: `${ALG_REPO}/tree/main/homework/10`,
    issue: findIssue(algIssuesRaw, 1),
    summary: '彙整演算法課程期中前（第 1～9 週）所有平時作業的完成紀錄與 GitHub 連結檢驗表格。',
    talkingPoints: [
      '期中前完整涵蓋：查表法、複雜度分析、暴力 SAT、迭代法、遞迴與 FP、λ-演算、動態規劃、TSP 最佳化與五大搜尋算法。',
      '所有九週主題皆已完成實作與文件撰寫並收錄於本展示平台。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/10/README.md')),
    files: [],
    images: [],
    labId: null,
  },
  {
    id: 'alg-w11',
    code: '0x0B',
    weekLabel: 'WEEK 11',
    phase: 'final',
    title: '蒙地卡羅隨機法與高維數值微積分',
    shortTitle: '蒙地卡羅積分',
    category: '隨機演算法',
    tags: ['Monte Carlo', '黎曼積分', '維度災難', '100維積分'],
    githubDir: `${ALG_REPO}/tree/main/homework/11`,
    issue: findIssue(algIssuesRaw, 14),
    summary: '實作單變數與 n 變數的數值微分/梯度、黎曼網格積分與蒙地卡羅隨機積分，在 1D、2D、5D 與 100D 下實證「維度災難」。',
    talkingPoints: [
      '黎曼網格積分在 d 維空間需要 kᵈ 個取樣點，到了 100 維即使每維只切 2 格也要 2¹⁰⁰ 次運算，徹底癱瘓。',
      '蒙地卡羅隨機採樣誤差收斂率為 O(1/√N)，與維度 d 無關，能輕鬆算出 100 維函數 f(x)=Σxᵢ² 的積分值 ≈ 100/3。',
      '深刻體會隨機演算法在高維科學計算與機器學習中的不可取代性。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/11/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, [
      'homework/11/01_single_variable.py',
      'homework/11/02_multi_variable.py',
    ]),
    images: [],
    labId: null,
  },
  {
    id: 'alg-w12',
    code: '0x0C',
    weekLabel: 'WEEK 12',
    phase: 'final',
    title: '計算理論深度解析：語言、機器與不可判定性',
    shortTitle: '計算理論',
    category: '理論電腦科學',
    tags: ['Chomsky階層', '圖靈機', '停機問題', 'P vs NP', '哥德爾'],
    githubDir: `${ALG_REPO}/tree/main/homework/12`,
    issue: findIssue(algIssuesRaw, 15),
    summary: '系統性整理計算理論核心脈絡：有限狀態機、推疊自動機、圖靈機、邱奇-圖靈論題、停機問題不可判定性與計算複雜度類別。',
    talkingPoints: [
      '串起「形式語言 ↔ 自動機」的對應關係（正則↔DFA、上下文無關↔PDA、遞迴可枚舉↔圖靈機）。',
      '用對角線反證法理解「停機問題」為何沒有任何演算法能永遠給出正確答案。',
      '把演算法從「怎麼寫程式」提升到「什麼問題能算、什麼問題算不出來」的根本視角。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/12/README.md')),
    files: [],
    images: [],
    labId: null,
  },
  {
    id: 'alg-w13',
    code: '0x0D',
    weekLabel: 'WEEK 13',
    phase: 'final',
    title: 'Lean 4 形式化數學證明：Curry-Howard 同構',
    shortTitle: 'Lean 4 證明',
    category: '形式驗證',
    tags: ['Lean 4', 'Curry-Howard', '型別檢查', 'de Bruijn準則'],
    githubDir: `${ALG_REPO}/tree/main/homework/13`,
    issue: findIssue(algIssuesRaw, 16),
    summary: '學習並實作四份 Lean 4 程式（基礎邏輯、數學歸納證明、串列與排序性質、可計算性），釐清「型別即命題、程式即證明」的本質。',
    talkingPoints: [
      'Curry-Howard 同構：命題對應型別（Prop）、證明對應能通過型別檢查的項（Term）。',
      'de Bruijn 準則：不管 tactic 多複雜，最後都交給極小核心檢查器驗證，編譯通過即 100% 數學無誤。',
      '實作 01_basics 到 04_computability 四個檔案，親手驗證數學定理與演算法正確性。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/13/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, [
      'homework/13/01_basics.lean',
      'homework/13/02_proofs.lean',
      'homework/13/03_lists_sort.lean',
      'homework/13/04_computability.lean',
    ]),
    images: [],
    labId: null,
  },
  {
    id: 'alg-w14',
    code: '0x0E',
    weekLabel: 'WEEK 14',
    phase: 'final',
    title: 'Lean 4 專題：用形式化語言重做 Lambda Calculus',
    shortTitle: 'Lean λ-演算專題',
    category: '形式驗證專題',
    tags: ['Lean 4', 'Lambda Calculus', '歸納型別', '首尾呼應'],
    githubDir: `${ALG_REPO}/tree/main/homework/14`,
    issue: findIssue(algIssuesRaw, 17),
    summary: '將第 6 週的 Python λ-演算解譯器以 Lean 4 完整重構，結合歸納資料型別、避免捕獲代入、正規序 β-歸約與形式化定理驗證。',
    talkingPoints: [
      '與第 6 週 Python 版形成完美的「學期首尾呼應」：從動態腳本躍升至靜態嚴格證明語言。',
      '使用 Lean 4 的 inductive Term 定義 AST，保證模式比對窮盡且型別安全。',
      '在同一份 Lean 檔案中同時完成解譯執行（#eval）與數學性質定理證明（theorem）。',
    ],
    readme: readText(path.join(ALG_ROOT, 'homework/14/README.md')),
    files: collectFiles(ALG_ROOT, ALG_REPO, ['homework/14/lambda_calculus.lean']),
    images: [],
    labId: null,
  },
];

// Collect all HDL files for CO chapters
const co01Hdls = listFilesByExt(path.join(CO_ROOT, '01'), CO_ROOT, ['.hdl']);
const co02Hdls = listFilesByExt(path.join(CO_ROOT, '02'), CO_ROOT, ['.hdl']);
const co03Hdls = listFilesByExt(path.join(CO_ROOT, '03'), CO_ROOT, ['.hdl']);
const co04Asms = listFilesByExt(path.join(CO_ROOT, '04'), CO_ROOT, ['.asm']);
const co05Hdls = listFilesByExt(path.join(CO_ROOT, '05'), CO_ROOT, ['.hdl']);
const co12OsJacks = ['Array.jack', 'Keyboard.jack', 'Math.jack', 'Memory.jack', 'Output.jack', 'Screen.jack', 'String.jack', 'Sys.jack']
  .map(f => `12/${f}`)
  .filter(rel => fs.existsSync(path.join(CO_ROOT, rel)));

const coUnits = [
  {
    id: 'co-w03',
    code: '0x01',
    weekLabel: 'WEEK 03 · CH 01–02',
    phase: 'midterm',
    title: '布林邏輯閘、算術電路與 Hack ALU 設計',
    shortTitle: '邏輯閘 & ALU',
    category: 'Layer 1 · 組合邏輯',
    tags: ['Nand', '15基礎閘', 'Half/FullAdder', '16-bit ALU', '手寫證明'],
    githubDir: `${CO_REPO}/tree/main/01`,
    issue: findIssue(coIssuesRaw, 3),
    summary: '僅從單一原始閘 Nand 出發，建構第 1 章 15 顆邏輯閘與第 2 章加法器與 16 位元 Hack ALU；並手寫證明迪摩根定律、ALU 減法公式與手繪 ALU 電路圖。',
    talkingPoints: [
      'Nand 具有功能完備性：Not → And → Or → Xor → Mux/DMux → 16 位元匯流排元件全部由 Nand 堆疊而成。',
      '第 2 章以二補數串出 HalfAdder → FullAdder → Add16 → Inc16，最終組成 6 控制位元的 Hack ALU。',
      '手寫證明當 (zx,nx,zy,ny,f,no) = (0,1,0,0,1,1) 時，利用二補數性質 !a = -a-1 精確導出 out = x - y。',
    ],
    readme: `# Week 03：Nand2Tetris 第 1、2 章（布林邏輯與算術 ALU）

本週從最底層的 **Nand 閘** 開始，完全不依賴高階元件，一步步打造出整台計算機的組合邏輯與算術邏輯單元（ALU）。

## 1. 第 1 章：布林邏輯閘（\`01/\` 共 15 顆 HDL 晶片）
- **基礎單/雙輸入閘**：\`Not\`, \`And\`, \`Or\`, \`Xor\`
- **資料選擇與分配**：\`Mux\`, \`DMux\`
- **16 位元匯流排版本**：\`Not16\`, \`And16\`, \`Or16\`, \`Mux16\`
- **多路選擇器**：\`Or8Way\`, \`Mux4Way16\`, \`Mux8Way16\`, \`DMux4Way\`, \`DMux8Way\`

## 2. 第 2 章：布林算術與 ALU（\`02/\` 共 5 顆 HDL 晶片）
- **加法器階層**：\`HalfAdder\` → \`FullAdder\` → \`Add16\` → \`Inc16\`
- **Hack ALU**：接受兩個 16-bit 輸入 \`x, y\` 與 6 個控制位元 \`zx, nx, zy, ny, f, no\`，可計算 18 種算術/邏輯運算，並輸出狀態旗標 \`zr\`（為零）與 \`ng\`（為負）。

## 3. 手寫證明與電路圖（\`week_03/\`）
1. **迪摩根定律真值表證明**：驗證 \`!(A·B) = !A + !B\` 與 \`!(A+B) = !A · !B\`。
2. **ALU 減法證明**：當 \`zx=0, nx=1, zy=0, ny=0, f=1, no=1\` 時，透過二補數推導證明 \`out = x - y\`。
3. **手繪 Hack ALU 內部電路圖**：清楚標示前置清零/反相 Mux、Add16/And16 與輸出反相控制路徑。

> 可點擊上方 **「程式碼」** 檢視全部 20 顆 HDL 晶片，點 **「手寫筆記 / 電路圖」** 看原稿，點 **「互動實驗室」** 現場撥動 ALU 6 個控制開關驗證！`,
    files: collectFiles(CO_ROOT, CO_REPO, [...co01Hdls, ...co02Hdls]),
    images: [
      {
        src: imgCoW03_3,
        title: '題 3：迪摩根定律真值表手寫證明',
        caption: '完整列舉 A, B 四種組合驗證 De Morgan 兩條恆等式',
      },
      {
        src: imgCoW03_4,
        title: '題 4：ALU 輸出 x - y 代數證明',
        caption: '驗證 zx=0, nx=1, zy=0, ny=0, f=1, no=1 時輸出等於 x - y',
      },
      {
        src: imgCoW03_5,
        title: '題 5：手繪 Hack ALU 電路圖',
        caption: 'x/y 前處理 Mux + Not、Add16/And16 切換與 no 反相器資料路徑',
      },
      {
        src: imgCo02_snap,
        title: '第 2 章 ALU 真值表規格對照',
        caption: 'Hack ALU 18 組控制位元對應運算參考規格',
      },
    ],
    labId: 'alu',
  },
  {
    id: 'co-w04',
    code: '0x02',
    weekLabel: 'WEEK 04 · CH 03',
    phase: 'midterm',
    title: '時序邏輯與分層記憶體架構 (Bit → RAM16K & PC)',
    shortTitle: '記憶體 & PC',
    category: 'Layer 2 · 時序邏輯',
    tags: ['DFF', 'Bit', 'Register', 'RAM8~16K', 'Program Counter'],
    githubDir: `${CO_REPO}/tree/main/03`,
    issue: findIssue(coIssuesRaw, 5),
    summary: '引入時脈（Clock）與 D 正反器（DFF），由下而上逐層建構 Bit、16-bit Register、RAM8、RAM64、RAM512、RAM4K、RAM16K 與程式計數器 PC。',
    talkingPoints: [
      '組合邏輯沒有時間概念；加上 DFF（out(t) = in(t-1)）後，電腦才第一次擁有「記憶狀態」的能力。',
      '採用樹狀分層設計：每 8 顆低階 RAM 搭配 DMux8Way 寫入分配與 Mux8Way16 讀取選擇，地址位元逐層解碼。',
      'PC（程式計數器）整合 reset > load > inc 優先權，驅動 CPU 循序取指與條件跳躍。',
    ],
    readme: `# Week 04：Nand2Tetris 第 3 章（時序邏輯與記憶體階層）

本週從基礎時序元件 **DFF（Data Flip-Flop）** 出發，按照嚴格相依順序完成整個 RAM 記憶體金字塔與程式計數器（\`03/a/\` 與 \`03/b/\` 共 8 顆 HDL 晶片）。

## 記憶體樹狀建構階層

| 階層 | 元件名稱 | 容量 / 規格 | 位址位元 | 核心組成方式 |
| :---: | :--- | :--- | :---: | :--- |
| L0 | \`Bit\` | 1-bit 記憶單元 | — | \`Mux\` + \`DFF\`（load 控制寫入或維持） |
| L1 | \`Register\` | 16-bit 暫存器 | — | 16 顆 \`Bit\` 並聯共用 \`load\` |
| L2 | \`RAM8\` | 8 × 16-bit | 3-bit | 8 顆 \`Register\` + \`DMux8Way\` + \`Mux8Way16\` |
| L3 | \`RAM64\` | 64 × 16-bit | 6-bit | 8 顆 \`RAM8\`（高 3 位選組、低 3 位組內定址） |
| L4 | \`RAM512\` | 512 × 16-bit | 9-bit | 8 顆 \`RAM64\` |
| L5 | \`RAM4K\` | 4096 × 16-bit | 12-bit | 8 顆 \`RAM512\` |
| L6 | \`RAM16K\` | 16384 × 16-bit | 14-bit | 4 顆 \`RAM4K\`（\`DMux4Way\` + \`Mux4Way16\`） |
| CTRL | \`PC\` | 16-bit 程式計數器 | — | \`Register\` + \`Inc16\` + 三層 \`Mux16\`（reset > load > inc） |

> 切換至 **「程式碼」** 分頁即可逐一檢視全部 8 顆時序晶片的完整 HDL 實作。`,
    files: collectFiles(CO_ROOT, CO_REPO, co03Hdls),
    images: [],
    labId: null,
  },
  {
    id: 'co-w05',
    code: '0x03',
    weekLabel: 'WEEK 05 · CH 04',
    phase: 'midterm',
    title: 'Hack 機器語言與組合語言程式設計',
    shortTitle: 'Hack 組合語言',
    category: 'Layer 3 · 指令集 ISA',
    tags: ['Hack ASM', 'Mult.asm', 'Fill.asm', 'Memory-Mapped I/O'],
    githubDir: `${CO_REPO}/tree/main/04`,
    issue: findIssue(coIssuesRaw, 6),
    summary: '使用 Hack 組合語言撰寫兩支底層程式：利用重複加法實作硬體乘法（Mult.asm），以及直接讀寫鍵盤與螢幕記憶體映射區完成即時反黑/反白互動（Fill.asm）。',
    talkingPoints: [
      'Hack 硬體 ALU 沒有乘法器，Mult.asm 展示如何用迴圈與條件跳躍（D;JEQ）在軟體層完成 R2 = R0 × R1。',
      'Fill.asm 直接輪詢鍵盤映射位址 KBD（RAM[24576]），並以指標迴圈填滿 8192 個螢幕記憶體字組（SCREEN = 16384）。',
      '理解「記憶體映射 I/O（Memory-Mapped I/O）」如何讓 CPU 用同一套讀寫指令控制螢幕與鍵盤。',
    ],
    readme: `# Week 05：Nand2Tetris 第 4 章（Hack 機器語言與組合語言）

本週直接以 Hack 指令集（僅 A-指令與 C-指令兩種格式）撰寫兩支完整組語程式（\`04/\`）：

## 1. \`mult.asm\` — 重複加法乘法器
- **目標**：計算 \`RAM[2] = RAM[0] × RAM[1]\`。
- **原理**：將 \`R2\` 歸零、設定迴圈計數器 \`i = R1\`，每輪檢查 \`i == 0\`，否則執行 \`R2 = R2 + R0\` 並 \`i = i - 1\`，最後進入 \`(END) 0;JMP\` 安全停機迴圈。

## 2. \`Fill.asm\` — 鍵盤控制全螢幕填色
- **目標**：偵測鍵盤是否有按鍵輸入（\`@KBD\`），有按鍵時將整片 256×512 螢幕（8192 個 16-bit word，全設為 \`-1\` 即 \`1111111111111111\`）塗黑，放開則塗白（設為 \`0\`）。
- **核心概念**：直接操作 Memory-Mapped I/O，透過指標變數逐一寫入 \`RAM[16384..24575]\`。`,
    files: collectFiles(CO_ROOT, CO_REPO, co04Asms),
    images: [],
    labId: null,
  },
  {
    id: 'co-w06',
    code: '0x04',
    weekLabel: 'WEEK 06 · CPU DESIGN',
    phase: 'midterm',
    title: 'Hack CPU 手繪電路圖、指令位元與控制邏輯式',
    shortTitle: 'CPU 手繪電路圖',
    category: 'Layer 3 · 微架構設計',
    tags: ['Hack CPU', '控制邏輯式', '16-bit指令格式', '手繪電路圖'],
    githubDir: `${CO_REPO}/blob/main/05/05_cpu.jpg`,
    issue: findIssue(coIssuesRaw, 11),
    summary: '親手繪製完整 Hack CPU 資料路徑與控制邏輯電路圖，並附上 16 位元 C-指令位元欄位拆解與 A/D/M/PC 載入邏輯方程式。',
    talkingPoints: [
      '16 位元指令拆解：bit 15 為指令類型 I（0=A指令, 1=C指令），bit 12 (a) 選 A 或 inM，bit 11..6 為 ALU 控制，bit 5..3 (d1..d3) 選寫入目標，bit 2..0 (j1..j3) 選跳躍條件。',
      '關鍵控制邏輯式：loadA = NOT(I) OR (I AND d1)、loadD = I AND d2、writeM = I AND d3。',
      'PC 跳躍判斷結合 ALU 旗標 zr 與 ng：I AND ((j1 AND ng) OR (j2 AND zr) OR (j3 AND !ng AND !zr))。',
    ],
    readme: `# Week 06：Hack CPU 手繪電路圖與控制邏輯式

在實作第 5 章 \`CPU.hdl\` 之前，先從架構面完整畫出 Hack CPU 的資料路徑（Datapath）與控制單元（Control Unit），確保每一條控制訊號都能直接對應到硬體邏輯閘。

## 16-bit C-指令欄位解碼
\`\`\`text
Bit:  15 | 14 13 | 12 | 11 10  9  8  7  6 |  5  4  3 |  2  1  0
      ---+-------+----+-------------------+----------+---------
欄位:  I |  x  x |  a | c1 c2 c3 c4 c5 c6 | d1 d2 d3 | j1 j2 j3
意義: Type        A/M    ALU Operation       dest       jump
\`\`\`

## 關鍵控制訊號邏輯方程式（與手繪圖對應）
- \`selA = NOT(I)\`（A 指令送 instruction 進 A 暫存器；C 指令送 ALU 輸出）
- \`loadA = NOT(I) OR (I AND d1)\`
- \`loadD = I AND d2\`
- \`selALU_y = a\`（0 選 A 暫存器，1 選外部記憶體 \`inM\`）
- \`writeM = I AND d3\`
- \`jump = I AND ((j1 AND ng) OR (j2 AND zr) OR (j3 AND NOT(ng) AND NOT(zr)))\`

> 請點擊上方 **「手寫筆記 / 電路圖」** 檢視高解析度手繪原稿！`,
    files: [],
    images: [
      {
        src: imgCo05_cpu,
        title: 'Hack CPU 完整手繪電路圖與指令位元表',
        caption: '包含 Mux16、A/D 暫存器、ALU、PC、完整控制邏輯式與 16-bit 指令欄位圖（111410501 李丞晏）',
      },
    ],
    labId: null,
  },
  {
    id: 'co-w07',
    code: '0x05',
    weekLabel: 'WEEK 07 · CH 05',
    phase: 'midterm',
    title: '完整計算機架構：Memory + CPU + Computer',
    shortTitle: 'CPU & 電腦整合',
    category: 'Layer 3 · 計算機硬體完成',
    tags: ['Memory.hdl', 'CPU.hdl', 'Computer.hdl', '馮紐曼/哈佛架構'],
    githubDir: `${CO_REPO}/tree/main/05`,
    issue: findIssue(coIssuesRaw, 12),
    summary: '將第 1～3 章所有元件正式組裝成一台可執行機器碼的 Hack 電腦：實作位址解碼 Memory.hdl、完整指令執行 CPU.hdl 與系統頂層 Computer.hdl。',
    talkingPoints: [
      'Memory.hdl 以 address[13..14] 切分三大記憶體區段：0x0000–0x3FFF (RAM16K)、0x4000–0x5FFF (Screen)、0x6000 (Keyboard)。',
      'CPU.hdl 將第 6 週手繪的控制邏輯式逐一化為 HDL 閘級連線，實現取指-解碼-執行-寫回循環。',
      'Computer.hdl 把 ROM32K、CPU 與 Memory 三大模組接在一起，正式完成一台從 Nand 閘蓋起來的完整電腦！',
    ],
    readme: `# Week 07：Nand2Tetris 第 5 章（計算機系統整合）

本週將前幾週打造的邏輯閘、ALU 與記憶體全部組裝起來，完成硬體篇最終里程碑（\`05/\` 共 3 顆核心頂層晶片）：

## 三大核心晶片
1. **\`Memory.hdl\`**：整合 \`RAM16K\`、\`Screen\` 與 \`Keyboard\`，透過高兩位元 \`address[13..14]\` 精準路由讀寫訊號。
2. **\`CPU.hdl\`**：整合 \`ALU\`、\`ARegister\`、\`DRegister\`、\`PC\` 與指令解碼邏輯，完整支援 Hack 所有 A/C 指令與條件跳躍。
3. **\`Computer.hdl\`**：連接 \`ROM32K\`（指令記憶體）、\`CPU\` 與 \`Memory\`（資料記憶體），構成完整的哈佛架構計算機，通過 \`Add\`、\`Max\`、\`Rect\` 等機器碼測試。`,
    files: collectFiles(CO_ROOT, CO_REPO, co05Hdls),
    images: [],
    labId: null,
  },
  {
    id: 'co-w08',
    code: '0x06',
    weekLabel: 'WEEK 08 · IC EDA',
    phase: 'midterm',
    title: 'IC 設計 EDA 工具實作報告 (veryl2chip)',
    shortTitle: 'IC EDA 報告',
    category: '硬體設計自動化',
    tags: ['EDA', 'Veryl', 'RTL模擬', '邏輯合成', '佈局繞線'],
    githubDir: `${CO_REPO}/tree/main/week_08`,
    issue: findIssue(coIssuesRaw, 13),
    summary: '深入研究積體電路電子設計自動化（EDA）完整流程，並實際操作 veryl2chip 線上 IDE 完成 Blinky 電路模擬、波形觀測與合成驗證。',
    talkingPoints: [
      '說明 EDA 如何將 RTL 硬體描述語言一路自動化轉換成邏輯閘網表、晶片佈局繞線（P&R）與光罩檔案（GDSII）。',
      '對照課堂 Nand2Tetris 手動連線與現代業界 EDA 自動化流程的演進關係。',
      '實作 veryl2chip Blinky 範例，完整記錄波形模擬與工具觀察心得。',
    ],
    readme: readText(path.join(CO_ROOT, 'week_08/README.md')),
    files: [],
    images: [],
    labId: null,
  },
  {
    id: 'co-w09',
    code: '0x07',
    weekLabel: 'WEEK 09 · MIDTERM',
    phase: 'midterm',
    title: '期中作業檢核總表 (W03–W08 / Ch 1–5)',
    shortTitle: '期中檢核表',
    category: '階段里程碑',
    tags: ['Midterm', 'Ch 1–5', '硬體篇完成'],
    githubDir: `${CO_REPO}/tree/main/week_09`,
    issue: findIssue(coIssuesRaw, 1),
    summary: '彙整計算機結構硬體篇（第 3～8 週，Nand2Tetris Project 1–5 + HackCPU 電路圖 + EDA 報告）的完整檢核進度。',
    talkingPoints: [
      '完成 Nand2Tetris 上半部「硬體篇」：從單一 Nand 閘一路建構出完整的 Hack Computer。',
      '所有第 1～5 章 HDL/ASM 程式碼、手繪電路圖與 EDA 報告皆已齊備。',
    ],
    readme: readText(path.join(CO_ROOT, 'week_09/README.md')),
    files: [],
    images: [],
    labId: null,
  },
  {
    id: 'co-w10',
    code: '0x08',
    weekLabel: 'WEEK 10 · CH 06',
    phase: 'final',
    title: 'Hack 組譯器 (Two-Pass Assembler)',
    shortTitle: '組譯器 Assembler',
    category: 'Layer 4 · 系統軟體',
    tags: ['Assembler', 'Two-Pass', 'Symbol Table', '16-bit Binary', 'Python'],
    githubDir: `${CO_REPO}/tree/main/week_10`,
    issue: findIssue(coIssuesRaw, 15),
    summary: '以 Python 實作完整的兩階段（Two-Pass）Hack 組譯器，將 .asm 組合語言與符號標籤編譯為 16 位元 .hack 機器碼。',
    talkingPoints: [
      '第一階段（Pass 1）掃描所有 (LABEL) 標籤並記錄對應的 ROM 指令位址，解決向前參照（Forward Reference）。',
      '第二階段（Pass 2）透過符號表解析預定義符號（R0~R15, SCREEN, KBD）與動態變數（從 RAM[16] 起配置），查表組裝 C-指令 16 位元二進位碼。',
      '正式跨過「硬體」與「軟體」的邊界：程式設計師不再需要手寫 0 與 1。',
    ],
    readme: readText(path.join(CO_ROOT, 'week_10/README.md')),
    files: collectFiles(CO_ROOT, CO_REPO, ['week_10/assembler.py']),
    images: [],
    labId: null,
  },
  {
    id: 'co-w11',
    code: '0x09',
    weekLabel: 'WEEK 11 · CH 07–08',
    phase: 'final',
    title: 'Nand2Tetris 虛擬機翻譯器 (VM Translator 單檔網頁版)',
    shortTitle: 'VM 虛擬機網頁版',
    category: 'Layer 4 · 虛擬機層',
    tags: ['VM Translator', 'Stack Machine', 'Bootstrap', '互動網頁版'],
    githubDir: `${CO_REPO}/tree/main/week_11`,
    issue: findIssue(coIssuesRaw, 16),
    summary: '開發零相依單檔網頁版 Nand2Tetris VM Translator，支援堆疊算術、8 大記憶體區段、流程控制、多檔函式呼叫與 Bootstrap 啟動碼生成。',
    talkingPoints: [
      '堆疊機模型（Stack Machine）讓高階語言與硬體解耦：所有運算與區域變數都圍繞 SP/LCL/ARG/THIS/THAT 運作。',
      '完整實作函式呼叫框架（Call Frame）：保存返回位址與四個段指標，支援遞迴（FibonacciElement）與多檔案靜態變數隔離。',
      '特色亮點：做成獨立互動網頁工具，現場可在「互動實驗室」直接貼上 VM 碼即時翻譯成 Hack 組合語言！',
    ],
    readme: readText(path.join(CO_ROOT, 'week_11/README.md')),
    files: collectFiles(CO_ROOT, CO_REPO, ['week_11/index.html']),
    images: [],
    labId: 'vm-translator',
  },
  {
    id: 'co-w12',
    code: '0x0A',
    weekLabel: 'WEEK 12 · CH 10–11',
    phase: 'final',
    title: 'Jack 物件導向語言編譯器 (Jack Compiler)',
    shortTitle: 'Jack 編譯器',
    category: 'Layer 5 · 編譯器',
    tags: ['Tokenizer', 'Recursive Descent', 'Symbol Table', 'Code Gen', 'Python'],
    githubDir: `${CO_REPO}/tree/main/week_12`,
    issue: findIssue(coIssuesRaw, 18),
    summary: '以 Python 實作完整的 Jack 編譯器（25.9KB），涵蓋詞法分析、遞迴下降語法分析、雙層符號表（Class/Subroutine）與 VM 碼生成，並附自動化測試腳本。',
    talkingPoints: [
      '編譯器四大核心模組：Tokenizer（詞法切分）→ SymbolTable（變數作用域管理）→ CompilationEngine（遞迴下降剖析）→ VMWriter（堆疊機程式碼生成）。',
      '處理物件導向關鍵機制：建構子呼叫 Memory.alloc 配置物件、method 隱含傳遞 argument 0 (this)、陣列存取透過 pointer 1 (THAT) 完成。',
      '透過 test_project11.py 驗證 Seven、ConvertToBin、Square、Average、Pong、ComplexArrays 等完整專案。',
    ],
    readme: readText(path.join(CO_ROOT, 'week_12/README.md')),
    files: collectFiles(CO_ROOT, CO_REPO, [
      'week_12/jack_compiler.py',
      'week_12/test_project11.py',
    ]),
    images: [],
    labId: null,
  },
  {
    id: 'co-w13',
    code: '0x0B',
    weekLabel: 'WEEK 13 · CH 12',
    phase: 'final',
    title: 'Jack 作業系統架構與八大系統模組剖析',
    shortTitle: 'Jack 作業系統 OS',
    category: 'Layer 5 · 作業系統',
    tags: ['Jack OS', 'Heap管理', 'Bresenham畫線', '點陣字型', '8大模組'],
    githubDir: `${CO_REPO}/tree/main/week_13`,
    issue: findIssue(coIssuesRaw, 20),
    summary: '深度解析 Nand2Tetris 第 12 章 Jack OS 的開機契約、記憶體佈局與八大標準函式庫（Math、Memory、Screen、Output、Keyboard、String、Array、Sys）。',
    talkingPoints: [
      '剖析開機啟動契約：Sys.init 依序初始化 Memory、Math、Screen、Output、Keyboard 後才把控制權交給 Main.main。',
      '涵蓋高效位元演算法：無硬體乘除下的 O(16) 移位乘除法、Free-List 動態記憶體配置（alloc/deAlloc）、Bresenham 畫線與點陣字型渲染。',
      '同時收錄 Project 12 全部 8 個 Jack OS 原始碼檔可供現場對照程式碼講解。',
    ],
    readme: readText(path.join(CO_ROOT, 'week_13/README.md')),
    files: collectFiles(CO_ROOT, CO_REPO, co12OsJacks),
    images: [],
    labId: null,
  },
  {
    id: 'co-w14',
    code: '0x0C',
    weekLabel: 'WEEK 14 · CAPSTONE',
    phase: 'final',
    title: '課程總結：從 Compiler 到 Logic Gate 完整貫通',
    shortTitle: '全棧總結 (Compiler→Gate)',
    category: '全學期總架構',
    tags: ['5層抽象', '端對端追蹤', 'Pong全流程', '課程反思'],
    githubDir: `${CO_REPO}/tree/main/week_14`,
    issue: findIssue(coIssuesRaw, 21),
    summary: '以近兩萬字完整總結整學期計算機結構五層抽象，並端對端追蹤一行 let x = 2 + 3; 與 Pong 遊戲如何從高階程式碼一路落實到最底層 Nand 邏輯閘。',
    talkingPoints: [
      '五層抽象貫通：OS + Compiler → VM 虛擬機 → Machine (CPU+RAM+I/O) → Register+Memory+ALU → Logic Gates。',
      '端對端追蹤實例：一行 let x = 2 + 3; 歷經語法剖析、VM 堆疊操作、Hack 組譯、16-bit 機器碼解碼，最終觸發 ALU Add16 與 DFF 翻轉。',
      '搭配「互動實驗室」五層全棧步進器，一鍵帶全班從高階程式走到邏輯閘！',
    ],
    readme: readText(path.join(CO_ROOT, 'week_14/README.md')),
    files: [],
    images: [],
    labId: 'fullstack',
  },
];

const payload = {
  meta: {
    semester: '115 學年上學期',
    school: '國立金門大學資訊工程學系',
    instructor: '陳鍾誠 教授',
    studentName: '李丞晏',
    studentId: '111410501',
    seatNo: '01',
    generatedAt: '2026-12-16',
    repos: {
      alg: ALG_REPO,
      co: CO_REPO,
      algIssues: 'https://github.com/ccc115a/_alg/issues',
      coIssues: 'https://github.com/ccc115a/_co/issues',
    },
  },
  courses: {
    alg: {
      id: 'alg',
      slot: '01',
      code: 'ALG-1151',
      name: '演算法',
      enName: 'ALGORITHMS',
      accent: 'cyan',
      repoUrl: ALG_REPO,
      issuesUrl: 'https://github.com/ccc115a/_alg/issues',
      tagline: '從查表法、遞迴與動態規劃，一路探索最佳化、搜尋、蒙地卡羅到計算理論與 Lean 4 形式化數學證明。',
      stats: {
        units: algUnits.length,
        codeFiles: algUnits.reduce((a, u) => a + u.files.length, 0),
        docs: algUnits.filter(u => u.readme.length > 0).length,
        images: algUnits.reduce((a, u) => a + u.images.length, 0),
        labs: algUnits.filter(u => u.labId).length,
      },
      units: algUnits,
    },
    co: {
      id: 'co',
      slot: '02',
      code: 'CO-1151',
      name: '計算機結構',
      enName: 'COMPUTER ORGANIZATION',
      accent: 'emerald',
      repoUrl: CO_REPO,
      issuesUrl: 'https://github.com/ccc115a/_co/issues',
      tagline: '完整貫通 Nand2Tetris 現代計算機五層架構：從單一 Nand 邏輯閘、ALU、RAM、Hack CPU、EDA，到組譯器、虛擬機、Jack 編譯器與作業系統。',
      stats: {
        units: coUnits.length,
        codeFiles: coUnits.reduce((a, u) => a + u.files.length, 0),
        docs: coUnits.filter(u => u.readme.length > 0).length,
        images: coUnits.reduce((a, u) => a + u.images.length, 0),
        labs: coUnits.filter(u => u.labId).length,
      },
      units: coUnits,
    },
  },
};

const outPath = path.join(DATA_DIR, 'courses.js');
fs.writeFileSync(outPath, 'window.COURSE_DATA = ' + JSON.stringify(payload) + ';\n', 'utf8');
console.log('Successfully generated:', outPath);
console.log('ALG stats:', payload.courses.alg.stats);
console.log('CO stats:', payload.courses.co.stats);
console.log('Data file size:', (fs.statSync(outPath).size / 1024).toFixed(1), 'KB');
