# ZP — The Programming Language

**"Your Logic. Your Language."**

ZP is an original, interpreted programming language built from scratch in portable C11 by **Md Zunayed Hossain Patowari**. It is designed around clean, readable, English-like syntax and a modular compiler/interpreter pipeline (`Source -> Lexer -> Tokens -> Parser -> AST -> Interpreter`).

---

## Quick Overview

- **Language Name:** ZP
- **Full Title:** ZP — The Programming Language
- **Extension:** `.zp`
- **CLI Command:** `zp`
- **Version:** `0.1.0`
- **Implementation:** C11 (zero external libraries beyond standard C + math)
- **Test Harness:** Python 3

---

## Repository Layout

```text
ZP/
├── src/
│   ├── main.c          # CLI runner (zp, run, --version, --help, --tokens, --ast)
│   ├── lexer.c / .h    # Tokenizer with line & column tracking
│   ├── parser.c / .h   # Recursive-descent parser & SyntaxError reporting
│   ├── ast.c / .h      # Abstract Syntax Tree nodes & memory management
│   ├── interpreter.c / .h # Tree-walking execution engine
│   └── runtime.c / .h  # Source reader, Value system, scoped Env, error formatter
├── examples/
│   ├── hello.zp
│   ├── variables.zp
│   ├── conditions.zp
│   ├── loops.zp
│   └── functions.zp
├── tests/
│   ├── run_tests.py    # Automated end-to-end test suite
│   └── cases/          # Positive and negative .zp test programs
├── docs/
│   ├── SPECIFICATION.md
│   └── ARCHITECTURE.md
├── Makefile
└── README.md
```

---

## Building from Source

### Linux / macOS
Requires `gcc` (or `clang`) and `make`:

```bash
cd ZP
make
```

This builds the executable at `ZP/build/zp`. Add `ZP/build` to your `PATH` (or install `zp` to `/usr/local/bin`) to invoke `zp` directly.

### Windows (MinGW-w64 / MSYS2)
With MinGW-w64 installed natively on Windows:

```bat
cd ZP
mingw32-make
```

Or compile directly with `gcc`:

```bat
mkdir build
gcc -std=c11 -Wall -Wextra -pedantic -O2 src/main.c src/lexer.c src/parser.c src/ast.c src/interpreter.c src/runtime.c -o build/zp.exe -lm
```

To cross-compile a Windows `.exe` from Linux when `x86_64-w64-mingw32-gcc` is installed:

```bash
make windows
```

---

## Usage

```bash
# Execute a ZP program
zp hello.zp
./build/zp examples/hello.zp
./build/zp run examples/variables.zp

# Inspect compiler pipeline stages
./build/zp --tokens examples/hello.zp
./build/zp --ast examples/conditions.zp
./build/zp --check examples/functions.zp

# CLI metadata
./build/zp --version
./build/zp --help
```

---

## Syntax Examples

### Hello World
```zp
say("Hello World!");

let name = "Zunayed";
say(name);
```

### Variables & Arithmetic
```zp
let name = "Zunayed";
let age = 13;
say(name);
say(age);

let a = 20;
let b = 30;
say(a + b);
```

### Conditions
```zp
let age = 18;

if age >= 18 {
    say("Adult");
} else {
    say("Minor");
}
```

### Loops
```zp
repeat 5 {
    say("Hello from ZP!");
}
```

### Functions
```zp
function greet(name) {
    say("Hello " + name);
}

greet("Zunayed");
```

---

## Implemented Features (v0.1.0)

- `say(...)` output statement (single or multiple comma-separated expressions)
- `let` variable declarations and variable reassignment (`=`)
- Data types: numbers (`double`), strings (`"..."` with escapes), booleans (`true`/`false`), `null`, functions
- Arithmetic operators: `+`, `-`, `*`, `/`, `%`, unary `-`, string concatenation via `+`
- Comparison & logic operators: `==`, `!=`, `<`, `<=`, `>`, `>=`, `and`, `or`, `not`
- Parentheses and full operator precedence
- `if` / `else if` / `else` conditional branching
- `repeat <count> { ... }` counted loops
- `function name(params) { ... }` declarations, calls, recursion, and `return`
- Single-line (`//`) and block (`/* ... */`) comments
- Detailed `SyntaxError` and `RuntimeError` messages with filename, line, and column
- CLI inspection tools (`--tokens`, `--ast`, `--check`)

## Current Limitations

- No arrays/lists, dictionaries, or string indexing yet
- No `while` / `for` loops beyond `repeat`
- No standard library math/string/file I/O functions beyond `say()`
- No interactive REPL yet

---

## Running the Test Suite

```bash
cd ZP
make test
```

Or directly via Python:

```bash
python3 tests/run_tests.py
```

---

## Roadmap

- **0.2.0** — Data types and improved variables
- **0.3.0** — Conditions and logical operators
- **0.4.0** — Loops (`while`, `for`, `break`, `continue`)
- **0.5.0** — Functions and scope refinements
- **0.6.0** — Lists and string methods
- **0.7.0** — File handling
- **0.8.0** — Standard library
- **0.9.0** — Interactive REPL and developer tools
- **1.0.0** — Stable language release
