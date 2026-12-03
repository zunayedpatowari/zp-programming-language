export interface VideoShotCue {
  timestamp: string;
  focusArea: string;
  cameraZoom: string;
  onScreenText: string;
  action: string;
}

export interface VideoSubtitle {
  time: string;
  text: string;
}

export interface VideoLesson {
  id: string;
  track: 'intro' | 'tutorial';
  trackTitle: string;
  number: string;
  title: string;
  duration: string;
  summary: string;
  voiceoverEn: string;
  voiceoverBn: string;
  subtitlesBn: VideoSubtitle[];
  shots: VideoShotCue[];
  checklist: string[];
  relatedFilename: string;
  relatedCode: string;
  playgroundLessonId?: string;
}

export const VIDEO_LESSONS: VideoLesson[] = [
  {
    id: 'va-intro-short',
    track: 'intro',
    trackTitle: 'Track 1 · Quick Intro (75s)',
    number: '00',
    title: 'ZP in 75 Seconds — Your Logic. Your Language.',
    duration: '1:15',
    summary:
      'A crisp 75-second overview introducing ZP, the clean workspace, writing a .zp file, and executing it on the native C11 interpreter.',
    voiceoverEn:
      'Meet ZP — a clean, original programming language built from scratch in C11 by Md Zunayed Hossain Patowari. With ZP, you write simple, expressive logic in .zp files using clear keywords like let, say, if, repeat, and function. Open the built-in Editor, type say("Hello World!");, and click Run. Under the hood, the native zp engine tokenizes, parses, and executes your program in milliseconds — with exact line and column diagnostics whenever you make a mistake. Ready to build? Jump into Learn ZP right now.',
    voiceoverBn:
      'পরিচিত হোন ZP-এর সাথে — Md Zunayed Hossain Patowari-এর তৈরি একটি সম্পূর্ণ নতুন প্রোগ্রামিং ভাষা, যা C11 দিয়ে শূন্য থেকে তৈরি করা হয়েছে। ZP-তে আপনি .zp ফাইলে সহজ ও পরিষ্কার কোড লিখতে পারেন—যেমন let, say, if, repeat এবং function। বিল্ট-ইন এডিটরে গিয়ে লিখুন say("Hello World!"); আর Run বাটনে ক্লিক করুন। মুহূর্তেই নেটিভ zp ইন্টারপ্রেটার আপনার কোড চালিয়ে আউটপুট দেখাবে, আর কোনো ভুল হলে লাইন নম্বরসহ পরিষ্কারভাবে ধরিয়ে দেবে। চলুন, আজই শুরু করি আপনার প্রথম ZP প্রোগ্রাম!',
    subtitlesBn: [
      {time: '0:00', text: 'পরিচিত হোন ZP-এর সাথে — Your Logic. Your Language.'},
      {time: '0:14', text: '.zp ফাইলে লিখুন সহজ ও পরিষ্কার প্রোগ্রামিং লজিক।'},
      {time: '0:32', text: 'Run বাটনে ক্লিক করে দেখুন নেটিভ C11 ইন্টারপ্রেটারের ফলাফল।'},
      {time: '0:52', text: 'ভুল হলে লাইন ও কলাম নম্বরসহ তাৎক্ষণিক ডায়াগনস্টিক পান।'},
      {time: '1:05', text: 'Learn ZP ও ডকুমেন্টেশন দিয়ে এখনই শেখা শুরু করুন।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:15',
        focusArea: 'Welcome Screen & Official ZP Logo',
        cameraZoom: '1.0x full frame, smooth push-in to ZP logo',
        onScreenText: 'ZP v0.1.0 — Your Logic. Your Language.',
        action: 'Show Welcome screen in clean Light Mode, highlighting the ZP logo and tagline.',
      },
      {
        timestamp: '0:15 – 0:35',
        focusArea: 'Code Editor (main.zp)',
        cameraZoom: '1.35x zoom on lines 1–5',
        onScreenText: 'say("Hello World!");',
        action: 'Type greeting and variable declaration cleanly at 45 WPM.',
      },
      {
        timestamp: '0:35 – 0:55',
        focusArea: 'Green Run Button & Output Terminal',
        cameraZoom: '1.3x zoom on Run button then bottom Output panel',
        onScreenText: '$ zp main.zp → Exit 0',
        action: 'Click Run, highlight instant stdout output and Tokens tab.',
      },
      {
        timestamp: '0:55 – 1:15',
        focusArea: 'Learn ZP Interactive Center',
        cameraZoom: '1.0x overview of Modules 01–08',
        onScreenText: 'Learn ZP · Modules 01–08',
        action: 'Switch to Learn ZP view and finish on the Module 01 playground.',
      },
    ],
    checklist: [
      'Record at 1920x1080 (60fps) in crisp Light Mode (#F8FBF8)',
      'Hide browser bookmarks bar for distraction-free framing',
      'Enable 14px JetBrains Mono font size in Settings before recording',
      'Export Bangla SRT captions alongside H.264 MP4 audio track',
    ],
    relatedFilename: 'hello_zp.zp',
    relatedCode: `// ZP — Your Logic. Your Language.
say("Hello World!");

let creator = "Zunayed";
say("Welcome, " + creator);
`,
    playgroundLessonId: 'm1-welcome',
  },
  {
    id: 'va-ch1-intro-open',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '01',
    title: 'Intro to ZP & Opening the Environment',
    duration: '0:50',
    summary: 'Learn what ZP is, how .zp files work, and how to open the IDE or CLI.',
    voiceoverEn:
      'Welcome to the ZP Beginner Tutorial. In this first lesson, we look at why ZP exists and how to open the environment. Every program you write lives in a file ending in .zp, and the zp command executes it directly.',
    voiceoverBn:
      'ZP বিগিনার টিউটোরিয়ালে স্বাগতম। প্রথম পর্বে আমরা জানব ZP কী এবং কীভাবে এটি চালু করতে হয়। আমাদের লেখা প্রতিটি প্রোগ্রাম .zp এক্সটেনশনে সেভ হয় এবং zp কমান্ড দিয়ে সরাসরি রান করা যায়।',
    subtitlesBn: [
      {time: '0:00', text: 'ZP বিগিনার টিউটোরিয়ালের প্রথম পর্বে স্বাগতম।'},
      {time: '0:18', text: 'সব কোড .zp ফাইলে সংরক্ষণ করা হয়।'},
      {time: '0:35', text: 'ওয়েব এডিটর অথবা টার্মিনালে zp কমান্ড ব্যবহার করুন।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:25',
        focusArea: 'Header Branding & Welcome Screen',
        cameraZoom: '1.0x centered',
        onScreenText: 'ZP — The Programming Language',
        action: 'Open Welcome Screen, point cursor to ZP logo and Quick Start list.',
      },
      {
        timestamp: '0:25 – 0:50',
        focusArea: 'Welcome Start Actions',
        cameraZoom: '1.25x on Start column',
        onScreenText: 'New File (.zp) · Learn ZP',
        action: 'Highlight New File (.zp), Open Project, and Learn ZP links.',
      },
    ],
    checklist: [
      'Verify Welcome Screen starts cleanly with recent files visible',
      'Mention .zp extension and zp CLI command clearly',
    ],
    relatedFilename: 'intro.zp',
    relatedCode: `// Welcome to ZP
say("ZP is ready.");
`,
    playgroundLessonId: 'm1-welcome',
  },
  {
    id: 'va-ch2-interface',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '02',
    title: 'Interface Tour: Explorer, Editor & Output',
    duration: '0:55',
    summary: 'Tour the top navigation bar, Explorer sidebar, tabbed editor, and bottom output panel.',
    voiceoverEn:
      'Let us take a quick tour of the ZP workspace. Along the top bar you can switch between Editor, Learn ZP, Video Academy, Docs, Tests, Settings, and About. On the left, the Explorer organizes your workspace files and built-in examples. At the bottom, the terminal shows Output, Tokens, AST, and syntax Check results.',
    voiceoverBn:
      'চলুন ZP ওয়ার্কস্পেসের ইন্টারফেসটি ঘুরে দেখি। ওপরের নেভিগেশন বারে Editor, Learn ZP, Video Academy, Docs, Tests, Settings ও About রয়েছে। বাম পাশে Explorer-এ আপনার সব .zp ফাইল ও উদাহরণ পাবেন। আর নিচে রয়েছে আউটপুট ও টার্মিনাল প্যানেল।',
    subtitlesBn: [
      {time: '0:00', text: 'ওপরের মেনুবার থেকে Editor, Learn ZP ও Docs-এ যান।'},
      {time: '0:22', text: 'বাম পাশের Explorer-এ রয়েছে workspace ও examples ফোল্ডার।'},
      {time: '0:40', text: 'নিচের প্যানেলে Output, Tokens ও AST দেখা যায়।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:20',
        focusArea: 'Top Navigation Bar',
        cameraZoom: '1.4x pan across header nav links',
        onScreenText: 'Editor · Learn ZP · Video Academy · Docs',
        action: 'Hover slowly over each top navigation item.',
      },
      {
        timestamp: '0:20 – 0:38',
        focusArea: 'Left Explorer Sidebar',
        cameraZoom: '1.35x on workspace/ and examples/',
        onScreenText: 'workspace/ & examples/',
        action: 'Expand examples folder and highlight hello.zp.',
      },
      {
        timestamp: '0:38 – 0:55',
        focusArea: 'Bottom Output Panel',
        cameraZoom: '1.35x on Output / Tokens / AST / Check tabs',
        onScreenText: 'Output · Tokens · AST · Check',
        action: 'Click Output and Check tabs to show panel layout.',
      },
    ],
    checklist: [
      'Keep Explorer open while touring tabs',
      'Briefly show Light and Dark mode toggle on the top right',
    ],
    relatedFilename: 'tour.zp',
    relatedCode: `// Explore Output, Tokens, and AST tabs below
let greeting = "Hello Explorer!";
say(greeting);
`,
    playgroundLessonId: 'm1-how-it-works',
  },
  {
    id: 'va-ch3-create-file',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '03',
    title: 'Creating Your First .zp File',
    duration: '0:45',
    summary: 'Create, name, and save a brand-new .zp file inside the workspace.',
    voiceoverEn:
      'To create a new program, click the New File icon in the Explorer header, type a name like first_app.zp, and press Enter. Notice how ZP automatically appends .zp if you leave it off, and your file is saved right inside your workspace.',
    voiceoverBn:
      'নতুন প্রোগ্রাম তৈরি করতে Explorer-এর ওপরের New File আইকনে ক্লিক করুন, ফাইলের নাম দিন যেমন first_app.zp, তারপর Enter চাপুন। এক্সটেনশন না লিখলেও ZP স্বয়ংক্রিয়ভাবে .zp যোগ করে দেবে।',
    subtitlesBn: [
      {time: '0:00', text: 'Explorer থেকে New File আইকনে ক্লিক করুন।'},
      {time: '0:18', text: 'first_app.zp নাম লিখে Enter চাপুন।'},
      {time: '0:32', text: 'Ctrl+S চেপে যেকোনো সময় ফাইল সেভ করুন।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:25',
        focusArea: 'Explorer New File Form',
        cameraZoom: '1.5x on Explorer header input',
        onScreenText: 'first_app.zp',
        action: 'Click FilePlus2 icon, type first_app.zp, and submit.',
      },
      {
        timestamp: '0:25 – 0:45',
        focusArea: 'Editor Tab & Save Button',
        cameraZoom: '1.3x on open tab and Save button',
        onScreenText: 'Saved in workspace/',
        action: 'Show new tab open and click Save.',
      },
    ],
    checklist: [
      'Demonstrate automatic .zp extension normalization',
      'Point out the Save button indicator',
    ],
    relatedFilename: 'first_app.zp',
    relatedCode: `// My first .zp file
say("Created first_app.zp!");
`,
  },
  {
    id: 'va-ch4-hello-world',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '04',
    title: 'Writing Hello World with say()',
    duration: '0:50',
    summary: 'Write your first say("Hello World!"); statement and understand strings and semicolons.',
    voiceoverEn:
      'In ZP, say() prints messages to the screen. Wrap your words inside double quotes, close the parenthesis, and end the line with a semicolon. You can add as many say() lines as you want—each one prints on a fresh line.',
    voiceoverBn:
      'ZP-তে স্ক্রিনে কিছু দেখানোর জন্য say() ব্যবহার করা হয়। ডাবল কোটেশনের ভেতরে টেক্সট লিখে শেষে সেমিকোলন দিন। প্রতিটি say() আলাদা লাইনে আউটপুট দেখাবে।',
    subtitlesBn: [
      {time: '0:00', text: 'say() ফাংশন দিয়ে স্ক্রিনে টেক্সট দেখানো হয়।'},
      {time: '0:20', text: 'ডাবল কোটেশন এবং লাইনের শেষে সেমিকোলন দিন।'},
      {time: '0:38', text: 'একাধিক say() লিখলে পরপর লাইনে প্রিন্ট হয়।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:30',
        focusArea: 'Code Editor Lines 1–4',
        cameraZoom: '1.45x on typing area',
        onScreenText: 'say("Hello World!");',
        action: 'Type two say() statements slowly, highlighting green syntax colors.',
      },
      {
        timestamp: '0:30 – 0:50',
        focusArea: 'Output Panel',
        cameraZoom: '1.3x on Output stdout',
        onScreenText: 'Hello World!',
        action: 'Run the code and point to both printed lines.',
      },
    ],
    checklist: [
      'Zoom in clearly so quotes and semicolons are readable on mobile screens',
    ],
    relatedFilename: 'hello_world.zp',
    relatedCode: `say("Hello World!");
say("Welcome to ZP programming.");
`,
    playgroundLessonId: 'm2-hello-world',
  },
  {
    id: 'va-ch5-run-output',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '05',
    title: 'Running Code, Variables & Reading Output',
    duration: '0:55',
    summary: 'Execute programs with Run or Ctrl+Enter, inspect timing, and print variables.',
    voiceoverEn:
      'Let us store a name and score inside let variables and print them together. Press Ctrl+Enter or click the green Run button. In the output header, you will see exit 0 and the exact execution time in milliseconds.',
    voiceoverBn:
      'এখন let দিয়ে ভ্যারিয়েবল তৈরি করে তা আউটপুটে দেখাই। Ctrl+Enter চাপুন অথবা সবুজ Run বাটনে ক্লিক করুন। আউটপুট প্যানেলে exit 0 এবং কোড চলতে কত মিলিসেকেন্ড লেগেছে তা দেখতে পাবেন।',
    subtitlesBn: [
      {time: '0:00', text: 'let দিয়ে ভ্যারিয়েবলে নাম ও নম্বর জমা রাখুন।'},
      {time: '0:24', text: 'Run বাটন বা Ctrl+Enter দিয়ে কোড চালান।'},
      {time: '0:42', text: 'exit 0 মানে কোড কোনো ত্রুটি ছাড়াই সম্পন্ন হয়েছে।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:25',
        focusArea: 'Editor with let variables',
        cameraZoom: '1.35x on code',
        onScreenText: 'let player = "Tariq";',
        action: 'Add variables and string concatenation with +.',
      },
      {
        timestamp: '0:25 – 0:55',
        focusArea: 'Green Run Button & Exit 0 Badge',
        cameraZoom: '1.35x on terminal bar',
        onScreenText: 'exit 0 · 4 ms',
        action: 'Run code and highlight stdout plus exit 0 timing.',
      },
    ],
    checklist: [
      'Show both clicking Run and mentioning Ctrl+Enter shortcut',
    ],
    relatedFilename: 'variables_demo.zp',
    relatedCode: `let player = "Tariq";
let points = 150;

say("Player: " + player);
say("Points: " + points);
`,
    playgroundLessonId: 'm3-variables',
  },
  {
    id: 'va-ch6-fix-errors',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '06',
    title: 'Understanding & Fixing Syntax Errors',
    duration: '1:00',
    summary: 'Read ZP SyntaxError messages, jump straight to the error line, and fix bugs fast.',
    voiceoverEn:
      'Every programmer makes typos! Suppose we forget a semicolon at the end of a line. When we click Run, ZP highlights the error in the output panel with the exact line and column number. Click the line link to jump straight to that spot, add the missing semicolon, and run again.',
    voiceoverBn:
      'কোড লিখতে গেলে ভুল হওয়া খুবই স্বাভাবিক! ধরুন আমরা একটি লাইনের শেষে সেমিকোলন দিতে ভুলে গেছি। Run করলে ZP লাইন ও কলাম নম্বরসহ SyntaxError দেখাবে। সেখানে ক্লিক করলেই কার্সর সরাসরি ভুল লাইনে চলে যাবে—সেমিকোলন বসিয়ে আবার Run করুন!',
    subtitlesBn: [
      {time: '0:00', text: 'লাইন শেষে সেমিকোলন না দিলে SyntaxError দেখাবে।'},
      {time: '0:25', text: 'ডায়াগনস্টিক লিংকে ক্লিক করে সরাসরি ভুল লাইনে যান।'},
      {time: '0:45', text: 'ভুল ঠিক করে আবার Run চাপলেই কোড সঠিকভাবে চলবে।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:22',
        focusArea: 'Editor missing semicolon on line 2',
        cameraZoom: '1.4x on error line',
        onScreenText: 'Missing ; on line 2',
        action: 'Remove semicolon deliberately and click Run.',
      },
      {
        timestamp: '0:22 – 0:42',
        focusArea: 'Diagnostic Card in Output Panel',
        cameraZoom: '1.4x on SyntaxError box',
        onScreenText: 'SyntaxError · line 3',
        action: 'Click the line link so editor jumps and highlights the line.',
      },
      {
        timestamp: '0:42 – 1:00',
        focusArea: 'Fix & Clean Re-run',
        cameraZoom: '1.3x',
        onScreenText: 'Exit 0!',
        action: 'Restore semicolon and run cleanly.',
      },
    ],
    checklist: [
      'Demonstrate clicking the filename:line:col jump link in Output',
    ],
    relatedFilename: 'fix_error.zp',
    relatedCode: `// Try removing the semicolon on line 2 to see SyntaxError, then restore it
let message = "Error fixed!";
say(message);
`,
  },
  {
    id: 'va-ch7-playground',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '07',
    title: 'Practicing in the Learn ZP Playground',
    duration: '0:55',
    summary: 'Use Modules 01–08, hints, solutions, and live execution to build real skills.',
    voiceoverEn:
      'Inside Learn ZP, every lesson pairs a plain explanation with a live interactive playground. Read the goal, edit the starter code on the right, and press Run Code to test against the real ZP interpreter. Stuck? Reveal the Hint or Solution, then mark the lesson complete to track your progress.',
    voiceoverBn:
      'Learn ZP সেকশনে প্রতিটি পাঠের সাথেই রয়েছে লাইভ প্লেগ্রাউন্ড। বাম পাশে সহজ বাংলা ও ইংরেজি ব্যাখ্যা পড়ে ডান পাশের এডিটরে কোড পরিবর্তন করুন এবং Run Code চাপুন। প্রয়োজনে Hint ও Solution দেখে নিতে পারেন।',
    subtitlesBn: [
      {time: '0:00', text: 'Learn ZP-তে মডিউল ০১ থেকে ০৮ পর্যন্ত ধাপে ধাপে শিখুন।'},
      {time: '0:22', text: 'প্লেগ্রাউন্ডে কোড এডিট করে সরাসরি ফলাফল দেখুন।'},
      {time: '0:40', text: 'প্র্যাকটিস শেষে লেসন সম্পন্ন হিসেবে চিহ্নিত করুন।'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:25',
        focusArea: 'Learn ZP Left Sidebar & Lesson Text',
        cameraZoom: '1.2x on Modules 01–08',
        onScreenText: 'Modules 01–08 + Practice Tasks',
        action: 'Click Module 05 Conditions and scroll to Practice Task.',
      },
      {
        timestamp: '0:25 – 0:55',
        focusArea: 'Interactive Playground & Run Code',
        cameraZoom: '1.25x on right playground panel',
        onScreenText: 'Real C11 Output + Progress Saved',
        action: 'Edit value, click Run Code, and check Mark Lesson Complete.',
      },
    ],
    checklist: [
      'Show Hint toggle and green completion checkmark appearing in sidebar',
    ],
    relatedFilename: 'conditions_practice.zp',
    relatedCode: `let age = 20;

if age >= 18 {
    say("Eligible to vote.");
} else {
    say("Not eligible yet.");
}
`,
    playgroundLessonId: 'm5-conditions',
  },
  {
    id: 'va-ch8-docs-tests',
    track: 'tutorial',
    trackTitle: 'Track 2 · Beginner Course (~7 min)',
    number: '08',
    title: 'Using Documentation & Built-in Tests',
    duration: '0:45',
    summary: 'Search the official ZP Language Specification and run all 21 automated tests.',
    voiceoverEn:
      'Whenever you want to look up syntax rules or explore how the C11 interpreter works under the hood, open the Docs tab and use instant search. You can also visit Tests and click Run All Tests to verify all 21 automated language checks pass cleanly.',
    voiceoverBn:
      'যেকোনো সময় সিনট্যাক্স নিয়ম দেখতে Docs ট্যাবে গিয়ে সার্চ করতে পারেন। এছাড়া Tests ট্যাবে গিয়ে Run All Tests ক্লিক করলে ২১টি অটোমেটেড টেস্ট পাস হয়েছে কি না তা সাথে সাথে দেখতে পাবেন।',
    subtitlesBn: [
      {time: '0:00', text: 'Docs ট্যাবে সার্চ করে ভাষার নিয়মাবলি দ্রুত খুঁজে পান।'},
      {time: '0:22', text: 'Tests ট্যাবে Run All Tests চেপে ২১টি টেস্ট পরীক্ষা করুন।'},
      {time: '0:36', text: 'এখনই তৈরি করুন আপনার নিজের ZP প্রজেক্ট!'},
    ],
    shots: [
      {
        timestamp: '0:00 – 0:22',
        focusArea: 'Docs Search & Specification',
        cameraZoom: '1.2x on Docs search rail',
        onScreenText: 'Instant Docs Search',
        action: 'Type "repeat" into Docs search and jump to Loops section.',
      },
      {
        timestamp: '0:22 – 0:45',
        focusArea: 'Tests View Pass List',
        cameraZoom: '1.2x on 21/21 PASS rows',
        onScreenText: '21 / 21 Tests Passing',
        action: 'Switch to Tests, click Run All Tests, show green PASS indicators.',
      },
    ],
    checklist: [
      'End video with final call-to-action back on ZP branding',
    ],
    relatedFilename: 'functions_practice.zp',
    relatedCode: `function welcome(user) {
    return "Happy coding in ZP, " + user + "!";
}

say(welcome("Friend"));
`,
    playgroundLessonId: 'm7-functions',
  },
];
