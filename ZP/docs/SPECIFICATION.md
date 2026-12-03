# ZP Language Specification (v0.1.0)

**Language Name:** ZP  
**Full Title:** ZP — The Programming Language  
**File Extension:** `.zp`  
**CLI Command:** `zp`  
**Creator:** Md Zunayed Hossain Patowari  
**Tagline:** *"Your Logic. Your Language."*

---

## 1. Lexical Structure

### 1.1 Encoding & Line Endings
ZP source files are UTF-8 (or ASCII) text files using the `.zp` extension. An optional UTF-8 BOM at the beginning of a file is stripped automatically. Both Unix (`\n`) and Windows (`\r\n`) line endings are supported.

### 1.2 Whitespace & Comments
- Whitespace (` `, `\t`, `\r`, `\n`) separates tokens and is otherwise ignored.
- Single-line comments start with `//` and continue to the end of the line.
- Multi-line block comments start with `/*` and end with `*/`. Unterminated block comments raise a `SyntaxError`.

### 1.3 Keywords
Reserved keywords cannot be used as variable or function identifiers:

```text
let  say  if  else  repeat  function  return
true  false  null  and  or  not
```

### 1.4 Literals
- **Numbers:** Double-precision floating-point values (`double`). Integer formatting prints without decimal points when exact (e.g., `13`, `50`, `3.14`). Trailing dots without digits (e.g., `12.`) are invalid.
- **Strings:** Enclosed in double quotes `"..."`. Supported escape sequences: `\n`, `\t`, `\r`, `\"`, `\\`. Unescaped newlines inside strings raise a `SyntaxError`.
- **Booleans:** `true`, `false`.
- **Null:** `null`.

### 1.5 Identifiers
Identifiers start with `[A-Za-z_]` followed by zero or more `[A-Za-z0-9_]`.

---

## 2. Grammar (EBNF)

```ebnf
program        := statement* EOF ;

statement      := let_stmt
                | assign_stmt
                | say_stmt
                | if_stmt
                | repeat_stmt
                | func_stmt
                | return_stmt
                | block_stmt
                | expr_stmt ;

let_stmt       := "let" IDENT "=" expr ";" ;
assign_stmt    := IDENT "=" expr ";" ;
say_stmt       := "say" "(" expr ( "," expr )* ")" ";" ;
if_stmt        := "if" expr block_stmt ( "else" ( if_stmt | block_stmt ) )? ;
repeat_stmt    := "repeat" expr block_stmt ;
func_stmt      := "function" IDENT "(" ( IDENT ( "," IDENT )* )? ")" block_stmt ;
return_stmt    := "return" expr? ";" ;
block_stmt     := "{" statement* "}" ;
expr_stmt      := expr ";" ;

expr           := or_expr ;
or_expr        := and_expr ( "or" and_expr )* ;
and_expr       := equality ( "and" equality )* ;
equality       := comparison ( ( "==" | "!=" ) comparison )* ;
comparison     := term ( ( "<" | "<=" | ">" | ">=" ) term )* ;
term           := factor ( ( "+" | "-" ) factor )* ;
factor         := unary ( ( "*" | "/" | "%" ) unary )* ;
unary          := ( "-" | "not" ) unary | call ;
call           := IDENT "(" ( expr ( "," expr )* )? ")" | primary ;
primary        := NUMBER | STRING | "true" | "false" | "null" | IDENT | "(" expr ")" ;
```

---

## 3. Semantics & Type System

### 3.1 Runtime Types
ZP 0.1.0 is dynamically typed with 5 runtime value kinds:
1. `number` (`double`)
2. `string` (immutable heap-allocated UTF-8 byte sequence)
3. `bool` (`true` / `false`)
4. `null`
5. `function` (first-class declaration + lexical closure environment)

### 3.2 Operators & Precedence (Highest to Lowest)
1. Parentheses `( ... )`, Function calls `fn(...)`
2. Unary `-`, `not`
3. Multiplicative `*`, `/`, `%`
4. Additive `+`, `-`
5. Relational `<`, `<=`, `>`, `>=`
6. Equality `==`, `!=`
7. Logical `and` (short-circuiting)
8. Logical `or` (short-circuiting)

### 3.3 Operator Rules
- `+`: Adds two numbers, or concatenates when either operand is a string (converting the other operand via standard formatting).
- `-`, `*`, `/`, `%`: Require numeric operands. Division or modulo by `0` raises `RuntimeError`.
- `<`, `<=`, `>`, `>=`: Require numeric operands.
- `==`, `!=`: Structural equality across matching types (`false` for mismatched types).
- Truthiness: `false`, `null`, `0`, `""` are falsy; all other values are truthy.

### 3.4 Scope & Functions
- Lexical scoping with block-level environments (`if`, `repeat`, `{ ... }`).
- `let` declares a variable in the current scope; redeclaring the same name in the same scope raises `RuntimeError`.
- Assignment (`x = expr;`) walks enclosing scopes and updates the nearest matching binding, or raises `RuntimeError` if undefined.
- `function` captures its defining lexical environment and enforces exact argument count (arity). Maximum call depth is 512 frames.

---

## 4. Diagnostics & Exit Codes

Errors are printed to `stderr` with category, message, file name, line, and column:
- `SyntaxError: <message> in <file> at line <L>, column <C>.` (Exit code `2`)
- `RuntimeError: <message> in <file> at line <L>, column <C>.` (Exit code `3`)
- `IOError` / `CLIError` (Exit code `1`)
- Successful execution returns exit code `0`.
