# ZP Architecture & Implementation Guide

## Execution Pipeline

ZP executes `.zp` source programs using a clean 5-stage pipeline written in standard C11:

```text
Source File (.zp)
   │
   ▼  [Source Reader: runtime.c]
Raw Source Buffer (UTF-8 BOM stripped)
   │
   ▼  [Lexer: lexer.c]
TokenList (type, lexeme, line, column)
   │
   ▼  [Recursive-Descent Parser: parser.c]
Abstract Syntax Tree (AstProgram / AstStmt / AstExpr)
   │
   ▼  [Tree-Walking Interpreter: interpreter.c]
Scoped Environments & Value Evaluation ──▶ stdout / stderr
```

## Module Responsibilities

| Module | Files | Responsibility |
| :--- | :--- | :--- |
| **CLI Runner** | `src/main.c` | Parses CLI flags (`run`, `--version`, `--help`, `--tokens`, `--ast`, `--check`) and drives the pipeline. |
| **Source Reader & Runtime** | `src/runtime.h`, `src/runtime.c` | Portable file I/O, `Value` representation, reference-counted lexical `Env` scopes, and formatted diagnostics. |
| **Lexer** | `src/lexer.h`, `src/lexer.c` | Scans characters into typed `Token`s while tracking exact 1-based line and column positions. |
| **AST** | `src/ast.h`, `src/ast.c` | Defines typed `AstExpr` and `AstStmt` tagged unions, constructors, recursive destructors, and AST printer. |
| **Parser** | `src/parser.h`, `src/parser.c` | Recursive-descent parser implementing operator precedence, statement rules, and `SyntaxError` reporting. |
| **Interpreter** | `src/interpreter.h`, `src/interpreter.c` | Evaluates AST nodes against lexical environments, handles `say`, `if/else`, `repeat`, `function`, and `RuntimeError`s. |

## Memory Management Model

- **Tokens & Source:** The raw source buffer is freed immediately after parsing; `TokenList` is freed after AST construction.
- **AST Ownership:** `AstProgram` owns every `AstStmt`, `AstExpr`, and string literal allocated during parsing; `ast_program_free()` recursively frees the entire tree before exit.
- **Runtime Values:** Temporary `Value` structs own their heap strings (`VAL_STRING`) and retain closure environments (`VAL_FUNCTION`). Every expression evaluation pairs `val_copy` / `val_free`.
- **Environments:** Each `Env` carries a `ref_count`. Entering a `repeat` body, `{ ... }` block, or `function` call creates a child `Env` and releases it on exit, preventing unbounded memory growth in loops. At program teardown, `interpreter_execute()` clears global bindings before releasing `global` so top-level function closure references break cleanly.
