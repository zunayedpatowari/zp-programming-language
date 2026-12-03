export type ZpDocStatus = 'Available' | 'Experimental' | 'Planned';

export type ZpDocSectionId =
  | 'getting-started'
  | 'language-basics'
  | 'language-features'
  | 'developer-guide'
  | 'project';

export interface ZpDocSection {
  id: ZpDocSectionId;
  title: string;
}

export interface ZpDocArticle {
  id: string;
  section: ZpDocSectionId;
  title: string;
  status: ZpDocStatus;
  summary: string;
  banglaSummary: string;
  explanation: string[];
  banglaExplanation: string[];
  syntax?: string;
  exampleFilename?: string;
  exampleCode?: string;
  expectedOutput?: string;
  commonMistakes?: {mistake: string; fix: string}[];
  practiceExercise?: {
    prompt: string;
    starterCode: string;
  };
  actionLink?: {
    label: string;
    target: 'about' | 'founder' | 'how-it-works' | 'tests' | 'ai';
  };
}

export const ZP_DOC_SECTIONS: ZpDocSection[] = [
  {id: 'getting-started', title: 'Getting Started'},
  {id: 'language-basics', title: 'Language Basics'},
  {id: 'language-features', title: 'Language Features'},
  {id: 'developer-guide', title: 'Developer Guide'},
  {id: 'project', title: 'Project'},
];

