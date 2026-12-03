import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowLeft, ArrowRight, Play, X} from 'lucide-react';
import {ZpLogo} from './ZpLogo';

export const WELCOME_TOUR_STORAGE_KEY = 'zp_welcome_tour_completed_v1';

export interface TourStep {
  id: string;
  title: string;
  description: string;
  targetSelector: string | null;
  requiresEditor?: boolean;
  requiresTerminal?: boolean;
  requiresSidebar?: boolean;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to ZP',
    description:
      'ZP is an experimental programming language where you can write, execute, and explore code while learning how programming works.',
    targetSelector: null,
  },
  {
    id: 'code-editor',
    title: 'Code Editor',
    description:
      'Write .zp programs here with syntax highlighting, indentation, and inline error markers. You can also highlight code to ask ZP AI.',
    targetSelector: '[data-tour="code-editor"]',
    requiresEditor: true,
  },
  {
    id: 'run-code',
    title: 'Run Code',
    description:
      'Click Run (or press Ctrl+Enter) to execute your program using the native C11 ZP interpreter and see output immediately.',
    targetSelector: '[data-tour="run-button"]',
    requiresEditor: true,
  },
  {
    id: 'output-terminal',
    title: 'Output Terminal',
    description:
      'View program output, friendly error explanations, live variable traces, lexer tokens, and the AST inside the terminal panel.',
    targetSelector: '[data-tour="terminal-panel"]',
    requiresEditor: true,
    requiresTerminal: true,
  },
  {
    id: 'file-explorer',
    title: 'File Explorer',
    description:
      'Create new .zp files, open local scripts from disk, explore built-in examples, or read the C11 interpreter source.',
    targetSelector: '[data-tour="file-explorer"]',
    requiresEditor: true,
    requiresSidebar: true,
  },
  {
    id: 'learn-zp',
    title: 'Learn ZP',
    description:
      'Open interactive tutorials, step-by-step lessons, and Video Academy guides designed specifically for beginners.',
    targetSelector: '[data-tour="nav-learn"]',
  },
  {
    id: 'start-coding',
    title: 'Start Coding',
    description:
      'You are ready to write and run your first ZP program. Open the Hello World example in the Playground or jump straight in.',
    targetSelector: null,
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface WelcomeTourProps {
  open: boolean;
  onClose: (completed: boolean) => void;
  onPrepareStep: (step: TourStep) => void;
  onOpenHelloWorld: () => void;
}

export const WelcomeTour: React.FC<WelcomeTourProps> = ({
  open,
  onClose,
  onPrepareStep,
  onOpenHelloWorld,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<Rect | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const step = TOUR_STEPS[stepIndex];

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setStepIndex(0);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus?.();
      previousFocusRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open || !step) return;
    onPrepareStep(step);
  }, [open, step, onPrepareStep]);

  const measureTarget = useCallback(() => {
    if (!open || !step?.targetSelector) {
      setSpotlightRect(null);
      return;
    }
    const candidates = Array.from(
      document.querySelectorAll(step.targetSelector),
    ) as HTMLElement[];
    const el = candidates.find((c) => {
      const box = c.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    });
    if (!el) {
      setSpotlightRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setSpotlightRect({
      top: Math.max(4, r.top - 4),
      left: Math.max(4, r.left - 4),
      width: Math.min(window.innerWidth - 8, r.width + 8),
      height: Math.min(window.innerHeight - 8, r.height + 8),
    });
  }, [open, step]);

  useLayoutEffect(() => {
    if (!open) return;
    measureTarget();
    const timer = window.setTimeout(measureTarget, 80);
    const onResize = () => measureTarget();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [open, stepIndex, measureTarget]);

  const finish = useCallback(
    (completed: boolean) => {
      try {
        localStorage.setItem(WELCOME_TOUR_STORAGE_KEY, 'true');
      } catch {
        // ignore storage errors
      }
      onClose(completed);
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finish(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepIndex < TOUR_STEPS.length - 1) {
          setStepIndex((i) => i + 1);
        } else {
          finish(true);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stepIndex, finish]);

  if (!open || !step) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progressPct = ((stepIndex + 1) / TOUR_STEPS.length) * 100;

  // Compute safe clamped tooltip coordinates when spotlight is active
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardWidth = Math.min(390, vw - 32);
  let cardStyle: React.CSSProperties | undefined;

  if (spotlightRect && vw >= 640) {
    const spaceBelow = vh - (spotlightRect.top + spotlightRect.height);
    const spaceAbove = spotlightRect.top;
    const placeBelow = spaceBelow >= 230 || spaceBelow >= spaceAbove;
    const rawTop = placeBelow
      ? spotlightRect.top + spotlightRect.height + 12
      : spotlightRect.top - 224;
    const clampedTop = Math.max(16, Math.min(vh - 240, rawTop));
    const clampedLeft = Math.max(16, Math.min(vw - cardWidth - 16, spotlightRect.left));
    cardStyle = {
      position: 'fixed',
      top: `${clampedTop}px`,
      left: `${clampedLeft}px`,
      width: `${cardWidth}px`,
    };
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zp-tour-title"
    >
      {/* Dimming Backdrop / Spotlight Cutout */}
      {spotlightRect ? (
        <div
          aria-hidden="true"
          style={{
            top: spotlightRect.top,
            left: spotlightRect.left,
            width: spotlightRect.width,
            height: spotlightRect.height,
            boxShadow: '0 0 0 9999px rgba(7, 15, 11, 0.64)',
          }}
          className="fixed rounded-md border-2 border-[var(--accent-emerald)] pointer-events-none transition-all duration-200"
        />
      ) : (
        <div
          aria-hidden="true"
          onClick={() => finish(false)}
          className="fixed inset-0 bg-[#070f0b]/65 transition-opacity"
        />
      )}

      {/* Click-blocker outside spotlight so user stays inside tour until skipping or finishing */}
      <div
        aria-hidden="true"
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-0"
      />

      {/* Tour Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          ref={dialogRef}
          tabIndex={-1}
          initial={{opacity: 0, y: 6}}
          animate={{opacity: 1, y: 0}}
          exit={{opacity: 0, y: -4}}
          transition={{duration: 0.16}}
          style={
            cardStyle ?? {
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: `${Math.min(440, vw - 32)}px`,
            }
          }
          className="z-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl overflow-hidden focus:outline-none max-h-[85dvh] flex flex-col"
        >
          {/* Thin emerald progress line */}
          <div className="h-1 w-full bg-[var(--bg-subtle)] shrink-0">
            <div
              style={{width: `${progressPct}%`}}
              className="h-full bg-[var(--accent-green)] transition-all duration-200"
            />
          </div>

          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {isFirst && <ZpLogo size={52} className="max-sm:!w-10 max-sm:!h-10" />}
                <div className="min-w-0">
                  <div className="font-mono text-[11px] tabular-nums text-[var(--accent-text)] font-medium">
                    Step {stepIndex + 1} of {TOUR_STEPS.length}
                  </div>
                  <h2
                    id="zp-tour-title"
                    className="text-base font-semibold text-[var(--text-primary)] tracking-tight"
                  >
                    {step.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => finish(false)}
                aria-label="Skip tour"
                title="Skip Tour (Esc)"
                className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 sm:p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-[13px] leading-6 text-[var(--text-secondary)]">
              {step.description}
            </p>

            {isLast && (
              <button
                type="button"
                onClick={() => {
                  finish(true);
                  onOpenHelloWorld();
                }}
                className="w-full min-h-[40px] sm:min-h-0 h-10 sm:h-9 inline-flex items-center justify-center gap-2 px-4 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Open Hello World Example</span>
              </button>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => finish(false)}
                className="min-h-[36px] sm:min-h-0 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Skip Tour
              </button>

              <div className="flex items-center gap-2">
                {!isFirst && (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                    className="min-h-[38px] sm:min-h-0 h-9 sm:h-8 inline-flex items-center gap-1 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                )}

                {!isLast ? (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
                    className="min-h-[38px] sm:min-h-0 h-9 sm:h-8 inline-flex items-center gap-1 px-3.5 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => finish(true)}
                    className="min-h-[38px] sm:min-h-0 h-9 sm:h-8 inline-flex items-center px-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
