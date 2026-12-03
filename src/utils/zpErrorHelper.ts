export interface ZpDiagnosticInsight {
  code: string;
  category: 'SyntaxError' | 'RuntimeError' | 'IOError' | 'CLIError' | 'Error';
  title: string;
  rawMessage: string;
  filename: string | null;
  line: number | null;
  column: number | null;
  whatHappened: string;
  howToFix: string;
  exampleCode: string;
  docId: string;
  docLabel: string;
}

export function parseZpDiagnosticLocation(stderr: string): {
  category: string;
  message: string;
  filename: string;
  line: number;
  column: number;
} | null {
  const match = stderr.match(
    /^(SyntaxError|RuntimeError|IOError|CLIError):\s*(.+?)\s+in\s+([^\s]+)\s+at\s+line\s+(\d+),\s+column\s+(\d+)\.?/m,
  );
  if (!match) return null;
  return {
    category: match[1],
    message: match[2],
    filename: match[3],
    line: Number.parseInt(match[4], 10),
    column: Number.parseInt(match[5], 10),
  };
}

export function explainZpError(stderr: string): ZpDiagnosticInsight | null {
  const trimmed = stderr.trim();
  if (!trimmed) return null;

  const located = parseZpDiagnosticLocation(trimmed);
  let category: ZpDiagnosticInsight['category'] = 'Error';
  let message = trimmed;
  let filename: string | null = null;
  let line: number | null = null;
  let column: number | null = null;

  if (located) {
    category = located.category as ZpDiagnosticInsight['category'];
    message = located.message;
    filename = located.filename;
    line = located.line;
    column = located.column;
  } else {
    const simpleMatch = trimmed.match(/^(SyntaxError|RuntimeError|IOError|CLIError):\s*(.+)$/m);
    if (simpleMatch) {
      category = simpleMatch[1] as ZpDiagnosticInsight['category'];
      message = simpleMatch[2].trim();
    }
  }

  /* SyntaxError rules matching ZP/src/lexer.c & ZP/src/parser.c */
  if (category === 'SyntaxError') {
    if (message.includes("Expected ')'")) {
      return {
        code: 'ZP-SYN-001',
        category,
        title: 'Missing Closing Parenthesis',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'A closing parenthesis `)` is missing at the end of a call or grouped expression.',
        howToFix: 'Add `)` after the arguments or expression, before the semicolon `;`.',
        exampleCode: 'say("Hello World!");',
        docId: 'say-command',
        docLabel: 'Language Basics: say()',
      };
    }

    if (message.includes("Expected ';'")) {
      return {
        code: 'ZP-SYN-002',
        category,
        title: 'Missing Semicolon',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'Every executable statement in ZP (such as `let`, assignment, `say()`, or `return`) must end with a semicolon `;`.',
        howToFix: 'Add `;` at the end of the line shown above.',
        exampleCode: 'let age = 18;\nsay(age);',
        docId: 'your-first-program',
        docLabel: 'Getting Started: Your First Program',
      };
    }

    if (message.toLowerCase().includes('string')) {
      return {
        code: 'ZP-SYN-003',
        category,
        title: 'Unterminated String Literal',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'A text string started with `"` was not closed before the end of the line or file.',
        howToFix: 'Close the text with a matching `"` quote on the same line.',
        exampleCode: 'let greeting = "Hello ZP!";\nsay(greeting);',
        docId: 'numbers-strings',
        docLabel: 'Language Basics: Numbers & Strings',
      };
    }

    if (message.includes("Expected '}'") || message.includes("Expected '{'") || message.includes('end of file')) {
      return {
        code: 'ZP-SYN-004',
        category,
        title: 'Unmatched Curly Brace',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'A code block for `if`, `repeat`, or `function` is missing its opening `{` or closing `}` brace.',
        howToFix: 'Check that every `{` has a matching `}` enclosing the block statements.',
        exampleCode: 'if 10 > 5 {\n    say("Greater");\n}',
        docId: 'conditions',
        docLabel: 'Language Features: Conditions',
      };
    }

    if (message.includes("Expected '='") || message.includes('variable name') || message.includes('identifier') || message.includes('function name')) {
      return {
        code: 'ZP-SYN-005',
        category,
        title: 'Invalid Declaration Syntax',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'A variable or function declaration did not follow the expected `let name = value;` or `function name(...)` structure.',
        howToFix:
          'Use letters, digits, or underscores starting with a letter/underscore, and avoid reserved keywords like `let`, `if`, or `say`.',
        exampleCode: 'let score = 100;\nfunction double(n) {\n    return n * 2;\n}',
        docId: 'variables',
        docLabel: 'Language Basics: Variables',
      };
    }

    if (message.includes('block comment') || message.includes('Unexpected character') || message.includes('Expected')) {
      return {
        code: 'ZP-SYN-006',
        category,
        title: 'Invalid Expression or Token',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'The parser found an unexpected symbol or an incomplete expression where a value, variable, or operator was expected.',
        howToFix:
          'Check for stray punctuation, missing operands after `+`/`-`/`*`, or unclosed `/* ... */` comments.',
        exampleCode: 'let total = 10 + 20;\nsay(total);',
        docId: 'arithmetic',
        docLabel: 'Language Basics: Arithmetic',
      };
    }
  }

  /* RuntimeError rules matching ZP/src/interpreter.c */
  if (category === 'RuntimeError') {
    const undefVar = message.match(/Undefined variable '([^']+)'/);
    if (undefVar) {
      return {
        code: 'ZP-RUN-001',
        category,
        title: `Undefined Variable '${undefVar[1]}'`,
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened: `You tried to read or update '${undefVar[1]}', but it has not been declared in this scope yet (or the name is spelled differently).`,
        howToFix: `Declare '${undefVar[1]}' with \`let\` before using it, and check spelling/capitalization.`,
        exampleCode: `let ${undefVar[1]} = 10;\nsay(${undefVar[1]});`,
        docId: 'variables',
        docLabel: 'Language Basics: Variables',
      };
    }

    const dupVar = message.match(/already declared in this scope/);
    if (dupVar) {
      return {
        code: 'ZP-RUN-002',
        category,
        title: 'Variable Already Declared',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'You used `let` with a name that already exists in the same block or scope.',
        howToFix:
          'To change an existing variable’s value, omit `let` and assign directly (`score = 20;`).',
        exampleCode: 'let score = 10;\nscore = 20;\nsay(score);',
        docId: 'variables',
        docLabel: 'Language Basics: Variables',
      };
    }

    if (message.includes('Division by zero') || message.includes('Modulo by zero')) {
      return {
        code: 'ZP-RUN-003',
        category,
        title: message.includes('Modulo') ? 'Modulo by Zero' : 'Division by Zero',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'A division `/` or remainder `%` operation had `0` on the right side, which is mathematically undefined.',
        howToFix: 'Ensure the divisor is non-zero, or guard the calculation with an `if` check.',
        exampleCode: 'let divisor = 2;\nif divisor != 0 {\n    say(10 / divisor);\n}',
        docId: 'arithmetic',
        docLabel: 'Language Basics: Arithmetic',
      };
    }

    if (message.includes('Operands to') || message.includes('must be a number')) {
      return {
        code: 'ZP-RUN-004',
        category,
        title: 'Invalid Operand Types',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'An operator like `-`, `*`, `/`, `<`, or `>` was given non-numeric values (such as text strings or null).',
        howToFix:
          'Use numbers for math and comparisons. Only `+` supports combining strings with other values.',
        exampleCode: 'let price = 15;\nlet qty = 3;\nsay("Total: " + (price * qty));',
        docId: 'numbers-strings',
        docLabel: 'Language Basics: Numbers & Strings',
      };
    }

    if (message.includes('Undefined function') || message.includes('not a function') || message.includes('expected')) {
      return {
        code: 'ZP-RUN-005',
        category,
        title: 'Function Call Error',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'A function was called before being declared, does not exist, or received the wrong number of arguments.',
        howToFix:
          'Define the `function` above the call and pass the exact number of arguments listed in its parentheses.',
        exampleCode: 'function greet(name) {\n    say("Hello " + name);\n}\ngreet("Zunayed");',
        docId: 'functions',
        docLabel: 'Language Features: Functions',
      };
    }

    if (message.includes("'repeat' count")) {
      return {
        code: 'ZP-RUN-006',
        category,
        title: 'Invalid Repeat Count',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened:
          'The count passed to `repeat` was negative, fractional, or not a number.',
        howToFix: 'Provide a non-negative whole number (0, 1, 2, ...).',
        exampleCode: 'repeat 3 {\n    say("ZP!");\n}',
        docId: 'loops',
        docLabel: 'Language Features: Loops',
      };
    }

    if (message.includes("top-level") || message.includes('stack depth') || message.includes('timed out')) {
      return {
        code: 'ZP-RUN-007',
        category,
        title: message.includes('top-level')
          ? 'Top-Level Return Not Allowed'
          : message.includes('stack depth')
            ? 'Recursion Depth Exceeded'
            : 'Execution Timed Out',
        rawMessage: message,
        filename,
        line,
        column,
        whatHappened: message.includes('top-level')
          ? '`return` can only appear inside a `function` body.'
          : 'A recursive function or loop ran past safety limits without reaching a stop condition.',
        howToFix: message.includes('top-level')
          ? 'Move `return` inside a `function` or use `say(...)` at the top level.'
          : 'Ensure recursive functions have an `if` base case that stops calling itself.',
        exampleCode: 'function countdown(n) {\n    if n <= 0 {\n        return 0;\n    }\n    say(n);\n    return countdown(n - 1);\n}',
        docId: 'functions',
        docLabel: 'Language Features: Functions',
      };
    }
  }

  /* IOError / CLIError / Fallback */
  return {
    code: category === 'IOError' ? 'ZP-IO-001' : category === 'CLIError' ? 'ZP-CLI-001' : 'ZP-ERR-000',
    category,
    title: category === 'IOError' ? 'File Input/Output Error' : `${category}`,
    rawMessage: message,
    filename,
    line,
    column,
    whatHappened: message,
    howToFix:
      category === 'IOError'
        ? 'Verify that the `.zp` file path exists and is readable.'
        : 'Review the diagnostic message above and check the syntax around the highlighted line.',
    exampleCode: 'say("Hello World!");',
    docId: category === 'IOError' ? 'installation' : 'error-handling',
    docLabel: category === 'IOError' ? 'Getting Started: Installation' : 'Developer Guide: Error Handling',
  };
}
