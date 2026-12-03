import React, {useCallback, useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
} from 'lucide-react';
import {CodeEditor} from './CodeEditor';

interface FirstProgramTutorialProps {
  fontSize?: 13 | 14 | 15 | 16;
  showLineNumbers?: boolean;
  highlightActiveLine?: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

interface TutorialStepDef {
  number: number;
  title: string;
  instruction: string;
  banglaInstruction: string;
  hint: string;
  highlightTarget: 'none' | 'editor' | 'run' | 'output' | 'done';
  requiresAction?: 'write-hello' | 'run-hello' | 'run-custom';
}

const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    number: 1,
    title: 'Step 1 — Welcome to ZP',
    instruction:
      'In this guided 7-step tutorial, you will learn where to write code, create your first real ZP program, execute it with the C11 interpreter, and customize its output.',
    banglaInstruction:
      'এই ৭ ধাপের গাইডেড টিউটোরিয়ালে আপনি কোড এডিটরের সাথে পরিচিত হবেন, নিজের প্রথম ZP প্রোগ্রাম লিখবেন, তা রান করে আউটপুট দেখবেন এবং কোড পরিবর্তন করে অনুশীলন করবেন।',
    hint: 'Click Next below whenever you are ready to explore the editor.',
    highlightTarget: 'none',
  },
  {
    number: 2,
    title: 'Step 2 — Understand the Editor',
    instruction:
      'Look at the highlighted Code Editor panel on the right. Every ZP program is written here using clear statements that end with a semicolon (;).',
    banglaInstruction:
      'ডান পাশের হাইলাইট করা Code Editor অংশে আপনার প্রোগ্রাম লেখা হয়। প্রতিটি স্টেটমেন্টের শেষে সেমিকোলন (;) দিতে হয়।',
    hint: 'Notice line numbers on the left help you locate statements and fix errors quickly.',
    highlightTarget: 'editor',
  },
  {
    number: 3,
    title: 'Step 3 — Write Your First Program',
    instruction:
      'In the editor, write say("Hello ZP!"); on a new line. Double quotes wrap your text, and the semicolon marks the end of the statement.',
    banglaInstruction:
      'এডিটরে লিখুন: say("Hello ZP!");। লেখা শেষ হলে Next বাটন সক্রিয় হবে।',
    hint: 'Type exactly: say("Hello ZP!"); (or use the helper button if you want to focus the line).',
    highlightTarget: 'editor',
    requiresAction: 'write-hello',
  },
  {
    number: 4,
    title: 'Step 4 — Run the Program',
    instruction:
      'Now click the green Run Code button (or press Ctrl+Enter) to execute your program using the real ZP interpreter.',
    banglaInstruction:
      'এখন সবুজ Run Code বাটনে ক্লিক করুন (অথবা Ctrl+Enter চাপুন)।',
    hint: 'Look at the highlighted green Run Code button in the top-right toolbar of the playground.',
    highlightTarget: 'run',
    requiresAction: 'run-hello',
  },
  {
    number: 5,
    title: 'Step 5 — Understand the Output',
    instruction:
      'Look at the Output panel below the editor: it displays Hello ZP! without the quotes or semicolon. That is because quotes mark a string value and say() prints only the content inside.',
    banglaInstruction:
      'টার্মিনালে Hello ZP! দেখা যাচ্ছে। ডাবল কোটেশন ও সেমিকোলন প্রিন্ট হয় না—say() শুধু ভেতরের টেক্সট দেখায়।',
    hint: 'Click Next to try changing the message yourself.',
    highlightTarget: 'output',
  },
  {
    number: 6,
    title: 'Step 6 — Try It Yourself',
    instruction:
      'Change "Hello ZP!" inside the quotes to your own greeting (for example, "Hello from Zunayed!") and click Run Code again.',
    banglaInstruction:
      '"Hello ZP!" পরিবর্তন করে আপনার নিজের একটি মেসেজ লিখুন এবং আবার Run Code ক্লিক করুন।',
    hint: 'Edit the text inside say("..."); to something different from Hello ZP!, then click Run Code.',
    highlightTarget: 'run',
    requiresAction: 'run-custom',
  },
  {
    number: 7,
    title: 'Step 7 — Lesson Complete',
    instruction:
      'Well done! You wrote, executed, and customized a real ZP program from scratch. You are ready to explore Variables, Math, Conditions, Loops, and Functions.',
    banglaInstruction:
      'অভিনন্দন! আপনি সফলভাবে আপনার প্রথম ZP প্রোগ্রাম লিখে রান করেছেন। এখন পরবর্তী লেসনগুলো শুরু করতে পারেন।',
    hint: 'Click Continue to Learning Cards to choose your next topic.',
    highlightTarget: 'done',
  },
];

