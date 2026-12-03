export interface ZpConcept {
  id: string;
  triggerLabel: string;
  title: string;
  shortDefinition: string;
  banglaSummary: string;
  explanation: string;
  codeExample?: string;
  learnMoreLessonId?: string;
  learnMoreLabel?: string;
}

export const ZP_CONCEPTS: Record<string, ZpConcept> = {
  variable: {
    id: 'variable',
    triggerLabel: 'What is a variable?',
    title: 'What is a Variable?',
    shortDefinition:
      'A named container in memory that stores a value—such as text, a number, or true/false—so your program can reuse or update it.',
    banglaSummary:
      'ভ্যারিয়েবল হলো কম্পিউটারের মেমোরিতে একটি নামযুক্ত বাক্স, যেখানে টেক্সট বা সংখ্যা জমা রাখা হয়।',
    explanation:
      'In ZP, you create a variable using the keyword let followed by a name and =. Whenever you refer to that name later, ZP looks up the value stored inside it. You can also reassign a new value to an existing variable without typing let again.',
    codeExample: `let score = 10;
say(score);

score = 25;
say(score);`,
    learnMoreLessonId: 'm3-variables',
    learnMoreLabel: 'Explore Variables Lesson',
  },
  say: {
    id: 'say',
    triggerLabel: 'What does say() do?',
    title: 'What does say() do?',
    shortDefinition:
      'say() is ZP’s built-in output command. It evaluates whatever is inside the parentheses and prints it to the terminal on its own line.',
    banglaSummary:
      'say() হলো ZP-এর প্রিন্ট কমান্ড, যা বন্ধনীর ভেতরের লেখা বা হিসাবের ফলাফল স্ক্রিনে দেখায়।',
    explanation:
      'Text passed to say() must be wrapped in double quotes ("..."). Numbers, variables, and expressions like 10 + 20 are calculated first and then printed cleanly. Every call ends with a semicolon (;).',
    codeExample: `say("Hello World!");
say(10 + 20);`,
    learnMoreLessonId: 'm2-hello-world',
    learnMoreLabel: 'Explore Hello World Lesson',
  },
  interpreter: {
    id: 'interpreter',
    triggerLabel: 'What is an interpreter?',
    title: 'What is an Interpreter?',
    shortDefinition:
      'An interpreter is a program that reads your source code, checks its structure, and executes each instruction directly without producing a separate binary file first.',
    banglaSummary:
      'ইন্টারপ্রেটার হলো এমন একটি প্রোগ্রাম, যা আপনার লেখা কোড পড়ে সাথে সাথে তা চালিয়ে ফলাফল দেখায়।',
    explanation:
      'ZP’s interpreter (written in C11) runs your .zp file through three main stages: the lexer splits characters into tokens, the parser builds an Abstract Syntax Tree (AST), and the tree-walking evaluator executes statements top to bottom.',
    codeExample: `// Run directly with the zp interpreter:
// $ zp hello.zp
say("Interpreted in milliseconds!");`,
    learnMoreLessonId: 'm1-how-it-works',
    learnMoreLabel: 'See How ZP Runs Code',
  },
  'syntax-error': {
    id: 'syntax-error',
    triggerLabel: 'What is a syntax error?',
    title: 'What is a Syntax Error?',
    shortDefinition:
      'A syntax error happens when code breaks ZP’s grammar rules—like forgetting a semicolon (;), leaving a quote unclosed, or missing a brace ({ or }).',
    banglaSummary:
      'কোড লেখার নিয়ম (যেমন সেমিকোলন বা কোটেশন) ভুল হলে সিনট্যাক্স এরর (SyntaxError) দেখা দেয়।',
    explanation:
      'Before running your program, ZP’s parser checks every token. If something does not match valid ZP grammar, ZP stops safely and reports SyntaxError with the exact filename, line, and column number so you can fix it immediately.',
    codeExample: `// Missing semicolon below triggers SyntaxError:
// say("Hi")

// Fixed:
say("Hi");`,
    learnMoreLessonId: 'm1-how-it-works',
    learnMoreLabel: 'Review Statement Rules',
  },
  function: {
    id: 'function',
    triggerLabel: 'What is a function?',
    title: 'What is a Function?',
    shortDefinition:
      'A reusable block of code with a name that can accept inputs (parameters), run logic, and optionally send back a result using return.',
    banglaSummary:
      'ফাংশন হলো নির্দিষ্ট কাজের জন্য তৈরি কোডের একটি অংশ, যা নাম ধরে বারবার ব্যবহার করা যায়।',
    explanation:
      'Instead of repeating the same formula or steps in multiple places, wrap them in function name(param) { ... }. Calling the function runs its body with the values you pass in.',
    codeExample: `function double(n) {
    return n * 2;
}

say(double(7)); // 14`,
    learnMoreLessonId: 'm7-functions',
    learnMoreLabel: 'Explore Functions Lesson',
  },
  'zp-extension': {
    id: 'zp-extension',
    triggerLabel: 'Why does ZP use .zp?',
    title: 'Why Does ZP Use a Custom File Extension?',
    shortDefinition:
      'The .zp extension clearly identifies ZP source files for both developers and the zp CLI interpreter.',
    banglaSummary:
      '.zp এক্সটেনশন দেখে কম্পিউটার, এডিটর ও ব্যবহারকারী বুঝতে পারে যে ফাইলটি ZP ভাষায় লেখা।',
    explanation:
      'Just like Python uses .py and C uses .c, ZP uses .zp so editors can apply syntax highlighting, the workspace explorer can organize your scripts cleanly, and running zp program.zp validates that you are executing a ZP source file.',
    codeExample: `// Save as greeting.zp, then run:
// $ zp greeting.zp
say("Saved in a .zp file!");`,
    learnMoreLessonId: 'm1-welcome',
    learnMoreLabel: 'Back to Getting Started',
  },
};
