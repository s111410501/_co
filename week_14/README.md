# 計算機結構課程總結：從 Compiler 到 Logic Gate 的完整貫通

| 欄位 | 內容 |
| --- | --- |
| 課程名稱 | 計算機結構（Computer Organization） |
| 學期 | 115 學年上學期 |
| 學校／系所 | [金門大學資訊工程系](https://www.nqu.edu.tw/educsie/index.php) |
| 授課教師 | [陳鍾誠](https://www.nqu.edu.tw/educsie/index.php?act=blog&code=list&ids=4) |
| 學生／學號 | 李丞晏（01） |
| 課程儲存庫 | <https://github.com/s111410501/_co> |
| 線上工具 Demo | [VM Translator 單檔網頁版](https://www.google.com/search?q=https://s111410501.github.io/_co/week_11/) |
| 核心教材與工具 | Nand2Tetris（*The Elements of Computing Systems*）、veryl2chip EDA |

---

## 一眼看懂這門課在做什麼

**一句話總結**：這門課讓我從一顆最基礎的 **`Nand` 邏輯閘**出發，親手打造出一台能真正執行 **Pong 乒乓球遊戲**的完整 16-bit 電腦——涵蓋硬體電路、CPU 與記憶體、組譯器、虛擬機、高階語言編譯器與作業系統，並銜接現代 IC 設計的 **EDA（電子設計自動化）** 流程。

### 五層架構速覽（由上而下：Compiler → Gates）

如果把電腦拆成五層，每一層都在解決「**如何把上一層的抽象概念，翻譯成下一層看得懂的語言**」：

| 層級 | 名稱 | 輸入 → 輸出 | 白話理解：這一層在做什麼？ | 我的實作成果 |
| :---: | --- | --- | --- | --- |
| **1** | **OS + Compiler** | `.jack` → `.vm` | 讓人類用高階物件導向語法寫程式，並提供數學、繪圖、記憶體配置等系統功能 | [jack\_compiler.py](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_12/jack_compiler.py)、[Jack OS 報告](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_13/README.md) |
| **2** | **Virtual Machine** | `.vm` → `.asm` | 扮演「跨平台翻譯官」，用統一的堆疊機模型隔離高階語言與底層硬體 | [網頁版 VM Translator](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_11/index.html) |
| **3** | **Machine** | `.asm` → `.hack` → 硬體執行 | 把組合語言轉成 16-bit 機器碼，並把 CPU、RAM、ROM 與螢幕鍵盤接成完整電腦 | [assembler.py](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_10/assembler.py)、[CPU.hdl](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/05/CPU.hdl)、[Memory.hdl](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/05/Memory.hdl) |
| **4** | **Register + Memory + ALU** | 電位訊號 → 運算與記憶 | 打造電腦的「計算心臟（ALU）」與「記憶細胞（DFF → Register → RAM16K）」 | [ALU.hdl](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/02/ALU.hdl)、[`03/` 記憶體晶片](https://github.com/s111410501/_co/tree/main/03) |
| **5** | **Gates & EDA** | `Nand` → 邏輯閘 / `GDSII` | 只用一顆 `Nand` 閘搭出所有邏輯電路，並體驗現代晶片合成與佈局繞線 | [`01/` 邏輯閘](https://github.com/s111410501/_co/tree/main/01)、[EDA 實作報告](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_8/README.md) |

### 整條技術流水線（Top-Down：Compiler → Gates）

```text
[1. OS + Compiler]     高階 Jack 程式 (.jack) + Jack OS 標準函式庫
        │               └─ Jack Compiler (Tokenizer → Parser → Symbol Table → VM Writer)
        ▼
[2. Virtual Machine]   平台無關的堆疊機指令 (.vm)
        │               └─ VM Translator (算術 / 8 大記憶體區段 / 流程 / 函式呼叫 + Bootstrap)
        ▼
[3. Machine]           Hack 組合語言 (.asm) ──► 16-bit 機器碼 (.hack)
        │               └─ Two-Pass Assembler (符號表 + A/C 指令編碼)
        │               └─ Real Machine: CPU + Memory (RAM16K + Screen + Keyboard) + ROM32K
        ▼
[4. Register+Mem+ALU]  時序與運算核心 (ALU 18 種運算, DFF → Bit → Register → PC → RAM16K)
        │
        ▼
[5. Gates & EDA]       組合邏輯閘 (Nand → Not/And/Or/Xor/Mux/DMux) + 現代 EDA (RTL → GDSII)
```

---

## 端對端實例追蹤：一行 `let x = 2 + 3;` 如何走到邏輯閘？

為了讓整個架構更容易讀懂，下面追蹤一段最簡單的 Jack 程式碼（假設 `x` 是函式內第一個 `var` 區域變數），看它如何一層一層被拆解成電位訊號：

```text
[1. Jack 高階語言]
    let x = 2 + 3;
        │  (Jack Compiler: jack_compiler.py)
        ▼
[2. VM 虛擬機指令]
    push constant 2
    push constant 3
    add
    pop local 0
        │  (VM Translator: week_11/index.html)
        ▼
[3. Hack 組合語言]
    @2        // 將常數 2 載入 A，透過 D=A 推入 *SP，並讓 SP++
    D=A
    @SP
    A=M
    M=D
    @SP
    M=M+1
    ...       // 同理推入 3；add 彈出兩數相加；pop local 0 存入 *(LCL+0)
        │  (Assembler: week_10/assembler.py)
        ▼
[4. 16-bit 機器碼 (.hack)]
    @2    ──► 0000000000000010   (A-指令: bit[15]=0, value=2)
    D=A   ──► 1110110000010000   (C-指令: a=0, c1..c6=110000, d1..d3=010, j=000)
    @3    ──► 0000000000000011   (A-指令: bit[15]=0, value=3)
    D=D+A ──► 1110000010010000   (C-指令: a=0, c1..c6=000010, d1..d3=010, j=000)
        │  (CPU.hdl 取指與解碼)
        ▼
[5. CPU / ALU / Register]
    CPU 解析 D=D+A：isC=1、a=0（ALU y 輸入選 ARegister），c1..c6=000010（ALU 執行 x+y）
    d2=1 觸發 DRegister 的 load=1，在下一個時脈正緣將 5 (000...0101) 鎖存進 DFF
        │  (ALU.hdl → Add16.hdl → FullAdder.hdl → HalfAdder.hdl)
        ▼
[6. Gates 邏輯閘]
    Add16 內的 16 個 FullAdder 透過 Xor、And、Or 計算和與進位；
    所有邏輯閘最終全部展開為最底層的 Nand(a, b) 電位運算。
```

### 放大到真實專案：Pong 乒乓球遊戲如何跑在這台電腦上？

這套五層架構不是紙上談兵，而是真的能跑起整套 **Pong 遊戲**（位於 `09/Pong`、`11/Pong`、`06/pong/Pong.asm`）：

1. **寫遊戲（Jack + OS）**：`PongGame.jack` 用物件導向寫球拍移動、球的碰撞反彈與計分，並呼叫 `Screen.drawRectangle` 畫圖、`Keyboard.keyPressed` 偵測方向鍵。
2. **編譯與連結（Compiler + VM）**：`jack_compiler.py` 將遊戲與 8 個 Jack OS 模組編譯成 `.vm`，再由 VM Translator 加上 `Sys.init` 開機碼，翻譯成 **27,483 行** Hack 組合語言 `Pong.asm`。
3. **組譯與執行（Assembler + Machine）**：`assembler.py` 把 `Pong.asm` 轉成 `.hack` 機器碼燒進 `ROM32K`。通電後 `CPU.hdl` 從 `ROM[0]` 開始取指執行，用 `ALU` 計算座標、把像素寫進 `RAM[16384..24575]`（螢幕就亮出球拍與球），同時讀取 `RAM[24576]`（鍵盤）回應玩家操作。

---

## 1. OS + Compiler：高階語言如何變成中間碼與系統服務

> **白話理解**：硬體只會做加減法與讀寫記憶體，不懂什麼是「物件」、「字串」、「迴圈」或「畫圓」。這一層的 **Compiler** 負責把高階語法拆解翻譯，而 **Jack OS** 則補齊硬體沒做的乘除法、動態記憶體與螢幕鍵盤驅動。

### 1.1 Jack Compiler（`10/`、`11/`、`week_12/`）

在 Project 10 與 Project 11 中，我使用 Python 實作了完整的 **Jack 編譯器**（`week_12/jack_compiler.py`），將高階物件導向語言 `.jack` 編譯成 `.vm` 虛擬機指令。

- **Tokenizer（詞法分析）**：清除 `//` 與 `/* */` 註解，將原始碼切分為關鍵字、符號、整數（`0..32767`）、字串常數與識別字，並保留行號與欄位以精準回報語法錯誤。
- **Parser + 雙層 Symbol Table（語法與符號管理）**：採用**遞迴下降法（Recursive Descent）**在解析語法的同時直接生成 VM 指令，不需額外建立 AST。符號表分為兩個作用域：

| 作用域 | 變數種類 | VM 對應區段 | 生命週期與配置規則 |
| --- | --- | --- | --- |
| 類別層級 | `static` | `static` | 全程式共用；進入新副程式時保留 |
| 類別層級 | `field` | `this` | 物件實體欄位；`constructor` 依欄位數呼叫 `Memory.alloc` 並設定 `pointer 0` |
| 副程式層級 | `argument` | `argument` | 函式參數；若為 `method`，`argument 0` 隱含保留給 `this` |
| 副程式層級 | `var` | `local` | 區域變數；每次進入新副程式時重置副程式符號表 |

- **VM Writer（程式碼生成策略）**：
  - **運算與系統呼叫**：將 `a * b`、`a / b` 轉為 `call Math.multiply 2` 與 `call Math.divide 2`；將字串 `"abc"` 展開為 `String.new` 搭配逐字元 `String.appendChar`。
  - **陣列與物件定址**：計算 `a[i]` 時，先將基底位址與索引相加，存入 `pointer 1`（即 `THAT`），再透過 `that 0` 讀寫記憶體，避免覆寫正在使用的 `THIS`（`pointer 0`）。
  - **流程控制標籤**：為每個副程式獨立維護計數器，生成互不衝突的 `IF_TRUE` / `IF_FALSE` / `IF_END` 與 `WHILE_EXP` / `WHILE_END`。
- **驗證成果**：`week_12/test_project11.py` 實測 Project 11 全部 6 個專案（`Average`、`ComplexArrays`、`ConvertToBin`、`Pong`、`Seven`、`Square`），產出的 11 個 `.vm` 檔與官方 `JackCompiler` **100% 完全一致**。

### 1.2 Jack OS（`12/`、`week_13/`）

Hack 平台沒有硬體乘除法器，也沒有 GPU 或檔案系統，因此 **Jack OS** 同時扮演「語言標準函式庫」與「硬體抽象層」的角色，共由 8 個 `.jack` 模組組成：

| 模組 | 核心職責與底層演算法 |
| --- | --- |
| `Memory` | 利用 `let memory = 0;` 透過 `memory[addr]` 實作無限制 `peek`/`poke`；以 Free List（雙字元標頭 `FL_LENGTH`、`FL_NEXT`）+ **Best-Fit** 演算法管理 Heap（`2048..16383`），並於 `deAlloc` 時合併相鄰空閒區塊減少碎片。 |
| `Math` | 預建 `powers_of_two`（$2^0 \dots 2^{15}$）遮罩表，以 **Shift-and-Add** 實作固定 16 拍 $O(1)$ 乘法、以遞迴倍增（`divide(x, 2*y)` 搭配溢位防呆 `y < 0`）實作 $O(\log_2 x)$ 除法，並以二分搜尋實作 `sqrt`。 |
| `Screen` | 操作 `RAM[16384..24575]` 的 512×256 點陣螢幕（每列 32 個 16-bit word）；以無浮點數的 **Bresenham 概念整數演算法**畫線，並以水平掃描線填滿實作 `drawCircle`（限制 $r \le 181$ 防止 $r^2$ 溢位）。 |
| `Output` | 在圖形畫面上建構 **23×64** 文字終端機，內建 11×8 點陣字型表與游標控制，支援換行（`128`）與退格（`129`）。 |
| `Keyboard` | 輪詢 `RAM[24576]`，實作忙碌等待（按下 → 放開 → 回顯）的 `readChar`、`readLine` 與 `readInt`。 |
| `String` | 管理可變長度字元緩衝區，透過遞迴拆解與 ASCII `'0'`（`48`）偏移完成 `intValue` 與 `setInt`。 |
| `Array` | 輕量封裝 `Memory.alloc` 與 `Memory.deAlloc`（`Array.new` 必須為 `function` 而非 `constructor`）。 |
| `Sys` | 負責開機初始化鏈、`wait(duration)` 雙層延遲迴圈、`error` 顯示（`ERR<code>`）與 `halt()` 停機。 |

### 1.3 開機啟動契約與測試策略

- **四層啟動契約**：硬體 Reset 跳至 `ROM[0]` → VM Bootstrap 設 `SP = 256` 並呼叫 `Sys.init` → `Sys.init()` 依序初始化 `Memory.init()`（必須最先，供後續 `Array.new`/`String.new` 配置）→ `Math.init()` → `Screen.init()` → `Output.init()` → `Keyboard.init()` → 呼叫使用者 `Main.main()` → 結束後 `Sys.halt()`。
- **逆向替換單元測試**：利用 VM Emulator「找不到 `.vm` 就改用內建 OS」的機制，獨立把單一 `.jack` 放進 `XxxTest/` 測試，最後再將全部 8 個模組放進 `Pong` 遊戲完成系統整合驗證。

---

## 2. VM: Virtual Machine：平台無關的中間層

> **白話理解**：如果編譯器直接把高階程式編成某顆 CPU 的機器碼，換一顆 CPU 就要重寫整個編譯器。加入 **VM 虛擬機**這層「共通語言」（類似 Java 的 JVM）後，編譯器只需編出 `.vm`，底層換硬體時只要重寫 VM Translator 即可。

在 `07/`、`08/` 與 `week_11/` 中，我實作了單檔網頁版的 **Nand2Tetris VM Translator**（`week_11/index.html`，已部署至 [GitHub Pages](https://www.google.com/search?q=https://s111410501.github.io/_co/week_11/)），將 `.vm` 翻譯成 Hack 組合語言 `.asm`。

### 2.1 堆疊機模型與四大指令集

| 指令類別 | 指令列表 | 實作重點 |
| --- | --- | --- |
| 算術與邏輯 | `add`、`sub`、`neg`、`eq`、`gt`、`lt`、`and`、`or`、`not` | 操作 `SP` 指向的堆疊頂端；比較運算以遞增標籤 `CMP_TRUE_n` / `CMP_END_n` 實作條件跳躍（真為 `-1`，假為 `0`）。 |
| 記憶體區段 | `push` / `pop` 搭配 8 大區段 | `constant`（立即數）、`local`/`argument`/`this`/`that`（基底指標 + 偏移，寫入時用 `R13` 暫存目標位址）、`temp`（`R5..R10`）、`pointer`（`THIS`/`THAT`）、`static`（`檔名.index`，避開多檔衝突）。 |
| 程式流程 | `label`、`goto`、`if-goto` | 函式內標籤加上 `functionName$label` 前綴，避免不同函式的同名標籤互相覆蓋；`if-goto` 檢查堆疊頂端是否非零。 |
| 函式呼叫 | `function`、`call`、`return` | 維護完整的 Call Stack Frame，並以 `R13`（暫存 Frame 底部 `endFrame`）與 `R14`（暫存返回位址 `retAddr`）安全復原 Caller 狀態。 |

### 2.2 函式呼叫堆疊框架（Call Stack Frame）與記憶體規劃

當 `call Foo.bar nArgs` 執行時，堆疊上會依序壓入完整的狀態快照，確保遞迴與巢狀呼叫能正確返回：

```text
[Caller 堆疊]
    ├── arg 0 .. arg (n-1)     ◄── ARG 指向此處
    ├── return-address         (caller$ret.k)
    ├── saved LCL
    ├── saved ARG
    ├── saved THIS
    ├── saved THAT
[Callee 堆疊]
    ├── local 0 .. local (k-1) ◄── LCL 指向此處（初始化為 0）
    └── Working Stack ...      ◄── SP 指向下一個可用位置
```

搭配整個 Hack RAM（16-bit、32K words）的系統級記憶體配置：

| RAM 位址範圍 | 區段名稱 | 用途說明 |
| --- | --- | --- |
| `0 – 15` | 虛擬暫存器 | `SP (R0)`、`LCL (R1)`、`ARG (R2)`、`THIS (R3)`、`THAT (R4)`、`R5..R12 (temp)`、`R13..R15 (通用暫存)` |
| `16 – 255` | 靜態變數區 | 各 `.vm` 檔案的 `static` 變數與 `.asm` 程式的自訂變數 |
| `256 – 2047` | Stack（堆疊） | VM 函式呼叫框架、區域變數與運算堆疊 |
| `2048 – 16383` | Heap（堆積） | Jack OS `Memory.alloc` 管理的動態物件與陣列（14,336 words） |
| `16384 – 24575` | Screen Memory Map | 8K 螢幕記憶體映射（512×256 黑白像素） |
| `24576` | Keyboard Memory Map | 1 word 鍵盤暫存器（無按鍵時為 `0`） |

---

## 3. Machine: Real CPU + Memory + ROM/Disk + I/O

> **白話理解**：硬體只看得懂 `0` 與 `1` 構成的 16 位元機器碼。這一層一方面用 **Assembler** 把組合語言翻譯成二進位機器碼，另一方面用硬體描述語言把 **CPU、記憶體、螢幕與鍵盤**接成一台真正的電腦。

### 3.1 Hack 16-bit 指令集規格與 Assembler（`06/`、`week_10/assembler.py`）

CPU 只看得懂 16-bit 二進位機器碼。Hack 指令集透過最高位元 `bit[15]` 區分兩種指令格式：

| 指令類型 | 組合語言語法 | 16-bit 機器碼格式 | 核心作用 |
| --- | --- | --- | --- |
| **A-指令** | `@value` / `@symbol` | `0 vvvvvvvvvvvvvvv` | 將 15-bit 常數或符號位址載入 `A` 暫存器（同時定址 `RAM[A]` 或 `ROM[A]`） |
| **C-指令** | `dest=comp;jump` | `111 a c1c2c3c4c5c6 d1d2d3 j1j2j3` | `a` 選 `A` 或 `M`；`c1..c6` 控制 ALU；`d1..d3` 控制寫入 `A`/`D`/`M`；`j1..j3` 控制跳躍條件 |

我使用 Python 實作了 **Two-Pass 組譯器**（`week_10/assembler.py`）：
- **Pass 1**：清除註解與空白，掃描所有 `(LABEL)` 並記錄其對應的 ROM 指令位址（標籤本身不佔 ROM 空間）。
- **Pass 2**：翻譯 A-指令與 C-指令；遇到未定義符號（變數）時，自動從 RAM 位址 `16` 起依序配置。
- **驗證成果**：通過官方 `Add`、`Max`、`MaxL`、`Rect`、`RectL`、`Pong`（27,483 行）、`PongL` 全數逐行比對，與官方 `Assembler` 輸出完全相同。

### 3.2 組合語言與記憶體映射 I/O 實戰（`04/`）

直接用 Hack 組合語言撰寫底層程式，體會沒有高階變數與迴圈語法的控制方式：
- `mult.asm`：透過迴圈與計數器遞減，以重複加法計算 `R2 = R0 * R1`。
- `Fill.asm`：在無窮迴圈中輪詢 `@KBD`（`RAM[24576]`），依按鍵狀態將 `@SCREEN`（`RAM[16384]`）起的 8K 螢幕記憶體全數寫入 `-1`（`1111111111111111`，全黑）或 `0`（全白）。

### 3.3 Hack 電腦系統架構（`05/`）

在 Chapter 5 中，我們將前面打造的所有晶片組裝成一台能真正執行軟體的電腦（`Computer.hdl`、`CPU.hdl`、`Memory.hdl`）：

- **CPU（`CPU.hdl`）**：結合 **ARegister**、**DRegister**、**ALU** 與 **PC**。
  - `Aload = isA | (isC & d1)`：無論是 A-指令或 C-指令指定寫入 `A`，都會更新 `ARegister` 並同步輸出為 `addressM`。
  - `Dload = isC & d2`、`writeM = isC & d3`：分別控制寫入 `DRegister` 與外部 `Memory`。
  - `PCload = isC & ((ng & j1) | (zr & j2) | (!ng & !zr & j3))`：結合 ALU 的狀態旗標與跳躍位元決定是否跳往 `A` 位址。
- **Memory（`Memory.hdl`）**：透過高位址線 `address[14]` 與 `address[13]` 多工切換三個實體空間，實現**記憶體映射 I/O（Memory-Mapped I/O）**：
  - `address[14] == 0` → `RAM16K`（`0x0000–0x3FFF`）
  - `address[14] == 1, address[13] == 0` → `Screen`（`0x4000–0x5FFF`）
  - `address[14] == 1, address[13] == 1` → `Keyboard`（`0x6000`）
- **ROM32K 與架構對比**：Hack 電腦採用指令與資料分離的**哈佛架構（Harvard Architecture）**，程式預先燒錄於唯讀 `ROM32K`，Reset 後從 `ROM[0]` 開始執行；這也讓我對比理解現代電腦如何由 Disk/SSD 將作業系統與程式載入至主記憶體（**馮紐曼架構**）再交由 CPU 執行。

---

## 4. Register + Memory + ALU：運算與時間的本質

> **白話理解**：基本邏輯閘雖然能做判斷，但沒有「記憶」也不會「算數」。這一層用加法器組出能做 18 種運算的 **ALU**，再引入時脈元件 **DFF**，讓電路第一次擁有了「時間與記憶」的概念，進而疊出暫存器與 16K 記憶體。

### 4.1 算術邏輯單元 ALU（`02/`）

從半加器（`HalfAdder`）出發，串接出全加器（`FullAdder`）、16 位元加法器（`Add16`）與遞增器（`Inc16`），最終建構出 Hack 的核心計算引擎 **`ALU.hdl`**：

- 僅透過 **6 個控制位元**（`zx, nx, zy, ny, f, no`）依序對輸入 `x`、`y` 進行前處理、運算與後處理，即可組合出 18 種常用運算：

| `zx` | `nx` | `zy` | `ny` | `f` | `no` | 輸出結果 `out` | 應用場景 |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- | --- |
| `1` | `0` | `1` | `0` | `1` | `0` | `0` | 歸零常數 |
| `1` | `1` | `1` | `1` | `1` | `1` | `1` | 常數 1 |
| `0` | `0` | `1` | `1` | `0` | `0` | `x` | 傳遞 `D` 暫存器 |
| `0` | `0` | `0` | `0` | `1` | `0` | `x + y` | 整數加法（`D+A` / `D+M`） |
| `0` | `1` | `0` | `0` | `1` | `1` | `x - y` | 整數減法（二補數原理） |
| `0` | `0` | `0` | `0` | `0` | `0` | `x & y` | 位元 AND 運算 |

- 同時透過 `Or8Way` 組合出 **`zr`**（`out == 0`）旗標，並直接取 `out[15]` 作為 **`ng`**（`out < 0`）旗標，供 CPU 判斷條件跳躍。

### 4.2 時序邏輯、暫存器與 RAM 階層（`03/a/`、`03/b/`）

組合邏輯沒有時間概念，輸出會隨輸入瞬間改變；導入基本元件 **DFF（D-Flip-Flop）** 後，電路才擁有「跨時脈保存狀態（`out(t) = in(t-1)`）」的能力：

- **記憶單元逐層堆疊**：`DFF` → `Bit`（用 `Mux` 實現 `if load then in else out`） → `Register`（16 個 `Bit` 並聯）。
- **程式計數器 `PC`**：在 `Register` 基礎上結合 `Inc16` 與多工器，實現優先順序為 **`reset > load > inc > hold`** 的指令位址控制（`if reset: 0; else if load: in; else if inc: out+1; else out`）。
- **階層式記憶體定址**：透過樹狀結構逐層擴展容量，利用 `DMux8Way` 將寫入訊號 `load` 導向目標子模組，再用 `Mux8Way16` 讀出內容：
  - `RAM8`（3-bit 位址） → `RAM64`（6-bit） → `RAM512`（9-bit） → `RAM4K`（12-bit） → `RAM16K`（14-bit，以 `4 × RAM4K` 組成）。

---

## 5. Gates & EDA：邏輯閘基礎與現代晶片設計實務

> **白話理解**：所有複雜的電腦，最底層都只是開關與邏輯判斷。這門課證明了「只要有一顆 `Nand` 閘，就能拼出整台電腦」；同時透過現代 **EDA 工具**，我實際看到程式碼如何被自動合成並佈局成真正能送去晶圓廠製造的晶片設計檔（GDSII）。

### 5.1 從單一 Nand 閘建構一切邏輯（`01/`）

Chapter 1 展示了數位邏輯最優雅的事實——**功能完備性（Functional Completeness）**：僅憑一顆 **`Nand` 閘**，不需要任何其他原始元件，就能依序建構出所有組合邏輯：

```text
Nand
 ├──► Not ──► And ──► Or ──► Xor
 │                    │
 │                    └──► Or8Way
 └──► Mux / DMux ──► Not16 / And16 / Or16 / Mux16 ──► Mux4Way16 / Mux8Way16 / DMux4Way / DMux8Way
```

### 5.2 現代 EDA 工具鏈實務（`week_8/`）

為了將教科書的手寫 HDL 銜接到真實 IC 產業流程，第 8 週我們實際操作瀏覽器版開源 EDA 工具 **veryl2chip IDE**，使用 **Veryl** 語言設計 24-bit 計數器 **Blinky**，親歷完整晶片開發流程：

| 流程階段 | FPGA 後端（iCE40UP5K） | ASIC 後端（SKY130 PDK） |
| --- | --- | --- |
| **前端設計與驗證** | Veryl RTL → Testbench 波形模擬 → 全面等價驗證 | 同左（確保 RTL 與合成後網表功能 100% 一致） |
| **邏輯合成與對應** | 展開為 `33` 個 `SB_LUT4` + `24` 個 `SB_DFFR` | 對應至 `sky130_fd_sc_hd` 標準元件（AND/OR/DFF） |
| **實體佈局與繞線** | 模擬退火 Placement（26×32 tile）→ Routing | 列式佈局（Row Placement）→ CTS 時鐘樹合成 → 細部繞線 |
| **時序與產出** | STA 關鍵路徑 `29.68 ns`（`Fmax 33.70 MHz`）→ `.bin` 位元流 | STA + 功耗／IR Drop 分析 + DRC 驗證 → `GDSII` 光罩檔 |

---

## 快速執行指南（Quick Start）

若想在本機實際測試本儲存庫中的各層工具，可依需求執行以下指令：

```bash
# 1. 執行 Hack Assembler（Week 10）
python week_10/assembler.py 06/add/Add.asm

# 2. 啟動網頁版 VM Translator（Week 11）
python -m http.server 8000 --directory week_11
# 開啟瀏覽器前往 http://localhost:8000

# 3. 執行 Jack Compiler 並進行 Project 11 官方比對測試（Week 12）
python week_12/jack_compiler.py 11/Square
python week_12/test_project11.py
```

---

## 課程檔案與作業總覽

| 目錄／檔案 | 對應章節／週次 | 核心內容與產出 |
| --- | --- | --- |
| [`01/`](https://github.com/s111410501/_co/tree/main/01) | Ch. 1 (Week 3) | 基本邏輯閘 HDL 實作（`Not`、`And`、`Or`、`Xor`、`Mux`、`DMux` 及其 16-bit / 多路版本） |
| [`02/`](https://github.com/s111410501/_co/tree/main/02) | Ch. 2 (Week 3) | 算術晶片 HDL 實作（`HalfAdder`、`FullAdder`、`Add16`、`Inc16`、`ALU`） |
| [`03/`](https://github.com/s111410501/_co/tree/main/03) | Ch. 3 (Week 4) | 時序與記憶體晶片（`Bit`、`Register`、`PC`、`RAM8` 至 `RAM16K`） |
| [`04/`](https://github.com/s111410501/_co/tree/main/04) | Ch. 4 (Week 5) | Hack 組合語言程式（`mult/mult.asm`、`fill/Fill.asm`） |
| [`05/`](https://github.com/s111410501/_co/tree/main/05) | Ch. 5 (Week 6–7) | 電腦系統架構（`05_cpu.jpg`、`CPU.hdl`、`Memory.hdl`、`Computer.hdl`） |
| [06/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/06) | Ch. 6 | Assembler 官方測試檔（`Add`、`Max`、`Rect`、`Pong`） |
| [07/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/07)、[08/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/08) | Ch. 7–8 | VM 測試檔（堆疊算術、記憶體存取、程式流程、函式呼叫） |
| [09/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/09) | Ch. 9 | Jack 高階語言範例程式（`HelloWorld`、`Fraction`、`List`、`Square`、`Pong`） |
| [10/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/10)、[11/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/11) | Ch. 10–11 | Jack 語法分析與編譯器測試專案（`ArrayTest`、`Square`、`Pong` 等） |
| [12/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/12) | Ch. 12 | Jack OS 8 大模組原始碼與測試套件 |
| [`week_8/`](https://github.com/s111410501/_co/tree/main/week_8) | Week 8 | [EDA 軟體報告](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_8/README.md)（veryl2chip IDE 操作與 FPGA/ASIC 流程分析） |
| [week\_9/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/week_9) | Week 9 | [每週進度檢驗表](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_9/README.md) |
| [`week_10/`](https://github.com/s111410501/_co/tree/main/week_10) | Week 10 | [Python 版 Hack Assembler](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_10/assembler.py) 與[說明文件](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_10/README.md) |
| [`week_11/`](https://github.com/s111410501/_co/tree/main/week_11) | Week 11 | [單檔網頁版 VM Translator](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_11/index.html) 與[說明文件](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_11/README.md) |
| [week\_12/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/week_12) | Week 12 | [Python 版 Jack Compiler](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_12/jack_compiler.py)、[測試腳本](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_12/test_project11.py) 與[說明文件](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_12/README.md) |
| [week\_13/](https://www.google.com/search?q=https://github.com/s111410501/_co/tree/main/week_13) | Week 13 | [Jack OS 架構與演算法分析文件](https://www.google.com/search?q=https://github.com/s111410501/_co/blob/main/week_13/README.md) |

---

## 結語：跨層次的核心洞見

1. **沒有魔法，只有一層一層的契約**：從 `PongGame.jack` 裡的一行物件呼叫，到 `Math.multiply` 的位元移位，再到 VM 的 `SP`/`LCL` 堆疊操作、CPU 的 `isC` 解碼與 `ALU` 控制訊號，最後化為 `Nand` 閘上的高低電位——整台電腦的運作完全透明、可追蹤、可驗證。
2. **軟硬體的權衡（Trade-off）**：硬體不做乘法器，軟體就得用 16 拍迴圈補齊；硬體沒有 GPU，OS 就得用整數演算法在 `RAM[16384..24575]` 上逐像素計算。這讓我深刻體會指令集設計、編譯器與作業系統之間如何互相配合。
3. **工具鏈是放大人類能力的槓桿**：從自己寫 `assembler.py`、`VM Translator`、`jack_compiler.py`，到體驗 `veryl2chip` 把 Veryl 程式自動合成並佈局成 GDSII，本質上都是在用軟體自動化處理人類無法手動管理的複雜度。