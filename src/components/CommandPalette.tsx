import React, {useEffect, useMemo, useRef, useState} from 'react';
import {CornerDownLeft, Search, X} from 'lucide-react';
import {ZpCommand} from '../utils/commandRegistry';

interface CommandPaletteProps {
  open: boolean;
  commands: ZpCommand[];
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({open, commands, onClose}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const available = commands.filter((c) => !c.disabled);
    if (!q) return available;
    return available.filter((cmd) => {
      const hay = `${cmd.label} ${cmd.category} ${(cmd.keywords ?? []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus?.();
      previousFocusRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const item = listRef.current.querySelector(`[data-cmd-idx="${activeIndex}"]`) as HTMLElement | null;
    item?.scrollIntoView({block: 'nearest'});
  }, [activeIndex, open]);

  if (!open) return null;

  const runCommand = (cmd: ZpCommand) => {
    onClose();
    requestAnimationFrame(() => cmd.execute());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((i) => (i + 1) % filtered.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
      }
      return;
    }
    if (e.key === 'Enter') {
      const selected = filtered[activeIndex];
      if (selected) {
        e.preventDefault();
        runCommand(selected);
      }
      return;
    }
    if (e.key === 'Tab') {
      // Focus trap inside modal
      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
        'input, button:not([disabled])',
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[6vh] sm:pt-[12vh] px-3 sm:px-4 bg-[#070f0b]/55"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="ZP Command Palette"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl overflow-hidden flex flex-col max-h-[82dvh]"
      >
        <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] flex items-center gap-2.5 shrink-0">
          <Search className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search views..."
            aria-label="Search commands"
            className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-1.5 sm:p-1 flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
        </div>

        <div ref={listRef} className="flex-1 min-h-0 max-h-[56dvh] overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
              No matching commands found.
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  data-cmd-idx={idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => runCommand(cmd)}
                  className={`w-full min-h-[42px] sm:min-h-0 px-3.5 sm:px-4 py-2 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-app)]'
                  }`}
                >
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <span className="text-[10.5px] font-medium text-[var(--accent-text)] w-16 sm:w-22 shrink-0 truncate">
                      {cmd.category}
                    </span>
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {cmd.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {cmd.shortcut && (
                      <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] font-mono text-[10.5px] text-[var(--text-muted)]">
                        {cmd.shortcut}
                      </kbd>
                    )}
                    {isActive && <CornerDownLeft className="w-3 h-3 text-[var(--accent-text)]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-3.5 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center justify-between text-[11px] text-[var(--text-muted)] shrink-0">
          <span>
            <span className="sm:hidden">Tap a command to run</span>
            <span className="hidden sm:inline">↑↓ Navigate · Enter Run · Esc Close</span>
          </span>
          <span className="hidden sm:inline font-mono">Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};
