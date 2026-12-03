import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  FilePlus2,
  Film,
  FolderOpen,
  GraduationCap,
  Play,
  RotateCcw,
  Workflow,
} from 'lucide-react';
import {ZpConcept} from '../data/concepts';
import {renderHighlightedZp} from '../utils/zpHighlight';
import {ConceptTermPopover} from './ConceptPopup';
import {ZpLogo} from './ZpLogo';

interface RecentItem {
  id: string;
  filename: string;
  folder: string;
}

interface WelcomeScreenProps {
  recentFiles: RecentItem[];
  onStartCoding: () => void;
  onNewFile: () => void;
  onOpenLocalFile: () => void;
  onOpenRecent: (fileId: string) => void;
  onOpenLearn: () => void;
  onOpenHowItWorks: () => void;
  onOpenVideos: () => void;
  onOpenDocs: () => void;
  onViewExamples: () => void;
  onOpenConceptModal: (concept: ZpConcept) => void;
}

const DEMO_LINES = [
  'say("Hello World!");',
  '',
  'let name = "Zunayed";',
  'say(name);',
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  recentFiles,
  onStartCoding,
  onNewFile,
  onOpenLocalFile,
  onOpenRecent,
  onOpenLearn,
  onOpenHowItWorks,
  onOpenVideos,
  onOpenDocs,
  onViewExamples,
  onOpenConceptModal,
}) => {
  // Subtle code-to-output animation stage (0 -> 4): runs once calmly on mount and can be replayed
  const [demoStage, setDemoStage] = useState<number>(1);
  const [replayNonce, setReplayNonce] = useState<number>(0);

  useEffect(() => {
    setDemoStage(1);
    const t1 = window.setTimeout(() => setDemoStage(2), 450);
    const t2 = window.setTimeout(() => setDemoStage(3), 950);
    const t3 = window.setTimeout(() => setDemoStage(4), 1450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [replayNonce]);

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-surface)]">
      <motion.div
        initial={{opacity: 0, y: 8}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
        className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-14 space-y-8 sm:space-y-12"
      >
        {/* Prominent Official ZP Logo, Welcome Heading & Primary CTAs */}
        <header className="flex flex-col md:flex-row md:items-center gap-5 md:gap-10 pb-7 sm:pb-10 border-b border-[var(--border-subtle)]">
          <div className="shrink-0">
            <ZpLogo size={156} className="max-sm:!w-[116px] max-sm:!h-[116px]" />
          </div>
          <div className="space-y-4 flex-1 min-w-0">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
                  Welcome to ZP
                </h1>
                <span className="font-mono text-xs tabular-nums text-[var(--accent-text)] font-medium">
                  v0.1.0
                </span>
              </div>
              <p className="text-sm font-medium text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]">
                Your Logic. Your Language.
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Experimental programming language created by Md Zunayed Hossain Patowari
              </p>
            </div>

            {/* Immediate Access Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
              <button
                type="button"
                onClick={onStartCoding}
                className="min-h-[42px] sm:min-h-0 h-10 sm:h-9 inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Coding</span>
              </button>

              <button
                type="button"
                onClick={onOpenLearn}
                className="min-h-[42px] sm:min-h-0 h-10 sm:h-9 inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded border border-[var(--accent-green)]/40 bg-[var(--bg-soft-green)] hover:border-[var(--accent-green)] text-[var(--accent-deep-green)] dark:text-[var(--accent-text)] text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Learn ZP</span>
              </button>

              <button
                type="button"
                onClick={onViewExamples}
                className="min-h-[42px] sm:min-h-0 h-10 sm:h-9 inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer"
              >
                <Code2 className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>View Examples</span>
              </button>
            </div>
          </div>
        </header>

        {/* What Is ZP? + Animated Code-to-Output Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Clear Beginner Explanation (English + Bangla) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-text)]">
                <span className="inline-block w-4 h-[2px] bg-[var(--accent-green)]" aria-hidden="true" />
                <span>Introduction</span>
              </div>
              <h2 className="text-lg font-semibold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
                What is ZP?
              </h2>
            </div>

            <div className="space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
              <p>
                ZP is an experimental programming language project created by Md Zunayed
                Hossain Patowari. It explores how programming languages work, from writing
                instructions to interpreting and executing code.
              </p>
              <p>
                ZP aims to make programming approachable through readable syntax, a code
                editor, practical examples, and step-by-step learning resources.
              </p>
            </div>

            <div className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] text-[13px] leading-6 text-[var(--text-primary)]">
              <div className="text-[11px] font-semibold text-[var(--accent-deep-green)] dark:text-[var(--accent-text)] mb-1">
                বাংলা পরিচিতি
              </div>
              ZP হলো একটি পরীক্ষামূলক প্রোগ্রামিং ভাষা, যেখানে নিজের নিয়মে কোড লিখে
              কম্পিউটারকে বিভিন্ন নির্দেশ দেওয়া যায়। এই প্রজেক্টের মূল উদ্দেশ্য হলো
              প্রোগ্রামিং ভাষা কীভাবে কাজ করে তা শেখা এবং নতুনদের জন্য সহজ একটি কোডিং
              অভিজ্ঞতা তৈরি করা।
            </div>

            {/* Interactive Quick Concept Popovers */}
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <ConceptTermPopover
                conceptId="say"
                onOpenModal={onOpenConceptModal}
              />
              <ConceptTermPopover
                conceptId="interpreter"
                onOpenModal={onOpenConceptModal}
              />
              <ConceptTermPopover
                conceptId="zp-extension"
                onOpenModal={onOpenConceptModal}
              />
            </div>
          </div>

          {/* Right: Calm Animated Real ZP Code -> Output Preview */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Live Syntax Preview · hello.zp
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setReplayNonce((n) => n + 1)}
                  className="min-h-[32px] sm:min-h-0 inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenHowItWorks}
                  className="min-h-[32px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  <span>How It Works</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] overflow-hidden">
              <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                <span>hello.zp</span>
                <span className="text-[var(--accent-text)]">
                  {demoStage >= 4 ? 'executed' : demoStage >= 2 ? 'running...' : 'source'}
                </span>
              </div>

              <div className="p-3.5 sm:p-4 font-mono text-[12px] sm:text-[12.5px] leading-6 space-y-0.5 bg-[var(--bg-code-block)] overflow-x-auto">
                {DEMO_LINES.map((line, i) => {
                  const activeLine =
                    (demoStage === 2 && i === 0) ||
                    (demoStage === 3 && (i === 2 || i === 3));
                  return (
                    <div
                      key={i}
                      className={`px-2 mx-0 sm:-mx-2 rounded whitespace-nowrap transition-colors duration-200 ${
                        activeLine ? 'bg-[var(--accent-soft-bg)]' : ''
                      }`}
                    >
                      <span className="inline-block w-5 text-[11px] text-[var(--text-muted)] select-none">
                        {i + 1}
                      </span>
                      {line ? renderHighlightedZp(line) : '\u00A0'}
                    </div>
                  );
                })}
              </div>

              <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-terminal)] font-mono text-xs space-y-1 min-h-[76px]">
                <div className="text-[11px] text-[var(--text-muted)]">
                  <span className="text-[var(--accent-text)]">$</span> zp hello.zp
                </div>
                <AnimatePresence mode="sync">
                  {demoStage >= 2 && (
                    <motion.div
                      key="out-1"
                      initial={{opacity: 0, y: 4}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.22}}
                      className="text-[var(--text-primary)]"
                    >
                      Hello World!
                    </motion.div>
                  )}
                  {demoStage >= 3 && (
                    <motion.div
                      key="out-2"
                      initial={{opacity: 0, y: 4}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.22}}
                      className="text-[var(--text-primary)]"
                    >
                      Zunayed
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Actions, Recent Files & Learning Paths */}
        <section className="pt-6 sm:pt-8 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10">
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-xs font-medium text-[var(--text-muted)]">
                Workspace &amp; Learning
              </h2>
              <div className="space-y-1 sm:space-y-0.5">
                <button
                  type="button"
                  onClick={onNewFile}
                  className="group w-full min-h-[42px] sm:min-h-0 px-2 sm:px-3 py-2.5 sm:py-2 mx-0 sm:-mx-3 rounded flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-left"
                >
                  <FilePlus2 className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent-text)] transition-colors shrink-0" />
                  <span>New File (.zp)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLocalFile}
                  className="group w-full min-h-[42px] sm:min-h-0 px-2 sm:px-3 py-2.5 sm:py-2 mx-0 sm:-mx-3 rounded flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-left"
                >
                  <FolderOpen className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent-text)] transition-colors shrink-0" />
                  <span>Open Local Project (.zp)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenHowItWorks}
                  className="group w-full min-h-[42px] sm:min-h-0 px-2 sm:px-3 py-2.5 sm:py-2 mx-0 sm:-mx-3 rounded flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-left"
                >
                  <Workflow className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                  <span>How ZP Works (Interactive Visualizer)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenVideos}
                  className="group w-full min-h-[42px] sm:min-h-0 px-2 sm:px-3 py-2.5 sm:py-2 mx-0 sm:-mx-3 rounded flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-left"
                >
                  <Film className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent-text)] transition-colors shrink-0" />
                  <span>ZP Video Academy</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDocs}
                  className="group w-full min-h-[42px] sm:min-h-0 px-2 sm:px-3 py-2.5 sm:py-2 mx-0 sm:-mx-3 rounded flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-left"
                >
                  <BookOpen className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent-text)] transition-colors shrink-0" />
                  <span>Language Documentation</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-xs font-medium text-[var(--text-muted)]">
                Recent Projects
              </h2>
              <div className="space-y-1 sm:space-y-0.5">
                {recentFiles.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenRecent(item.id)}
                    className="group w-full min-h-[40px] sm:min-h-0 px-2 sm:px-3 py-2 sm:py-1.5 mx-0 sm:-mx-3 rounded flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-left"
                  >
                    <span className="font-mono text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors truncate">
                      {item.filename}
                    </span>
                    <span className="font-mono text-[var(--text-muted)] shrink-0">
                      {item.folder}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
              <h2 className="text-xs font-medium text-[var(--text-muted)]">Shortcuts</h2>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[var(--text-secondary)]">
                  <span>Execute file</span>
                  <kbd className="font-mono text-[var(--text-primary)]">Ctrl+Enter</kbd>
                </div>
                <div className="flex items-center justify-between text-[var(--text-secondary)]">
                  <span>Save file</span>
                  <kbd className="font-mono text-[var(--text-primary)]">Ctrl+S</kbd>
                </div>
                <div className="flex items-center justify-between text-[var(--text-secondary)]">
                  <span>Toggle explorer</span>
                  <kbd className="font-mono text-[var(--text-primary)]">Ctrl+B</kbd>
                </div>
                <div className="flex items-center justify-between text-[var(--text-secondary)]">
                  <span>Toggle terminal</span>
                  <kbd className="font-mono text-[var(--text-primary)]">Ctrl+`</kbd>
                </div>
              </div>
            </div>
          </div>
        </section>
      </motion.div>
    </div>
  );
};
