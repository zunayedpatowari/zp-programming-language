export type LessonCategory =
  | 'Getting Started'
  | 'Variables'
  | 'Mathematics'
  | 'Conditions'
  | 'Loops'
  | 'Functions'
  | 'Practice Projects';

export type LessonDifficulty = 'Beginner' | 'Easy' | 'Intermediate';

export interface LearnLesson {
  id: string;
  moduleNumber: string;
  moduleTitle: string;
  category: LessonCategory;
  difficulty: LessonDifficulty;
  title: string;
  duration: string;
  summary: string;
  whatYouWillLearn: string;
  whyItMatters: string;
  explanation: string;
  banglaExplanation: string;
  realWorldExample: string;
  conceptIds: string[];
  snippetCode: string;
  starterCode: string;
  expectedOutput: string;
  practiceTask: string;
  hint: string;
  solutionCode: string;
  solutionExplanation: string;
  comingSoonFeature?: string;
}

export const LESSON_CATEGORIES: LessonCategory[] = [
  'Getting Started',
  'Variables',
  'Mathematics',
  'Conditions',
  'Loops',
  'Functions',
  'Practice Projects',
];

export const LEARN_LESSONS: LearnLesson[] = [
  {
    id: 'm1-welcome',
    moduleNumber: '01',
    moduleTitle: 'Welcome to ZP',
    category: 'Getting Started',
    difficulty: 'Beginner',
    title: 'What Is ZP & Why It Exists',
    duration: '3 min',
    summary: 'Meet ZP, understand how code becomes output, and run your very first file.',
    whatYouWillLearn: 'What a .zp program looks like and how the zp interpreter executes lines in sequence.',
    whyItMatters: 'Understanding top-to-bottom execution gives you the mental model behind every program.',
    explanation:
      'ZP is an experimental programming language built from scratch in C11 by Md Zunayed Hossain Patowari. You write instructions inside a .zp file, and the zp interpreter reads your logic line by line from top to bottom and executes it.',
    banglaExplanation:
      'ZP হলো একটি পরীক্ষামূলক প্রোগ্রামিং ভাষা, যা C11 দিয়ে তৈরি করা হয়েছে। আপনি .zp ফাইলে কোড লিখবেন এবং zp ইন্টারপ্রেটার ওপর থেকে নিচে লাইন ধরে তা চালিয়ে আউটপুট দেখাবে।',
    realWorldExample:
      'Think of a recipe: each line tells the computer one clear step, like displaying a welcome message to a user.',
    conceptIds: ['interpreter', 'zp-extension'],
    snippetCode: `// Every ZP program runs top to bottom
say("Welcome to ZP!");
say("Your Logic. Your Language.");`,
    starterCode: `// Click Run Code to execute your first ZP program
say("Welcome to ZP!");
say("Your Logic. Your Language.");
`,
    expectedOutput: `Welcome to ZP!
Your Logic. Your Language.`,
    practiceTask:
      'Add a third say(...) line below line 3 that prints your own greeting, then click Run Code.',
    hint: 'Remember to wrap your text in double quotes "..." and end the line with a semicolon ;',
    solutionCode: `say("Welcome to ZP!");
say("Your Logic. Your Language.");
say("I am learning ZP today!");
`,
    solutionExplanation:
      'Each say("...") statement prints one line to the output panel when executed by the zp engine.',
  },
  {
    id: 'm1-how-it-works',
    moduleNumber: '01',
    moduleTitle: 'Welcome to ZP',
    category: 'Getting Started',
    difficulty: 'Beginner',
    title: 'How ZP Runs Your Program',
    duration: '3 min',
    summary: 'See how statements, comments, and semicolons work together in a .zp file.',
    whatYouWillLearn: 'How // comments document code and why statements end with a semicolon (;).',
    whyItMatters: 'Clear comments keep your code readable, and proper semicolons prevent syntax errors.',
    explanation:
      'Lines starting with // are comments—notes for humans that ZP ignores when running. Every executable statement ends with a semicolon (;). On your computer, you run files in the terminal using: zp filename.zp.',
    banglaExplanation:
      '// দিয়ে শুরু হওয়া লাইনগুলো হলো কমেন্ট, যা কম্পিউটার পড়ে না—শুধু মানুষের বোঝার জন্য। প্রতিটি স্টেটমেন্টের শেষে সেমিকোলন (;) দিতে হয়।',
    realWorldExample:
      'Developers leave short // comments above steps so teammates (and future you) immediately understand why the code exists.',
    conceptIds: ['syntax-error', 'interpreter'],
    snippetCode: `// Step 1: Announce program start
say("Program started");

// Step 2: Finish cleanly
say("Done.");`,
    starterCode: `// This is a comment (ZP skips this line)
say("Step 1: Reading code");
say("Step 2: Running instructions");
`,
    expectedOutput: `Step 1: Reading code
Step 2: Running instructions`,
    practiceTask:
      'Add a comment describing Step 3, then print "Step 3: Finished!" using say().',
    hint: 'Start your comment with // and your print statement with say("Step 3: Finished!");',
    solutionCode: `// This is a comment (ZP skips this line)
say("Step 1: Reading code");
say("Step 2: Running instructions");
// Show final step
say("Step 3: Finished!");
`,
    solutionExplanation:
      'The // comment is ignored by the lexer, while all three say() calls execute in exact order.',
  },
  {
    id: 'm2-hello-world',
    moduleNumber: '02',
    moduleTitle: 'Hello World',
    category: 'Getting Started',
    difficulty: 'Beginner',
    title: 'Displaying Text with say()',
    duration: '4 min',
    summary: 'Master say() to print words, sentences, and multiple values on screen.',
    whatYouWillLearn: 'How strings work inside double quotes ("...") and how to join values with +.',
    whyItMatters: 'Outputting readable messages lets you inspect data and communicate results to users.',
    explanation:
      'say() is ZP’s built-in output command. Any text inside double quotes ("...") is called a string. You can print one message per say() call, or combine text and numbers using +.',
    banglaExplanation:
      'say() হলো ZP-এর প্রিন্ট কমান্ড। ডাবল কোটেশন ("...") এর ভেতরে লেখা যেকোনো টেক্সটকে স্ট্রিং বলে। + ব্যবহার করে টেক্সটের সাথে সংখ্যা বা আরেকটি টেক্সট জোড়া লাগানো যায়।',
    realWorldExample:
      'Apps use output commands like say() to show receipts, confirmation messages, scores, and status updates.',
    conceptIds: ['say', 'syntax-error'],
    snippetCode: `say("Hello World!");
say("ZP version: " + 0.1);`,
    starterCode: `// Classic first program in ZP
say("Hello World!");
`,
    expectedOutput: `Hello World!`,
    practiceTask:
      'Change or add a line so the program prints "Hello World!" followed by "Learning ZP is fun!".',
    hint: 'Call say("Learning ZP is fun!"); on a new line below say("Hello World!");',
    solutionCode: `say("Hello World!");
say("Learning ZP is fun!");
`,
    solutionExplanation:
      'Each say() call prints its message followed by a new line.',
  },
  {
    id: 'm3-variables',
    moduleNumber: '03',
    moduleTitle: 'Variables',
    category: 'Variables',
    difficulty: 'Beginner',
    title: 'Storing Data with let',
    duration: '5 min',
    summary: 'Store text, numbers, and booleans in named containers and update them.',
    whatYouWillLearn: 'How to declare variables with let, read them in say(), and update their values.',
    whyItMatters: 'Variables let your programs remember names, scores, prices, and changing state.',
    explanation:
      'Use the keyword let to create a variable and store a value. Later, you can update the same variable without writing let again, and pass its name to say() to print what is inside.',
    banglaExplanation:
      'তথ্য জমা রাখার জন্য let দিয়ে ভ্যারিয়েবল তৈরি করা হয়। যেমন: let name = "Ariyan";। পরে মান বদলাতে চাইলে আর let লিখতে হয় না, শুধু name = "..." লিখলেই হয়।',
    realWorldExample:
      'Think of a variable as a labeled box: "score" holds 100, and "player" holds "Nadia".',
    conceptIds: ['variable', 'say'],
    snippetCode: `let student = "Nadia";
let lessonsDone = 2;

say(student);
say("Lessons completed: " + lessonsDone);`,
    starterCode: `let language = "ZP";
let version = 1;

say("Language: " + language);
say("Build: " + version);

// Update the variable value
version = 2;
say("Updated build: " + version);
`,
    expectedOutput: `Language: ZP
Build: 1
Updated build: 2`,
    practiceTask:
      'Create a variable called city with your city name, then print "City: " + city.',
    hint: 'Write: let city = "Dhaka"; and then say("City: " + city);',
    solutionCode: `let language = "ZP";
let city = "Dhaka";

say("Language: " + language);
say("City: " + city);
`,
    solutionExplanation:
      'let creates the variable city, and + joins the string "City: " with the stored string.',
  },
  {
    id: 'm4-mathematics',
    moduleNumber: '04',
    moduleTitle: 'Mathematics',
    category: 'Mathematics',
    difficulty: 'Easy',
    title: 'Numbers, Arithmetic & Parentheses',
    duration: '5 min',
    summary: 'Calculate totals, averages, and expressions using +, -, *, /, and ().',
    whatYouWillLearn: 'How ZP evaluates +, -, *, /, % and groups sub-expressions using parentheses ().',
    whyItMatters: 'Almost every real program computes totals, averages, scores, or percentages.',
    explanation:
      'ZP handles arithmetic naturally: + adds, - subtracts, * multiplies, / divides, and % gives the remainder. Just like in school math, multiplication and division run before addition unless you group expressions with parentheses ().',
    banglaExplanation:
      'ZP-তে সাধারণ গণিতের মতোই +, -, *, / এবং ভাগশেষের জন্য % ব্যবহার করা যায়। বন্ধনী () দিলে সেই অংশের হিসাব আগে সম্পন্ন হয়।',
    realWorldExample:
      'Calculate a shopping bill with tax or find the average of three exam marks.',
    conceptIds: ['variable'],
    snippetCode: `let price = 120;
let quantity = 3;
let total = price * quantity;
say("Total bill: " + total);`,
    starterCode: `let math = 84;
let science = 90;
let english = 78;

let total = math + science + english;
let average = total / 3;

say("Total marks: " + total);
say("Average: " + average);
`,
    expectedOutput: `Total marks: 252
Average: 84`,
    practiceTask:
      'Add a bonus of 6 points to total using parentheses: (math + science + english + 6) / 3 and print the new average.',
    hint: 'Remember parentheses force addition to happen before dividing by 3.',
    solutionCode: `let math = 84;
let science = 90;
let english = 78;

let boostedAverage = (math + science + english + 6) / 3;
say("Boosted average: " + boostedAverage);
`,
    solutionExplanation:
      'Without parentheses, only 6 / 3 would be divided. Grouping with (...) sums all numbers first.',
  },
  {
    id: 'm5-conditions',
    moduleNumber: '05',
    moduleTitle: 'Conditions',
    category: 'Conditions',
    difficulty: 'Easy',
    title: 'Making Decisions with if and else',
    duration: '6 min',
    summary: 'Compare values with >, <, ==, != and choose which code runs.',
    whatYouWillLearn: 'How if, else if, and else evaluate comparisons to branch program flow.',
    whyItMatters: 'Conditions let software react differently depending on scores, limits, or user state.',
    explanation:
      'Programs make choices using if and else. Inside if, write a condition using comparison operators (>, <, >=, <=, ==, !=) or combine checks with and / or. If the condition is true, the { ... } block runs; otherwise the else block runs.',
    banglaExplanation:
      'শর্ত যাচাই করে সিদ্ধান্ত নেওয়ার জন্য if এবং else ব্যবহার করা হয়। শর্ত সত্য হলে প্রথম ব্লকের কোড চলে, আর মিথ্যা হলে else ব্লকের কোড চলে।',
    realWorldExample:
      'Check if a student passed an exam (>= 40) or whether a cart qualifies for free delivery.',
    conceptIds: ['variable', 'syntax-error'],
    snippetCode: `let score = 75;
if score >= 50 {
    say("Passed!");
} else {
    say("Try again.");
}`,
    starterCode: `let temperature = 31;

if temperature >= 30 {
    say("It is warm outside.");
} else if temperature >= 20 {
    say("The weather is mild.");
} else {
    say("It is cool outside.");
}
`,
    expectedOutput: `It is warm outside.`,
    practiceTask:
      'Change temperature to 18 (or add a score check) and run the code to verify the else branch executes.',
    hint: 'Update line 1 to let temperature = 18; and click Run Code.',
    solutionCode: `let temperature = 18;

if temperature >= 30 {
    say("It is warm outside.");
} else if temperature >= 20 {
    say("The weather is mild.");
} else {
    say("It is cool outside.");
}
`,
    solutionExplanation:
      'Because 18 is neither >= 30 nor >= 20, ZP skips the first two blocks and executes the final else block.',
  },
  {
    id: 'm6-loops',
    moduleNumber: '06',
    moduleTitle: 'Loops',
    category: 'Loops',
    difficulty: 'Easy',
    title: 'Repeating Actions with repeat',
    duration: '6 min',
    summary: 'Run the same block of instructions multiple times without copying code.',
    whatYouWillLearn: 'How repeat N { ... } runs blocks multiple times alongside a counter variable.',
    whyItMatters: 'Loops automate repetitive tasks cleanly without duplicating lines of code.',
    explanation:
      'When you need to repeat an action a fixed number of times, use repeat N { ... }. To track which step you are on, declare a counter variable before the loop and increment it inside each pass.',
    banglaExplanation:
      'একই কাজ বারবার করতে হলে repeat N { ... } ব্যবহার করুন। কোন ধাপে আছেন তা গণনা করতে লুপের আগে একটি counter ভ্যারিয়েবল নিয়ে ভেতরে ১ করে বাড়াতে পারেন।',
    realWorldExample:
      'Print a 5-day countdown, generate numbered list items, or accumulate a running sum.',
    conceptIds: ['variable', 'say'],
    snippetCode: `let step = 1;
repeat 3 {
    say("Step " + step);
    step = step + 1;
}`,
    starterCode: `let count = 1;

repeat 5 {
    say("Count: " + count);
    count = count + 1;
}

say("Loop finished!");
`,
    expectedOutput: `Count: 1
Count: 2
Count: 3
Count: 4
Count: 5
Loop finished!`,
    practiceTask:
      'Modify the loop to repeat 4 times and print the 2x multiplication table (2, 4, 6, 8).',
    hint: 'Compute let doubled = count * 2; inside the repeat 4 block before incrementing count.',
    solutionCode: `let count = 1;

repeat 4 {
    let doubled = count * 2;
    say("2 x " + count + " = " + doubled);
    count = count + 1;
}
`,
    solutionExplanation:
      'repeat 4 runs the block four times while count grows from 1 to 4.',
  },
  {
    id: 'm7-functions',
    moduleNumber: '07',
    moduleTitle: 'Functions',
    category: 'Functions',
    difficulty: 'Intermediate',
    title: 'Reusable Logic with function & return',
    duration: '7 min',
    summary: 'Group logic into named functions that accept parameters and return results.',
    whatYouWillLearn: 'How to define function name(params), pass arguments, and return calculated values.',
    whyItMatters: 'Functions turn messy scripts into modular, reusable building blocks.',
    explanation:
      'A function lets you write a piece of logic once and reuse it anywhere. Define it with function name(param1, param2) { ... }. Use return to send a calculated value back to the caller.',
    banglaExplanation:
      'বারবার ব্যবহৃত লজিক এক জায়গায় সাজিয়ে রাখতে function ব্যবহার হয়। প্যারামিটার দিয়ে ইনপুট নেওয়া যায় এবং return দিয়ে ফলাফল ফেরত পাঠানো যায়।',
    realWorldExample:
      'A calculateDiscount(price, percent) function can be called for every item in a store instead of rewriting the formula.',
    conceptIds: ['function', 'variable'],
    snippetCode: `function add(a, b) {
    return a + b;
}

say(add(12, 8));`,
    starterCode: `function greet(person) {
    say("Hello, " + person + "!");
}

function square(n) {
    return n * n;
}

greet("Zunayed");
let result = square(7);
say("7 squared is " + result);
`,
    expectedOutput: `Hello, Zunayed!
7 squared is 49`,
    practiceTask:
      'Write a function multiply(a, b) that returns a * b, then call say(multiply(6, 9));.',
    hint: 'Follow the pattern of square(n), but accept two parameters: function multiply(a, b) { return a * b; }',
    solutionCode: `function multiply(a, b) {
    return a * b;
}

let answer = multiply(6, 9);
say("6 x 9 = " + answer);
`,
    solutionExplanation:
      'Calling multiply(6, 9) assigns a = 6 and b = 9, then return a * b sends 54 back to answer.',
  },
  {
    id: 'm8-calculator',
    moduleNumber: '08',
    moduleTitle: 'Practice Projects',
    category: 'Practice Projects',
    difficulty: 'Intermediate',
    title: 'Project 1: Simple Calculator',
    duration: '8 min',
    summary: 'Build a multi-operation calculator function with division-by-zero protection.',
    whatYouWillLearn: 'Combining functions, parameters, conditions, and error guards into a calculator.',
    whyItMatters: 'Validating inputs (such as b == 0) prevents runtime crashes in real applications.',
    explanation:
      'Combine functions, parameters, conditions, and return values into a clean calculator engine. Because interactive keyboard input() is planned for a future release, pass test numbers and operator strings directly to calculate(a, b, op).',
    banglaExplanation:
      'ফাংশন ও if/else ব্যবহার করে একটি সম্পূর্ণ ক্যালকুলেটর তৈরি করুন। কিবোর্ড থেকে ইনপুট নেওয়ার input() ফিচারটি ভবিষ্যতে আসবে, তাই এখন ফাংশন কল করেই হিসাব পরীক্ষা করুন।',
    realWorldExample:
      'Calculators validate inputs (like preventing division by zero) before returning an answer.',
    conceptIds: ['function', 'syntax-error'],
    snippetCode: `function calculate(a, b, op) {
    if op == "+" { return a + b; }
    if op == "-" { return a - b; }
    return 0;
}`,
    starterCode: `// Project 1: Simple Calculator in ZP v0.1.0
function calculate(a, b, op) {
    if op == "+" {
        return a + b;
    } else if op == "-" {
        return a - b;
    } else if op == "*" {
        return a * b;
    } else if op == "/" {
        if b == 0 {
            say("Error: Cannot divide by zero.");
            return null;
        }
        return a / b;
    }
    say("Unknown operator: " + op);
    return null;
}

say("15 + 5 = " + calculate(15, 5, "+"));
say("15 - 5 = " + calculate(15, 5, "-"));
say("15 * 5 = " + calculate(15, 5, "*"));
say("15 / 5 = " + calculate(15, 5, "/"));
`,
    expectedOutput: `15 + 5 = 20
15 - 5 = 10
15 * 5 = 75
15 / 5 = 3`,
    practiceTask:
      'Add support for "%" (remainder) using else if op == "%" { return a % b; } and test calculate(17, 5, "%").',
    hint: 'Place the new else if op == "%" branch right after the "/" branch.',
    solutionCode: `function calculate(a, b, op) {
    if op == "+" {
        return a + b;
    } else if op == "-" {
        return a - b;
    } else if op == "*" {
        return a * b;
    } else if op == "/" {
        if b == 0 {
            return null;
        }
        return a / b;
    } else if op == "%" {
        return a % b;
    }
    return null;
}

say("17 % 5 = " + calculate(17, 5, "%"));
`,
    solutionExplanation:
      'Adding an else if branch for "%" extends the calculator without changing any existing operations.',
    comingSoonFeature: 'Interactive keyboard input() prompt for calculator inputs',
  },
  {
    id: 'm8-guessing-game',
    moduleNumber: '08',
    moduleTitle: 'Practice Projects',
    category: 'Practice Projects',
    difficulty: 'Intermediate',
    title: 'Project 2: Number Guessing Game',
    duration: '7 min',
    summary: 'Design high/low feedback logic with conditions and functions.',
    whatYouWillLearn: 'Using numeric comparisons and boolean return values to evaluate guesses.',
    whyItMatters: 'Comparison and directional feedback form the core of search algorithms and games.',
    explanation:
      'A guessing game compares a player’s guess against a secret number and replies "Too high", "Too low", or "Correct!". Live keyboard input() and random() numbers are Coming Soon in a future ZP release, so below we run a simulated sequence of guesses.',
    banglaExplanation:
      'নম্বর গেসিং গেমে খেলোয়াড়ের অনুমান গোপন নম্বরের সাথে মিলিয়ে বড়, ছোট বা সঠিক বার্তা দেখানো হয়। সরাসরি কিবোর্ড input() ও random() ভবিষ্যতে যুক্ত হবে, তাই এখানে অনুমানের ধাপগুলো ফাংশন দিয়ে পরীক্ষা করা হয়েছে।',
    realWorldExample:
      'Binary search and interactive games both rely on comparing a target value against guesses and narrowing the range.',
    conceptIds: ['function', 'variable'],
    snippetCode: `function checkGuess(guess, secret) {
    if guess == secret { say("Correct!"); }
    else if guess < secret { say("Too low"); }
    else { say("Too high"); }
}`,
    starterCode: `// Preview: Guessing game comparison logic
// Note: Interactive input() & random() are Coming Soon in ZP
let secret = 42;

function checkGuess(attempt, guess) {
    if guess == secret {
        say("Attempt " + attempt + " (" + guess + "): Correct! You won.");
        return true;
    } else if guess < secret {
        say("Attempt " + attempt + " (" + guess + "): Too low.");
        return false;
    } else {
        say("Attempt " + attempt + " (" + guess + "): Too high.");
        return false;
    }
}

checkGuess(1, 25);
checkGuess(2, 60);
checkGuess(3, 42);
`,
    expectedOutput: `Attempt 1 (25): Too low.
Attempt 2 (60): Too high.
Attempt 3 (42): Correct! You won.`,
    practiceTask:
      'Change secret to 19 and test three new checkGuess(...) calls until the final guess wins.',
    hint: 'Update let secret = 19; and pass 19 as the guess in your last checkGuess call.',
    solutionCode: `let secret = 19;

function checkGuess(attempt, guess) {
    if guess == secret {
        say("Attempt " + attempt + " (" + guess + "): Correct! You won.");
        return true;
    } else if guess < secret {
        say("Attempt " + attempt + " (" + guess + "): Too low.");
        return false;
    } else {
        say("Attempt " + attempt + " (" + guess + "): Too high.");
        return false;
    }
}

checkGuess(1, 10);
checkGuess(2, 25);
checkGuess(3, 19);
`,
    solutionExplanation:
      'The helper function encapsulates comparison logic so each guess produces instant directional feedback.',
    comingSoonFeature: 'Interactive player input() and random() secret generation',
  },
  {
    id: 'm8-quiz',
    moduleNumber: '08',
    moduleTitle: 'Practice Projects',
    category: 'Practice Projects',
    difficulty: 'Intermediate',
    title: 'Project 3: Basic Quiz Program',
    duration: '7 min',
    summary: 'Evaluate answers, track total score, and compute a final grade.',
    whatYouWillLearn: 'Returning numeric scores (1 or 0) from functions and accumulating totals.',
    whyItMatters: 'Accumulating points across multiple checks is a common pattern in grading and analytics.',
    explanation:
      'A quiz checks each answer against the expected solution and adds 1 to score whenever they match. Interactive user prompts via input() and question arrays are Coming Soon, so this runnable preview scores a set of sample answers cleanly.',
    banglaExplanation:
      'কুইজ প্রোগ্রামে প্রতিটি উত্তরের সাথে সঠিক উত্তর মিলিয়ে স্কোর ১ করে বাড়ানো হয়। ইন্টারঅ্যাকটিভ input() ও লিস্ট ফিচার সামনে যুক্ত হবে।',
    realWorldExample:
      'Online tests and flashcards track score counters across multiple questions and report pass/fail results.',
    conceptIds: ['function', 'variable'],
    snippetCode: `function gradeAnswer(q, given, expected) {
    if given == expected { return 1; }
    return 0;
}`,
    starterCode: `// Preview: Quiz scoring engine
// Note: Interactive input() & question lists are Coming Soon in ZP
function askSample(num, question, given, correct) {
    say("Q" + num + ": " + question);
    if given == correct {
        say("  Answer '" + given + "' -> Correct (+1)");
        return 1;
    } else {
        say("  Answer '" + given + "' -> Incorrect (expected " + correct + ")");
        return 0;
    }
}

let score = 0;
score = score + askSample(1, "Extension for ZP files?", ".zp", ".zp");
score = score + askSample(2, "Keyword to declare a variable?", "let", "let");
score = score + askSample(3, "2 + 3 * 4 = ?", 20, 14);

say("Final Score: " + score + " / 3");
`,
    expectedOutput: `Q1: Extension for ZP files?
  Answer '.zp' -> Correct (+1)
Q2: Keyword to declare a variable?
  Answer 'let' -> Correct (+1)
Q3: 2 + 3 * 4 = ?
  Answer '20' -> Incorrect (expected 14)
Final Score: 2 / 3`,
    practiceTask:
      'Fix the third answer in askSample(3, ...) from 20 to 14 and add a 4th question so the final score reaches 4 / 4.',
    hint: 'Change 20 to 14 on the 3rd askSample call, then add one more score = score + askSample(...) line.',
    solutionCode: `function askSample(num, question, given, correct) {
    say("Q" + num + ": " + question);
    if given == correct {
        say("  Answer '" + given + "' -> Correct (+1)");
        return 1;
    } else {
        say("  Answer '" + given + "' -> Incorrect (expected " + correct + ")");
        return 0;
    }
}

let score = 0;
score = score + askSample(1, "Extension for ZP files?", ".zp", ".zp");
score = score + askSample(2, "Keyword to declare a variable?", "let", "let");
score = score + askSample(3, "2 + 3 * 4 = ?", 14, 14);
score = score + askSample(4, "Built-in print function?", "say", "say");

say("Final Score: " + score + " / 4");
`,
    solutionExplanation:
      'Returning 1 or 0 from askSample lets the caller cleanly accumulate score with simple addition.',
    comingSoonFeature: 'Interactive input() prompts and question arrays',
  },
  {
    id: 'm8-mini-game',
    moduleNumber: '08',
    moduleTitle: 'Practice Projects',
    category: 'Practice Projects',
    difficulty: 'Intermediate',
    title: 'Project 4: Text-Based Mini Game',
    duration: '8 min',
    summary: 'Simulate a branching turn-based adventure using state variables and functions.',
    whatYouWillLearn: 'Updating shared outer state (health, coins) from inside helper functions.',
    whyItMatters: 'Managing shared state cleanly across actions is fundamental to interactive apps and games.',
    explanation:
      'Text adventures track player health, coins, and choices across rooms. Interactive keyboard choices via input() are Coming Soon, so this preview demonstrates how branching story functions update player state across turns.',
    banglaExplanation:
      'টেক্সট-ভিত্তিক মিনি গেমে খেলোয়াড়ের হেলথ ও কয়েন ভ্যারিয়েবলে রাখা হয় এবং ফাংশনের মাধ্যমে প্রতিটি ধাপের সিদ্ধান্ত নেওয়া হয়। লাইভ input() ভবিষ্যতে যুক্ত হবে।',
    realWorldExample:
      'Game engines manage state (health, inventory, score) and pass player decisions through state-update functions.',
    conceptIds: ['function', 'variable'],
    snippetCode: `function exploreRoom(choice, health) {
    if choice == "left" { return health + 10; }
    return health - 15;
}`,
    starterCode: `// Preview: Branching text adventure state logic
// Note: Live keyboard input() is Coming Soon in ZP
let health = 100;
let coins = 0;

function takeTurn(room, choice) {
    say("[" + room + "] Choice: " + choice);
    if choice == "chest" {
        coins = coins + 25;
        say("  Found 25 gold coins!");
    } else if choice == "potion" {
        health = health + 20;
        say("  Drank healing potion (+20 HP).");
    } else {
        health = health - 30;
        say("  Stepped into a trap (-30 HP).");
    }
}

takeTurn("Forest Gate", "chest");
takeTurn("Stone Bridge", "trap");
takeTurn("Campfire", "potion");

say("Summary -> HP: " + health + ", Coins: " + coins);
`,
    expectedOutput: `[Forest Gate] Choice: chest
  Found 25 gold coins!
[Stone Bridge] Choice: trap
  Stepped into a trap (-30 HP).
[Campfire] Choice: potion
  Drank healing potion (+20 HP).
Summary -> HP: 90, Coins: 25`,
    practiceTask:
      'Add a fourth turn at "Treasure Vault" with choice "chest" and verify Coins reaches 50.',
    hint: 'Call takeTurn("Treasure Vault", "chest"); right before the final Summary say() line.',
    solutionCode: `let health = 100;
let coins = 0;

function takeTurn(room, choice) {
    say("[" + room + "] Choice: " + choice);
    if choice == "chest" {
        coins = coins + 25;
        say("  Found 25 gold coins!");
    } else if choice == "potion" {
        health = health + 20;
        say("  Drank healing potion (+20 HP).");
    } else {
        health = health - 30;
        say("  Stepped into a trap (-30 HP).");
    }
}

takeTurn("Forest Gate", "chest");
takeTurn("Stone Bridge", "trap");
takeTurn("Campfire", "potion");
takeTurn("Treasure Vault", "chest");

say("Summary -> HP: " + health + ", Coins: " + coins);
`,
    solutionExplanation:
      'takeTurn updates the outer health and coins variables cleanly because ZP functions support lexical closure scope.',
    comingSoonFeature: 'Live interactive input() choices during gameplay',
  },
];
