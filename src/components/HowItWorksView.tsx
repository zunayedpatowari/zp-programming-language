import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {ZP_CONCEPTS, ZpConcept} from '../data/concepts';
import {ZpTraceEvent} from '../types/trace';
import {renderHighlightedZp} from '../utils/zpHighlight';
import {ConceptTermPopover} from './ConceptPopup';
import {TraceSpeed} from './ExecutionTraceWorkbench';

interface HowItWorksViewProps {
  onOpenConceptModal: (concept: ZpConcept) => void;
  onStartLearning: () => void;
  onOpenPlayground: () => void;
}

interface PipelineStep {
  step: number;
  shortTitle: string;
  title: string;
  summary: string;
  banglaSummary: string;
  visualKind: 'code' | 'file' | 'tokens' | 'ast' | 'interpreter' | 'output';
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    step: 1,
    shortTitle: 'Write Code',
    title: 'Step 1: Write ZP Code',
    summary:
      'You start by writing human-readable instructions using ZP keywords and built-in commands like say().',
    banglaSummary:
      'প্রথমে আপনি ZP-এর সহজ সিনট্যাক্স ব্যবহার করে কোড লিখবেন—যেমন say("Hello World!");।',
    visualKind: 'code',
  },
  {
    step: 2,
    shortTitle: 'Source File',
    title: 'Step 2: Read Source Code (.zp)',
    summary:
      'The program is saved in a .zp text file. When you run zp hello.zp, the interpreter loads these characters into memory.',
    banglaSummary:
      'কোডটি .zp ফাইলে সংরক্ষিত থাকে। zp hello.zp চালালে ইন্টারপ্রেটার ফাইলটি পড়ে নেয়।',
    visualKind: 'file',
  },
  {
    step: 3,
    shortTitle: 'Lexer',
    title: 'Step 3: Lexer (Tokenizing)',
    summary:
      'The lexer scans the raw text character by character and groups meaningful pieces into tokens such as identifiers, parentheses, strings, and semicolons.',
    banglaSummary:
      'লেক্সার প্রতিটি অক্ষর পড়ে কোডকে ছোট ছোট অর্থবহ অংশে (Token) ভাগ করে।',
    visualKind: 'tokens',
  },
  {
    step: 4,
    shortTitle: 'Parser',
    title: 'Step 4: Parser (Structure & Validation)',
    summary:
      'The recursive-descent parser checks grammar rules (like matching quotes and ending semicolons) and organizes tokens into an Abstract Syntax Tree (AST).',
    banglaSummary:
      'পার্সার ব্যাকরণ যাচাই করে (যেমন সেমিকোলন বা কোটেশন ঠিক আছে কি না) এবং টোকেনগুলো দিয়ে একটি AST কাঠামো তৈরি করে।',
    visualKind: 'ast',
  },
  {
    step: 5,
    shortTitle: 'Interpreter',
    title: 'Step 5: Interpreter (Execution)',
    summary:
      'ZP’s tree-walking interpreter visits each AST node in order, evaluates expressions, and runs the built-in say() action.',
    banglaSummary:
      'ইন্টারপ্রেটার AST-এর প্রতিটি নির্দেশ ধাপে ধাপে পড়ে এবং কার্যকর করে।',
    visualKind: 'interpreter',
  },
  {
    step: 6,
    shortTitle: 'Output',
    title: 'Step 6: Program Output',
    summary:
      'The result is printed cleanly to your terminal with exit code 0, confirming the program finished without errors.',
    banglaSummary:
      'সবশেষে ফলাফল আউটপুট টার্মিনালে প্রদর্শিত হয় এবং প্রোগ্রামটি সফলভাবে শেষ হয়।',
    visualKind: 'output',
  },
];

const VISUALIZER_CODE = ['let a = 10;', 'let b = 20;', 'say(a + b);'];

const TRACE_SPEED_MS: Record<TraceSpeed, number> = {
  slow: 1350,
  normal: 750,
  fast: 320,
};

