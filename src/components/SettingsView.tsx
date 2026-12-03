import React from 'react';
import {Download, FolderOpen, RotateCcw} from 'lucide-react';

interface SettingsViewProps {
  theme: 'dark' | 'light';
  onChangeTheme: (theme: 'dark' | 'light') => void;
  fontSize: 13 | 14 | 15 | 16;
  onChangeFontSize: (size: 13 | 14 | 15 | 16) => void;
  showLineNumbers: boolean;
  onToggleLineNumbers: (v: boolean) => void;
  highlightActiveLine: boolean;
  onToggleActiveLine: (v: boolean) => void;
  autoOpenTerminal: boolean;
  onToggleAutoOpenTerminal: (v: boolean) => void;
  onImportLocalFile: () => void;
  onDownloadActiveFile: (() => void) | null;
  activeFilename: string | null;
  onResetWorkspace: () => void;
  onRestartTour?: () => void;
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({checked, onChange, label}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 sm:h-5 sm:w-9 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-green)]/50 ${
      checked
        ? 'bg-[var(--accent-green)] border-[var(--accent-green)]'
        : 'bg-[var(--bg-subtle)] border-[var(--border-strong)]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 sm:h-3.5 sm:w-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
        checked ? 'translate-x-[22px] sm:translate-x-[18px]' : 'translate-x-[3px]'
      }`}
    />
  </button>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onChangeTheme,
  fontSize,
  onChangeFontSize,
  showLineNumbers,
  onToggleLineNumbers,
  highlightActiveLine,
  onToggleActiveLine,
  autoOpenTerminal,
  onToggleAutoOpenTerminal,
  onImportLocalFile,
  onDownloadActiveFile,
  activeFilename,
  onResetWorkspace,
  onRestartTour,
}) => {
  return (
    <main className="flex-1 overflow-y-auto bg-[var(--bg-surface)] px-4 sm:px-10 py-6 sm:py-10">
      <div className="max-w-2xl mx-auto space-y-8 sm:space-y-10">
        <header className="pb-4 border-b border-[var(--border-subtle)]">
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">Settings</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Appearance, editor behavior, and workspace preferences.
          </p>
        </header>

        {/* Appearance */}
        <section className="space-y-4">
          <h2 className="text-xs font-medium text-[var(--text-muted)]">Appearance</h2>
          <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)]">Color Theme</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Switch between Forest Developer dark and Soft Green light themes.
                </div>
              </div>
              <div className="inline-flex self-start sm:self-auto shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5">
                {(['dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeTheme(mode)}
                    className={`min-h-[36px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 sm:py-1 rounded-sm text-xs font-medium capitalize transition-colors cursor-pointer ${
                      theme === mode
                        ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] border border-[var(--accent-green)]/25'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Editor */}
        <section className="space-y-4">
          <h2 className="text-xs font-medium text-[var(--text-muted)]">Code Editor</h2>
          <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)]">Font Size</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Monospace editor size in pixels (JetBrains Mono).
                </div>
              </div>
              <div className="inline-flex self-start sm:self-auto shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5">
                {([13, 14, 15, 16] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onChangeFontSize(sz)}
                    className={`min-h-[36px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-sm font-mono text-xs transition-colors cursor-pointer ${
                      fontSize === sz
                        ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] border border-[var(--accent-green)]/25 font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                    }`}
                  >
                    {sz}px
                  </button>
                ))}
              </div>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-[var(--text-primary)]">Line Numbers</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Display line numbers in the left editor gutter.
                </div>
              </div>
              <ToggleSwitch
                checked={showLineNumbers}
                onChange={onToggleLineNumbers}
                label="Toggle line numbers"
              />
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-[var(--text-primary)]">
                  Active Line Highlight
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Subtly tint the row containing the cursor.
                </div>
              </div>
              <ToggleSwitch
                checked={highlightActiveLine}
                onChange={onToggleActiveLine}
                label="Toggle active line highlight"
              />
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-[var(--text-primary)]">
                  Open Terminal on Run
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Automatically expand the output panel when executing a program.
                </div>
              </div>
              <ToggleSwitch
                checked={autoOpenTerminal}
                onChange={onToggleAutoOpenTerminal}
                label="Toggle open terminal on run"
              />
            </div>
          </div>
        </section>

        {/* Workspace & Files */}
        <section className="space-y-4">
          <h2 className="text-xs font-medium text-[var(--text-muted)]">Workspace &amp; Files</h2>
          <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)]">
                  Import Local File
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Load a <code className="font-mono text-[var(--accent-text)]">.zp</code> source file from your computer.
                </div>
              </div>
              <button
                type="button"
                onClick={onImportLocalFile}
                className="group self-start sm:self-auto shrink-0 min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/50 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-[var(--accent-text)] transition-colors" />
                <span>Choose File</span>
              </button>
            </div>

            {onDownloadActiveFile && activeFilename && (
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    Export Active File
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Download <code className="font-mono">{activeFilename}</code> to disk.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDownloadActiveFile}
                  className="group self-start sm:self-auto shrink-0 min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/50 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-[var(--accent-text)] transition-colors" />
                  <span>Download</span>
                </button>
              </div>
            )}

            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)]">
                  Reset Workspace Storage
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Restore default scratch file in browser storage.
                </div>
              </div>
              <button
                type="button"
                onClick={onResetWorkspace}
                className="self-start sm:self-auto shrink-0 min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {onRestartTour && (
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    Interactive Welcome Tour
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Replay the 7-step guided tour of the ZP workspace.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRestartTour}
                  className="self-start sm:self-auto shrink-0 min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/50 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <span>Restart Tour</span>
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};
