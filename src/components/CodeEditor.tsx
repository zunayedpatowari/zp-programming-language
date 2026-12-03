import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Sparkles, Wrench} from 'lucide-react';
import {renderHighlightedZp} from '../utils/zpHighlight';

interface CodeEditorProps {
  fontSize?: 13 | 14 | 15 | 16;
  showLineNumbers?: boolean;
  highlightActiveLine?: boolean;
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  onSave: () => void;
  onCursorChange: (line: number, column: number) => void;
  activeLine: number;
  errorLine?: number | null;
  traceLine?: number | null;
  jumpToLine?: {line: number; nonce: number} | null;
  onSelectionChange?: (selectedText: string) => void;
  onAskAiSelection?: (action: 'explain' | 'fix', selectedText: string) => void;
}

const PAD_TOP = 16;

export const CodeEditor: React.FC<CodeEditorProps> = ({
  fontSize = 14,
  showLineNumbers = true,
  highlightActiveLine = true,
  value,
  onChange,
  onRun,
  onSave,
  onCursorChange,
  activeLine,
  errorLine = null,
  traceLine = null,
  jumpToLine = null,
  onSelectionChange,
  onAskAiSelection,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const activeBandRef = useRef<HTMLDivElement | null>(null);
  const errorBandRef = useRef<HTMLDivElement | null>(null);
  const traceBandRef = useRef<HTMLDivElement | null>(null);
  const [selectedSnippet, setSelectedSnippet] = useState('');

  const lineHeight = fontSize <= 13 ? 21 : fontSize === 14 ? 23 : fontSize === 15 ? 24 : 26;
  const lines = value.split('\n');
  const lineCount = lines.length;

  const updateLineBands = useCallback(
    (scrollTop: number) => {
      if (activeBandRef.current) {
        const y = PAD_TOP + (activeLine - 1) * lineHeight - scrollTop;
        activeBandRef.current.style.transform = `translateY(${y}px)`;
      }
      if (errorBandRef.current && errorLine) {
        const ey = PAD_TOP + (errorLine - 1) * lineHeight - scrollTop;
        errorBandRef.current.style.transform = `translateY(${ey}px)`;
      }
      if (traceBandRef.current && traceLine) {
        const ty = PAD_TOP + (traceLine - 1) * lineHeight - scrollTop;
        traceBandRef.current.style.transform = `translateY(${ty}px)`;
      }
    },
    [activeLine, errorLine, traceLine, lineHeight],
  );

  const syncScroll = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
    updateLineBands(ta.scrollTop);
  }, [updateLineBands]);

  useEffect(() => {
    updateLineBands(textareaRef.current?.scrollTop ?? 0);
  }, [activeLine, errorLine, traceLine, lineHeight, highlightActiveLine, updateLineBands]);

  const updateCursorFromElement = useCallback(
    (el: HTMLTextAreaElement) => {
      const pos = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? pos;
      const before = el.value.slice(0, pos);
      const split = before.split('\n');
      const line = split.length;
      const col = split[split.length - 1].length + 1;
      onCursorChange(line, col);

      const snippet = end > pos ? el.value.slice(pos, end) : '';
      setSelectedSnippet(snippet);
      onSelectionChange?.(snippet);
    },
    [onCursorChange, onSelectionChange],
  );

  useEffect(() => {
    if (!jumpToLine || !textareaRef.current) return;
    const targetLine = Math.max(1, Math.min(jumpToLine.line, lineCount));
    let offset = 0;
    for (let i = 0; i < targetLine - 1; i++) {
      offset += lines[i].length + 1;
    }
    const ta = textareaRef.current;
    ta.focus();
    ta.setSelectionRange(offset, offset);
    updateCursorFromElement(ta);
    ta.scrollTop = Math.max(0, (targetLine - 4) * lineHeight);
    syncScroll();
  }, [jumpToLine, lineCount, lineHeight, lines, syncScroll, updateCursorFromElement]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;

    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun();
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      onSave();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;

      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        if (value.slice(lineStart, lineStart + 4) === '    ') {
          const next = value.slice(0, lineStart) + value.slice(lineStart + 4);
          onChange(next);
          requestAnimationFrame(() => {
            const newStart = Math.max(lineStart, start - 4);
            const newEnd = Math.max(lineStart, end - 4);
            ta.setSelectionRange(newStart, newEnd);
            updateCursorFromElement(ta);
          });
        }
        return;
      }

      const next = value.slice(0, start) + '    ' + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        ta.setSelectionRange(start + 4, start + 4);
        updateCursorFromElement(ta);
      });
      return;
    }

    if (e.key === 'Enter') {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      if (start === end) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const currentLineBeforeCursor = value.slice(lineStart, start);
        const indentMatch = currentLineBeforeCursor.match(/^(\s*)/);
        const baseIndent = indentMatch ? indentMatch[1] : '';
        const extraIndent = currentLineBeforeCursor.trimEnd().endsWith('{') ? '    ' : '';
        const insertion = '\n' + baseIndent + extraIndent;

        e.preventDefault();
        const next = value.slice(0, start) + insertion + value.slice(end);
        onChange(next);
        requestAnimationFrame(() => {
          const pos = start + insertion.length;
          ta.setSelectionRange(pos, pos);
          updateCursorFromElement(ta);
          syncScroll();
        });
      }
    }
  };

  const insertSnippetAtCursor = (snippet: string, caretOffset?: number) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart ?? value.length;
    const end = ta.selectionEnd ?? start;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    const nextCaret = start + (caretOffset ?? snippet.length);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(nextCaret, nextCaret);
      updateCursorFromElement(ta);
    });
  };

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-[var(--bg-surface)] overflow-hidden select-text">
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Optional Line Number Gutter */}
        {showLineNumbers && (
          <div
            ref={gutterRef}
            aria-hidden="true"
            style={{lineHeight: `${lineHeight}px`, paddingTop: PAD_TOP, paddingBottom: PAD_TOP}}
            className="w-9 sm:w-12 shrink-0 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] overflow-hidden select-none text-right font-mono text-[11px] sm:text-[12px] tabular-nums"
          >
            {Array.from({length: lineCount}, (_, idx) => {
              const lineNum = idx + 1;
              const isError = errorLine === lineNum;
              const isTrace = traceLine === lineNum;
              const isCurrent = activeLine === lineNum;
              return (
                <div
                  key={lineNum}
                  style={{height: `${lineHeight}px`}}
                  className={`pr-2 sm:pr-3 transition-colors ${
                    isError
                      ? 'text-rose-600 dark:text-rose-400 font-semibold'
                      : isTrace
                        ? 'text-[var(--accent-text)] font-semibold'
                        : isCurrent
                          ? 'text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-muted)]'
                  }`}
                >
                  {lineNum}
                </div>
              );
            })}
          </div>
        )}

        {/* Code Surface */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          {highlightActiveLine && (
            <div
              ref={activeBandRef}
              aria-hidden="true"
              style={{
                height: `${lineHeight}px`,
                backgroundColor: 'var(--active-line-bg)',
              }}
              className="pointer-events-none absolute top-0 left-0 right-0 transition-transform duration-75"
            />
          )}

          {traceLine !== null && (
            <div
              ref={traceBandRef}
              aria-hidden="true"
              style={{
                height: `${lineHeight}px`,
                backgroundColor: 'var(--accent-soft-bg)',
              }}
              className="pointer-events-none absolute top-0 left-0 right-0 border-l-2 border-[var(--accent-emerald)] transition-transform duration-150"
            />
          )}

          {errorLine !== null && (
            <div
              ref={errorBandRef}
              aria-hidden="true"
              style={{
                height: `${lineHeight}px`,
                backgroundColor: 'var(--error-line-bg)',
              }}
              className="pointer-events-none absolute top-0 left-0 right-0 border-l-2 border-rose-500"
            />
          )}

          {selectedSnippet.trim().length > 0 && onAskAiSelection && (
            <div className="absolute top-2 right-2 sm:top-2.5 sm:right-4 z-20 max-w-[calc(100%-16px)] inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-1 shadow-sm">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onAskAiSelection('explain', selectedSnippet)}
                className="min-h-[32px] md:min-h-0 inline-flex items-center gap-1 px-2 py-1 md:py-0.5 rounded text-[11px] font-medium text-[var(--accent-text)] hover:bg-[var(--bg-soft-green)] cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="sm:hidden">Explain</span>
                <span className="hidden sm:inline">Explain with ZP AI</span>
              </button>
              <button
                type="button"
                onClick={() => onAskAiSelection('fix', selectedSnippet)}
                onMouseDown={(e) => e.preventDefault()}
                className="min-h-[32px] md:min-h-0 inline-flex items-center gap-1 px-2 py-1 md:py-0.5 rounded text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer whitespace-nowrap"
              >
                <Wrench className="w-3 h-3 shrink-0 text-[var(--text-secondary)]" />
                <span className="sm:hidden">Fix</span>
                <span className="hidden sm:inline">Fix with ZP AI</span>
              </button>
            </div>
          )}

          <pre
            ref={highlightRef}
            aria-hidden="true"
            style={{
              fontSize: `${fontSize}px`,
              lineHeight: `${lineHeight}px`,
              paddingTop: PAD_TOP,
              paddingBottom: PAD_TOP,
            }}
            className="absolute inset-0 m-0 px-3 sm:px-5 font-mono whitespace-pre overflow-auto pointer-events-none select-none"
          >
            {renderHighlightedZp(value)}
            {value.endsWith('\n') ? ' ' : ''}
          </pre>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              updateCursorFromElement(e.currentTarget);
            }}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            onClick={(e) => updateCursorFromElement(e.currentTarget)}
            onKeyUp={(e) => updateCursorFromElement(e.currentTarget)}
            onSelect={(e) => updateCursorFromElement(e.currentTarget)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            enterKeyHint="enter"
            aria-label="ZP code editor"
            style={{
              fontSize: `${fontSize}px`,
              lineHeight: `${lineHeight}px`,
              paddingTop: PAD_TOP,
              paddingBottom: PAD_TOP,
            }}
            className="zp-editor-input zp-caret relative z-10 w-full h-full px-3 sm:px-5 bg-transparent text-transparent selection:bg-[#16803C]/15 dark:selection:bg-[#5FCB85]/22 font-mono whitespace-pre overflow-auto overscroll-contain resize-none focus:outline-none"
          />
        </div>
      </div>

      {/* Mobile Touch Quick-Syntax Bar */}
      <div
        aria-label="Mobile syntax keys"
        className="md:hidden shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        {(
          [
            {label: 'Tab', snippet: '    ', offset: 4},
            {label: '{ }', snippet: '{}', offset: 1},
            {label: '( )', snippet: '()', offset: 1},
            {label: '" "', snippet: '""', offset: 1},
            {label: '=', snippet: ' = ', offset: 3},
            {label: ';', snippet: ';', offset: 1},
            {label: 'say', snippet: 'say("");', offset: 5},
          ] as const
        ).map((key) => (
          <button
            key={key.label}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertSnippetAtCursor(key.snippet, key.offset)}
            className="min-h-[36px] min-w-[42px] px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] active:bg-[var(--accent-soft-bg)] active:border-[var(--accent-green)]/40 font-mono text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {key.label}
          </button>
        ))}
      </div>
    </div>
  );
};
