import React from 'react';
import {FilePlus2, Play, Replace, X} from 'lucide-react';
import {renderHighlightedZp} from '../utils/zpHighlight';

interface AiCodeReviewModalProps {
  proposedCode: string | null;
  activeFilename: string | null;
  activeCode: string | null;
  onClose: () => void;
  onCreateNewFile: (code: string, runAfter: boolean) => void;
  onReplaceActiveFile: (code: string, runAfter: boolean) => void;
}

export const AiCodeReviewModal: React.FC<AiCodeReviewModalProps> = ({
  proposedCode,
  activeFilename,
  activeCode,
  onClose,
  onCreateNewFile,
  onReplaceActiveFile,
}) => {
  if (proposedCode === null) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#070f0b]/60"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-apply-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl overflow-hidden flex flex-col max-h-[90dvh]"
      >
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="ai-apply-title"
              className="text-sm font-semibold text-[var(--text-primary)]"
            >
              Review ZP Code Before Applying
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Choose whether to open this snippet in a new file or replace{' '}
              {activeFilename ? activeFilename : 'your editor'}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel applying code"
            className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 sm:p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto space-y-4">
          <div
            className={`grid gap-3 ${
              activeCode !== null ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {activeCode !== null && activeFilename && (
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] overflow-hidden flex flex-col">
                <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)]">
                  Current · {activeFilename}
                </div>
                <pre className="p-3 font-mono text-[11.5px] leading-5 overflow-auto max-h-60 text-[var(--text-secondary)]">
                  {activeCode}
                </pre>
              </div>
            )}

            <div className="rounded border border-[var(--accent-green)]/40 bg-[var(--bg-code-block)] overflow-hidden flex flex-col">
              <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] text-[11px] font-mono text-[var(--accent-text)] font-medium">
                Proposed ZP Code
              </div>
              <pre className="p-3 font-mono text-[11.5px] leading-5 overflow-auto max-h-60">
                {renderHighlightedZp(proposedCode)}
              </pre>
            </div>
          </div>
        </div>

        <div className="px-3 sm:px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-app)] flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] sm:min-h-0 h-10 sm:h-8 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Cancel
          </button>

          {activeFilename && activeCode !== null && (
            <button
              type="button"
              onClick={() => onReplaceActiveFile(proposedCode, true)}
              className="min-h-[40px] sm:min-h-0 h-10 sm:h-8 inline-flex items-center gap-1.5 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/50 cursor-pointer"
            >
              <Replace className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              <span>Replace {activeFilename} &amp; Run</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onCreateNewFile(proposedCode, true)}
            className="min-h-[40px] sm:min-h-0 h-10 sm:h-8 inline-flex items-center gap-1.5 px-3.5 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <Play className="w-3 h-3 fill-current" />
            <span>Open New File &amp; Run</span>
          </button>
        </div>
      </div>
    </div>
  );
};
