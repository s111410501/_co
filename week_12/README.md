# nand2tetris Jack 編譯器（Jack Compiler）

| 程式語言 | Python 3 |
| 檔案 | [`jack_compiler.py`](./jack_compiler.py) |
| 測試程式 | [`test_project11.py`](./test_project11.py) |

---

## 一、作業說明

nand2tetris 的 Jack 是高階物件導向語言，必須先編譯成 VM 指令，才能再經由 VM Translator 與 Assembler 轉換成 Hack 機器碼。

本作業實作 **Project 11：Jack Compiler**，將 `.jack` 原始碼編譯為 `.vm` 檔案。編譯器包含：

1. **Tokenizer**：去除註解並切分關鍵字、符號、整數、字串與識別字。
2. **Parser**：以遞迴下降法解析 Jack 語法。
3. **Symbol Table**：管理類別層級與副程式層級的變數。
4. **VM Writer**：產生對應的 VM 指令。

本實作使用 nand2tetris 官方 Project 11 的六個程式（共 11 個 `.jack` 檔）進行測試，輸出與官方 JackCompiler 完全相同。

---

## 二、Jack 語言與編譯流程

### 2.1 編譯流程

```text
.jack 原始碼
    │
    ▼
Tokenizer
（移除 // 與 /* */ 註解，產生 token 序列）
    │
    ▼
Parser + Symbol Table
（遞迴下降解析類別、變數、副程式與敘述）
    │
    ▼
VM Writer
（輸出 push/pop、算術、流程控制與函式呼叫指令）
    │
    ▼
.vm 檔案
```

本編譯器在解析語法的同時直接產生 VM 指令，因此不需要額外建立語法樹（AST）。

### 2.2 Jack 語法範圍

支援完整的標準 Jack 語法：

- 類別宣告：`class`
- 類別變數：`static`、`field`
- 副程式：`constructor`、`function`、`method`
- 區域變數：`var`
- 型別：`int`、`char`、`boolean`、`void` 與自訂類別
- 敘述：`let`、`if`、`else`、`while`、`do`、`return`
- 運算式：`+`、`-`、`*`、`/`、`&`、`|`、`<`、`>`、`=`、`~`
- 陣列存取：`a[i]`
- 子程式呼叫：`Class.function(...)`、`object.method(...)`、`function(...)`
- 字串常數與 `true`、`false`、`null`、`this`

---

## 三、實作方式

### 3.1 程式結構

| 類別／函式 | 用途 |
|------------|------|
| `Token` | 表示一個 token 的型別、內容與原始碼位置 |
| `tokenize(source)` | 將原始碼轉換為 token 序列 |
| `TokenStream` | 提供 `peek`、`advance`、`expect` 等 token 讀取操作 |
| `Symbol` | 記錄變數的型別、種類與索引 |
| `SymbolTable` | 管理 static、field、argument、var 四種符號 |
| `VMWriter` | 輸出 VM 指令 |
| `Compiler` | 遞迴下降解析器，同時產生 VM 指令 |
| `compile_source(source)` | 編譯字串形式的 Jack 原始碼 |
| `compile_file(source_path)` | 編譯單一 `.jack` 檔案 |
| `main(argv)` | 命令列介面 |

### 3.2 Tokenizer

Tokenizer 會處理：

- 單行註解 `//`
- 區塊註解 `/* ... */`
- 字串常數 `"..."`（不允許換行）
- 整數常數 `0`～`32767`
- Jack 關鍵字與符號
- 識別字（字母或底線開頭）

若遇到非法字元、未結束的註解或字串，會回報包含行號與欄位的錯誤訊息。

### 3.3 Symbol Table

符號表分為兩個作用域：

| 範圍 | 變數種類 | VM 區段 |
|------|----------|---------|
| 類別層級 | `static` | `static` |
| 類別層級 | `field` | `this` |
| 副程式層級 | `argument` | `argument` |
| 副程式層級 | `var` | `local` |

幾個重要規則：

- 進入新的副程式時，會清除副程式層級的符號，但保留類別層級符號。
- `method` 會隱含一個 `this` 參數，佔用 `argument 0`。
- `constructor` 會先配置 `field` 數量大小的記憶體，再將結果存入 `pointer 0`。

### 3.4 VM 指令產生

