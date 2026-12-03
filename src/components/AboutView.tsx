import React, {useEffect, useRef} from 'react';
import {FounderSection} from './FounderSection';
import {ZpLogo} from './ZpLogo';

interface AboutViewProps {
  scrollToSection?: {target: 'top' | 'founder'; nonce: number} | null;
}

export const AboutView: React.FC<AboutViewProps> = ({scrollToSection = null}) => {
  const containerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!scrollToSection) return;
    if (scrollToSection.target === 'founder') {
      requestAnimationFrame(() => {
        document.getElementById('founder')?.scrollIntoView({behavior: 'smooth', block: 'start'});
      });
    } else if (containerRef.current) {
      containerRef.current.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, [scrollToSection]);

  return (
    <main ref={containerRef} className="flex-1 overflow-y-auto bg-[var(--bg-surface)] px-4 sm:px-10 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto space-y-8 sm:space-y-10">
        {/* Prominent Official ZP Brand Lockup */}
        <header className="flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-5 sm:gap-7 pb-7 sm:pb-8 border-b border-[var(--border-subtle)]">
          <ZpLogo size={156} className="max-sm:!w-[116px] max-sm:!h-[116px]" />
          <div className="space-y-2">
            <div className="space-y-1">
              <div className="flex items-baseline justify-center sm:justify-start gap-2.5">
                <h1 className="text-3xl font-bold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
                  ZP
                </h1>
                <span className="font-mono text-xs tabular-nums text-[var(--accent-text)] font-medium">
                  v0.1.0
                </span>
              </div>
              <div className="text-sm font-medium text-[var(--accent-deep-green)] dark:text-[var(--text-secondary)]">
                The Programming Language
              </div>
            </div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Your Logic. Your Language.
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Created by Md Zunayed Hossain Patowari
            </p>
          </div>
        </header>

        {/* Architecture & Language Summary */}
        <section className="space-y-3">
          <h2 className="text-xs font-medium text-[var(--text-muted)]">Overview</h2>
          <p className="text-sm leading-6 text-[var(--text-secondary)]">
            ZP is an interpreted programming language written from scratch in portable C11.
            Programs are stored in{' '}
            <code className="font-mono text-[var(--accent-text)]">.zp</code> files and
            executed directly by the native{' '}
            <code className="font-mono text-[var(--accent-text)]">zp</code> interpreter
            through a modular five-stage pipeline.
          </p>
        </section>

        {/* Official Meet the Creator / Founder Section */}
        <FounderSection />

        <section className="pt-8 border-t border-[var(--border-subtle)] space-y-3">
          <h2 className="text-xs font-medium text-[var(--text-muted)]">
            Execution Pipeline
          </h2>
          <div className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] font-mono text-xs text-[var(--text-primary)] overflow-x-auto">
            Source (.zp) <span className="text-[var(--accent-text)]">→</span> Lexer{' '}
            <span className="text-[var(--accent-text)]">→</span> Tokens{' '}
            <span className="text-[var(--accent-text)]">→</span> Recursive-Descent Parser{' '}
            <span className="text-[var(--accent-text)]">→</span> AST{' '}
            <span className="text-[var(--accent-text)]">→</span> Tree-Walking Interpreter
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-medium text-[var(--text-muted)]">Specifications</h2>
          <dl className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] text-xs">
            <div className="py-3 sm:py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-secondary)] shrink-0">Language</dt>
              <dd className="font-mono text-[var(--text-primary)] break-words">ZP — The Programming Language</dd>
            </div>
            <div className="py-3 sm:py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-secondary)] shrink-0">File Extension</dt>
              <dd className="font-mono text-[var(--accent-text)]">.zp</dd>
            </div>
            <div className="py-3 sm:py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-secondary)] shrink-0">CLI Command</dt>
              <dd className="font-mono text-[var(--accent-text)]">zp</dd>
            </div>
            <div className="py-3 sm:py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-secondary)] shrink-0">Implementation</dt>
              <dd className="font-mono text-[var(--text-primary)]">C11 (zero external libraries)</dd>
            </div>
            <div className="py-3 sm:py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-secondary)] shrink-0">Test Harness</dt>
              <dd className="font-mono text-[var(--text-primary)]">Python 3 (21 automated tests)</dd>
            </div>
            <div className="py-3 sm:py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-secondary)] shrink-0">Version</dt>
              <dd className="font-mono tabular-nums text-[var(--text-primary)]">0.1.0</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
};
