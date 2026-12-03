import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  FileCode2,
  Film,
  ListChecks,
  Play,
  Subtitles,
} from 'lucide-react';
import {VIDEO_LESSONS, VideoLesson} from '../data/videoAcademy';
import {renderHighlightedZp} from '../utils/zpHighlight';

interface VideoAcademyProgress {
  completedLessonIds: string[];
  checkedTasks: Record<string, boolean>;
  currentLessonId: string;
}

interface VideoAcademyViewProps {
  onTryInPlayground: (lessonId: string | undefined, code: string) => void;
  onOpenInEditor: (filename: string, code: string) => void;
}

const STORAGE_KEY = 'zp_video_academy_v1';

function loadAcademyState(): VideoAcademyProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VideoAcademyProgress>;
      return {
        completedLessonIds: Array.isArray(parsed.completedLessonIds)
          ? parsed.completedLessonIds
          : [],
        checkedTasks:
          parsed.checkedTasks && typeof parsed.checkedTasks === 'object'
            ? parsed.checkedTasks
            : {},
        currentLessonId:
          typeof parsed.currentLessonId === 'string' &&
          VIDEO_LESSONS.some((v) => v.id === parsed.currentLessonId)
            ? parsed.currentLessonId
            : VIDEO_LESSONS[0].id,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    completedLessonIds: [],
    checkedTasks: {},
    currentLessonId: VIDEO_LESSONS[0].id,
  };
}