| Jack 語法 | 產生的 VM 指令 |
|-----------|----------------|
| 整數常數 | `push constant n` |
| `true` | `push constant 0` + `not` |
| `false`、`null` | `push constant 0` |
| `this` | `push pointer 0` |
| `a * b` | 編譯 `a`、`b` 後 `call Math.multiply 2` |
| `a / b` | 編譯 `a`、`b` 後 `call Math.divide 2` |
| 字串 `"abc"` | `String.new` 後逐一 `String.appendChar` |
| `a[i]` | 編譯索引、`a`、`add`，再 `pop pointer 1`、`push that 0` |

流程控制使用標籤：

- `if`：`IF_TRUE`、`IF_FALSE`，有 `else` 時額外使用 `IF_END`
- `while`：`WHILE_EXP`、`WHILE_END`

`if` 與 `while` 的標籤編號分開計算，並在每個副程式開始時重置。

### 3.5 副程式呼叫

| 呼叫形式 | 產生的呼叫 |
|----------|------------|
| `Class.function(args)` | `call Class.function n` |
| `object.method(args)` | 先推入 object，再 `call Type.method n+1` |
| `function(args)`（method 或 constructor 內） | 先推入 `this`，再 `call Class.function n+1` |
| `function(args)`（function 內） | `call Class.function n` |

---

## 四、使用方式

### 4.1 編譯單一檔案

```bash
python jack_compiler.py Main.jack
```

輸出檔為同目錄下的 `Main.vm`。

### 4.2 編譯整個目錄

```bash
python jack_compiler.py ../11
```

目錄下的所有 `.jack` 檔（包含子目錄）都會被編譯，`.vm` 輸出在各自來源檔旁。

### 4.3 指定輸出目錄

```bash
python jack_compiler.py ../11 -o ../week_12/build
```

輸出會保留原本的相對目錄結構，例如：

```text
build/
├── Average/Main.vm
├── ComplexArrays/Main.vm
├── ConvertToBin/Main.vm
├── Pong/Ball.vm
├── Pong/Bat.vm
├── Pong/Main.vm
├── Pong/PongGame.vm
├── Seven/Main.vm
├── Square/Main.vm
├── Square/Square.vm
└── Square/SquareGame.vm
```

### 4.4 測試 Project 11

```bash
python test_project11.py
```

測試程式會：

1. 將 `11/` 複製到暫存目錄。
2. 使用本編譯器編譯所有 `.jack`。
3. 使用官方 `JackCompiler` 產生參考 `.vm`。
4. 逐檔比對兩者內容。

若環境中沒有 Java 或 nand2tetris 工具，仍會執行編譯，但會跳過與官方輸出的比對。

---

## 五、測試結果

使用 `11/` 目錄中的 Project 11 程式進行測試：

| 測試程式 | 檔案數 | 與官方 JackCompiler 比對 |
|----------|--------|--------------------------|
| `Average` | 1 | 完全相同 |
| `ComplexArrays` | 1 | 完全相同 |
| `ConvertToBin` | 1 | 完全相同 |
| `Pong` | 4 | 完全相同 |
| `Seven` | 1 | 完全相同 |
| `Square` | 3 | 完全相同 |
| **合計** | **11** | **全部相同** |

測試輸出範例：

```text
OK       Average/Main.vm
OK       ComplexArrays/Main.vm
OK       ConvertToBin/Main.vm
OK       Pong/Ball.vm
OK       Pong/Bat.vm
OK       Pong/Main.vm
OK       Pong/PongGame.vm
OK       Seven/Main.vm
OK       Square/Main.vm
OK       Square/Square.vm
OK       Square/SquareGame.vm
all 11 project 11 VM files match the reference
```

---

## 六、限制

- 依 Jack 規格，一個 `.jack` 檔僅包含一個類別。
- 僅支援標準 Jack 語法，未擴充非標準語法或巨集。
- 會檢查未宣告變數與重複宣告，但不進行完整型別檢查，也不強制檢查副程式是否一定有 `return`。
- 本程式只產生 `.vm` 檔；若要執行，仍需使用 nand2tetris 的 VM Translator 與 Assembler 轉換成 `.asm` 與 `.hack`。

---

## 參考資料

1. nand2tetris 官方網站：<https://www.nand2tetris.org/>
2. The Elements of Computing Systems（第 11 章：Compilers）
3. nand2tetris Project 11 測試程式：`11/Average`、`11/ComplexArrays`、`11/ConvertToBin`、`11/Pong`、`11/Seven`、`11/Square`