const INITIAL_TUTORIAL_CODE = `// Write your first ZP program below
`;

export const FirstProgramTutorial: React.FC<FirstProgramTutorialProps> = ({
  fontSize = 14,
  showLineNumbers = true,
  highlightActiveLine = true,
  onComplete,
  onSkip,
}) => {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [code, setCode] = useState<string>(INITIAL_TUTORIAL_CODE);
  const [cursor, setCursor] = useState<{line: number; column: number}>({line: 2, column: 1});
  const [showHint, setShowHint] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<{
    exitCode: number;
    stdout: string;
    stderr: string;
    durationMs: number;
  } | null>(null);
  const [hasRanHello, setHasRanHello] = useState<boolean>(false);
  const [hasRanCustom, setHasRanCustom] = useState<boolean>(false);
  const [transportError, setTransportError] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'guide' | 'code'>('guide');

  const currentStep = TUTORIAL_STEPS[stepIndex];
  const hasWrittenHello = /say\s*\(\s*"Hello ZP!"\s*\)\s*;/.test(code);

  const canAdvance = (() => {
    if (currentStep.requiresAction === 'write-hello') return hasWrittenHello;
    if (currentStep.requiresAction === 'run-hello') return hasRanHello;
    if (currentStep.requiresAction === 'run-custom') return hasRanCustom;
    return true;
  })();

  useEffect(() => {
    if (stepIndex === TUTORIAL_STEPS.length - 1 && hasRanCustom) {
      onComplete();
    }
  }, [hasRanCustom, onComplete, stepIndex]);

  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setTransportError(null);
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          code,
          mode: 'run',
          filename: 'first_program.zp',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTransportError(data.error || 'Execution failed.');
      } else {
        setRunResult(data);
        const out = typeof data.stdout === 'string' ? data.stdout.trim() : '';
        if (data.exitCode === 0 && out === 'Hello ZP!') {
          setHasRanHello(true);
        }
        if (
          stepIndex >= 5 &&
          data.exitCode === 0 &&
          out.length > 0 &&
          out !== 'Hello ZP!'
        ) {
          setHasRanCustom(true);
        }
      }
    } catch {
      setTransportError('Could not connect to the ZP interpreter.');
    } finally {
      setIsRunning(false);
    }
  }, [code, stepIndex]);

  const handleRestart = () => {
    setStepIndex(0);
    setCode(INITIAL_TUTORIAL_CODE);
    setRunResult(null);
    setHasRanHello(false);
    setHasRanCustom(false);
    setShowHint(false);
    setTransportError(null);
  };

  const progressPercent = Math.round(((stepIndex + 1) / TUTORIAL_STEPS.length) * 100);

  return (
    <div className="flex-1 flex flex-col xl:grid xl:grid-cols-2 min-h-0 overflow-hidden bg-[var(--bg-surface)]">
      {/* Mobile/Tablet Switcher between Tutorial Guide and Live Code */}
      <div className="xl:hidden px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center justify-between gap-2 shrink-0">
        <span className="font-mono text-[11px] font-medium text-[var(--accent-text)] truncate">
          Step {currentStep.number}/{TUTORIAL_STEPS.length}
        </span>
        <div className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobilePane('guide')}
            className={`min-h-[30px] px-3 rounded text-xs font-medium transition-colors cursor-pointer ${
              mobilePane === 'guide'
                ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Guide
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('code')}
            className={`min-h-[30px] px-3 rounded text-xs font-medium transition-colors cursor-pointer ${
              mobilePane === 'code'
                ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Code &amp; Output
          </button>
        </div>
      </div>

      {/* Left Guided Instruction Pane */}
      <div
        className={`${
          mobilePane === 'code' ? 'hidden xl:flex' : 'flex flex-1 xl:flex-none'
        } overflow-y-auto p-4 sm:p-8 flex-col justify-between gap-6`}
      >
        <div className="space-y-6">
          {/* Top Tutorial Progress & Skip/Restart */}
          <div className="space-y-3 pb-5 border-b border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono font-medium text-[var(--accent-text)]">
                Tutorial · Your First ZP Program
              </span>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={onSkip}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Skip Tutorial
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="font-mono tabular-nums">
                Step {currentStep.number} of {TUTORIAL_STEPS.length}
              </span>
              <span className="font-mono tabular-nums text-[var(--accent-text)]">
                {progressPercent}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
              <div
                style={{width: `${progressPercent}%`}}
                className="h-full bg-[var(--accent-green)] transition-all duration-300"
              />
            </div>
          </div>

          {/* Active Step Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep.number}
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -4}}
              transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
              aria-live="polite"
              className="space-y-5"
            >
              <h1 className="text-xl font-semibold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
                {currentStep.title}
              </h1>

              <p className="text-sm leading-6 text-[var(--text-secondary)]">
                {currentStep.instruction}
              </p>

              <div className="p-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] text-[13px] leading-6 text-[var(--text-primary)]">
                <span className="block text-[11px] font-semibold text-[var(--accent-deep-green)] dark:text-[var(--accent-text)] mb-1">
                  বাংলা নির্দেশনা
                </span>
                {currentStep.banglaInstruction}
              </div>

              {/* Required Action Verification Status */}
              {currentStep.requiresAction && (
                <div
                  className={`p-3.5 rounded border text-xs flex items-center justify-between gap-3 transition-colors ${
                    canAdvance
                      ? 'border-[var(--accent-green)]/40 bg-[var(--accent-soft-bg)] text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        canAdvance ? 'text-[var(--accent-text)]' : 'opacity-40'
                      }`}
                    />
                    <span>
                      {canAdvance
                        ? 'Action verified — click Next to continue.'
                        : currentStep.requiresAction === 'write-hello'
                          ? 'Waiting for say("Hello ZP!"); in the editor...'
                          : currentStep.requiresAction === 'run-hello'
                            ? 'Click Run Code to produce Hello ZP!'
                            : 'Modify the message and click Run Code again.'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {currentStep.requiresAction === 'write-hello' && !hasWrittenHello && (
                      <button
                        type="button"
                        onClick={() => {
                          setCode('// Write your first ZP program below\nsay("Hello ZP!");\n');
                          setMobilePane('code');
                        }}
                        className="shrink-0 font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        Insert line
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMobilePane('code')}
                      className="xl:hidden shrink-0 font-medium text-[var(--accent-text)] underline cursor-pointer"
                    >
                      Open Code →
                    </button>
                  </div>
                </div>
              )}

              {currentStep.highlightTarget === 'done' && (
                <motion.div
                  initial={{opacity: 0, scale: 0.97}}
                  animate={{opacity: 1, scale: 1}}
                  transition={{duration: 0.28}}
                  className="p-5 rounded-lg border border-[var(--accent-green)]/40 bg-[var(--bg-soft-green)] space-y-3"
                >
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>First ZP Program Completed!</span>
                  </div>
                  <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    Your progress has been saved. Continue to the interactive lesson cards to
                    explore Variables, Mathematics, Conditions, Loops, and Functions.
                  </p>
                  <button
                    type="button"
                    onClick={onSkip}
                    className="h-8 inline-flex items-center gap-1.5 px-3.5 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Browse Learning Cards</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}

              {/* Hint Toggle */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Hide Hint' : 'Need a Hint?'}</span>
                </button>
                {showHint && (
                  <div className="p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs leading-5 text-[var(--text-secondary)]">
                    {currentStep.hint}
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Step Controls */}
        <footer className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => {
              setShowHint(false);
              setStepIndex((i) => Math.max(0, i - 1));
            }}
            className="min-h-[38px] xl:min-h-0 h-9 xl:h-8 inline-flex items-center gap-1 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          {stepIndex < TUTORIAL_STEPS.length - 1 ? (
            <button
              type="button"
              disabled={!canAdvance}
              onClick={() => {
                setShowHint(false);
                setStepIndex((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1));
              }}
              className="min-h-[38px] xl:min-h-0 h-9 xl:h-8 inline-flex items-center gap-1.5 px-4 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[38px] xl:min-h-0 h-9 xl:h-8 inline-flex items-center gap-1.5 px-4 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Finish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </footer>
      </div>

      {/* Right Interactive Editor + Run + Output */}
      <section
        className={`${
          mobilePane === 'guide' ? 'hidden xl:flex' : 'flex flex-1'
        } flex-col min-h-0 xl:border-l border-[var(--border-subtle)] bg-[var(--bg-app)]`}
      >
        <div className="h-11 px-3 sm:px-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] min-w-0">
            <Code2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
            <span className="truncate">first_program.zp</span>
          </div>

          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={isRunning}
            className={`min-h-[36px] xl:min-h-0 h-9 xl:h-8 inline-flex items-center gap-1.5 px-3.5 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer shrink-0 ${
              currentStep.highlightTarget === 'run'
                ? 'ring-2 ring-[var(--accent-green)] ring-offset-2 ring-offset-[var(--bg-surface)]'
                : ''
            }`}
          >
            {isRunning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>{isRunning ? 'Running...' : 'Run Code'}</span>
          </button>
        </div>

        <div
          className={`flex-1 flex flex-col min-h-[210px] transition-shadow duration-200 ${
            currentStep.highlightTarget === 'editor'
              ? 'ring-2 ring-inset ring-[var(--accent-green)]/70'
              : ''
          }`}
        >
          <CodeEditor
            fontSize={fontSize}
            showLineNumbers={showLineNumbers}
            highlightActiveLine={highlightActiveLine}
            value={code}
            onChange={setCode}
            onRun={() => void handleRun()}
            onSave={() => {}}
            onCursorChange={(line, column) => setCursor({line, column})}
            activeLine={cursor.line}
          />
        </div>

        <div
          className={`h-48 shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-terminal)] flex flex-col transition-shadow duration-200 ${
            currentStep.highlightTarget === 'output'
              ? 'ring-2 ring-inset ring-[var(--accent-green)]/70'
              : ''
          }`}
        >
          <div className="h-8 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between text-xs shrink-0">
            <span className="font-medium text-[var(--text-primary)]">Output Terminal</span>
            {runResult && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  runResult.exitCode === 0
                    ? 'text-[var(--accent-text)]'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                exit {runResult.exitCode} · {runResult.durationMs} ms
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 font-mono text-xs leading-5 space-y-2 select-text">
            {transportError ? (
              <div className="text-rose-600 dark:text-rose-400">{transportError}</div>
            ) : runResult ? (
              <>
                {runResult.stdout && (
                  <pre className="whitespace-pre-wrap text-[var(--text-primary)]">
                    {runResult.stdout}
                  </pre>
                )}
                {runResult.stderr && (
                  <div className="p-2.5 rounded border border-rose-500/30 bg-rose-500/[0.06] flex items-start gap-2 text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <pre className="whitespace-pre-wrap">{runResult.stderr}</pre>
                  </div>
                )}
              </>
            ) : (
              <div className="font-sans text-[var(--text-muted)]">
                Output from the real <code className="font-mono">zp</code> interpreter will
                appear here when you click Run Code.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
