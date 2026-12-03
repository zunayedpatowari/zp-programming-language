import React, {useState} from 'react';
import {AlertTriangle, BookOpen, ChevronDown, ChevronRight, Sparkles} from 'lucide-react';
import {explainZpError} from '../utils/zpErrorHelper';
import {renderHighlightedZp} from '../utils/zpHighlight';

interface ErrorHelperPanelProps {
  stderr: string;
  onJumpToLine?: (line: number) => void;
  onOpenDocs?: (docId: string) => void;
  onAskAi?: (stderr: string) => void;
}

export const ErrorHelperPanel: React.FC<ErrorHelperPanelProps> = ({
  stderr,
  onJumpToLine,
  onOpenDocs,
  onAskAi,
}) => {
  const [expanded, setExpanded] = useState(true);
  const insight = explainZpError(stderr);

  if (!insight) return null;

  return (
    <div className="rounded border border-rose-500/35 bg-rose-500/[0.05] text-xs font-sans select-text">
      {/* Compact Header Strip */}
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-rose-500/20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-semibold hover:opacity-80 cursor-pointer"
          >
            {expanded ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            )}
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{insight.category}</span>
          </button>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {insight.code}
          </span>
          <span className="text-[var(--text-primary)] font-medium truncate">
            {insight.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {insight.filename && insight.line !== null && (
            <button
              type="button"
              onClick={() => onJumpToLine?.(insight.line!)}
              disabled={!onJumpToLine}
              className="font-mono text-[11px] text-[var(--text-primary)] underline underline-offset-2 hover:text-[var(--accent-text)] cursor-pointer disabled:no-underline disabled:cursor-default"
            >
              {insight.filename}:{insight.line}
              {insight.column !== null ? `:${insight.column}` : ''}
            </button>
          )}
        </div>
      </div>

      {/* Confirmed Interpreter Diagnostic */}
      <div className="px-3 py-2 font-mono text-[11.5px] text-rose-700 dark:text-rose-300 bg-rose-500/[0.04] border-b border-rose-500/15 break-words">
        {insight.rawMessage}
      </div>

      {expanded && (
        <div className="p-3 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                What happened?
              </div>
              <p className="text-xs leading-5 text-[var(--text-secondary)]">
                {insight.whatHappened}
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                How to fix?
              </div>
              <p className="text-xs leading-5 text-[var(--text-secondary)]">
                {insight.howToFix}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              Correct example
            </div>
            <pre className="p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] font-mono text-[12px] leading-5 overflow-x-auto">
              {renderHighlightedZp(insight.exampleCode)}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {onOpenDocs && (
              <button
                type="button"
                onClick={() => onOpenDocs(insight.docId)}
                className="min-h-[36px] md:min-h-0 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--accent-text)] hover:underline underline-offset-2 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read {insight.docLabel}</span>
              </button>
            )}
            {onAskAi && (
              <button
                type="button"
                onClick={() => onAskAi(stderr)}
                className="min-h-[38px] md:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 md:px-2.5 md:py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11.5px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/50 hover:text-[var(--accent-text)] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <span>Ask ZP AI to Explain</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
