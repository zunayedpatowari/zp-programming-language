import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowRight, HelpCircle, X} from 'lucide-react';
import {ZP_CONCEPTS, ZpConcept} from '../data/concepts';
import {renderHighlightedZp} from '../utils/zpHighlight';

interface ConceptModalProps {
  concept: ZpConcept | null;
  onClose: () => void;
  onLearnMore?: (lessonId: string) => void;
}

export const ConceptModal: React.FC<ConceptModalProps> = ({
  concept,
  onClose,
  onLearnMore,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!concept) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [concept, onClose]);

  return (
    <AnimatePresence>
      {concept && (
        <motion.div
          key="concept-backdrop"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="concept-modal-title"
        >
          <motion.div
            key={concept.id}
            initial={{opacity: 0, scale: 0.97, y: 6}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.97, y: 4}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl overflow-hidden flex flex-col max-h-[90dvh]"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-soft-green)] flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-medium text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]">
                  ZP Concept Guide
                </div>
                <h2
                  id="concept-modal-title"
                  className="text-base font-semibold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]"
                >
                  {concept.title}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close popup"
                className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]/80 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <p className="text-sm font-medium leading-6 text-[var(--text-primary)]">
                {concept.shortDefinition}
              </p>

              <p className="text-sm leading-6 text-[var(--text-secondary)]">
                {concept.explanation}
              </p>

              <div className="p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs leading-5 text-[var(--text-primary)]">
                <span className="font-semibold text-[var(--accent-text)] mr-1.5">বাংলা:</span>
                {concept.banglaSummary}
              </div>

              {concept.codeExample && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">
                    Example
                  </div>
                  <pre className="p-3.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] font-mono text-xs leading-6 overflow-x-auto">
                    <code>{renderHighlightedZp(concept.codeExample)}</code>
                  </pre>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center justify-between gap-3 shrink-0">
              {concept.learnMoreLessonId && onLearnMore ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = concept.learnMoreLessonId!;
                    onClose();
                    onLearnMore(target);
                  }}
                  className="min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  <span>{concept.learnMoreLabel || 'Learn More'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] sm:min-h-0 h-9 sm:h-8 px-4 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface ConceptTermPopoverProps {
  conceptId: string;
  label?: string;
  onOpenModal?: (concept: ZpConcept) => void;
}

export const ConceptTermPopover: React.FC<ConceptTermPopoverProps> = ({
  conceptId,
  label,
  onOpenModal,
}) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const concept = ZP_CONCEPTS[conceptId];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!concept) return null;

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-green)]/45 hover:bg-[var(--bg-soft-green)] text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
        <span>{label || concept.triggerLabel}</span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div
              onClick={() => setOpen(false)}
              className="sm:hidden fixed inset-0 bg-black/35 z-40"
              aria-hidden="true"
            />
            <motion.div
              initial={{opacity: 0, y: 4, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 4, scale: 0.98}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              role="region"
              aria-label={concept.title}
              className="max-sm:fixed max-sm:inset-x-3 max-sm:bottom-4 max-sm:bottom-[max(1rem,env(safe-area-inset-bottom))] max-sm:top-auto max-sm:mt-0 max-sm:w-auto sm:absolute sm:left-0 sm:top-full sm:mt-2 z-50 sm:w-80 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-lg space-y-2.5 text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-[#071D35] dark:text-[var(--text-primary)]">
                  {concept.title}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close definition"
                  className="min-w-[32px] min-h-[32px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1 sm:p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
              <p className="text-xs leading-5 text-[var(--text-secondary)]">
                {concept.shortDefinition}
              </p>
              {onOpenModal && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenModal(concept);
                  }}
                  className="min-h-[34px] sm:min-h-0 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  <span>See code example &amp; details</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </span>
  );
};
