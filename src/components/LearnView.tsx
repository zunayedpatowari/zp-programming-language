import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Code2,
  Copy,
  GraduationCap,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {ZpConcept} from '../data/concepts';
import {
  LEARN_LESSONS,
  LESSON_CATEGORIES,
  LearnLesson,
  LessonCategory,
} from '../data/learnCurriculum';
import {renderHighlightedZp} from '../utils/zpHighlight';
import {CodeEditor} from './CodeEditor';
import {ConceptTermPopover} from './ConceptPopup';
import {FirstProgramTutorial} from './FirstProgramTutorial';

interface LearnProgressState {
  completedIds: string[];
  practiceCompletedIds: string[];
  currentLessonId: string;
  tutorialCompleted: boolean;
}

interface PlaygroundRunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
}

interface LearnViewProps {
  fontSize?: 13 | 14 | 15 | 16;
  showLineNumbers?: boolean;
  highlightActiveLine?: boolean;
  externalLaunch?: {
    lessonId?: string;
    code?: string;
    mode?: 'cards' | 'lesson' | 'tutorial';
    nonce: number;
  } | null;
  onOpenInEditor: (filename: string, code: string) => void;
  onOpenConceptModal: (concept: ZpConcept) => void;
}

const PROGRESS_STORAGE_KEY = 'zp_learn_progress_v1';

function loadProgress(): LearnProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LearnProgressState>;
      return {
        completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
        practiceCompletedIds: Array.isArray(parsed.practiceCompletedIds)
          ? parsed.practiceCompletedIds
          : [],
        currentLessonId:
          typeof parsed.currentLessonId === 'string' &&
          LEARN_LESSONS.some((l) => l.id === parsed.currentLessonId)
            ? parsed.currentLessonId
            : LEARN_LESSONS[0].id,
        tutorialCompleted: Boolean(parsed.tutorialCompleted),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    completedIds: [],
    practiceCompletedIds: [],
    currentLessonId: LEARN_LESSONS[0].id,
    tutorialCompleted: false,
  };
}

function parseErrorLine(stderr: string): {line: number; message: string} | null {
  const m = stderr.match(
    /^(?:SyntaxError|RuntimeError|IOError|CLIError):\s*(.+?)\s+in\s+[^\s]+\s+at\s+line\s+(\d+),\s+column\s+\d+/m,
  );
  if (!m) return null;
  return {
    message: m[1],
    line: Number.parseInt(m[2], 10),
  };
}

function getBeginnerTip(stderr: string): string | null {
  const lower = stderr.toLowerCase();
  if (lower.includes("';'") || lower.includes('semicolon')) {
    return 'Tip: Check the end of your statements — every ZP statement ends with a semicolon (;).';
  }
  if (lower.includes('unterminated string') || lower.includes('quote')) {
    return 'Tip: Make sure every string starts and ends with matching double quotes ("...").';
  }
  if (lower.includes('undefined variable')) {
    return 'Tip: Declare a variable with let before using it, and check spelling carefully.';
  }
  if (lower.includes('undefined function')) {
    return 'Tip: Check the function spelling or make sure function name(...) is defined before calling it.';
  }
  return null;
}