function formatTraceStepInfo(ev: ZpTraceEvent, stepNumber: number): {
  title: string;
  description: string;
  evalDetail?: string;
} {
  switch (ev.type) {
    case 'variable_declaration':
      return {
        title: `${stepNumber}. Declare ${ev.name} = ${ev.value}`,
        description: `Line ${ev.line} stores ${ev.name} (${ev.valueType}) in memory with value ${ev.value}.`,
      };
    case 'variable_update':
      return {
        title: `${stepNumber}. Update ${ev.name} → ${ev.value}`,
        description: `Line ${ev.line} updates ${ev.name} in memory to ${ev.value}.`,
      };
    case 'expression_eval':
      return {
        title: `${stepNumber}. Evaluate ${ev.left} ${ev.op} ${ev.right} = ${ev.value}`,
        description: `Line ${ev.line} evaluates ${ev.left} ${ev.op} ${ev.right} using the C11 runtime engine → ${ev.value}.`,
        evalDetail: `${ev.left} ${ev.op} ${ev.right} = ${ev.value}`,
      };
    case 'output':
      return {
        title: `${stepNumber}. Terminal output: ${ev.value}`,
        description: `say() prints the evaluated result (${ev.value}) cleanly to stdout.`,
        evalDetail: `say(${ev.value})`,
      };
    default:
      return {
        title: `${stepNumber}. Line ${ev.line}`,
        description: `Executed statement on line ${ev.line}.`,
      };
  }
}