export const VideoAcademyView: React.FC<VideoAcademyViewProps> = ({
  onTryInPlayground,
  onOpenInEditor,
}) => {
  const [state, setState] = useState<VideoAcademyProgress>(loadAcademyState);
  const [scriptLang, setScriptLang] = useState<'bn' | 'en'>('bn');
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const currentIdx = useMemo(() => {
    const idx = VIDEO_LESSONS.findIndex((v) => v.id === state.currentLessonId);
    return idx >= 0 ? idx : 0;
  }, [state.currentLessonId]);

  const activeLesson: VideoLesson = VIDEO_LESSONS[currentIdx];

  const tracks = useMemo(() => {
    return [
      {
        id: 'intro' as const,
        title: 'Track 1 · Quick Intro (75s)',
        lessons: VIDEO_LESSONS.filter((l) => l.track === 'intro'),
      },
      {
        id: 'tutorial' as const,
        title: 'Track 2 · Beginner Course (~7 min)',
        lessons: VIDEO_LESSONS.filter((l) => l.track === 'tutorial'),
      },
    ];
  }, []);

  const toggleLessonDone = (lessonId: string) => {
    setState((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((id) => id !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      };
    });
  };

  const toggleChecklist = (lessonId: string, index: number) => {
    const key = `${lessonId}:${index}`;
    setState((prev) => ({
      ...prev,
      checkedTasks: {
        ...prev.checkedTasks,
        [key]: !prev.checkedTasks[key],
      },
    }));
  };

  const copyScript = async () => {
    const text = scriptLang === 'bn' ? activeLesson.voiceoverBn : activeLesson.voiceoverEn;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1600);
    } catch {
      // ignore
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeLesson.relatedCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore
    }
  };

  const completedCount = state.completedLessonIds.length;
  const totalCount = VIDEO_LESSONS.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);
  const isLessonDone = state.completedLessonIds.includes(activeLesson.id);

  return (
    <div className="flex-1 flex min-h-0 bg-[var(--bg-surface)] overflow-hidden">
      {/* Left Track & Chapter Sidebar */}
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-app)] overflow-hidden">
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              ZP Video Academy
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[var(--accent-text)] font-medium">
              {completedCount}/{totalCount}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
            <div
              style={{width: `${progressPercent}%`}}
              className="h-full bg-[var(--accent-green)] transition-all duration-200"
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
          {tracks.map((track) => (
            <div key={track.id} className="space-y-1">
              <div className="px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                {track.title}
              </div>
              {track.lessons.map((lesson) => {
                const active = lesson.id === activeLesson.id;
                const done = state.completedLessonIds.includes(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() =>
                      setState((prev) => ({...prev, currentLessonId: lesson.id}))
                    }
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
                      <div className="text-xs leading-snug">
                        <span className="font-mono text-[var(--accent-text)] mr-1.5">
                          {lesson.number}
                        </span>
                        {lesson.title}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                        {lesson.duration}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Production & Tutorial Content */}
      <main className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-10 py-5 sm:py-8">
        <div className="max-w-4xl mx-auto space-y-7 sm:space-y-8">
          {/* Mobile chapter switcher */}
          <div className="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-2.5 border-b border-[var(--border-subtle)]">
            {VIDEO_LESSONS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setState((prev) => ({...prev, currentLessonId: l.id}))}
                className={`min-h-[38px] px-3 py-1.5 rounded border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  l.id === activeLesson.id
                    ? 'bg-[var(--accent-soft-bg)] border-[var(--accent-green)]/35 text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]'
                    : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {l.number}. {l.title}
              </button>
            ))}
          </div>

          <header className="space-y-3 pb-6 border-b border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-text)]">
                <Film className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {activeLesson.trackTitle} · Chapter {activeLesson.number} · {activeLesson.duration}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleLessonDone(activeLesson.id)}
                className={`h-9 sm:h-8 inline-flex items-center gap-1.5 px-3 rounded text-xs font-medium border transition-colors cursor-pointer ${
                  isLessonDone
                    ? 'bg-[var(--accent-soft-bg)] border-[var(--accent-green)]/35 text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]'
                    : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-green)]/40'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isLessonDone ? 'Chapter Completed' : 'Mark Chapter Complete'}</span>
              </button>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              {activeLesson.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-6">
              {activeLesson.summary}
            </p>
          </header>

          {/* Transparent Production Guide Notice (no fake video playback controls) */}
          <section className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] text-xs leading-6 text-[var(--text-secondary)]">
            <div className="font-semibold text-[var(--accent-deep-green)] mb-1">
              Screen-Recording Storyboard &amp; Bangla Script Studio
            </div>
            Pre-rendered MP4 video and voiceover audio tracks are not bundled in this web
            environment. Below is the complete, ready-to-record production script—including
            Bangla narration, timed Bangla captions, camera zoom cues, and runnable ZP code you
            can launch straight into the live Playground.
          </section>

          {/* Voiceover Script & Timed Bangla Captions */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Subtitles className="w-4 h-4 text-[var(--accent-text)]" />
                <span>Narration Script &amp; Timed Captions</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setScriptLang('bn')}
                    className={`min-h-[34px] sm:min-h-0 px-2.5 py-1 rounded-sm font-medium transition-colors cursor-pointer ${
                      scriptLang === 'bn'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    বাংলা (Bangla)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScriptLang('en')}
                    className={`min-h-[34px] sm:min-h-0 px-2.5 py-1 rounded-sm font-medium transition-colors cursor-pointer ${
                      scriptLang === 'en'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void copyScript()}
                  className="h-9 sm:h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                >
                  {copiedScript ? (
                    <Check className="w-3 h-3 text-[var(--accent-text)]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedScript ? 'Copied' : 'Copy Script'}</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-sm leading-7 text-[var(--text-primary)]">
              {scriptLang === 'bn' ? activeLesson.voiceoverBn : activeLesson.voiceoverEn}
            </div>

            <div className="border border-[var(--border-subtle)] rounded overflow-hidden">
              <div className="px-3.5 sm:px-4 py-2 bg-[var(--bg-app)] border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                Bangla Subtitle Cues (.srt reference)
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {activeLesson.subtitlesBn.map((cap, idx) => (
                  <div
                    key={idx}
                    className="px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 text-xs leading-5"
                  >
                    <span className="font-mono tabular-nums text-[var(--accent-text)] shrink-0">
                      {cap.time}
                    </span>
                    <span className="text-[var(--text-primary)]">{cap.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Visual Storyboard & Zoom Callouts */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Timecoded Storyboard &amp; Zoom Cues
            </h2>
            <div className="overflow-x-auto rounded border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-app)] text-[var(--text-primary)]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold border-b border-[var(--border-subtle)]">
                      Time
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold border-b border-[var(--border-subtle)]">
                      Focus &amp; Zoom
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold border-b border-[var(--border-subtle)]">
                      On-Screen Callout
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold border-b border-[var(--border-subtle)]">
                      Presenter Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                  {activeLesson.shots.map((shot, idx) => (
                    <tr key={idx}>
                      <td className="px-3.5 py-3 font-mono tabular-nums text-[var(--accent-text)] whitespace-nowrap align-top">
                        {shot.timestamp}
                      </td>
                      <td className="px-3.5 py-3 align-top">
                        <div className="font-medium text-[var(--text-primary)]">
                          {shot.focusArea}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          {shot.cameraZoom}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-[var(--text-primary)] align-top">
                        {shot.onScreenText}
                      </td>
                      <td className="px-3.5 py-3 leading-5 align-top">{shot.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recording Checklist */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <ListChecks className="w-4 h-4 text-[var(--accent-text)]" />
              <span>Recording Checklist</span>
            </div>
            <div className="border border-[var(--border-subtle)] rounded divide-y divide-[var(--border-subtle)]">
              {activeLesson.checklist.map((item, idx) => {
                const key = `${activeLesson.id}:${idx}`;
                const checked = Boolean(state.checkedTasks[key]);
                return (
                  <label
                    key={key}
                    className="min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-3 sm:py-2.5 flex items-center gap-3 text-xs cursor-pointer hover:bg-[var(--bg-app)] transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChecklist(activeLesson.id, idx)}
                      className="accent-[#16803C] w-4 h-4 sm:w-3.5 sm:h-3.5 rounded cursor-pointer shrink-0"
                    />
                    <span
                      className={
                        checked
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)]'
                      }
                    >
                      {item}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Related ZP Code Snippet */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <FileCode2 className="w-4 h-4 text-[var(--accent-text)]" />
                <span>Related Code ({activeLesson.relatedFilename})</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyCode()}
                  className="h-9 sm:h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="w-3 h-3 text-[var(--accent-text)]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenInEditor(activeLesson.relatedFilename, activeLesson.relatedCode)
                  }
                  className="h-9 sm:h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <span>Open in Editor</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onTryInPlayground(activeLesson.playgroundLessonId, activeLesson.relatedCode)
                  }
                  className="h-9 sm:h-7 inline-flex items-center gap-1.5 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Try in Playground</span>
                </button>
              </div>
            </div>

            <pre className="p-3.5 sm:p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] font-mono text-[12px] sm:text-[12.5px] leading-6 overflow-x-auto">
              <code>{renderHighlightedZp(activeLesson.relatedCode)}</code>
            </pre>
          </section>

          {/* Footer Chapter Navigation */}
          <footer className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  currentLessonId: VIDEO_LESSONS[currentIdx - 1].id,
                }))
              }
              className="h-10 sm:h-8 inline-flex items-center gap-1 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="sm:hidden">Previous</span>
              <span className="hidden sm:inline">Previous Chapter</span>
            </button>

            <button
              type="button"
              disabled={currentIdx === VIDEO_LESSONS.length - 1}
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  currentLessonId: VIDEO_LESSONS[currentIdx + 1].id,
                }))
              }
              className="h-10 sm:h-8 inline-flex items-center gap-1 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-medium disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <span className="sm:hidden">Next</span>
              <span className="hidden sm:inline">Next Chapter</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </footer>
        </div>
      </main>
    </div>
  );
};