export const LearnView: React.FC<LearnViewProps> = ({
  fontSize = 14,
  showLineNumbers = true,
  highlightActiveLine = true,
  externalLaunch = null,
  onOpenInEditor,
  onOpenConceptModal,
}) => {
  const [progress, setProgress] = useState<LearnProgressState>(loadProgress);
  const [subView, setSubView] = useState<'cards' | 'lesson' | 'tutorial'>('cards');
  const [selectedCategory, setSelectedCategory] = useState<'All' | LessonCategory>('All');
  const [codeByLesson, setCodeByLesson] = useState<Record<string, string>>({});
  const [cursor, setCursor] = useState<{line: number; column: number}>({line: 1, column: 1});
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<PlaygroundRunResult | null>(null);
  const [transportError, setTransportError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [showSolution, setShowSolution] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [mobileLessonPane, setMobileLessonPane] = useState<'guide' | 'playground'>('guide');

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  useEffect(() => {
    if (!externalLaunch) return;
    if (externalLaunch.mode === 'tutorial') {
      setSubView('tutorial');
      return;
    }
    if (externalLaunch.mode === 'cards') {
      setSubView('cards');
      return;
    }
    const targetId =
      externalLaunch.lessonId && LEARN_LESSONS.some((l) => l.id === externalLaunch.lessonId)
        ? externalLaunch.lessonId
        : LEARN_LESSONS[0].id;
    setProgress((prev) => ({...prev, currentLessonId: targetId}));
    if (typeof externalLaunch.code === 'string' && externalLaunch.code.trim()) {
      setCodeByLesson((prev) => ({...prev, [targetId]: externalLaunch.code as string}));
    }
    setSubView('lesson');
    setRunResult(null);
    setTransportError(null);
    setShowHint(false);
    setShowSolution(false);
  }, [externalLaunch]);

  const currentIndex = useMemo(() => {
    const idx = LEARN_LESSONS.findIndex((l) => l.id === progress.currentLessonId);
    return idx >= 0 ? idx : 0;
  }, [progress.currentLessonId]);

  const activeLesson: LearnLesson = LEARN_LESSONS[currentIndex];
  const playgroundCode = codeByLesson[activeLesson.id] ?? activeLesson.starterCode;

  const groupedModules = useMemo(() => {
    const groups: {moduleNumber: string; moduleTitle: string; lessons: LearnLesson[]}[] = [];
    for (const lesson of LEARN_LESSONS) {
      const last = groups[groups.length - 1];
      if (last && last.moduleNumber === lesson.moduleNumber) {
        last.lessons.push(lesson);
      } else {
        groups.push({
          moduleNumber: lesson.moduleNumber,
          moduleTitle: lesson.moduleTitle,
          lessons: [lesson],
        });
      }
    }
    return groups;
  }, []);

  const filteredCards = useMemo(() => {
    if (selectedCategory === 'All') return LEARN_LESSONS;
    return LEARN_LESSONS.filter((l) => l.category === selectedCategory);
  }, [selectedCategory]);

  const completedCount = progress.completedIds.length;
  const totalCount = LEARN_LESSONS.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  const nextIncompleteLesson = useMemo(() => {
    return LEARN_LESSONS.find((l) => !progress.completedIds.includes(l.id)) ?? null;
  }, [progress.completedIds]);

  const selectLesson = useCallback((lessonId: string) => {
    setProgress((prev) => ({...prev, currentLessonId: lessonId}));
    setSubView('lesson');
    setRunResult(null);
    setTransportError(null);
    setShowHint(false);
    setShowSolution(false);
    setCursor({line: 1, column: 1});
    setMobileMenuOpen(false);
    setMobileLessonPane('guide');
  }, []);

  const toggleLessonComplete = useCallback((lessonId: string) => {
    setProgress((prev) => {
      const exists = prev.completedIds.includes(lessonId);
      const nextCompleted = exists
        ? prev.completedIds.filter((id) => id !== lessonId)
        : [...prev.completedIds, lessonId];
      return {...prev, completedIds: nextCompleted};
    });
  }, []);

  const markPracticeComplete = useCallback((lessonId: string, done: boolean) => {
    setProgress((prev) => {
      const exists = prev.practiceCompletedIds.includes(lessonId);
      if (done && !exists) {
        return {...prev, practiceCompletedIds: [...prev.practiceCompletedIds, lessonId]};
      }
      if (!done && exists) {
        return {
          ...prev,
          practiceCompletedIds: prev.practiceCompletedIds.filter((id) => id !== lessonId),
        };
      }
      return prev;
    });
  }, []);

  const runPlayground = useCallback(async () => {
    setIsRunning(true);
    setTransportError(null);
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          code: playgroundCode,
          mode: 'run',
          filename: `${activeLesson.id}.zp`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTransportError(data.error || 'Could not execute code.');
      } else {
        const result = data as PlaygroundRunResult;
        setRunResult(result);
        if (
          result.exitCode === 0 &&
          playgroundCode.trim() !== activeLesson.starterCode.trim()
        ) {
          markPracticeComplete(activeLesson.id, true);
        }
      }
    } catch {
      setTransportError('Could not connect to the ZP interpreter service.');
    } finally {
      setIsRunning(false);
    }
  }, [activeLesson.id, activeLesson.starterCode, markPracticeComplete, playgroundCode]);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(activeLesson.snippetCode);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1600);
    } catch {
      // ignore clipboard restriction
    }
  };

  const isCompleted = progress.completedIds.includes(activeLesson.id);
  const isPracticeDone = progress.practiceCompletedIds.includes(activeLesson.id);
  const parsedErr = runResult?.stderr ? parseErrorLine(runResult.stderr) : null;
  const beginnerTip = runResult?.stderr ? getBeginnerTip(runResult.stderr) : null;
  const matchesExpected =
    runResult !== null &&
    runResult.exitCode === 0 &&
    runResult.stdout.trim() === activeLesson.expectedOutput.trim();

  if (subView === 'tutorial') {
    return (
      <FirstProgramTutorial
        fontSize={fontSize}
        showLineNumbers={showLineNumbers}
        highlightActiveLine={highlightActiveLine}
        onComplete={() =>
          setProgress((prev) =>
            prev.tutorialCompleted ? prev : {...prev, tutorialCompleted: true},
          )
        }
        onSkip={() => setSubView('cards')}
      />
    );
  }

  return (
    <div className="flex-1 flex min-h-0 bg-[var(--bg-surface)] overflow-hidden relative">
      {/* Mobile curriculum drawer backdrop */}
      {mobileMenuOpen && subView === 'lesson' && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden fixed inset-0 bg-black/40 z-20"
          aria-hidden="true"
        />
      )}

      {/* Left Curriculum Rail (visible inside active lesson or desktop) */}
      <aside
        className={`w-72 max-w-[85vw] shrink-0 bg-[var(--bg-app)] border-r border-[var(--border-subtle)] flex flex-col min-h-0 overflow-hidden z-30 transition-transform duration-150 ${
          subView === 'lesson' && mobileMenuOpen
            ? 'max-lg:fixed max-lg:left-0 max-lg:top-[56px] max-lg:bottom-0 max-lg:shadow-xl'
            : 'max-lg:hidden'
        }`}
      >
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Learn ZP</h2>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] tabular-nums text-[var(--accent-text)] font-medium">
                {completedCount}/{totalCount} ({progressPercent}%)
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close lesson menu"
                className="lg:hidden min-w-[32px] min-h-[32px] flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
            <div
              style={{width: `${progressPercent}%`}}
              className="h-full bg-[var(--accent-green)] transition-all duration-200"
            />
          </div>

          {/* Mode Toggle: All Lessons vs Active Lesson */}
          <div className="grid grid-cols-2 gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSubView('cards')}
              className={`py-1 rounded-sm font-medium transition-colors cursor-pointer ${
                subView === 'cards'
                  ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Lessons
            </button>
            <button
              type="button"
              onClick={() => setSubView('lesson')}
              className={`py-1 rounded-sm font-medium transition-colors cursor-pointer ${
                subView === 'lesson'
                  ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Playground
            </button>
          </div>

          {nextIncompleteLesson && (
            <button
              type="button"
              onClick={() => selectLesson(nextIncompleteLesson.id)}
              className="w-full px-3 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-soft-green)] hover:border-[var(--accent-green)]/40 text-xs font-medium text-[var(--text-primary)] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="truncate">Continue: {nextIncompleteLesson.title}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {groupedModules.map((group) => (
            <div key={group.moduleNumber} className="space-y-1">
              <div className="px-2 py-1 flex items-center gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
                <span className="font-mono text-[var(--accent-text)]">{group.moduleNumber}</span>
                <span>{group.moduleTitle}</span>
              </div>

              <div className="space-y-0.5">
                {group.lessons.map((lesson) => {
                  const active = subView === 'lesson' && lesson.id === activeLesson.id;
                  const done = progress.completedIds.includes(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => selectLesson(lesson.id)}
                      className={`w-full px-2.5 py-2 rounded text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft-bg)] text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-55 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs leading-snug truncate">{lesson.title}</div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5 flex items-center justify-between gap-2">
                          <span>{lesson.duration}</span>
                          {lesson.comingSoonFeature && (
                            <span className="font-mono text-[10px] text-[var(--accent-text)]">
                              input() soon
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content Area: Structured Lesson Cards OR Active Lesson + Live Playground */}
      {subView === 'cards' ? (
        <main className="flex-1 overflow-y-auto px-4 sm:px-10 py-6 sm:py-8">
          <motion.div
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
            className="max-w-5xl mx-auto space-y-6 sm:space-y-8"
          >
            {/* Header + Guided First-Program Tutorial Banner */}
            <header className="space-y-4 pb-6 border-b border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
                    Interactive Learning Center
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                    Choose a structured lesson below or start the guided first-program
                    tutorial.
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-[var(--accent-text)] font-medium">
                  {completedCount} of {totalCount} lessons completed
                </span>
              </div>

              {/* Guided First Program Tutorial Callout */}
              <div className="p-4 sm:p-5 rounded-lg border border-[var(--accent-green)]/30 bg-[var(--bg-soft-green)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]">
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Guided Beginner Tutorial · 7 Interactive Steps</span>
                    {progress.tutorialCompleted && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        · Completed
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-[#071D35] dark:text-[var(--text-primary)]">
                    Tutorial: Your First ZP Program
                  </h2>
                  <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    Write <code className="font-mono text-[var(--text-primary)]">say(&quot;Hello ZP!&quot;);</code>,
                    execute it with the live interpreter, and inspect how output works step by
                    step.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubView('tutorial')}
                  className="min-h-[40px] sm:min-h-0 h-10 sm:h-9 shrink-0 inline-flex items-center justify-center gap-2 px-4 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {progress.tutorialCompleted ? 'Replay Tutorial' : 'Start Guided Tutorial'}
                  </span>
                </button>
              </div>
            </header>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(['All', ...LESSON_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] border border-[var(--accent-green)]/30'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-app)] border border-transparent'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Interactive Lesson Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence mode="popLayout">
                {filteredCards.map((lesson) => {
                  const done = progress.completedIds.includes(lesson.id);
                  const practiceDone = progress.practiceCompletedIds.includes(lesson.id);
                  return (
                    <motion.article
                      layout
                      key={lesson.id}
                      initial={{opacity: 0, y: 6}}
                      animate={{opacity: 1, y: 0}}
                      exit={{opacity: 0}}
                      transition={{duration: 0.2}}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-green)]/50 p-5 flex flex-col justify-between gap-4 transition-colors duration-150"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono font-medium text-[var(--accent-text)]">
                            {lesson.moduleNumber} · {lesson.category}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              done
                                ? 'text-[var(--accent-text)]'
                                : practiceDone
                                  ? 'text-[var(--text-primary)]'
                                  : 'text-[var(--text-muted)]'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-3.5 h-3.5 ${done ? '' : 'opacity-40'}`}
                            />
                            <span>
                              {done ? 'Completed' : practiceDone ? 'In Progress' : 'Not Started'}
                            </span>
                          </span>
                        </div>

                        <h3 className="text-sm font-semibold text-[#071D35] dark:text-[var(--text-primary)] leading-snug">
                          {lesson.title}
                        </h3>

                        <p className="text-xs leading-5 text-[var(--text-secondary)]">
                          {lesson.summary}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                          <span>{lesson.difficulty}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{lesson.duration}</span>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => selectLesson(lesson.id)}
                          className="min-h-[36px] sm:min-h-0 h-9 sm:h-7 inline-flex items-center gap-1 px-3 rounded bg-[var(--bg-soft-green)] hover:bg-[var(--accent-green)] text-[var(--accent-deep-green)] dark:text-[var(--accent-text)] hover:text-white text-xs font-medium transition-colors duration-150 cursor-pointer"
                        >
                          <span>{done ? 'Review' : 'Start Lesson'}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        </main>
      ) : (
        /* Active Lesson + Interactive Playground Split View */
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Compact Sub-header on mobile/tablet to open lesson list and switch Guide / Playground */}
          <div className="xl:hidden px-3 sm:px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[34px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer truncate max-w-[55vw]"
            >
              <BookOpenCheck className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
              <span className="truncate">
                {activeLesson.moduleNumber}: {activeLesson.title}
              </span>
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <div className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                <button
                  type="button"
                  onClick={() => setMobileLessonPane('guide')}
                  className={`min-h-[30px] px-2.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                    mobileLessonPane === 'guide'
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Guide
                </button>
                <button
                  type="button"
                  onClick={() => setMobileLessonPane('playground')}
                  className={`min-h-[30px] px-2.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                    mobileLessonPane === 'playground'
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Try Code
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSubView('cards')}
                className="min-h-[32px] px-2 text-xs font-medium text-[var(--accent-text)] shrink-0 cursor-pointer"
              >
                All
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col xl:grid xl:grid-cols-2 min-h-0 overflow-hidden">
            {/* Lesson Guide Column */}
            <article
              className={`${
                mobileLessonPane === 'playground' ? 'hidden xl:block' : 'flex-1 xl:flex-none'
              } overflow-y-auto p-4 sm:p-8 space-y-6 bg-[var(--bg-surface)]`}
            >
              <header className="space-y-2.5 pb-5 border-b border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setSubView('cards')}
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All Lessons</span>
                  </button>
                  <span className="font-mono text-[var(--text-muted)]">
                    {activeLesson.difficulty} · {activeLesson.duration}
                  </span>
                </div>

                <div className="font-mono text-xs font-medium text-[var(--accent-text)]">
                  Module {activeLesson.moduleNumber} · {activeLesson.moduleTitle}
                </div>

                <h1 className="text-xl font-semibold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
                  {activeLesson.title}
                </h1>
                <p className="text-sm text-[var(--text-secondary)] leading-6">
                  {activeLesson.summary}
                </p>
              </header>

              {activeLesson.comingSoonFeature && (
                <div className="p-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] text-xs leading-5 text-[var(--text-secondary)] space-y-1">
                  <div className="font-semibold text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]">
                    Coming Soon in a Future ZP Release
                  </div>
                  <p>
                    <strong className="font-medium text-[var(--text-primary)]">
                      {activeLesson.comingSoonFeature}
                    </strong>{' '}
                    is planned for an upcoming version of ZP. The interactive code on the right
                    runs real, valid ZP v0.1.0 preview logic so you can practice the
                    architecture today.
                  </p>
                </div>
              )}

              {/* What You Will Learn & Why It Matters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] space-y-1">
                  <div className="text-xs font-semibold text-[#071D35] dark:text-[var(--text-primary)]">
                    What You Will Learn
                  </div>
                  <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    {activeLesson.whatYouWillLearn}
                  </p>
                </div>
                <div className="p-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] space-y-1">
                  <div className="text-xs font-semibold text-[#071D35] dark:text-[var(--text-primary)]">
                    Why It Matters
                  </div>
                  <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    {activeLesson.whyItMatters}
                  </p>
                </div>
              </div>

              <section className="space-y-3">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">Explanation</h2>
                <p className="text-sm leading-6 text-[var(--text-secondary)]">
                  {activeLesson.explanation}
                </p>
                <div className="p-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] text-[13px] leading-6 text-[var(--text-primary)]">
                  <span className="block text-[11px] font-semibold text-[var(--accent-deep-green)] dark:text-[var(--accent-text)] mb-1">
                    বাংলা ব্যাখ্যা (Bangla Guide)
                  </span>
                  {activeLesson.banglaExplanation}
                </div>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                  Real-World Analogy
                </h2>
                <p className="text-sm leading-6 text-[var(--text-secondary)]">
                  {activeLesson.realWorldExample}
                </p>
              </section>

              {/* Related Interactive Popovers */}
              {activeLesson.conceptIds.length > 0 && (
                <section className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Key Terms
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeLesson.conceptIds.map((cid) => (
                      <ConceptTermPopover
                        key={cid}
                        conceptId={cid}
                        onOpenModal={onOpenConceptModal}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                    Code Example
                  </h2>
                  <button
                    type="button"
                    onClick={() => void handleCopySnippet()}
                    className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                  >
                    {copiedSnippet ? (
                      <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedSnippet ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] font-mono text-[12.5px] leading-6 overflow-x-auto">
                  <code>{renderHighlightedZp(activeLesson.snippetCode)}</code>
                </pre>
              </section>

              {/* Practice Challenge, Hint & Solution */}
              <section className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    <span>Practice Challenge</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => markPracticeComplete(activeLesson.id, !isPracticeDone)}
                    className={`text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                      isPracticeDone
                        ? 'text-[var(--accent-text)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isPracticeDone ? 'Practice Completed' : 'Mark Practice Done'}</span>
                  </button>
                </div>

                <p className="text-sm leading-6 text-[var(--text-secondary)]">
                  {activeLesson.practiceTask}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSolution((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${showSolution ? 'rotate-180' : ''}`}
                    />
                    <span>{showSolution ? 'Hide Solution' : 'View Solution'}</span>
                  </button>
                </div>

                {showHint && (
                  <div className="p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs leading-5 text-[var(--text-secondary)]">
                    {activeLesson.hint}
                  </div>
                )}

                {showSolution && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--text-primary)]">
                        Solution Code
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCodeByLesson((prev) => ({
                            ...prev,
                            [activeLesson.id]: activeLesson.solutionCode,
                          }));
                          setRunResult(null);
                          setMobileLessonPane('playground');
                        }}
                        className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        Load into Playground
                      </button>
                    </div>
                    <pre className="p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-xs leading-5 overflow-x-auto">
                      <code>{renderHighlightedZp(activeLesson.solutionCode)}</code>
                    </pre>
                    <p className="text-xs leading-5 text-[var(--text-secondary)]">
                      {activeLesson.solutionExplanation}
                    </p>
                  </div>
                )}
              </section>

              {/* Bottom Completion & Lesson Navigation */}
              <footer className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleLessonComplete(activeLesson.id)}
                  className={`min-h-[38px] xl:min-h-0 h-9 xl:h-8 inline-flex items-center gap-1.5 px-3 rounded text-xs font-medium border transition-colors cursor-pointer ${
                    isCompleted
                      ? 'bg-[var(--accent-soft-bg)] border-[var(--accent-green)]/35 text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]'
                      : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-green)]/40'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isCompleted ? 'Completed' : 'Mark Lesson Complete'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => selectLesson(LEARN_LESSONS[currentIndex - 1].id)}
                    className="min-h-[38px] xl:min-h-0 h-9 xl:h-8 inline-flex items-center gap-1 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex === LEARN_LESSONS.length - 1}
                    onClick={() => selectLesson(LEARN_LESSONS[currentIndex + 1].id)}
                    className="min-h-[38px] xl:min-h-0 h-9 xl:h-8 inline-flex items-center gap-1 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-medium disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <span>Next Lesson</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </footer>
            </article>

            {/* Interactive ZP Playground Column */}
            <section
              className={`${
                mobileLessonPane === 'guide' ? 'hidden xl:flex' : 'flex flex-1'
              } flex-col min-h-0 xl:border-l border-[var(--border-subtle)] bg-[var(--bg-app)]`}
            >
              <div className="h-11 xl:h-10 px-3 sm:px-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Code2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    Interactive Playground
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)]">
                    {activeLesson.id}.zp
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCodeByLesson((prev) => ({
                        ...prev,
                        [activeLesson.id]: activeLesson.starterCode,
                      }));
                      setRunResult(null);
                      setTransportError(null);
                    }}
                    title="Reset Starter Code"
                    className="min-h-[34px] xl:min-h-0 h-8 xl:h-7 inline-flex items-center gap-1 px-2.5 xl:px-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenInEditor(`${activeLesson.id}.zp`, playgroundCode)}
                    className="min-h-[34px] xl:min-h-0 h-8 xl:h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    <span className="sm:hidden">Editor</span>
                    <span className="hidden sm:inline">Open in Editor</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void runPlayground()}
                    disabled={isRunning}
                    className="min-h-[34px] xl:min-h-0 h-8 xl:h-7 inline-flex items-center gap-1.5 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isRunning ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Play className="w-3 h-3 fill-current" />
                    )}
                    <span>{isRunning ? 'Running...' : 'Run Code'}</span>
                  </button>
                </div>
              </div>

              {/* Real ZP Code Editor */}
              <div className="flex-1 flex flex-col min-h-[210px]">
                <CodeEditor
                  fontSize={fontSize}
                  showLineNumbers={showLineNumbers}
                  highlightActiveLine={highlightActiveLine}
                  value={playgroundCode}
                  onChange={(next) =>
                    setCodeByLesson((prev) => ({...prev, [activeLesson.id]: next}))
                  }
                  onRun={() => void runPlayground()}
                  onSave={() => {}}
                  onCursorChange={(line, column) => setCursor({line, column})}
                  activeLine={cursor.line}
                  errorLine={parsedErr?.line ?? null}
                />
              </div>

              {/* Live Output & Expected Output Panel */}
              <div className="h-52 shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-terminal)] flex flex-col">
                <div className="h-8 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between text-xs shrink-0">
                  <span className="font-medium text-[var(--text-primary)]">Output</span>
                  {runResult && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        runResult.exitCode === 0
                          ? 'text-[var(--accent-text)]'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      exit {runResult.exitCode} · {runResult.durationMs} ms
                      {matchesExpected ? ' · matches expected' : ''}
                    </span>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-3.5 font-mono text-xs leading-5 space-y-3 select-text">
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
                        <div className="p-2.5 rounded border border-rose-500/30 bg-rose-500/[0.06] space-y-1">
                          <div className="flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>Error{parsedErr ? ` on line ${parsedErr.line}` : ''}</span>
                          </div>
                          <pre className="whitespace-pre-wrap text-rose-700 dark:text-rose-300">
                            {runResult.stderr}
                          </pre>
                          {beginnerTip && (
                            <p className="font-sans text-[11.5px] text-[var(--text-secondary)] pt-1">
                              {beginnerTip}
                            </p>
                          )}
                        </div>
                      )}

                      {!runResult.stdout && !runResult.stderr && (
                        <div className="text-[var(--text-muted)]">
                          Program finished with no output (exit {runResult.exitCode}).
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-2">
                      <div className="font-sans text-[var(--text-secondary)]">
                        Click <strong className="text-[var(--accent-text)]">Run Code</strong>{' '}
                        (or press <kbd className="font-mono">Ctrl+Enter</kbd>) to execute with{' '}
                        <code>zp</code>.
                      </div>
                      <div className="pt-1 border-t border-[var(--border-subtle)]">
                        <div className="font-sans text-[11px] font-medium text-[var(--text-muted)] mb-1">
                          Expected Output (starter code)
                        </div>
                        <pre className="whitespace-pre-wrap text-[var(--text-secondary)]">
                          {activeLesson.expectedOutput}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
