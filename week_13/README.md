# Nand2Tetris 第 12 章：Jack 作業系統（Jack OS）

本文件說明 [Nand2Tetris Project 12](https://github.com/ccc115a/co/tree/main/nand2tetris/12) 中 **Jack 作業系統（Jack OS）** 的整體架構、設計理念、核心演算法與底層運作原理。

## 1. 概述與設計定位

在 Nand2Tetris 的軟硬體分層架構中，Jack OS 位於**高階語言（Jack）**與**虛擬機／Hack 硬體平台**之間，扮演「標準函式庫」與「硬體抽象層」的雙重角色。高階程式撰寫的運算（如 `*`、`/`）、資料結構（如 `String`、`Array`）與輸出入操作，都會由編譯器轉換為對 Jack OS 類別函式的呼叫。

Jack OS 由 **8 個 Jack 類別**組成，提供兩大類服務：

1. **語言擴充（Language Extensions）**：數學運算（`Math`）、抽象資料型別（`String`、`Array`）、文字與圖形輸出（`Output`、`Screen`）、鍵盤輸入（`Keyboard`）。
2. **系統服務（System Services）**：動態記憶體配置與回收（`Memory`）、I/O 裝置驅動（`Screen`、`Keyboard`）以及系統啟動與控制（`Sys`）。

---

## 2. 專案目錄結構

參考儲存庫 [`ccc115a/co/nand2tetris/12`](https://github.com/ccc115a/co/tree/main/nand2tetris/12) 包含 8 個 OS 模組的原始碼（`.jack`）、對應的繁體中文技術說明文件（`.jack.md`），以及 8 個獨立的單元測試資料夾：

| 模組名稱 | 原始碼與說明文件 | 測試目錄 | 核心職責 |
| :--- | :--- | :--- | :--- |
| **Math** | `Math.jack` / `Math.jack.md` | `MathTest/` | 乘法、除法、平方根、絕對值、極值 |
| **Memory** | `Memory.jack` / `Memory.jack.md` | `MemoryTest/` | RAM 直接讀寫（`peek`/`poke`）與 Heap 動態配置 |
| **Screen** | `Screen.jack` / `Screen.jack.md` | `ScreenTest/` | 512×256 黑白點陣繪圖與螢幕記憶體操作 |
| **Output** | `Output.jack` / `Output.jack.md` | `OutputTest/` | 23×64 文字終端機、11×8 點陣字型與游標控制 |
| **Keyboard** | `Keyboard.jack` / `Keyboard.jack.md` | `KeyboardTest/` | 鍵盤字元碼輪詢與字元／字串／整數輸入 |
| **String** | `String.jack` / `String.jack.md` | `StringTest/` | 可變長度字串與整數／字串雙向轉換 |
| **Array** | `Array.jack` / `Array.jack.md` | `ArrayTest/` | 動態陣列空間配置與釋放 |
| **Sys** | `Sys.jack` / `Sys.jack.md` | `SysTest/` | 系統開機初始化、延遲等待、錯誤顯示與停機 |

---

## 3. 系統架構與啟動流程（Bootstrapping）

### 3.1 Hack RAM 記憶體配置

Jack OS 直接透過記憶體位址與底層硬體溝通，Hack 電腦的 16-bit RAM 位址空間（`0`–`32767`）劃分如下：

| 位址範圍 | 區段名稱 | 用途說明 |
| :--- | :--- | :--- |
| `0` – `15` | 虛擬暫存器 | `SP`、`LCL`、`ARG`、`THIS`、`THAT` 等指標 |
| `16` – `255` | 靜態變數區 | 各 `.vm` 檔案的 `static` 變數 |
| `256` – `2047` | Stack（堆疊） | 函式呼叫框架、區域變數與運算堆疊 |
| `2048` – `16383` | Heap（堆積） | 動態物件與陣列配置空間（共 14,336 words） |
| `16384` – `24575` | Screen Memory Map | 8K 螢幕記憶體映射（對應 512×256 像素） |
| `24576` | Keyboard Memory Map | 1 word 鍵盤暫存器（無按鍵時為 `0`） |

### 3.2 開機啟動契約（Bootstrapping Contract）

整個電腦系統從通電到執行使用者程式，依賴四層之間的契約銜接：

1. **硬體契約**：電腦重置（Reset）時，從 `ROM[0]` 開始執行機器碼指令。
2. **VM 契約**：VM 翻譯器在 `ROM[0]` 寫入啟動碼（Bootstrap code），將堆疊指標設為 `SP = 256`，並呼叫 `Sys.init`。
3. **OS 契約**：`Sys.init()` 依序初始化各 OS 模組，正確順序為 `Memory.init()` → `Math.init()` → `Screen.init()` → `Output.init()` → `Keyboard.init()`（`Memory` 必須最先，因為後續模組的 `Array.new`／`String.new` 都依賴 `Memory.alloc`），完成後呼叫 `Main.main()`，待程式結束再呼叫 `Sys.halt()`。
4. **Jack 語言契約**：所有使用者應用程式的進入點統一為 `Main.main()`。

---

## 4. 核心模組設計與運作原理

### 4.1 `Memory`：直接記憶體存取與 Heap 管理

Hack 平台沒有作業系統層級的虛擬記憶體保護，Jack OS 利用 Jack 語言「弱型別」的特性實作底層記憶體存取：

- **無限制存取（`peek` / `poke`）**：宣告 `static Array memory;` 並在 `Memory.init()` 中執行 `let memory = 0;`。由於編譯器將 `memory[addr]` 編譯為存取 `RAM[0 + addr]`，因此 `peek(address)` 只需回傳 `memory[address]`，`poke(address, value)` 只需寫入 `memory[address] = value`，即可讀寫整個 RAM 空間（包含 I/O 映射區）。
- **Heap 動態管理（`alloc` / `deAlloc`）**：
  - Heap 範圍為 `2048` 至 `16383`，由一條**空閒鏈結串列（Free List）**管理可用區塊。
  - **區塊標頭設計**：每個空閒區塊開頭保留 2 個 word 作為中繼資料—word 0 記錄區塊長度（`FL_LENGTH`，含 2 個標頭 word），word 1 記錄下一個空閒區塊位址（`FL_NEXT`，尾端為 `null = 0`）；`NO_BLOCK = 16384` 則是 `best_fit` 找不到足夠區塊時的回傳哨兵。已配置出去的區塊則在回傳位址前 1 個 word 記錄配置大小（`ALLOC_SIZE`，含 1 個標頭 word），供日後回收使用。
  - **配置演算法（Best-Fit）**：在參考實作 `Memory.jack` 中，`alloc(size)` 透過 `Memory.best_fit` 遍歷 Free List，尋找滿足 `segment_length >= size + 1`（或預留標頭空間）的最小可用區塊並進行分割，以減少大型連續空間的浪費。
  - **釋放與碎片化**：`deAlloc(object)` 將釋放的區塊重新接回 Free List，並與相鄰的空閒區塊合併（Coalescing），以降低外部碎片化（Fragmentation）。即便如此，長時間頻繁配置與釋放仍可能留下難以利用的碎片。

### 4.2 `Math`：軟體模擬高效算術運算

Hack ALU 僅支援加減法與位元邏輯運算，不提供硬體乘法器與除法器，因此 Jack 程式中的 `*` 與 `/` 皆由編譯器轉為呼叫 `Math.multiply` 與 `Math.divide`。

- **位元遮罩表（`powers_of_two`）**：`Math.init()` 預先建立長度為 16 的靜態陣列，儲存 $2^0$ 至 $2^{15}$，供輔助函式 `bit(x, n)` 在 $O(1)$ 時間內檢查整數 `x` 的第 `n` 個位元是否為 `1`。
- **乘法（`multiply(x, y)`）**：採用**二進位長乘法（Shift-and-Add）**。逐一檢查乘數 `y` 的 16 個位元，若第 `i` 位元為 `1`，便將左移後的 `xShifted` 累加至總和。
  - **效能與特性**：迴圈固定執行 16 次，時間複雜度為 $O(n)$（$n = 16$，在固定字長下可視為 $O(1)$），遠優於重複加法的 $O(y)$；且演算法天然相容於二補數負數與 $\bmod 2^{16}$ 溢位行為。
  - **除法（`divide(x, y)`）**：先取 $|x|$ 與 $|y|$ 進行無號整數除法，最後再決定商數符號。演算法基於恆等式 $x / y = 2 \cdot (x / (2y))$，以遞迴方式將除數倍增（`divide(x, 2 * y)`），再根據餘數決定回傳 `2 * q` 或 `2 * q + 1`。
  - **溢位防護**：當 `2 * y` 超過 16-bit 有號整數上限時會變成負數，因此終止條件必須同時檢查 `y > x` 或 `y < 0`。複雜度為 $O(\log_2 x)$。
- **平方根（`sqrt(x)`）**：利用 $y^2$ 在非負整數域上的單調遞增特性，於 $0 \dots 2^{n/2} - 1$（16-bit 下即 $j = 7 \dots 0$）範圍內進行**二元搜尋**。若 `(y + 2^j)^2 <= x` 且無溢位（即 `(y + 2^j)^2 > 0`），則將該位元設為 `1`。複雜度同樣為 $O(\log_2 x)$。

### 4.3 `Array` 與 `String`：複合資料型別

- **`Array`**：極簡封裝類別，`Array.new(size)` 必須宣告為 `function`（而非 `constructor`），直接呼叫並回傳 `Memory.alloc(size)` 的基底位址；`dispose()` 則呼叫 `Memory.deAlloc(this)`。Jack 的陣列本身不額外儲存長度資訊。
- **`String`**：在內部維護 `Array buffer`、最大容量 `buffer_len` 與目前長度 `str_len`（參考實作會在 `maxLength = 0` 時自動調整為 `1` 以確保配置合法）。
  - **字元操作**：`charAt`、`setCharAt`、`appendChar`、`eraseLastChar` 皆透過讀寫 `buffer` 與更新 `str_len` 完成。
  - **整數與字串轉換**：
    - `intValue()`（`string2Int`）：從最高位字元掃描至非數字字元，依序計算 `val = val * 10 + (c - 48)`（若有負號則取負）。
    - `setInt(number)`（`int2String`）：透過遞迴拆解 `number / 10`，以 `number - (number / 10) * 10` 取得個位數，加上 ASCII `'0'`（`48`）後依序附加至字串尾端（負數則先附加負號）。
  - **控制字元常數**：`newLine()` 回傳 `128`、`backSpace()` 回傳 `129`、`doubleQuote()` 回傳 `34`。

### 4.4 `Screen`：記憶體映射點陣繪圖

Hack 螢幕解析度為 **512×256** 黑白像素（左上角為 `(0, 0)`），直接映射至 `RAM[16384..24575]`，每列 512 像素由 32 個 16-bit word 組成。

- **像素定址（`drawPixel(x, y)`）**：
  - 目標記憶體位址：`16384 + 32 * y + (x / 16)`
  - 目標位元位置：`x % 16`（使用位元遮罩與 `Memory.peek` / `Memory.poke` 修改單一位元，保留同一個 word 內其餘 15 個像素的狀態）。
- **直線繪製（`drawLine(x1, y1, x2, y2)`）**：
  - **無浮點數 Bresenham 概念演算法**：為避免昂貴的浮點數與除法運算，演算法追蹤已向右移動的步數 `a` 與垂直移動的步數 `b`，並維護誤差累積值 `diff = a * dy - b * dx`。
  - 每次迴圈僅需判斷 `diff < 0`：若成立則水平移動並執行 `diff += dy`，否則垂直移動並執行 `diff -= dx`。全程僅使用整數加減法，並針對四個象限方向及純水平／純垂直線條進行最佳化（水平線可直接對整塊 16-bit word 寫入以大幅加速）。
- **圓形繪製（`drawCircle(x, y, r)`）**：
  - 採用**水平掃描線填滿法**：針對垂直偏移量 `dy` 從 `-r` 到 `r`，利用畢氏定理計算左右端點水平距離 $\sqrt{r^2 - dy^2}$，呼叫 `drawHorizontalLine` 繪製該列水平線段。
  - 為防止 16-bit 整數計算 $r^2$ 時發生溢位（$182^2 = 33,124 > 32,767$），規格限制半徑 $r \le 181$。

### 4.5 `Output`：點陣字型與文字輸出

`Output` 在 512×256 的圖形畫面上抽象出 **23 行（`0..22`）× 64 列（`0..63`）** 的文字網格：

  - **11×8 點陣字型**：每個字元佔用高 11 像素、寬 8 像素的框架（含右側 2 列與下方 1 行空白作為字距與行距）。`Output.init()` 會建立 `charMaps` 陣列，為每個 ASCII 字元儲存 11 個橫列點陣數值（非可列印字元則顯示實心黑方塊）。
- **游標與輸出控制**：內部維護 `cursor_x`（`0..63`）與 `cursor_y`（`0..22`）。`printChar(c)` 會處理換行（`128`）、退格（`129`）及一般字元繪製，並自動推進游標或換行；`printInt(i)` 則藉助 `String.setInt` 完成數字格式化輸出。

### 4.6 `Keyboard`：鍵盤輸入驅動

鍵盤硬體狀態即時反映於 `RAM[24576]`：未按鍵時為 `0`，按下時為 Hack 字元集編碼（`32..126` 為可列印字元，`128..152` 為功能鍵如 `newline=128`、`backspace=129`、方向鍵與 `F1`–`F12`）。

- `keyPressed()`：透過 `Memory.peek(24576)` 立即回傳當前按鍵碼。
- `readChar()`：顯示游標後進入忙碌等待（Busy-wait），先等待使用者**按下按鍵**，記錄鍵碼後再等待**放開按鍵**，最後將字元回顯至螢幕並推進游標。
- `readLine(message)`：先印出提示訊息，持續呼叫 `readChar()` 累積字元至字串，遇 `backSpace` 時刪除最後一字元並呼叫 `Output.backSpace()`，直到讀取 `newLine` 為止。
- `readInt(message)`：內部呼叫 `readLine(message)` 並透過 `String.intValue()` 轉為整數回傳。

### 4.7 `Sys`：系統服務

- `halt()`：以 `while (true) {}` 無窮迴圈凍結 CPU 執行。
- `wait(duration)`：透過雙層空迴圈消耗 CPU 週期，模擬約 `duration` 毫秒的延遲（迴圈次數依模擬器／硬體時脈調整）。
- `error(errorCode)`：呼叫 `Output` 印出 `"ERR<errorCode>"` 格式訊息後立即呼叫 `Sys.halt()` 終止程式。

---

## 5. 開發與測試策略

### 5.1 解決模組相依性的「先有雞還是先有蛋」難題

Jack OS 的 8 個類別高度相互依賴（例如 `Output` 需要 `Array` 與 `Math`，`Keyboard` 需要 `Output` 與 `String`）。為了能獨立開發與單元測試單一模組，Project 12 採用與早期 Unix 系統相似的**逆向替換（Reverse-engineering）測試策略**：

- **VM Emulator 內建 OS 機制**：當 VM Emulator 執行 `call Foo.bar` 時，若已載入的資料夾內存在 `Foo.vm`，就執行我們寫的版本；若不存在，模擬器會自動改用**內建（Built-in）的 OS 實作**。
- 因此，8 個 OS 類別可以**依任意順序、個別放入對應的 `XxxTest/` 資料夾中**與測試用 `Main.jack` 一同編譯並獨立測試。

### 5.2 兩階段驗證流程

1. **單元測試（Unit Testing）**：
   - **自動化腳本比對（`Math`、`Memory`、`Array`）**：將 `Xxx.jack` 複製到 `XxxTest/` 並以 Jack 編譯器編譯後，在 VM Emulator 載入資料夾內的 `.tst` 腳本執行，驗證輸出與 `.cmp` 比對檔完全一致（`Memory` 的細部鏈結串列結構可搭配單步除錯檢視 RAM）。
   - **視覺與互動驗證（`String`、`Output`、`Screen`、`Keyboard`、`Sys`）**：編譯測試資料夾並直接載入 VM Emulator 執行，比對螢幕文字輸出、房子與太陽幾何圖形、按鍵回顯／退格互動，以及 `Sys.wait` 約 2 秒的延遲時間。
2. **系統整合測試（Pong Game）**：
   - 將全部 8 個實作完成的 `.jack` 檔案複製到 `projects/11/Pong/` 目錄並重新編譯，於 VM Emulator 中載入執行。若 Pong 遊戲能正常顯示記分板、球拍移動與碰撞反彈，即代表整個 Jack OS 通過整合驗證。

---

## 6. 與現代作業系統的差異與設計取捨

為了在教學架構下維持簡潔與清晰，Jack OS 刻意省略了現代作業系統的多項進階機制：

- **無特權分級與保護模式**：現代 OS 區分 Kernel Mode 與 User Mode，應用程式需透過系統呼叫（Syscall / Trap）取得服務；在 Hack 系統中，OS 程式碼與使用者程式處於相同的執行權限，僅透過一般函式呼叫溝通。
- **單工執行環境**：不支援多執行緒（Multi-threading）、多行程排程（Multi-processing）與記憶體保護。
- **無周邊與網路堆疊**：缺乏檔案系統（File system）、視窗管理（Shell / Windowing）、安全性控管與網路通訊協定。
- **純軟體算術與繪圖**：現代電腦將乘除法交由硬體 ALU、複雜圖形交由 GPU 加速處理；Hack 平台沒有獨立的 GPU 或硬體乘除法單元，所有運算皆由 CPU 執行 Jack OS 程式碼完成，展現了軟硬體介面分工的本質。

---

> 本文件由 **opencode（AI 程式助理）** 協助製作。