export const ZP_DOC_ARTICLES: ZpDocArticle[] = [
  // ── 1. GETTING STARTED ──────────────────────────────────────────────
  {
    id: 'what-is-zp',
    section: 'getting-started',
    title: 'What is ZP?',
    status: 'Available',
    summary:
      'ZP is an experimental, beginner-friendly programming language created by Md Zunayed Hossain Patowari and powered by a real C11 tree-walking interpreter.',
    banglaSummary:
      'ZP হলো মোঃ জুনায়েদ হোসেন পাটোয়ারী কর্তৃক তৈরি একটি পরীক্ষামূলক প্রোগ্রামিং ভাষা, যা C11 দিয়ে তৈরি বাস্তব ইন্টারপ্রেটারে চলে।',
    explanation: [
      'ZP ("ZP — The Programming Language") uses clean, readable syntax stored in .zp files and executed with the zp command-line interpreter.',
      'Unlike toy web-only simulations, every time you click Run in the Playground or run zp on your machine, a native C11 binary lexes tokens, builds an Abstract Syntax Tree (AST), checks syntax, and evaluates your instructions.',
      'Tagline: "Your Logic. Your Language." — designed so beginners can learn core programming ideas while inspecting exactly how an interpreter executes them.',
    ],
    banglaExplanation: [
      'ZP ("ZP — The Programming Language") সহজ ও পরিষ্কার সিনট্যাক্স ব্যবহার করে, যা .zp ফাইলে লেখা হয় এবং zp ইন্টারপ্রেটারের মাধ্যমে চালানো হয়।',
      'প্ল্যাগরাউন্ডে Run চাপলে আসল C11 বাইনারি আপনার কোডকে টোকেনাইজ করে, AST তৈরি করে এবং ধাপে ধাপে নির্বাহ করে।',
      'নতুন শিক্ষার্থীদের জন্য প্রোগ্রামিংয়ের মূল ধারণা—যেমন ভেরিয়েবল, শর্ত, লুপ এবং ফাংশন—সহজে বোঝার জন্য এটি তৈরি করা হয়েছে।',
    ],
    exampleFilename: 'hello_zp.zp',
    exampleCode: `// Welcome to ZP
say("Hello from ZP!");
let version = "0.1.0";
say("Version:", version);`,
    expectedOutput: `Hello from ZP!\nVersion: 0.1.0`,
    practiceExercise: {
      prompt: 'Print your name and a short welcome greeting on two separate lines.',
      starterCode: `say("Hello!");\nlet myName = "Reader";\nsay("Welcome,", myName);`,
    },
  },
  {
    id: 'why-zp',
    section: 'getting-started',
    title: 'Why ZP was created',
    status: 'Available',
    summary:
      'ZP began with a straightforward question: how do programming languages actually work underneath the surface?',
    banglaSummary:
      'একটি প্রোগ্রামিং ভাষা ভেতরে থেকে কীভাবে কাজ করে—তা হাতে-কলমে বোঝা ও শেখানোর উদ্দেশ্যেই ZP তৈরি হয়েছে।',
    explanation: [
      'Most developers use languages every day without ever reading a lexer or parser. Md Zunayed Hossain Patowari created ZP to demystify language design by building a complete interpreter in portable C11.',
      'At the same time, ZP provides a calm, uncluttered workbench with interactive explanations, live execution tracing, and bilingual English/Bangla notes so first-time programmers do not feel overwhelmed.',
    ],
    banglaExplanation: [
      'প্রায়ই প্রোগ্রামাররা ভাষা ব্যবহার করলেও লেক্সার বা পার্সার কীভাবে কাজ করে তা সরাসরি দেখেন না। C11-এ একটি পূর্ণাঙ্গ ইন্টারপ্রেটার তৈরি করে সেই প্রক্রিয়া বোঝার জন্যই ZP-এর জন্ম।',
      'একই সাথে, অপ্রয়োজনীয় জটিলতা ছাড়াই বাংলা ও ইংরেজিতে সহজ উদাহরণ এবং ধাপে ধাপে ট্রেসিংয়ের মাধ্যমে নতুনদের জন্য একটি শান্ত শেখার পরিবেশ তৈরি করা হয়েছে।',
    ],
    actionLink: {
      label: 'Read the full story in About ZP',
      target: 'about',
    },
  },
  {
    id: 'installation',
    section: 'getting-started',
    title: 'Installation & CLI',
    status: 'Available',
    summary:
      'Use ZP directly in this browser workbench or compile the native C11 interpreter locally with make.',
    banglaSummary:
      'আপনি ব্রাউজার ওয়ার্কবেঞ্চেই ZP চালাতে পারেন অথবা make ব্যবহার করে স্থানীয় কম্পিউটারে C11 ইন্টারপ্রেটার কম্পাইল করতে পারেন।',
    explanation: [
      'In this web IDE, the compiled zp binary is ready to run automatically—no setup required.',
      'To build and run locally from source on Linux or macOS, ensure a C11 compiler (gcc or clang) and make are installed, then build inside the ZP directory.',
    ],
    banglaExplanation: [
      'এই ওয়েব আইডিইতে ZP বাইনারি আগে থেকেই প্রস্তুত আছে, তাই কোনো সেটআপ ছাড়াই কোড চালানো যায়।',
      'নিজের কম্পিউটারে চালাতে চাইলে C11 কম্পাইলার (gcc বা clang) এবং make ইনস্টল থাকা অবস্থায় ZP ফোল্ডারে build কমান্ড চালালেই হবে।',
    ],
    syntax: `make -C ZP\n./ZP/build/zp hello.zp\n./ZP/build/zp --tokens hello.zp\n./ZP/build/zp --ast hello.zp\n./ZP/build/zp --check hello.zp\n./ZP/build/zp --trace hello.zp`,
    commonMistakes: [
      {
        mistake: 'Running a file without a .zp path or passing a nonexistent path',
        fix: 'Verify the relative path exists (for example: ./ZP/examples/hello.zp).',
      },
    ],
  },
  {
    id: 'your-first-program',
    section: 'getting-started',
    title: 'Your first program',
    status: 'Available',
    summary:
      'Write a two-line .zp script using say() and a semicolon, then run it to see live output.',
    banglaSummary:
      'say() এবং সেমিকোলন ব্যবহার করে আপনার প্রথম .zp প্রোগ্রামটি লিখুন ও চালিয়ে দেখুন।',
    explanation: [
      'Every statement in ZP ends with a semicolon (;). Text literals are wrapped in double quotes ("...").',
      'Click "Try in Playground" on the code block below to open this program in the editor and click Run (or press Ctrl+Enter).',
    ],
    banglaExplanation: [
      'ZP-তে প্রতিটি স্টেটমেন্টের শেষে সেমিকোলন (;) দিতে হয় এবং টেক্সট ডাবল কোটেশনের ("...") ভেতরে লিখতে হয়।',
      'নিচের কোড ব্লকে "Try in Playground" ক্লিক করে এডিটরে খুলুন এবং Run চাপুন।',
    ],
    syntax: `say("Your text here");`,
    exampleFilename: 'first_program.zp',
    exampleCode: `say("Hello World!");
say("I am writing ZP code.");`,
    expectedOutput: `Hello World!\nI am writing ZP code.`,
    commonMistakes: [
      {
        mistake: 'Forgetting the semicolon ; at the end of say("Hello")',
        fix: 'Add ; right after the closing parenthesis: say("Hello");',
      },
      {
        mistake: "Using single quotes 'Hello' instead of double quotes",
        fix: 'ZP strings always use double quotes: "Hello".',
      },
    ],
    practiceExercise: {
      prompt: 'Change the second message to display "Your Logic. Your Language."',
      starterCode: `say("Hello World!");\nsay("Your Logic. Your Language.");`,
    },
  },
  {
    id: 'understanding-editor',
    section: 'getting-started',
    title: 'Understanding the editor',
    status: 'Available',
    summary:
      'A tour of the Playground workspace: File Explorer, Editor Tabs, Terminal, Trace & Variables, Command Palette, and ZP AI.',
    banglaSummary:
      'প্লেগ্রাউন্ডের মূল অংশগুলো—ফাইল এক্সপ্লোরার, এডিটর, টার্মিনাল, ভেরিয়েবল ট্রেস, কমান্ড প্যালেট এবং ZP AI।',
    explanation: [
      'Left Explorer (Ctrl+B): Manage your saved workspace .zp files, inspect built-in examples, or read the C11 engine source files.',
      'Code Editor: Supports Tab/Shift+Tab indentation, automatic indentation inside { ... } blocks, line numbers, error line highlights, and active trace line highlights.',
      'Bottom Terminal (Ctrl+`): Switch between Output (with friendly Error Helper explanations), Trace & Variables (step-by-step execution + live variable table), Tokens, AST, and Check.',
      'Command Palette (Ctrl+K) & ZP AI (Ctrl+Shift+A): Jump to any view or ask ZP AI to explain selected code or fix an error.',
    ],
    banglaExplanation: [
      'বাম পাশের Explorer (Ctrl+B): নতুন .zp ফাইল তৈরি, লোকাল ফাইল ওপেন এবং বিল্ট-ইন উদাহরণ দেখা যায়।',
      'Code Editor: অটো-ইন্ডেন্ট, সিনট্যাক্স হাইলাইট এবং ত্রুটির লাইন হাইলাইট সুবিধা রয়েছে।',
      'নিচের Terminal (Ctrl+`): Output, Error Helper, Trace & Variables, Tokens, AST এবং Check ট্যাব ব্যবহার করা যায়।',
      'Command Palette (Ctrl+K) ও ZP AI (Ctrl+Shift+A): দ্রুত নেভিগেশন ও কোড বুঝতে সাহায্য করে।',
    ],
  },

  // ── 2. LANGUAGE BASICS ──────────────────────────────────────────────
  {
    id: 'say-command',
    section: 'language-basics',
    title: 'say()',
    status: 'Available',
    summary:
      'Print one or more values to the terminal followed by a newline using say().',
    banglaSummary:
      'say() ব্যবহার করে এক বা একাধিক মান টার্মিনালে প্রিন্ট করা যায়।',
    explanation: [
      'say(...) is ZP’s built-in output statement. You can pass a single expression or multiple comma-separated expressions.',
      'When multiple arguments are given, ZP prints them separated by single spaces and ends with a newline.',
    ],
    banglaExplanation: [
      'say(...) হলো ZP-এর প্রিন্ট কমান্ড। এতে একটি বা কমা দিয়ে একাধিক মান দেওয়া যায়।',
      'একাধিক আর্গুমেন্ট দিলে ZP সেগুলোর মাঝে একটি স্পেস দিয়ে একই লাইনে প্রিন্ট করে এবং শেষে নতুন লাইন যোগ করে।',
    ],
    syntax: `say(expression);\nsay(expr1, expr2, ...);`,
    exampleFilename: 'say_demo.zp',
    exampleCode: `say("ZP");
say("Score:", 95, "Passed:", true);`,
    expectedOutput: `ZP\nScore: 95 Passed: true`,
    commonMistakes: [
      {
        mistake: 'Writing print("hi") instead of say("hi")',
        fix: 'In ZP, the output keyword is say(...); (not print).',
      },
      {
        mistake: 'Calling say() with empty parentheses say();',
        fix: 'Provide at least one argument, such as say(""); for a blank line.',
      },
    ],
  },
  {
    id: 'variables',
    section: 'language-basics',
    title: 'Variables',
    status: 'Available',
    summary:
      'Store values in named boxes using let, and update existing variables with =.',
    banglaSummary:
      'let কীওয়ার্ড দিয়ে ভেরিয়েবল তৈরি করুন এবং = ব্যবহার করে মান পরিবর্তন করুন।',
    explanation: [
      'Declare a new variable with let name = value;. Variable names must start with a letter or underscore (_) and cannot match reserved keywords.',
      'To change a variable that already exists in the current or enclosing scope, write name = newValue; without repeating let.',
      'Redeclaring the same variable name with let inside the same scope raises a RuntimeError.',
    ],
    banglaExplanation: [
      'নতুন ভেরিয়েবল তৈরি করতে let name = value; লিখুন। নাম অক্ষর বা আন্ডারস্কোর (_) দিয়ে শুরু হতে হবে।',
      'আগে তৈরি করা ভেরিয়েবলের মান বদলাতে শুধু name = newValue; লিখুন—পুনরায় let দেবেন না।',
      'একই স্কোপে একই নামে দুবার let ব্যবহার করলে RuntimeError হয়।',
    ],
    syntax: `let name = value;\nname = nextValue;`,
    exampleFilename: 'variables_doc.zp',
    exampleCode: `let score = 10;
say("Initial:", score);

score = score + 5;
say("Updated:", score);`,
    expectedOutput: `Initial: 10\nUpdated: 15`,
    commonMistakes: [
      {
        mistake: 'Writing let x = 1; followed by let x = 2; in the same block',
        fix: 'Use x = 2; when updating an already declared variable.',
      },
      {
        mistake: 'Assigning to a variable before declaring it with let',
        fix: 'Declare it first with let count = 0; before updating count = 1;.',
      },
    ],
    practiceExercise: {
      prompt: 'Create a variable price = 25, double it, and print the result.',
      starterCode: `let price = 25;\nprice = price * 2;\nsay("Double price:", price);`,
    },
  },
  {
    id: 'numbers-strings',
    section: 'language-basics',
    title: 'Numbers and strings',
    status: 'Available',
    summary:
      'Work with double-precision numbers, UTF-8 text strings, and string concatenation with +.',
    banglaSummary:
      'সংখ্যা (Number), টেক্সট (String) এবং + দিয়ে স্ট্রিং জোড়া দেওয়ার নিয়ম।',
    explanation: [
      'Numbers in ZP are stored as 64-bit floating-point values (double). Whole numbers format cleanly without ".0" (for example, 42 prints as 42, while 3.14 prints as 3.14).',
      'Strings are written inside double quotes ("...") and support escape sequences like \\n (newline), \\t (tab), \\", and \\\\.',
      'Using + when either side is a string automatically joins both values into a string.',
    ],
    banglaExplanation: [
      'ZP-তে সব সংখ্যা ৬৪-বিট ফ্লোটিং-পয়েন্ট হিসেবে সংরক্ষিত হয়, তবে পূর্ণসংখ্যা দশমিক ছাড়াই সুন্দরভাবে প্রিন্ট হয়।',
      'স্ট্রিং সবসময় ডাবল কোটেশনের ("...") ভেতরে লিখতে হয়।',
      'একটি স্ট্রিংয়ের সাথে + ব্যবহার করলে অন্য মানটিও স্ট্রিংয়ে রূপান্তরিত হয়ে জোড়া লাগে।',
    ],
    syntax: `let whole = 42;\nlet pi = 3.14;\nlet text = "ZP";\nlet joined = "Language: " + text;`,
    exampleFilename: 'types_doc.zp',
    exampleCode: `let year = 2026;
let lang = "ZP";
let banner = lang + " " + year;
say(banner);
say(3.5 + 1.5);`,
    expectedOutput: `ZP 2026\n5`,
    commonMistakes: [
      {
        mistake: 'Writing a trailing dot like 12. without digits after the decimal',
        fix: 'Write 12 or 12.0.',
      },
      {
        mistake: 'Leaving a closing quote missing at the end of a line',
        fix: 'Every opening " must have a matching " on the same line.',
      },
    ],
  },
  {
    id: 'arithmetic',
    section: 'language-basics',
    title: 'Arithmetic',
    status: 'Available',
    summary:
      'Perform addition (+), subtraction (-), multiplication (*), division (/), modulo (%), and grouping with parentheses.',
    banglaSummary:
      'যোগ (+), বিয়োগ (-), গুণ (*), ভাগ (/), ভাগশেষ (%) এবং বন্ধনী ব্যবহার করে গাণিতিক হিসাব।',
    explanation: [
      'ZP follows standard operator precedence: parentheses (...) first, unary minus (-x) next, then *, /, %, and finally + and -.',
      'Division or modulo by zero is safely caught and reported as a RuntimeError.',
    ],
    banglaExplanation: [
      'ZP সাধারণ গণিতের নিয়ম মেনে কাজ করে: আগে বন্ধনী (...), তারপর ঋণাত্মক চিহ্ন (-), এরপর *, /, % এবং শেষে + ও -।',
      '০ দিয়ে ভাগ বা ভাগশেষ বের করার চেষ্টা করলে RuntimeError দেখায়।',
    ],
    syntax: `let sum = a + b;\nlet rem = 17 % 5;\nlet grouped = (2 + 3) * 4;`,
    exampleFilename: 'math_doc.zp',
    exampleCode: `let a = 15;
let b = 4;
say("Add:", a + b);
say("Sub:", a - b);
say("Mul:", a * b);
say("Div:", a / b);
say("Mod:", a % b);`,
    expectedOutput: `Add: 19\nSub: 11\nMul: 60\nDiv: 3.75\nMod: 3`,
  },
  {
    id: 'comments',
    section: 'language-basics',
    title: 'Comments',
    status: 'Available',
    summary:
      'Document your logic with single-line (//) or multi-line (/* ... */) comments ignored by the interpreter.',
    banglaSummary:
      'কোড বুঝতে সহজ করার জন্য // এক লাইনের কমেন্ট এবং /* ... */ বহু-লাইনের কমেন্ট ব্যবহার করুন।',
    explanation: [
      'Single-line comments start with // and run until the end of the line.',
      'Multi-line block comments start with /* and end with */. Always close block comments with */, or the lexer will raise an unterminated comment SyntaxError.',
    ],
    banglaExplanation: [
      '// দিয়ে শুরু করলে সেই লাইনের বাকি অংশ কমেন্ট হিসেবে উপেক্ষিত হয়।',
      '/* এবং */-এর ভেতরের সব লাইন কমেন্ট হিসেবে ধরা হয়। শেষের */ না দিলে SyntaxError দেখাবে।',
    ],
    syntax: `// Single-line note\n/* Multi-line\n   explanation */`,
    exampleFilename: 'comments_doc.zp',
    exampleCode: `// Print greeting
/* Multi-line comment
   explaining the next line */
say("Comments keep code clear!");`,
    expectedOutput: `Comments keep code clear!`,
  },

  // ── 3. LANGUAGE FEATURES ────────────────────────────────────────────
  {
    id: 'conditions',
    section: 'language-features',
    title: 'Conditions',
    status: 'Available',
    summary:
      'Make decisions in your program using if, else if, and else blocks with comparison and logical operators.',
    banglaSummary:
      'if, else if এবং else ব্যবহার করে শর্ত অনুযায়ী ভিন্ন ভিন্ন কোড চালান।',
    explanation: [
      'Conditions compare values using ==, !=, <, <=, >, >=, and combine checks with and, or, and not.',
      'Unlike some languages, parentheses around the if condition are optional in ZP—curly braces { ... } around the body are required.',
      'Falsy values in ZP are false, null, 0, and "". All other values are truthy.',
    ],
    banglaExplanation: [
      'শর্ত যাচাই করতে ==, !=, <, <=, >, >= এবং যৌক্তিক অপারেটর and, or, not ব্যবহার করা হয়।',
      'শর্তের পর কোড ব্লক অবশ্যই { ... } দিয়ে ঘিরতে হবে।',
      'ZP-তে false, null, 0 এবং "" হলো falsy; বাকি সব মান truthy।',
    ],
    syntax: `if condition {\n    ...\n} else if otherCondition {\n    ...\n} else {\n    ...\n}`,
    exampleFilename: 'conditions_doc.zp',
    exampleCode: `let score = 82;

if score >= 90 {
    say("Grade: A");
} else if score >= 75 {
    say("Grade: B");
} else {
    say("Keep practicing!");
}`,
    expectedOutput: `Grade: B`,
    commonMistakes: [
      {
        mistake: 'Using = instead of == inside an if check (e.g. if x = 5)',
        fix: 'Use == to compare values: if x == 5 { ... }.',
      },
      {
        mistake: 'Omitting { ... } around a single-line if body',
        fix: 'Always wrap the branch body in curly braces { ... }.',
      },
    ],
  },
  {
    id: 'loops',
    section: 'language-features',
    title: 'Loops',
    status: 'Available',
    summary:
      'Run a block of code a fixed number of times with ZP’s repeat loop.',
    banglaSummary:
      'একই কাজ নির্দিষ্ট সংখ্যক বার চালাতে ZP-এর repeat লুপ ব্যবহার করুন।',
    explanation: [
      'ZP v0.1.0 includes the repeat count { ... } loop. The count expression must evaluate to a finite non-negative integer.',
      'Each iteration runs inside its own lexical block scope, while variables declared before the loop can still be updated across iterations.',
    ],
    banglaExplanation: [
      'ZP v0.1.0-এ repeat count { ... } লুপ রয়েছে। count-এর মান শূন্য বা ধনাত্মক পূর্ণসংখ্যা হতে হবে।',
      'লুপের বাইরে তৈরি করা ভেরিয়েবল লুপের ভেতরে আপডেট করে গণনা বা যোগফল বের করা যায়।',
    ],
    syntax: `repeat count {\n    // repeated statements\n}`,
    exampleFilename: 'loops_doc.zp',
    exampleCode: `let step = 1;
let total = 0;

repeat 4 {
    total = total + step;
    say("Step", step, "-> total =", total);
    step = step + 1;
}`,
    expectedOutput: `Step 1 -> total = 1\nStep 2 -> total = 3\nStep 3 -> total = 6\nStep 4 -> total = 10`,
    commonMistakes: [
      {
        mistake: 'Writing while (...) or for (...) loops (not yet in ZP 0.1.0)',
        fix: 'Use repeat N { ... } together with a counter variable or recursive function.',
      },
    ],
  },
  {
    id: 'functions',
    section: 'language-features',
    title: 'Functions',
    status: 'Available',
    summary:
      'Group reusable logic with function declarations, parameters, return values, and lexical closures.',
    banglaSummary:
      'পুনর্ব্যবহারযোগ্য কোড লিখতে function, প্যারামিটার এবং return ব্যবহার করুন।',
    explanation: [
      'Define a function with function name(param1, param2) { ... }. Functions capture their surrounding scope (lexical closures) and check that call arguments match the parameter count.',
      'Use return value; to send a result back to the caller. If a function finishes without return, it evaluates to null.',
      'Recursion is supported up to a safe call depth limit of 512 stack frames.',
    ],
    banglaExplanation: [
      'function name(p1, p2) { ... } দিয়ে ফাংশন তৈরি করা হয়। কল করার সময় সঠিক সংখ্যক আর্গুমেন্ট দিতে হয়।',
      'return ব্যবহার করে ফাংশন থেকে মান ফেরত পাঠানো যায়; না দিলে ফাংশন null ফেরত দেয়।',
      'ফাংশন নিজের ভেতর থেকেই নিজেকে কল (Recursion) করতে পারে (সর্বোচ্চ ৫১২ লেভেল)।',
    ],
    syntax: `function add(a, b) {\n    return a + b;\n}\nsay(add(4, 6));`,
    exampleFilename: 'functions_doc.zp',
    exampleCode: `function factorial(n) {
    if n <= 1 {
        return 1;
    }
    return n * factorial(n - 1);
}

say("5! =", factorial(5));`,
    expectedOutput: `5! = 120`,
    commonMistakes: [
      {
        mistake: 'Calling a function with fewer or more arguments than declared',
        fix: 'Match the exact number of parameters defined on the function.',
      },
    ],
  },
  {
    id: 'other-features',
    section: 'language-features',
    title: 'Other supported & planned features',
    status: 'Experimental',
    summary:
      'Clear breakdown of what works today in ZP v0.1.0 versus features planned for upcoming releases.',
    banglaSummary:
      'ZP v0.1.0-এ বর্তমানে কোন ফিচারগুলো চালু আছে এবং ভবিষ্যতে কী কী যুক্ত হবে তার স্পষ্ট তালিকা।',
    explanation: [
      'Available today in v0.1.0: Booleans (true, false), null, logical operators (and, or, not) with short-circuit evaluation, lexical block scoping ({ ... }), closures, and structured trace events (--trace).',
      'Planned for future versions (not yet supported in 0.1.0): while / for loops, arrays/lists ([]), dictionaries/objects ({key: value}), keyboard input (input()), random(), and multi-file module imports.',
    ],
    banglaExplanation: [
      'বর্তমানে চালু আছে: Boolean (true, false), null, যৌক্তিক অপারেটর (and, or, not), ব্লক স্কোপ, ক্লোজার এবং --trace।',
      'ভবিষ্যতের সংস্করণের জন্য পরিকল্পিত: while / for লুপ, অ্যারে/লিস্ট ([]), অবজেক্ট, input(), এবং ফাইল ইমপোর্ট।',
    ],
    exampleFilename: 'logic_doc.zp',
    exampleCode: `let isReady = true;
let hasError = false;

if isReady and not hasError {
    say("System check passed!");
}`,
    expectedOutput: `System check passed!`,
  },

  // ── 4. DEVELOPER GUIDE ──────────────────────────────────────────────
  {
    id: 'architecture',
    section: 'developer-guide',
    title: 'Interpreter architecture',
    status: 'Available',
    summary:
      'How ZP transforms .zp text into tokens, AST nodes, and runtime execution inside modular C11 source files.',
    banglaSummary:
      'C11 সোর্স ফাইলের মাধ্যমে ZP কীভাবে সোর্স কোডকে টোকেন, AST এবং ফলাফলে রূপান্তর করে।',
    explanation: [
      'The C11 codebase under ZP/src/ is intentionally small, portable (-std=c11 -Wall -Wextra -pedantic), and split by stage: lexer.c -> parser.c -> ast.c -> interpreter.c.',
      'Supporting utilities include value.c (tagged Value representation & GC-free cleanups), env.c (linked lexical scopes), and error.c (file/line/column diagnostics).',
    ],
    banglaExplanation: [
      'ZP/src/ ফোল্ডারের C11 কোডবেসটি চারটি স্পষ্ট ধাপে বিভক্ত: lexer.c -> parser.c -> ast.c -> interpreter.c।',
      'পাশাপাশি value.c মান সংরক্ষণ, env.c স্কোপ এবং error.c ত্রুটির বার্তা পরিচালনা করে।',
    ],
    actionLink: {
      label: 'Explore the interactive pipeline in How It Works',
      target: 'how-it-works',
    },
  },
  {
    id: 'lexer',
    section: 'developer-guide',
    title: 'Lexer',
    status: 'Available',
    summary:
      'Scans UTF-8 source bytes into a typed TokenList with exact line and column coordinates.',
    banglaSummary:
      'সোর্স কোডের অক্ষরগুলোকে লাইন ও কলাম নম্বরসহ Token তালিকায় রূপান্তর করে।',
    explanation: [
      'Implemented in ZP/src/lexer.c and lexer.h. The lexer strips any optional UTF-8 BOM, skips whitespace and // or /* */ comments, and recognizes keywords, identifiers, double numbers, escaped strings, and punctuation.',
      'Inspect real lexer output for any file directly using the Tokens tab in the Playground terminal or by running zp --tokens <file.zp>.',
    ],
    banglaExplanation: [
      'lexer.c হোয়াইটস্পেস ও কমেন্ট বাদ দিয়ে কীওয়ার্ড, আইডেন্টিফায়ার, সংখ্যা, স্ট্রিং ও অপারেটর আলাদা করে।',
      'টার্মিনালের Tokens ট্যাবে ক্লিক করেই যেকোনো কোডের আসল টোকেন তালিকা দেখা যায়।',
    ],
    syntax: `zp --tokens examples/hello.zp`,
  },
  {
    id: 'parser',
    section: 'developer-guide',
    title: 'Parser',
    status: 'Available',
    summary:
      'Recursive-descent parser enforcing operator precedence and building a clean tree of statements and expressions.',
    banglaSummary:
      'টোকেনগুলো থেকে ব্যাকরণ মিলিয়ে Abstract Syntax Tree (AST) গঠন করে।',
    explanation: [
      'Implemented in ZP/src/parser.c and parser.h. The parser uses recursive descent matching the EBNF grammar in SPECIFICATION.md.',
      'If a semicolon, parenthesis, or brace is missing, the parser immediately emits a SyntaxError pointing to the exact token line and column.',
      'Run --ast in the terminal or CLI to inspect the parsed tree without executing the program.',
    ],
    banglaExplanation: [
      'parser.c অপারেটরের অগ্রাধিকার (Precedence) মেনে স্টেটমেন্ট ও এক্সপ্রেশনের ট্রি তৈরি করে।',
      'সেমিকোলন বা ব্র্যাকেট বাদ পড়লে এটি সাথে সাথে সুনির্দিষ্ট লাইন ও কলামসহ SyntaxError দেয়।',
    ],
    syntax: `zp --ast examples/conditions.zp\nzp --check examples/conditions.zp`,
  },
  {
    id: 'execution-model',
    section: 'developer-guide',
    title: 'Execution model',
    status: 'Available',
    summary:
      'Tree-walking AST evaluator with lexical environments, 512-frame recursion guard, and NDJSON trace mode.',
    banglaSummary:
      'লেক্সিক্যাল এনভায়রনমেন্ট এবং ৫১২-ফ্রেম সেফটি লিমিটসহ ট্রি-ওয়াকিং এক্সিকিউশন মডেল।',
    explanation: [
      'interpreter.c walks each Stmt node in order, evaluating nested Expr nodes to Value structs (Number, String, Bool, Null, or Function).',
      'Every block ({ ... }) creates a child Environment pointing to its enclosing scope. Passing --trace instructs the interpreter to emit structured NDJSON events for variable changes, branches, loops, calls, and outputs—powering the live Execution Trace Workbench in this IDE.',
    ],
    banglaExplanation: [
      'interpreter.c প্রতিটি AST নোড ধরে মান গণনা করে এবং say() এর আউটপুট প্রিন্ট করে।',
      '--trace মোডে চললে এটি প্রতিটি ভেরিয়েবল পরিবর্তন, শর্ত এবং আউটপুটের রিয়েল JSON ইভেন্ট তৈরি করে।',
    ],
    syntax: `zp --trace examples/variables.zp`,
  },
  {
    id: 'error-handling',
    section: 'developer-guide',
    title: 'Error handling',
    status: 'Available',
    summary:
      'Structured exit codes and diagnostic formatting parsed by the IDE Error Helper.',
    banglaSummary:
      'সুনির্দিষ্ট এরর ক্যাটাগরি ও এক্সিট কোড, যা আইডিই-র Error Helper ব্যবহার করে।',
    explanation: [
      'ZP separates failures into distinct categories and exit codes: 0 (success), 1 (IOError / CLIError), 2 (SyntaxError), and 3 (RuntimeError).',
      'When a SyntaxError or RuntimeError occurs, stderr always reports "<Category>: <message> in <file> at line <L>, column <C>." so both terminal users and the Error Helper panel can locate the problem accurately.',
    ],
    banglaExplanation: [
      'ZP চার ধরনের এক্সিট কোড ব্যবহার করে: 0 (সফল), 1 (ফাইল/CLI ত্রুটি), 2 (SyntaxError) এবং 3 (RuntimeError)।',
      'সিনট্যাক্স ও রানটাইম ত্রুটিতে ফাইল, লাইন ও কলাম নম্বর স্পষ্টভাবে দেখানো হয়।',
    ],
    actionLink: {
      label: 'Run the 21-case C11 Test Suite',
      target: 'tests',
    },
  },

  // ── 5. PROJECT ──────────────────────────────────────────────────────
  {
    id: 'roadmap',
    section: 'project',
    title: 'Roadmap',
    status: 'Planned',
    summary:
      'Planned milestones for future ZP releases beyond v0.1.0.',
    banglaSummary:
      'v0.1.0-এর পরবর্তী সংস্করণগুলোর জন্য পরিকল্পিত ফিচারের রোডম্যাপ।',
    explanation: [
      'v0.1.0 (Current — Available): Native C11 lexer, parser, AST printer, syntax checker, tree-walking interpreter, closures, trace mode, and 21 automated tests.',
      'v0.2.0 (Planned): while and for loops, dynamic arrays/lists, standard string/math helper functions, and interactive user input.',
      'v0.3.0 (Planned): Multi-file imports, user-defined records/maps, and richer REPL debugging tools.',
    ],
    banglaExplanation: [
      'v0.1.0 (বর্তমান): C11 লেক্সার, পার্সার, ইন্টারপ্রেটার, ট্রেস মোড এবং ২১টি অটোমেটেড টেস্ট।',
      'v0.2.0 (পরিকল্পিত): while ও for লুপ, লিস্ট/অ্যারে, ইনপুট ফাংশন এবং স্ট্যান্ডার্ড লাইব্রেরি।',
      'v0.3.0 (পরিকল্পিত): মডিউল ইমপোর্ট ও ডিকশনারি/অবজেক্ট।',
    ],
  },
  {
    id: 'changelog',
    section: 'project',
    title: 'Changelog',
    status: 'Available',
    summary:
      'Release history of ZP — The Programming Language and its web workbench.',
    banglaSummary:
      'ZP প্রোগ্রামিং ভাষা ও ওয়েব ওয়ার্কবেঞ্চের সংস্করণ বিবরণী।',
    explanation: [
      'v0.1.0: Initial public release of ZP (renamed from early ZPScript prototype) featuring the complete C11 interpreter, say(), let, if/else, repeat, recursive functions with closures, --tokens/--ast/--check/--trace flags, interactive Learn ZP curriculum, Live Execution Trace & Variable Visualizer, Command Palette, and ZP AI coding companion.',
    ],
    banglaExplanation: [
      'v0.1.0: ZP-এর প্রথম সংস্করণ—সম্পূর্ণ C11 ইন্টারপ্রেটার, এক্সিকিউশন ট্রেস ও ভেরিয়েবল ভিজ্যুয়ালাইজার, কমান্ড প্যালেট, নতুন ডকুমেন্টেশন এবং ZP AI সহায়ক।',
    ],
  },
  {
    id: 'about-doc',
    section: 'project',
    title: 'About ZP',
    status: 'Available',
    summary:
      'Project identity, license overview, and design goals behind ZP — The Programming Language.',
    banglaSummary:
      'ZP — দ্য প্রোগ্রামিং ল্যাঙ্গুয়েজ প্রজেক্টের পরিচিতি ও মূল লক্ষ্য।',
    explanation: [
      'ZP ("Your Logic. Your Language.") is an independent educational and experimental programming language built by Md Zunayed Hossain Patowari.',
      'Every tool in this environment—from the native C11 binary to the documentation and AI companion—is designed to keep the focus on learning how logic turns into running programs.',
    ],
    banglaExplanation: [
      'ZP ("Your Logic. Your Language.") হলো মোঃ জুনায়েদ হোসেন পাটোয়ারীর তৈরি একটি স্বাধীন ও শিক্ষামূলক প্রোগ্রামিং ভাষা প্রকল্প।',
    ],
    actionLink: {
      label: 'Open About ZP Page',
      target: 'about',
    },
  },
  {
    id: 'founder-doc',
    section: 'project',
    title: 'Founder',
    status: 'Available',
    summary:
      'Meet Md Zunayed Hossain Patowari, founder and creator of ZP.',
    banglaSummary:
      'ZP-এর প্রতিষ্ঠাতা ও নির্মাতা মোঃ জুনায়েদ হোসেন পাটোয়ারীর পরিচিতি।',
    explanation: [
      'Md Zunayed Hossain Patowari started ZP to explore language architecture, interpreters, and developer experience from first principles.',
      'Visit the dedicated Founder section on the About page for his biography, vision, and project notes.',
    ],
    banglaExplanation: [
      'মোঃ জুনায়েদ হোসেন পাটোয়ারী প্রোগ্রামিং ভাষার গঠন ও ইন্টারপ্রেটার কীভাবে কাজ করে তা শেখা ও সবার জন্য সহজ করার লক্ষ্যে ZP তৈরি করেছেন।',
    ],
    actionLink: {
      label: 'Meet the Founder',
      target: 'founder',
    },
  },
];