export const HowItWorksView: React.FC<HowItWorksViewProps> = ({
  onOpenConceptModal,
  onStartLearning,
  onOpenPlayground,
}) => {
  /* 6-Step Pipeline State */
  const [pipelineIdx, setPipelineIdx] = useState<number>(0);
  const [pipelineAutoPlaying, setPipelineAutoPlaying] = useState<boolean>(false);

  /* Live Code Execution Animation State (backed by real C11 --trace) */
  const [traceEvents, setTraceEvents] = useState<ZpTraceEvent[]>([]);
  const [traceLoading, setTraceLoading] = useState<boolean>(true);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [visIdx, setVisIdx] = useState<number>(0);
  const [visAutoPlaying, setVisAutoPlaying] = useState<boolean>(false);
  const [visSpeed, setVisSpeed] = useState<TraceSpeed>('normal');
  const [realRunState, setRealRunState] = useState<{
    loading: boolean;
    stdout?: string;
    stderr?: string;
    durationMs?: number;
    exitCode?: number;
  }>({loading: false});

  const loadLiveTrace = async (autoPlayAfter = false) => {
    setTraceLoading(true);
    setTraceError(null);
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          code: VISUALIZER_CODE.join('\n') + '\n',
          mode: 'trace',
          filename: 'live_trace_demo.zp',
        }),
      });
      const data = await res.json();
      if (!res.ok || data.exitCode !== 0 || !Array.isArray(data.traceEvents)) {
        setTraceEvents([]);
        setTraceError(data.stderr || data.error || 'Visualization unavailable.');
      } else {
        setTraceEvents(data.traceEvents as ZpTraceEvent[]);
        setVisIdx(0);
        if (autoPlayAfter) setVisAutoPlaying(true);
      }
    } catch {
      setTraceEvents([]);
      setTraceError('Visualization unavailable: unable to reach ZP backend.');
    } finally {
      setTraceLoading(false);
    }
  };

  useEffect(() => {
    void loadLiveTrace(false);
  }, []);

  useEffect(() => {
    if (!pipelineAutoPlaying) return;
    if (pipelineIdx >= PIPELINE_STEPS.length - 1) {
      setPipelineAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPipelineIdx((i) => Math.min(PIPELINE_STEPS.length - 1, i + 1));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [pipelineAutoPlaying, pipelineIdx]);

  useEffect(() => {
    if (!visAutoPlaying || traceEvents.length === 0) return;
    if (visIdx >= traceEvents.length - 1) {
      setVisAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisIdx((i) => Math.min(traceEvents.length - 1, i + 1));
    }, TRACE_SPEED_MS[visSpeed]);
    return () => window.clearTimeout(timer);
  }, [traceEvents.length, visAutoPlaying, visIdx, visSpeed]);

  const currentPipeline = PIPELINE_STEPS[pipelineIdx];
  const currentEvent = traceEvents[visIdx] ?? null;
  const currentInfo = currentEvent ? formatTraceStepInfo(currentEvent, visIdx + 1) : null;
  const currentEvalEvent =
    traceEvents
      .slice(0, visIdx + 1)
      .reverse()
      .find((e): e is Extract<ZpTraceEvent, {type: 'expression_eval'}> => e.type === 'expression_eval') ?? null;
  const currentOutputs = traceEvents
    .slice(0, visIdx + 1)
    .filter((e): e is Extract<ZpTraceEvent, {type: 'output'}> => e.type === 'output')
    .map((e) => e.value);

  const handleReplayPipeline = () => {
    setPipelineIdx(0);
    setPipelineAutoPlaying(true);
  };

  const handlePlayVisualizer = () => {
    if (traceEvents.length === 0) {
      void loadLiveTrace(true);
      return;
    }
    if (visIdx >= traceEvents.length - 1) {
      setVisIdx(0);
    }
    setVisAutoPlaying((v) => !v);
  };

  const verifyWithRealInterpreter = async () => {
    setRealRunState({loading: true});
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          code: VISUALIZER_CODE.join('\n') + '\n',
          mode: 'run',
          filename: 'visualizer_demo.zp',
        }),
      });
      const data = await res.json();
      setRealRunState({
        loading: false,
        stdout: data.stdout,
        stderr: data.stderr,
        durationMs: data.durationMs,
        exitCode: data.exitCode,
      });
    } catch {
      setRealRunState({
        loading: false,
        stderr: 'Could not reach the ZP interpreter endpoint.',
      });
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[var(--bg-surface)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-12 space-y-9 sm:space-y-12">
        {/* Page Header + Concept Glossary Strip */}
        <header className="space-y-4 pb-6 sm:pb-8 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-text)]">
            <span className="inline-block w-4 h-[2px] bg-[var(--accent-green)]" aria-hidden="true" />
            <span>Language Architecture &amp; Execution</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
            How ZP Works
          </h1>
          <p className="text-sm leading-6 text-[var(--text-secondary)] max-w-2xl">
            See every stage of how a <code className="font-mono text-[var(--accent-text)]">.zp</code>{' '}
            program moves from plain text to real output on the C11 interpreter, and step
            through how variables and expressions are evaluated.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2">
            <ConceptTermPopover conceptId="interpreter" onOpenModal={onOpenConceptModal} />
            <ConceptTermPopover conceptId="syntax-error" onOpenModal={onOpenConceptModal} />
            <ConceptTermPopover conceptId="variable" onOpenModal={onOpenConceptModal} />
            <ConceptTermPopover conceptId="function" onOpenModal={onOpenConceptModal} />
          </div>
        </header>

        {/* PART 1: Interactive 6-Step "How ZP Works" Pipeline */}
        <section aria-labelledby="pipeline-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="pipeline-heading"
                className="text-lg font-semibold text-[#071D35] dark:text-[var(--text-primary)]"
              >
                From Source Code to Output
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Step {currentPipeline.step} of {PIPELINE_STEPS.length} — Click any stage or use
                Back, Next, and Replay.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pipelineIdx === 0}
                onClick={() => {
                  setPipelineAutoPlaying(false);
                  setPipelineIdx((i) => Math.max(0, i - 1));
                }}
                className="h-9 sm:h-8 inline-flex items-center gap-1 px-3 sm:px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={pipelineIdx === PIPELINE_STEPS.length - 1}
                onClick={() => {
                  setPipelineAutoPlaying(false);
                  setPipelineIdx((i) => Math.min(PIPELINE_STEPS.length - 1, i + 1));
                }}
                className="h-9 sm:h-8 inline-flex items-center gap-1 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-medium disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleReplayPipeline}
                className="h-9 sm:h-8 inline-flex items-center gap-1.5 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] hover:border-[var(--accent-green)]/50 text-xs font-medium text-[var(--accent-deep-green)] dark:text-[var(--accent-text)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            </div>
          </div>

          {/* 6-Step Selector Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {PIPELINE_STEPS.map((s, idx) => {
              const active = idx === pipelineIdx;
              const passed = idx < pipelineIdx;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => {
                    setPipelineAutoPlaying(false);
                    setPipelineIdx(idx);
                  }}
                  className={`px-3 py-2.5 rounded border text-left transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'border-[var(--accent-green)] bg-[var(--bg-soft-green)] text-[var(--text-primary)]'
                      : passed
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className="text-[11px] font-mono tabular-nums text-[var(--accent-text)] font-medium">
                    0{s.step}
                  </div>
                  <div className="text-xs font-medium mt-0.5 truncate">{s.shortTitle}</div>
                </button>
              );
            })}
          </div>

          {/* Animated Stage Detail Card */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPipeline.step}
                initial={{opacity: 0, y: 6}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -4}}
                transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
                className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-center"
              >
                <div className="lg:col-span-6 space-y-3 min-w-0">
                  <h3 className="text-base font-semibold text-[#071D35] dark:text-[var(--text-primary)]">
                    {currentPipeline.title}
                  </h3>
                  <p className="text-sm leading-6 text-[var(--text-secondary)]">
                    {currentPipeline.summary}
                  </p>
                  <div className="p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs leading-5 text-[var(--text-primary)]">
                    <span className="font-semibold text-[var(--accent-text)] mr-1.5">
                      বাংলা:
                    </span>
                    {currentPipeline.banglaSummary}
                  </div>
                </div>

                <div className="lg:col-span-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4 font-mono text-xs leading-6 min-w-0 overflow-hidden">
                  {currentPipeline.visualKind === 'code' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-[var(--text-muted)]">Program source</div>
                      <pre className="p-3 rounded bg-[var(--bg-code-block)] overflow-x-auto">
                        <code>{renderHighlightedZp('say("Hello World!");')}</code>
                      </pre>
                    </div>
                  )}

                  {currentPipeline.visualKind === 'file' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        File on disk: hello.zp
                      </div>
                      <div className="p-3 rounded bg-[var(--bg-code-block)] space-y-1 overflow-x-auto">
                        <div className="text-[var(--accent-text)]">$ zp hello.zp</div>
                        <div className="text-[var(--text-secondary)]">
                          Reading 21 bytes from hello.zp...
                        </div>
                        <div className="text-[var(--text-primary)]">
                          &quot;say(\&quot;Hello World!\&quot;);&quot;
                        </div>
                      </div>
                    </div>
                  )}

                  {currentPipeline.visualKind === 'tokens' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Lexer Token Stream
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'IDENT("say")',
                          'LPAREN "("',
                          'STRING("Hello World!")',
                          'RPAREN ")"',
                          'SEMICOLON ";"',
                        ].map((tok) => (
                          <span
                            key={tok}
                            className="px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] text-[11px] text-[var(--text-primary)]"
                          >
                            {tok}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentPipeline.visualKind === 'ast' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Abstract Syntax Tree (Validated)
                      </div>
                      <pre className="p-3 rounded bg-[var(--bg-code-block)] text-[var(--text-primary)] overflow-x-auto leading-5">
{`Program
 └─ ExprStmt
     └─ CallExpr (callee: "say")
         └─ StringLiteral ("Hello World!")`}
                      </pre>
                    </div>
                  )}

                  {currentPipeline.visualKind === 'interpreter' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Tree-Walking Evaluation (C11)
                      </div>
                      <div className="p-3 rounded bg-[var(--bg-code-block)] space-y-1">
                        <div className="text-[var(--text-secondary)]">
                          1. Visit CallExpr(&quot;say&quot;)
                        </div>
                        <div className="text-[var(--text-secondary)]">
                          2. Evaluate arg[0] → String(&quot;Hello World!&quot;)
                        </div>
                        <div className="text-[var(--accent-text)]">
                          3. Write formatted value + newline to stdout
                        </div>
                      </div>
                    </div>
                  )}

                  {currentPipeline.visualKind === 'output' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Terminal Output · exit 0
                      </div>
                      <div className="p-3 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                        <div className="text-[11px] text-[var(--text-muted)]">
                          <span className="text-[var(--accent-text)]">$</span> zp hello.zp
                        </div>
                        <div className="text-sm font-semibold text-[var(--text-primary)]">
                          Hello World!
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* PART 2: Animated Code Execution Visualizer */}
        <section
          aria-labelledby="visualizer-heading"
          className="pt-8 border-t border-[var(--border-subtle)] space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]">
                Live C11 Execution Trace · zp --trace
              </div>
              <h2
                id="visualizer-heading"
                className="text-lg font-semibold text-[#071D35] dark:text-[var(--text-primary)]"
              >
                Live Code Execution Animation
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Backed directly by structured events emitted from the native ZP C11 interpreter.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5 text-[11px]">
                {(['slow', 'normal', 'fast'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setVisSpeed(sp)}
                    className={`min-h-[32px] sm:min-h-0 px-2.5 sm:px-2 py-1 rounded-sm capitalize transition-colors cursor-pointer ${
                      visSpeed === sp
                        ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={visIdx === 0 || traceEvents.length === 0}
                onClick={() => {
                  setVisAutoPlaying(false);
                  setVisIdx((i) => Math.max(0, i - 1));
                }}
                className="h-9 sm:h-8 inline-flex items-center gap-1 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                disabled={visIdx >= traceEvents.length - 1 || traceEvents.length === 0}
                onClick={() => {
                  setVisAutoPlaying(false);
                  setVisIdx((i) => Math.min(traceEvents.length - 1, i + 1));
                }}
                className="h-9 sm:h-8 inline-flex items-center gap-1 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <span>Next Step</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handlePlayVisualizer}
                disabled={traceLoading}
                className="h-9 sm:h-8 inline-flex items-center gap-1.5 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {visAutoPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{visAutoPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setVisAutoPlaying(false);
                  void loadLiveTrace(false);
                }}
                className="h-9 sm:h-8 inline-flex items-center gap-1 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          {traceError ? (
            <div className="p-4 rounded border border-rose-500/30 bg-rose-500/[0.04] text-xs text-rose-600 dark:text-rose-400">
              {traceError}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Code Lines with Active Line Highlight */}
              <div className="lg:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] overflow-hidden flex flex-col">
                <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--text-primary)]">math_demo.zp</span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--accent-text)]">
                    {currentEvent ? `Line ${currentEvent.line} · Step ${visIdx + 1}/${traceEvents.length}` : 'Loading trace...'}
                  </span>
                </div>

                <div className="p-4 font-mono text-[13px] leading-7 space-y-1 bg-[var(--bg-code-block)] flex-1">
                  {VISUALIZER_CODE.map((line, i) => {
                    const lineNum = i + 1;
                    const isActive = currentEvent?.line === lineNum;
                    return (
                      <div
                        key={lineNum}
                        className={`px-3 py-0.5 rounded flex items-center gap-3 transition-colors duration-200 ${
                          isActive
                            ? 'bg-[var(--accent-soft-bg)] border-l-2 border-[var(--accent-green)]'
                            : 'border-l-2 border-transparent opacity-80'
                        }`}
                      >
                        <span className="text-[11px] tabular-nums text-[var(--text-muted)] w-4 select-none">
                          {lineNum}
                        </span>
                        <span>{renderHighlightedZp(line)}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1">
                  <div className="text-xs font-semibold text-[#071D35] dark:text-[var(--text-primary)]">
                    {currentInfo ? currentInfo.title : 'Preparing C11 execution trace...'}
                  </div>
                  <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    {currentInfo ? currentInfo.description : 'Fetching structured trace events from zp --trace.'}
                  </p>
                </div>
              </div>

              {/* Variable Memory Table + Expression + Terminal Output */}
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
                  <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)]">
                    Variables in Memory
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[260px] text-left text-xs border-collapse">
                      <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <tr>
                          <th className="px-3 sm:px-4 py-2 font-medium">Name</th>
                          <th className="px-3 sm:px-4 py-2 font-medium">Type</th>
                          <th className="px-3 sm:px-4 py-2 font-medium">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
                        <AnimatePresence initial={false}>
                          {(currentEvent?.variables ?? []).map((v) => (
                            <motion.tr
                              key={v.name}
                              initial={{opacity: 0, y: 4}}
                              animate={{opacity: 1, y: 0}}
                              exit={{opacity: 0}}
                              transition={{duration: 0.2}}
                            >
                              <td className="px-3 sm:px-4 py-2.5 text-[var(--accent-text)] font-semibold">
                                {v.name}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 text-[var(--text-muted)] font-sans">
                                {v.type}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 text-[var(--text-primary)]">{v.value}</td>
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Expression & Terminal Output */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1.5">
                    <div className="text-xs font-medium text-[var(--text-muted)]">
                      Expression Evaluator
                    </div>
                    <div className="font-mono text-sm text-[var(--text-primary)] min-h-[28px] flex items-center">
                      {currentEvalEvent ? (
                        <motion.span
                          key={`${currentEvalEvent.left}-${currentEvalEvent.value}`}
                          initial={{opacity: 0}}
                          animate={{opacity: 1}}
                          transition={{duration: 0.2}}
                          className="text-[var(--accent-text)] font-medium"
                        >
                          {currentEvalEvent.left} {currentEvalEvent.op} {currentEvalEvent.right} = {currentEvalEvent.value}
                        </motion.span>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">
                          Waiting for expression on line 3...
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-terminal)] p-4 space-y-1.5">
                    <div className="text-xs font-medium text-[var(--text-muted)]">
                      Terminal Output
                    </div>
                    <div className="font-mono text-sm min-h-[28px] flex items-center">
                      {currentOutputs.length > 0 ? (
                        <motion.span
                          key={currentOutputs.join('\n')}
                          initial={{opacity: 0, y: 4}}
                          animate={{opacity: 1, y: 0}}
                          transition={{duration: 0.2}}
                          className="font-semibold text-[var(--text-primary)]"
                        >
                          {currentOutputs.join('\n')}
                        </motion.span>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">
                          No output printed yet.
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Verify against real C11 interpreter */}
                <div className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--text-secondary)]">
                    Want to run this exact program directly with{' '}
                    <code className="font-mono text-[var(--text-primary)]">zp</code>?
                  </div>
                  <button
                    type="button"
                    onClick={() => void verifyWithRealInterpreter()}
                    disabled={realRunState.loading}
                    className="h-9 sm:h-7 inline-flex items-center gap-1.5 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {realRunState.loading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Play className="w-3 h-3 fill-current" />
                    )}
                    <span>Verify with Real ZP</span>
                  </button>
                </div>

                {(realRunState.stdout !== undefined || realRunState.stderr) && (
                  <div className="p-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-terminal)] font-mono text-xs space-y-1">
                    <div className="text-[11px] text-[var(--accent-text)]">
                      Real interpreter result · exit {realRunState.exitCode} ·{' '}
                      {realRunState.durationMs} ms
                    </div>
                    {realRunState.stdout && (
                      <div className="text-[var(--text-primary)]">stdout: {realRunState.stdout}</div>
                    )}
                    {realRunState.stderr && (
                      <div className="text-rose-600 dark:text-rose-400">{realRunState.stderr}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Continue Footer */}
        <footer className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Ready to write your first program or practice with live lessons?
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenPlayground}
              className="h-10 sm:h-8 px-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Open Playground
            </button>
            <button
              type="button"
              onClick={onStartLearning}
              className="h-10 sm:h-8 inline-flex items-center gap-1.5 px-4 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Start Learn ZP</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
};
