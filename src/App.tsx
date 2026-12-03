import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {MotionConfig} from 'motion/react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Command,
  Cpu,
  FileCode2,
  FilePlus2,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  Home,
  Info,
  Loader2,
  Menu,
  Moon,
  PanelBottom,
  PanelLeft,
  Pencil,
  Play,
  Save,
  Settings as SettingsIcon,
  Sparkles,
  Square,
  Sun,
  Terminal,
  Trash2,
  User,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import {AboutView} from './components/AboutView';
import {AiCodeReviewModal} from './components/AiCodeReviewModal';
import {CodeEditor} from './components/CodeEditor';
import {CommandPalette} from './components/CommandPalette';
import {ConceptModal} from './components/ConceptPopup';
import {ErrorHelperPanel} from './components/ErrorHelperPanel';
import {ExecutionTraceWorkbench} from './components/ExecutionTraceWorkbench';
import {HowItWorksView} from './components/HowItWorksView';
import {LearnView} from './components/LearnView';
import {MarkdownViewer} from './components/MarkdownViewer';
import {SettingsView} from './components/SettingsView';
import {VideoAcademyView} from './components/VideoAcademyView';
import {WelcomeScreen} from './components/WelcomeScreen';
import {
  TourStep,
  WELCOME_TOUR_STORAGE_KEY,
  WelcomeTour,
} from './components/WelcomeTour';
import {ZpAiPanel} from './components/ZpAiPanel';
import {ZpLogo} from './components/ZpLogo';
import {ZpConcept} from './data/concepts';
import {useZpAiChat} from './hooks/useZpAiChat';
import {AiIdeContext} from './types/ai';
import {ZpTraceEvent} from './types/trace';
import {ZpCommand} from './utils/commandRegistry';
import {parseZpDiagnosticLocation} from './utils/zpErrorHelper';

type AppView =
  | 'home'
  | 'editor'
  | 'learn'
  | 'how-it-works'
  | 'videos'
  | 'docs'
  | 'ai'
  | 'tests'
  | 'settings'
  | 'about';
type ThemeMode = 'dark' | 'light';
type PanelTab = 'output' | 'trace' | 'tokens' | 'ast' | 'check';
type RunMode = 'run' | 'trace' | 'tokens' | 'ast' | 'check';

interface ExampleFile {
  filename: string;
  name: string;
  code: string;
}

interface WorkspaceFile {
  id: string;
  filename: string;
  code: string;
  savedCode: string;
  origin: 'workspace' | 'example';
}

type OpenTab =
  | {id: 'welcome'; kind: 'welcome'; title: string}
  | {id: string; kind: 'zp'; title: string; fileId: string}
  | {id: string; kind: 'readonly'; title: string; repoPath: string};

interface RunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  mode: RunMode;
  filename: string;
  traceEvents?: ZpTraceEvent[];
  traceTruncated?: boolean;
}

interface TestSuiteResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const STORAGE_KEY = 'zp_ide_workspace_v1';
const THEME_STORAGE_KEY = 'zp_theme';

const DEFAULT_MAIN_FILE: WorkspaceFile = {
  id: 'ws-main',
  filename: 'main.zp',
  code: `// ZP — Your Logic. Your Language.\nsay("Hello World!");\n\nlet name = "Zunayed";\nsay(name);\n`,
  savedCode: '',
  origin: 'workspace',
};

const DEFAULT_NEW_FILE_CODE = `// New ZP file
say("Hello World!");
`;

const DOC_ITEMS = [
  {path: 'docs/SPECIFICATION.md', label: 'Language Specification'},
  {path: 'docs/ARCHITECTURE.md', label: 'C Architecture Guide'},
  {path: 'README.md', label: 'Getting Started & CLI'},
];

function normalizeZpName(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!cleaned) return 'untitled.zp';
  return cleaned.endsWith('.zp') ? cleaned : `${cleaned}.zp`;
}

export default function App() {
  /* Splash screen */
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [splashFading, setSplashFading] = useState<boolean>(false);

  /* Theme & editor preferences */
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved =
        localStorage.getItem(THEME_STORAGE_KEY) ??
        localStorage.getItem('zpscript_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });
  const [fontSize, setFontSize] = useState<13 | 14 | 15 | 16>(14);
  const [showLineNumbers, setShowLineNumbers] = useState<boolean>(true);
  const [highlightActiveLine, setHighlightActiveLine] = useState<boolean>(true);
  const [autoOpenTerminal, setAutoOpenTerminal] = useState<boolean>(true);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  /* Primary navigation view */
  const [view, setView] = useState<AppView>('home');
  const [aboutAnchor, setAboutAnchor] = useState<{
    target: 'top' | 'founder';
    nonce: number;
  } | null>(null);
  const [learnLaunch, setLearnLaunch] = useState<{
    lessonId?: string;
    code?: string;
    mode?: 'cards' | 'lesson' | 'tutorial';
    nonce: number;
  } | null>(null);
  const [activeConceptModal, setActiveConceptModal] = useState<ZpConcept | null>(null);

  /* Onboarding Tour, Mobile Drawer & Command Palette */
  const [tourOpen, setTourOpen] = useState<boolean>(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [mobileEditorPane, setMobileEditorPane] = useState<'editor' | 'terminal'>('editor');

  /* Sidebar & folder state (start collapsed on mobile so editor is immediately accessible) */
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 768,
  );
  const [foldersOpen, setFoldersOpen] = useState({
    workspace: true,
    examples: true,
    engine: false,
  });

  /* Repository data & structured docs */
  const [repoFiles, setRepoFiles] = useState<string[]>([]);
  const [repoContentCache, setRepoContentCache] = useState<Record<string, string>>({});
  const [activeDocPath, setActiveDocPath] = useState<string>('docs/SPECIFICATION.md');
  const [activeDocArticleId, setActiveDocArticleId] = useState<string | null>('what-is-zp');

  /* Workspace .zp files */
  const [files, setFiles] = useState<WorkspaceFile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WorkspaceFile[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return [DEFAULT_MAIN_FILE];
  });

  /* Open editor tabs (start directly on first workspace .zp file so Playground is ready) */
  const [tabs, setTabs] = useState<OpenTab[]>(() => {
    const first = files[0];
    return first
      ? [{id: `tab-${first.id}`, kind: 'zp', title: first.filename, fileId: first.id}]
      : [{id: 'welcome', kind: 'welcome', title: 'Welcome'}];
  });
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    const first = files[0];
    return first ? `tab-${first.id}` : 'welcome';
  });

  /* New file & rename state */
  const [isCreatingFile, setIsCreatingFile] = useState<boolean>(false);
  const [newFileNameInput, setNewFileNameInput] = useState<string>('');
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState<string>('');
  const [saveFeedback, setSaveFeedback] = useState<boolean>(false);

  /* Editor cursor, selection, jump & live trace highlight */
  const [cursor, setCursor] = useState<{line: number; column: number}>({line: 1, column: 1});
  const [selectedEditorCode, setSelectedEditorCode] = useState<string>('');
  const [jumpToLine, setJumpToLine] = useState<{line: number; nonce: number} | null>(null);
  const [traceLine, setTraceLine] = useState<number | null>(null);

  /* Resizable terminal state */
  const [terminalOpen, setTerminalOpen] = useState<boolean>(true);
  const [terminalHeight, setTerminalHeight] = useState<number>(220);
  const [panelTab, setPanelTab] = useState<PanelTab>('output');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [execStatusText, setExecStatusText] = useState<string>('Ready');
  const [execStateKind, setExecStateKind] = useState<'idle' | 'running' | 'ok' | 'error' | 'stopped'>('idle');
  const [resultsByMode, setResultsByMode] = useState<Partial<Record<RunMode, RunResult>>>({});
  const [runTransportError, setRunTransportError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  /* ZP AI Assistant state */
  const aiChat = useZpAiChat();
  const [aiSidebarOpen, setAiSidebarOpen] = useState<boolean>(false);
  const [aiSidebarWidth, setAiSidebarWidth] = useState<number>(350);
  const [proposedAiCode, setProposedAiCode] = useState<string | null>(null);

  /* Test suite state */
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<TestSuiteResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  /* Persist workspace files */
  useEffect(() => {
    try {
      const workspaceOnly = files.filter((f) => f.origin === 'workspace');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaceOnly));
    } catch {
      // ignore
    }
  }, [files]);

  /* Load initial examples & repository tree */
  useEffect(() => {
    const minDelay = new Promise<void>((resolve) => setTimeout(resolve, 480));

    const loadExamples = fetch('/api/examples')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.examples)) {
          const exList = data.examples as ExampleFile[];
          setFiles((prev) => {
            const existingIds = new Set(prev.map((f) => f.id));
            const additions: WorkspaceFile[] = exList
              .filter((ex) => !existingIds.has(`ex-${ex.filename}`))
              .map((ex) => ({
                id: `ex-${ex.filename}`,
                filename: ex.filename,
                code: ex.code,
                savedCode: ex.code,
                origin: 'example',
              }));
            return [...prev, ...additions];
          });
        }
      })
      .catch(() => {});

    const loadTree = fetch('/api/source-files')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.files)) {
          setRepoFiles(data.files);
        }
      })
      .catch(() => {});

    Promise.all([minDelay, loadExamples, loadTree]).then(() => {
      setSplashFading(true);
      setTimeout(() => {
        setShowSplash(false);
        try {
          if (!localStorage.getItem(WELCOME_TOUR_STORAGE_KEY)) {
            setTourOpen(true);
          }
        } catch {
          // ignore
        }
      }, 220);
    });
  }, []);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId],
  );

  const activeZpFile = useMemo(() => {
    if (!activeTab || activeTab.kind !== 'zp') return null;
    return files.find((f) => f.id === activeTab.fileId) ?? null;
  }, [activeTab, files]);

  const ensureRepoContent = useCallback(
    async (repoPath: string) => {
      if (repoContentCache[repoPath]) return;
      try {
        const res = await fetch(`/api/source-file?path=${encodeURIComponent(repoPath)}`);
        const data = await res.json();
        if (res.ok && typeof data.content === 'string') {
          setRepoContentCache((prev) => ({...prev, [repoPath]: data.content}));
        }
      } catch {
        setRepoContentCache((prev) => ({
          ...prev,
          [repoPath]: '// Unable to load file content.',
        }));
      }
    },
    [repoContentCache],
  );

  /* Preload all docs when entering Docs view so search spans all documents */
  useEffect(() => {
    if (view === 'docs') {
      DOC_ITEMS.forEach((d) => {
        void ensureRepoContent(d.path);
      });
    }
  }, [ensureRepoContent, view]);

  const openTab = useCallback((tab: OpenTab) => {
    setView('editor');
    setTabs((prev) => (prev.some((t) => t.id === tab.id) ? prev : [...prev, tab]));
    setActiveTabId(tab.id);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
      setMobileEditorPane('editor');
    }
  }, []);

  const closeTab = useCallback(
    (tabId: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      setTabs((prev) => {
        const idx = prev.findIndex((t) => t.id === tabId);
        const next = prev.filter((t) => t.id !== tabId);
        if (next.length === 0) {
          const fallback: OpenTab = {id: 'welcome', kind: 'welcome', title: 'Welcome'};
          setActiveTabId('welcome');
          return [fallback];
        }
        if (activeTabId === tabId) {
          const nextIdx = Math.max(0, idx - 1);
          setActiveTabId(next[nextIdx].id);
        }
        return next;
      });
    },
    [activeTabId],
  );

  const openZpFile = useCallback(
    (fileId: string) => {
      const target = files.find((f) => f.id === fileId);
      if (!target) return;
      openTab({
        id: `tab-${target.id}`,
        kind: 'zp',
        title: target.filename,
        fileId: target.id,
      });
    },
    [files, openTab],
  );

  const openRepoFile = useCallback(
    (repoPath: string) => {
      void ensureRepoContent(repoPath);
      const title = repoPath.split('/').pop() || repoPath;
      openTab({
        id: `readonly-${repoPath}`,
        kind: 'readonly',
        title,
        repoPath,
      });
    },
    [ensureRepoContent, openTab],
  );

  const enterPlayground = useCallback(
    (targetFileId?: string) => {
      if (targetFileId) {
        openZpFile(targetFileId);
        return;
      }
      if (activeZpFile) {
        setView('editor');
        return;
      }
      const fallback =
        files.find((f) => f.origin === 'workspace') ??
        files.find((f) => f.id === 'ex-hello.zp') ??
        files[0];
      if (fallback) {
        openZpFile(fallback.id);
      } else {
        setView('editor');
      }
    },
    [activeZpFile, files, openZpFile],
  );

  const runZpCode = useCallback(
    async (mode: RunMode = 'run', explicitFile?: WorkspaceFile | null) => {
      const targetFile = explicitFile ?? activeZpFile;
      if (!targetFile) {
        const fallback = files.find((f) => f.id === 'ex-hello.zp') ?? files[0];
        if (!fallback) return;
        openZpFile(fallback.id);
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setView('editor');
      if (autoOpenTerminal) {
        setTerminalOpen(true);
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          setMobileEditorPane('terminal');
        }
      }
      setPanelTab(
        mode === 'run'
          ? 'output'
          : mode === 'trace'
            ? 'trace'
            : mode === 'tokens'
              ? 'tokens'
              : mode === 'ast'
                ? 'ast'
                : 'check',
      );
      if (mode !== 'trace') {
        setTraceLine(null);
      }
      setIsRunning(true);
      setRunTransportError(null);
      setExecStateKind('running');
      setExecStatusText(
        mode === 'trace' ? `Tracing ${targetFile.filename}` : `Running ${targetFile.filename}`,
      );

      try {
        const res = await fetch('/api/run', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            code: targetFile.code,
            mode,
            filename: targetFile.filename,
          }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) {
          setRunTransportError(data.error || 'Execution failed.');
          setExecStateKind('error');
          setExecStatusText('Execution failed');
        } else {
          const result = data as RunResult;
          setResultsByMode((prev) => ({...prev, [mode]: result}));
          if (result.exitCode === 0) {
            setExecStateKind('ok');
            setExecStatusText(`Exit 0 · ${result.durationMs} ms`);
          } else {
            setExecStateKind('error');
            const diag = parseZpDiagnosticLocation(result.stderr);
            setExecStatusText(
              diag && diag.line !== null
                ? `${diag.category} · line ${diag.line}:${diag.column ?? 1}`
                : diag
                  ? diag.category
                  : `Exit ${result.exitCode}`,
            );
          }
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setExecStateKind('stopped');
          setExecStatusText('Stopped');
        } else {
          setRunTransportError('Could not reach the ZP backend server.');
          setExecStateKind('error');
          setExecStatusText('Server unreachable');
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsRunning(false);
      }
    },
    [activeZpFile, autoOpenTerminal, files, openZpFile],
  );

  const stopExecution = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsRunning(false);
      setExecStateKind('stopped');
      setExecStatusText('Stopped');
    }
  }, []);

  const handleSaveFile = useCallback(() => {
    if (!activeZpFile) return;
    setFiles((prev) =>
      prev.map((f) =>
        f.id === activeZpFile.id
          ? {...f, savedCode: f.code, origin: 'workspace'}
          : f,
      ),
    );
    setSaveFeedback(true);
    setTimeout(() => setSaveFeedback(false), 1400);
  }, [activeZpFile]);

  const handleDownloadZp = useCallback((file: WorkspaceFile) => {
    const blob = new Blob([file.code], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleCreateNewFile = useCallback(
    (rawName?: string) => {
      const existingNames = new Set(files.map((f) => f.filename));
      let candidate: string;
      if (rawName && rawName.trim()) {
        candidate = normalizeZpName(rawName);
      } else {
        let index = 1;
        while (existingNames.has(`program_${index}.zp`)) index++;
        candidate = `program_${index}.zp`;
      }

      if (existingNames.has(candidate)) {
        const base = candidate.replace(/\.zp$/, '');
        let suffix = 2;
        while (existingNames.has(`${base}_${suffix}.zp`)) suffix++;
        candidate = `${base}_${suffix}.zp`;
      }

      const newFile: WorkspaceFile = {
        id: `ws-${Date.now()}`,
        filename: candidate,
        code: DEFAULT_NEW_FILE_CODE,
        savedCode: DEFAULT_NEW_FILE_CODE,
        origin: 'workspace',
      };
      setFiles((prev) => [newFile, ...prev]);
      openTab({
        id: `tab-${newFile.id}`,
        kind: 'zp',
        title: newFile.filename,
        fileId: newFile.id,
      });
      setIsCreatingFile(false);
      setNewFileNameInput('');
    },
    [files, openTab],
  );

  const handleRenameSubmit = useCallback(
    (fileId: string) => {
      const trimmed = renameInput.trim();
      setRenamingFileId(null);
      if (!trimmed) return;
      const nextName = normalizeZpName(trimmed);
      setFiles((prev) =>
        prev.map((f) => (f.id === fileId ? {...f, filename: nextName} : f)),
      );
      setTabs((prev) =>
        prev.map((t) =>
          t.kind === 'zp' && t.fileId === fileId ? {...t, title: nextName} : t,
        ),
      );
    },
    [renameInput],
  );

  const handleDeleteWorkspaceFile = useCallback(
    (fileId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      closeTab(`tab-${fileId}`);
    },
    [closeTab],
  );

  const handleLocalFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const content = typeof reader.result === 'string' ? reader.result : '';
        const filename = normalizeZpName(file.name);
        const newFile: WorkspaceFile = {
          id: `ws-${Date.now()}`,
          filename,
          code: content,
          savedCode: content,
          origin: 'workspace',
        };
        setFiles((prev) => [newFile, ...prev]);
        openTab({
          id: `tab-${newFile.id}`,
          kind: 'zp',
          title: newFile.filename,
          fileId: newFile.id,
        });
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [openTab],
  );

  const handleResetWorkspace = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setFiles((prev) => [
      DEFAULT_MAIN_FILE,
      ...prev.filter((f) => f.origin === 'example'),
    ]);
    openTab({id: 'welcome', kind: 'welcome', title: 'Welcome'});
  }, [openTab]);

  const updateActiveCode = useCallback(
    (nextCode: string) => {
      if (!activeZpFile) return;
      setFiles((prev) =>
        prev.map((f) => (f.id === activeZpFile.id ? {...f, code: nextCode} : f)),
      );
    },
    [activeZpFile],
  );

  const runTestSuite = useCallback(async () => {
    setView('tests');
    setIsTesting(true);
    try {
      const res = await fetch('/api/tests/run', {method: 'POST'});
      const data = (await res.json()) as TestSuiteResult;
      setTestResult(data);
    } catch {
      setTestResult({
        exitCode: 1,
        stdout: '',
        stderr: 'Failed to connect to backend test runner.',
      });
    } finally {
      setIsTesting(false);
    }
  }, []);

  const openCodeInEditor = useCallback(
    (rawFilename: string, code: string) => {
      const filename = normalizeZpName(rawFilename);
      const existing = files.find(
        (f) => f.origin === 'workspace' && f.filename === filename,
      );
      if (existing) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === existing.id ? {...f, code, savedCode: code} : f,
          ),
        );
        openTab({
          id: `tab-${existing.id}`,
          kind: 'zp',
          title: existing.filename,
          fileId: existing.id,
        });
        return;
      }
      const newFile: WorkspaceFile = {
        id: `ws-${Date.now()}`,
        filename,
        code,
        savedCode: code,
        origin: 'workspace',
      };
      setFiles((prev) => [newFile, ...prev]);
      openTab({
        id: `tab-${newFile.id}`,
        kind: 'zp',
        title: newFile.filename,
        fileId: newFile.id,
      });
    },
    [files, openTab],
  );

  const launchPlayground = useCallback((lessonId: string | undefined, code: string) => {
    setLearnLaunch({lessonId, code, nonce: Date.now()});
    setView('learn');
  }, []);

  /* Global keyboard shortcuts (Ctrl+K Command Palette, Ctrl+Shift+A AI Sidebar, Ctrl+B sidebar, Ctrl+` terminal, Escape drawer) */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileNavOpen) {
        setMobileNavOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (view === 'editor') {
          setAiSidebarOpen((v) => !v);
        } else {
          setView('ai');
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '`') {
        e.preventDefault();
        setTerminalOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen, view]);

  /* Terminal & AI Sidebar drag resize */
  const startTerminalResize = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const startY = e.clientY;
      const startH = terminalHeight;

      const onMove = (ev: MouseEvent) => {
        const delta = startY - ev.clientY;
        const maxH = Math.max(240, window.innerHeight * 0.65);
        setTerminalHeight(Math.max(120, Math.min(maxH, startH + delta)));
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [terminalHeight],
  );

  const startAiSidebarResize = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startW = aiSidebarWidth;

      const onMove = (ev: MouseEvent) => {
        const delta = startX - ev.clientX;
        setAiSidebarWidth(Math.max(280, Math.min(520, startW + delta)));
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [aiSidebarWidth],
  );

  const currentModeForPanel: RunMode =
    panelTab === 'output'
      ? 'run'
      : panelTab === 'trace'
        ? 'trace'
        : panelTab === 'tokens'
          ? 'tokens'
          : panelTab === 'ast'
            ? 'ast'
            : 'check';
  const currentPanelResult = resultsByMode[currentModeForPanel] ?? null;
  const outputResult = resultsByMode.run ?? null;
  const traceResult = resultsByMode.trace ?? null;
  const activeDiagnostic = outputResult?.stderr
    ? parseZpDiagnosticLocation(outputResult.stderr)
    : null;

  const ideContext: AiIdeContext = useMemo(
    () => ({
      filename: activeZpFile?.filename,
      selectedCode: selectedEditorCode || undefined,
      fileCode: activeZpFile?.code,
      lastError: outputResult?.stderr || undefined,
      docTopic: view === 'docs' && activeDocArticleId ? activeDocArticleId : undefined,
    }),
    [activeZpFile, selectedEditorCode, outputResult, view, activeDocArticleId],
  );

  const handleAskAiPrompt = useCallback(
    (prompt: string, customCtx?: AiIdeContext) => {
      if (view === 'editor') {
        setAiSidebarOpen(true);
      } else {
        setView('ai');
      }
      void aiChat.sendMessage(prompt, customCtx ?? ideContext);
    },
    [aiChat, ideContext, view],
  );

  const handleAskAiSelection = useCallback(
    (action: 'explain' | 'fix', snippet: string) => {
      setAiSidebarOpen(true);
      const prompt =
        action === 'explain'
          ? `Explain what this selected ZP code does step by step:\n\n\`\`\`zp\n${snippet}\n\`\`\``
          : `Help me check, fix, or improve this selected ZP code:\n\n\`\`\`zp\n${snippet}\n\`\`\``;
      void aiChat.sendMessage(prompt, {
        ...ideContext,
        selectedCode: snippet,
      });
    },
    [aiChat, ideContext],
  );

  const handleAskAiError = useCallback(
    (stderr: string) => {
      setAiSidebarOpen(true);
      void aiChat.sendMessage(
        `Please explain this ZP interpreter error clearly and show me how to fix it in my code.`,
        {
          ...ideContext,
          lastError: stderr,
        },
      );
    },
    [aiChat, ideContext],
  );

  const handlePrepareTourStep = useCallback(
    (step: TourStep) => {
      if (step.requiresEditor) {
        enterPlayground();
      }
      if (step.requiresTerminal) {
        setTerminalOpen(true);
      }
      if (step.requiresSidebar) {
        setSidebarOpen(true);
      }
    },
    [enterPlayground],
  );

  const commands: ZpCommand[] = useMemo(
    () => [
      {
        id: 'run-program',
        label: 'Run Active Program',
        category: 'Execution',
        shortcut: 'Ctrl+Enter',
        keywords: ['execute', 'play', 'run', 'zp'],
        execute: () => void runZpCode('run'),
      },
      {
        id: 'trace-program',
        label: 'Trace Execution & Variables',
        category: 'Execution',
        keywords: ['debug', 'trace', 'step', 'variables', 'visualizer'],
        execute: () => {
          enterPlayground();
          setTerminalOpen(true);
          setPanelTab('trace');
          void runZpCode('trace');
        },
      },
      {
        id: 'open-variable-visualizer',
        label: 'Open Variable Visualizer Panel',
        category: 'Execution',
        keywords: ['variables', 'scope', 'inspector'],
        execute: () => {
          enterPlayground();
          setTerminalOpen(true);
          setPanelTab('trace');
        },
      },
      {
        id: 'new-file',
        label: 'Create New .zp File',
        category: 'Files',
        keywords: ['new', 'file', 'create'],
        execute: () => handleCreateNewFile(),
      },
      {
        id: 'open-local',
        label: 'Open Local .zp File',
        category: 'Files',
        keywords: ['upload', 'import', 'disk'],
        execute: () => fileInputRef.current?.click(),
      },
      {
        id: 'save-file',
        label: 'Save Active File',
        category: 'Files',
        shortcut: 'Ctrl+S',
        disabled: !activeZpFile,
        execute: () => handleSaveFile(),
      },
      {
        id: 'toggle-sidebar',
        label: 'Toggle File Explorer',
        category: 'Navigation',
        shortcut: 'Ctrl+B',
        execute: () => {
          setView('editor');
          setSidebarOpen((v) => !v);
        },
      },
      {
        id: 'toggle-terminal',
        label: 'Toggle Output Terminal',
        category: 'Navigation',
        shortcut: 'Ctrl+`',
        execute: () => {
          setView('editor');
          setTerminalOpen((v) => !v);
        },
      },
      {
        id: 'toggle-ai-sidebar',
        label: 'Toggle ZP AI Assistant Sidebar',
        category: 'AI Assistant',
        shortcut: 'Ctrl+Shift+A',
        keywords: ['ai', 'gemini', 'assistant', 'copilot', 'bangla'],
        execute: () => {
          enterPlayground();
          setAiSidebarOpen((v) => !v);
        },
      },
      {
        id: 'open-ai-workspace',
        label: 'Open Full-Screen ZP AI Workspace',
        category: 'AI Assistant',
        keywords: ['ai', 'chat', 'assistant'],
        execute: () => setView('ai'),
      },
      {
        id: 'explain-error-ai',
        label: 'Ask ZP AI to Explain Latest Error',
        category: 'AI Assistant',
        disabled: !outputResult?.stderr,
        execute: () => {
          if (outputResult?.stderr) handleAskAiError(outputResult.stderr);
        },
      },
      {
        id: 'nav-home',
        label: 'Open Home',
        category: 'Navigation',
        execute: () => setView('home'),
      },
      {
        id: 'nav-playground',
        label: 'Open Code Playground',
        category: 'Navigation',
        execute: () => enterPlayground(),
      },
      {
        id: 'nav-learn',
        label: 'Open Learn ZP',
        category: 'Navigation',
        execute: () => setView('learn'),
      },
      {
        id: 'nav-how-it-works',
        label: 'Open How It Works (Live Execution Animation)',
        category: 'Navigation',
        execute: () => setView('how-it-works'),
      },
      {
        id: 'nav-videos',
        label: 'Open Video Academy',
        category: 'Navigation',
        execute: () => setView('videos'),
      },
      {
        id: 'nav-docs',
        label: 'Open Documentation',
        category: 'Navigation',
        execute: () => setView('docs'),
      },
      {
        id: 'nav-tests',
        label: 'Open C11 Test Suite',
        category: 'Navigation',
        execute: () => setView('tests'),
      },
      {
        id: 'nav-settings',
        label: 'Open Settings',
        category: 'Navigation',
        execute: () => setView('settings'),
      },
      {
        id: 'nav-about',
        label: 'Open About ZP',
        category: 'Navigation',
        execute: () => {
          setView('about');
          setAboutAnchor({target: 'top', nonce: Date.now()});
        },
      },
      {
        id: 'nav-founder',
        label: 'Meet the Founder (Md Zunayed Hossain Patowari)',
        category: 'Navigation',
        execute: () => {
          setView('about');
          setAboutAnchor({target: 'founder', nonce: Date.now()});
        },
      },
      {
        id: 'toggle-theme',
        label: `Switch to ${theme === 'dark' ? 'Soft Green Light' : 'Forest Developer Dark'} Theme`,
        category: 'Appearance',
        keywords: ['dark', 'light', 'theme', 'green'],
        execute: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      },
      {
        id: 'restart-tour',
        label: 'Restart Interactive Welcome Tour',
        category: 'Help',
        keywords: ['tour', 'onboarding', 'guide', 'help'],
        execute: () => setTourOpen(true),
      },
    ],
    [
      activeZpFile,
      enterPlayground,
      handleAskAiError,
      handleCreateNewFile,
      handleSaveFile,
      outputResult,
      runZpCode,
      theme,
    ],
  );

  const parsedTestLines = useMemo(() => {
    return (testResult?.stdout || '')
      .split('\n')
      .filter((line) => line.trim().startsWith('[PASS]') || line.trim().startsWith('[FAIL]'))
      .map((line) => {
        const trimmed = line.trim();
        return {
          passed: trimmed.startsWith('[PASS]'),
          label: trimmed.replace(/^\[(PASS|FAIL)\]\s*/, ''),
        };
      });
  }, [testResult]);

  const workspaceFiles = files.filter((f) => f.origin === 'workspace');
  const exampleFiles = files.filter((f) => f.origin === 'example');
  const cSourceFiles = repoFiles.filter((p) => p.startsWith('src/') || p === 'Makefile');

  const recentItems = useMemo(
    () =>
      files.slice(0, 5).map((f) => ({
        id: f.id,
        filename: f.filename,
        folder: f.origin === 'example' ? 'examples/' : 'workspace/',
      })),
    [files],
  );

  const activeLineCount = activeZpFile ? activeZpFile.code.split('\n').length : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)] overflow-hidden select-none relative">
        {/* Hidden input for Open Local .zp File */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".zp,.txt"
          onChange={handleLocalFileUpload}
          className="hidden"
        />

        {/* Splash Screen with Prominent Official ZP Logo */}
        {showSplash && (
          <div
            aria-label="Loading ZP"
            className={`fixed inset-0 z-50 bg-[var(--bg-app)] px-6 flex flex-col items-center justify-center gap-6 transition-opacity duration-200 ${
              splashFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <ZpLogo size={196} className="max-sm:!w-[136px] max-sm:!h-[136px]" />
            <div className="text-center space-y-1.5">
              <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                ZP
              </div>
              <div className="text-sm font-medium text-[var(--accent-deep-green)] dark:text-[var(--text-secondary)]">
                The Programming Language
              </div>
              <div className="text-xs text-[var(--text-muted)] pt-0.5">
                Your Logic. Your Language. · v0.1.0
              </div>
            </div>
            <div className="w-44 h-0.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
              <div className="h-full w-20 bg-[var(--accent-green)] animate-zp-splash-bar" />
            </div>
          </div>
        )}

        {/* A. Main Application Header (56px mobile, 60px desktop) */}
        <header className="shrink-0 bg-[var(--bg-header)] border-b border-[var(--border-subtle)] z-30">
          <div className="h-[56px] lg:h-[60px] px-2.5 sm:px-4 flex items-center justify-between gap-2">
            {/* Left: Mobile Menu Button, Desktop Explorer Toggle, Official Logo, Wordmark, Primary Views (lg+) */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileNavOpen}
                className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-md text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-subtle)] transition-colors shrink-0 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>

              {view === 'editor' && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen((v) => !v)}
                  title="Toggle Explorer (Ctrl+B)"
                  aria-label="Toggle Explorer"
                  className="hidden md:inline-flex p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors shrink-0 cursor-pointer"
                >
                  <PanelLeft className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setView('home')}
                aria-label="ZP Home"
                title="ZP — Home"
                className="inline-flex items-center justify-center rounded-md px-0.5 py-0.5 shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-green)]/40"
              >
                <ZpLogo
                  size={48}
                  className="max-sm:!w-10 max-sm:!h-10 max-lg:!w-11 max-lg:!h-11"
                />
              </button>

              {view === 'editor' && activeZpFile && (
                <span className="hidden 2xl:inline-flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] truncate">
                  <span>/</span>
                  <span className="text-[var(--text-primary)] truncate">
                    {activeZpFile.filename}
                  </span>
                </span>
              )}

              <span className="hidden lg:inline-block h-4 w-px bg-[var(--border-strong)] ml-1.5 mr-1" />

              {/* Clean View Navigation (Desktop) */}
              <nav className="hidden lg:flex items-center gap-0.5">
                {(
                  [
                    {id: 'home', label: 'Home'},
                    {id: 'editor', label: 'Playground'},
                    {id: 'learn', label: 'Learn ZP'},
                    {id: 'how-it-works', label: 'How It Works'},
                    {id: 'videos', label: 'Videos', xlLabel: 'Video Academy'},
                    {id: 'docs', label: 'Docs', xlLabel: 'Documentation'},
                    {id: 'ai', label: 'ZP AI'},
                    {id: 'about', label: 'About'},
                    {id: 'founder', label: 'Founder'},
                  ] as const
                ).map((item) => {
                  const active =
                    item.id === 'founder'
                      ? view === 'about' && aboutAnchor?.target === 'founder'
                      : item.id === 'about'
                        ? view === 'about' && aboutAnchor?.target !== 'founder'
                        : view === item.id;
                  const isZpAi = item.id === 'ai';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-tour={item.id === 'learn' ? 'nav-learn' : undefined}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        if (item.id === 'founder') {
                          setView('about');
                          setAboutAnchor({target: 'founder', nonce: Date.now()});
                        } else if (item.id === 'about') {
                          setView('about');
                          setAboutAnchor({target: 'top', nonce: Date.now()});
                        } else if (item.id === 'editor') {
                          enterPlayground();
                        } else {
                          setView(item.id);
                        }
                      }}
                      className={
                        isZpAi
                          ? `inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded text-[11.5px] xl:text-xs font-semibold tracking-[-0.01em] text-[#16803C] dark:text-[#7AD99A] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16803C]/40 dark:focus-visible:ring-[#7AD99A]/40 ${
                              active
                                ? 'bg-[#EAF5EC] dark:bg-[#203B2B]'
                                : 'hover:bg-[#EAF5EC] dark:hover:bg-[#203B2B]'
                            }`
                          : `px-2 xl:px-2.5 py-1.5 rounded text-[11.5px] xl:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                            }`
                      }
                    >
                      {isZpAi && (
                        <Sparkles
                          className="w-3.5 h-3.5 shrink-0 text-[#16803C] dark:text-[#7AD99A]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )}
                      {'xlLabel' in item ? (
                        <>
                          <span className="hidden 2xl:inline">{item.xlLabel}</span>
                          <span className="2xl:hidden">{item.label}</span>
                        </>
                      ) : (
                        item.label
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Right: Run/Stop, Save, Terminal, AI Sidebar, Command Palette, Tests, Settings, Theme */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {view === 'editor' && (
                <>
                  {isRunning ? (
                    <button
                      type="button"
                      onClick={stopExecution}
                      className="h-9 md:h-8 inline-flex items-center gap-1.5 px-3 rounded text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-tour="run-button"
                      onClick={() => void runZpCode('run')}
                      title="Run Program (Ctrl+Enter)"
                      className="h-9 md:h-8 inline-flex items-center gap-1.5 px-3 sm:px-3.5 rounded text-xs font-semibold bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Run</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSaveFile}
                    disabled={!activeZpFile}
                    title="Save File (Ctrl+S)"
                    className="hidden md:inline-flex h-8 items-center gap-1.5 px-2.5 sm:px-3 rounded text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {saveFeedback ? (
                      <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    ) : (
                      <Save className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    )}
                    <span className="hidden sm:inline">{saveFeedback ? 'Saved' : 'Save'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTerminalOpen((v) => !v)}
                    title="Toggle Terminal (Ctrl+`)"
                    className={`hidden md:inline-flex h-8 w-8 items-center justify-center rounded border transition-colors shrink-0 cursor-pointer ${
                      terminalOpen
                        ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <PanelBottom className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setAiSidebarOpen((v) => !v)}
                    title="Toggle ZP AI Sidebar (Ctrl+Shift+A)"
                    aria-label="Toggle ZP AI Sidebar"
                    className={`h-9 md:h-8 inline-flex items-center gap-1.5 px-2.5 rounded border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      aiSidebarOpen
                        ? 'border-[var(--accent-green)]/45 bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    <span className="hidden xl:inline">ZP AI</span>
                  </button>
                </>
              )}

              {view !== 'editor' && view !== 'ai' && (
                <button
                  type="button"
                  onClick={() => setView('ai')}
                  className="lg:hidden h-9 inline-flex items-center gap-1.5 px-2.5 rounded border border-[#16803C]/25 dark:border-[#7AD99A]/25 bg-[#EAF5EC]/70 dark:bg-[#203B2B]/70 text-xs font-semibold text-[#16803C] dark:text-[#7AD99A] transition-colors shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>ZP AI</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                title="Command Palette (Ctrl+K)"
                aria-label="Command Palette"
                className="hidden sm:inline-flex h-9 lg:h-8 items-center gap-1.5 px-2.5 lg:px-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors shrink-0 cursor-pointer"
              >
                <Command className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline font-mono text-[11px] text-[var(--text-muted)]">
                  Ctrl+K
                </span>
              </button>

              <button
                type="button"
                onClick={() => setView('tests')}
                title="C11 Test Suite"
                aria-label="Test Suite"
                className={`hidden lg:inline-flex h-8 w-8 items-center justify-center rounded transition-colors shrink-0 cursor-pointer ${
                  view === 'tests'
                    ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setView('settings')}
                title="Settings"
                aria-label="Settings"
                className={`hidden lg:inline-flex h-8 w-8 items-center justify-center rounded transition-colors shrink-0 cursor-pointer ${
                  view === 'settings'
                    ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <SettingsIcon className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                title={`Switch to ${theme === 'dark' ? 'Soft Green Light' : 'Forest Developer Dark'} Mode`}
                aria-label="Toggle theme"
                className="h-9 w-9 lg:h-8 lg:w-8 inline-flex items-center justify-center rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors shrink-0 cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Slide-Out Navigation Drawer (<lg) */}
        <div
          className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-200 ${
            mobileNavOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
          aria-hidden={!mobileNavOpen}
        >
          <div
            onClick={() => setMobileNavOpen(false)}
            className="absolute inset-0 bg-[#070f0b]/50"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="ZP Navigation Menu"
            className={`relative h-full w-[285px] max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
              mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="h-[56px] px-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setView('home');
                  setMobileNavOpen(false);
                }}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer"
              >
                <ZpLogo size={34} />
                <div className="text-left leading-tight">
                  <div className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
                    ZP
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Your Logic. Your Language.
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="h-10 w-10 inline-flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {(
                [
                  {id: 'home', label: 'Home', icon: Home},
                  {id: 'editor', label: 'Playground', icon: Terminal},
                  {id: 'learn', label: 'Learn ZP', icon: BookOpen},
                  {id: 'how-it-works', label: 'How It Works', icon: Cpu},
                  {id: 'videos', label: 'Video Academy', icon: Video},
                  {id: 'docs', label: 'Documentation', icon: FileText},
                  {id: 'ai', label: 'ZP AI', icon: Sparkles},
                  {id: 'tests', label: 'Tests', icon: FlaskConical},
                  {id: 'settings', label: 'Settings', icon: SettingsIcon},
                  {id: 'about', label: 'About', icon: Info},
                  {id: 'founder', label: 'Founder', icon: User},
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active =
                  item.id === 'founder'
                    ? view === 'about' && aboutAnchor?.target === 'founder'
                    : item.id === 'about'
                      ? view === 'about' && aboutAnchor?.target !== 'founder'
                      : view === item.id;
                const isZpAi = item.id === 'ai';
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-tour={item.id === 'learn' ? 'nav-learn' : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      if (item.id === 'founder') {
                        setView('about');
                        setAboutAnchor({target: 'founder', nonce: Date.now()});
                      } else if (item.id === 'about') {
                        setView('about');
                        setAboutAnchor({target: 'top', nonce: Date.now()});
                      } else if (item.id === 'editor') {
                        enterPlayground();
                      } else {
                        setView(item.id);
                      }
                      setMobileNavOpen(false);
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-md flex items-center gap-3 text-sm transition-colors cursor-pointer ${
                      isZpAi
                        ? active
                          ? 'bg-[#EAF5EC] dark:bg-[#203B2B] text-[#16803C] dark:text-[#7AD99A] font-semibold'
                          : 'text-[#16803C] dark:text-[#7AD99A] hover:bg-[#EAF5EC] dark:hover:bg-[#203B2B] font-semibold'
                        : active
                          ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isZpAi
                          ? 'text-[#16803C] dark:text-[#7AD99A]'
                          : active
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--border-subtle)] bg-[var(--bg-app)] space-y-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setCommandPaletteOpen(true);
                }}
                className="w-full min-h-[42px] px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Command className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                  <span>Command Palette</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">Search</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                className="w-full min-h-[42px] px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {theme === 'dark' ? (
                    <Sun className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                  )}
                  <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </span>
              </button>
            </div>
          </aside>
        </div>

        {/* Main Workspace Router */}
        {view === 'home' ? (
          <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[var(--bg-surface)]">
            <WelcomeScreen
              recentFiles={recentItems}
              onStartCoding={() => enterPlayground('ws-main')}
              onNewFile={() => handleCreateNewFile()}
              onOpenLocalFile={() => fileInputRef.current?.click()}
              onOpenRecent={(id) => openZpFile(id)}
              onOpenLearn={() => {
                setLearnLaunch({mode: 'cards', nonce: Date.now()});
                setView('learn');
              }}
              onOpenHowItWorks={() => setView('how-it-works')}
              onOpenVideos={() => setView('videos')}
              onOpenDocs={() => setView('docs')}
              onViewExamples={() => {
                setFoldersOpen((f) => ({...f, examples: true}));
                const hello = files.find((f) => f.id === 'ex-hello.zp') ?? files[0];
                enterPlayground(hello?.id);
              }}
              onOpenConceptModal={setActiveConceptModal}
            />
          </main>
        ) : view === 'how-it-works' ? (
          <HowItWorksView
            onOpenConceptModal={setActiveConceptModal}
            onStartLearning={() => {
              setLearnLaunch({mode: 'tutorial', nonce: Date.now()});
              setView('learn');
            }}
            onOpenPlayground={() => enterPlayground()}
          />
        ) : view === 'learn' ? (
          <LearnView
            fontSize={fontSize}
            showLineNumbers={showLineNumbers}
            highlightActiveLine={highlightActiveLine}
            externalLaunch={learnLaunch}
            onOpenInEditor={openCodeInEditor}
            onOpenConceptModal={setActiveConceptModal}
          />
        ) : view === 'videos' ? (
          <VideoAcademyView
            onTryInPlayground={launchPlayground}
            onOpenInEditor={openCodeInEditor}
          />
        ) : view === 'docs' ? (
          <MarkdownViewer
            docs={DOC_ITEMS}
            activeDocPath={activeDocPath}
            onSelectDoc={(p) => setActiveDocPath(p)}
            content={repoContentCache[activeDocPath] ?? 'Loading documentation...'}
            allContents={repoContentCache}
            activeArticleId={activeDocArticleId}
            onSelectArticle={setActiveDocArticleId}
            onTryCodeInPlayground={(fn, code) => openCodeInEditor(fn, code)}
            onNavigateTarget={(target, topic) => {
              if (target === 'about') {
                setView('about');
                setAboutAnchor({target: 'top', nonce: Date.now()});
              } else if (target === 'founder') {
                setView('about');
                setAboutAnchor({target: 'founder', nonce: Date.now()});
              } else if (target === 'how-it-works') {
                setView('how-it-works');
              } else if (target === 'tests') {
                setView('tests');
              } else if (target === 'ai') {
                if (topic) {
                  handleAskAiPrompt(`Explain "${topic}" in ZP with clear beginner examples.`, {
                    docTopic: topic,
                  });
                } else {
                  setView('ai');
                }
              }
            }}
          />
        ) : view === 'ai' ? (
          <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[var(--bg-surface)]">
            <ZpAiPanel
              mode="fullscreen"
              chat={aiChat}
              ideContext={ideContext}
              onRequestApplyCode={(code) => setProposedAiCode(code)}
            />
          </main>
        ) : view === 'settings' ? (
          <SettingsView
            theme={theme}
            onChangeTheme={setTheme}
            fontSize={fontSize}
            onChangeFontSize={setFontSize}
            showLineNumbers={showLineNumbers}
            onToggleLineNumbers={setShowLineNumbers}
            highlightActiveLine={highlightActiveLine}
            onToggleActiveLine={setHighlightActiveLine}
            autoOpenTerminal={autoOpenTerminal}
            onToggleAutoOpenTerminal={setAutoOpenTerminal}
            onImportLocalFile={() => fileInputRef.current?.click()}
            onDownloadActiveFile={
              activeZpFile ? () => handleDownloadZp(activeZpFile) : null
            }
            activeFilename={activeZpFile ? activeZpFile.filename : null}
            onResetWorkspace={handleResetWorkspace}
            onRestartTour={() => setTourOpen(true)}
          />
      ) : view === 'about' ? (
        <AboutView scrollToSection={aboutAnchor} />
      ) : view === 'tests' ? (
        <main className="flex-1 overflow-y-auto bg-[var(--bg-surface)] px-4 sm:px-10 py-6 sm:py-10">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3.5">
                <ZpLogo size={50} className="max-sm:!w-10 max-sm:!h-10" />
                <div>
                  <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                    Test Suite
                  </h1>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Runs <code className="font-mono">tests/run_tests.py</code> against{' '}
                    <code className="font-mono">build/zp</code>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void runTestSuite()}
                disabled={isTesting}
                className="min-h-[40px] sm:min-h-0 h-10 sm:h-8 inline-flex items-center gap-1.5 px-4 sm:px-3.5 rounded text-xs font-semibold bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{isTesting ? 'Running...' : 'Run All Tests'}</span>
              </button>
            </div>

            {!testResult ? (
              <div className="py-12 text-center space-y-2 border border-[var(--border-subtle)] rounded bg-[var(--bg-app)]">
                <FlaskConical className="w-5 h-5 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs text-[var(--text-secondary)]">
                  Execute the automated Python suite to verify all 21 C interpreter test cases.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {parsedTestLines.length > 0 && (
                  <div className="border border-[var(--border-subtle)] rounded divide-y divide-[var(--border-subtle)]">
                    {parsedTestLines.map((item) => (
                      <div
                        key={item.label}
                        className="px-4 py-2 flex items-center justify-between text-xs"
                      >
                        <span className="font-mono text-[var(--text-primary)]">
                          {item.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            item.passed
                              ? 'text-[var(--accent-text)]'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {item.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{item.passed ? 'PASS' : 'FAIL'}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <pre className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] font-mono text-xs leading-5 text-[var(--text-primary)] whitespace-pre-wrap overflow-x-auto">
                  {testResult.stdout}
                  {testResult.stderr}
                </pre>
              </div>
            )}
          </div>
        </main>
      ) : (
        /* Editor Workspace View */
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          {/* E. Compact File Explorer Sidebar */}
          {sidebarOpen && (
            <>
              <div
                onClick={() => setSidebarOpen(false)}
                className="md:hidden fixed inset-0 bg-black/40 z-10"
                aria-hidden="true"
              />
              <aside
                data-tour="file-explorer"
                className="w-64 md:w-60 shrink-0 bg-[var(--bg-app)] border-r border-[var(--border-subtle)] flex flex-col min-h-0 overflow-hidden z-20 max-md:absolute max-md:left-0 max-md:top-0 max-md:bottom-0 max-md:shadow-xl"
              >
                <div className="h-10 md:h-9 px-3 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    Explorer
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setIsCreatingFile(true)}
                      title="New .zp File"
                      aria-label="New .zp File"
                      className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 p-1.5 md:p-1 flex items-center justify-center rounded text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title="Open Local .zp File"
                      aria-label="Open Local .zp File"
                      className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 p-1.5 md:p-1 flex items-center justify-center rounded text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidebarOpen(false)}
                      title="Close Explorer"
                      aria-label="Close Explorer"
                      className="md:hidden min-w-[32px] min-h-[32px] p-1.5 flex items-center justify-center rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isCreatingFile && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCreateNewFile(newFileNameInput);
                    }}
                    className="p-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={newFileNameInput}
                      onChange={(e) => setNewFileNameInput(e.target.value)}
                      placeholder="filename.zp"
                      className="w-full px-2 py-1 rounded bg-[var(--bg-app)] border border-[var(--border-strong)] focus:border-[var(--accent-green)] text-xs font-mono text-[var(--text-primary)] focus:outline-none transition-colors"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingFile(false);
                          setNewFileNameInput('');
                        }}
                        className="px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-2.5 py-0.5 rounded text-[11px] font-medium bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white transition-colors cursor-pointer"
                      >
                        Create
                      </button>
                    </div>
                  </form>
                )}

                <div className="flex-1 overflow-y-auto py-1.5 text-xs">
                  {/* workspace/ folder */}
                  <button
                    type="button"
                    onClick={() =>
                      setFoldersOpen((f) => ({...f, workspace: !f.workspace}))
                    }
                    className="w-full px-2.5 py-1.5 flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {foldersOpen.workspace ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <Folder className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-medium">workspace</span>
                  </button>

                  {foldersOpen.workspace && (
                    <div className="mb-1">
                      {workspaceFiles.map((f) => {
                        const isSelected = activeZpFile?.id === f.id;
                        const isRenaming = renamingFileId === f.id;

                        if (isRenaming) {
                          return (
                            <form
                              key={f.id}
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleRenameSubmit(f.id);
                              }}
                              className="pl-7 pr-2.5 py-1"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={renameInput}
                                onChange={(e) => setRenameInput(e.target.value)}
                                onBlur={() => handleRenameSubmit(f.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') setRenamingFileId(null);
                                }}
                                className="w-full px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--accent-green)] font-mono text-xs text-[var(--text-primary)] focus:outline-none"
                              />
                            </form>
                          );
                        }

                        return (
                          <div
                            key={f.id}
                            onClick={() => openZpFile(f.id)}
                            onDoubleClick={() => {
                              setRenamingFileId(f.id);
                              setRenameInput(f.filename);
                            }}
                            className={`group pl-7 pr-2.5 py-1.5 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--accent-soft-bg)] text-[var(--text-primary)] font-medium'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileCode2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected
                                    ? 'text-[var(--accent-text)]'
                                    : 'opacity-75'
                                }`}
                              />
                              <span className="font-mono truncate">{f.filename}</span>
                            </div>
                            <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                              <button
                                type="button"
                                title="Rename"
                                aria-label={`Rename ${f.filename}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRenamingFileId(f.id);
                                  setRenameInput(f.filename);
                                }}
                                className="min-w-[30px] min-h-[30px] md:min-w-0 md:min-h-0 p-1.5 md:p-0.5 flex items-center justify-center hover:text-[var(--text-primary)]"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              {workspaceFiles.length > 1 && (
                                <button
                                  type="button"
                                  title="Delete"
                                  aria-label={`Delete ${f.filename}`}
                                  onClick={(e) => handleDeleteWorkspaceFile(f.id, e)}
                                  className="min-w-[30px] min-h-[30px] md:min-w-0 md:min-h-0 p-1.5 md:p-0.5 flex items-center justify-center hover:text-rose-500"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* examples/ folder */}
                  <button
                    type="button"
                    onClick={() =>
                      setFoldersOpen((f) => ({...f, examples: !f.examples}))
                    }
                    className="w-full px-2.5 py-1.5 flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {foldersOpen.examples ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <Folder className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-medium">examples</span>
                  </button>

                  {foldersOpen.examples && (
                    <div className="mb-1">
                      {exampleFiles.map((f) => {
                        const isSelected = activeZpFile?.id === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => openZpFile(f.id)}
                            className={`w-full pl-7 pr-2.5 py-1.5 flex items-center gap-2 text-left cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--accent-soft-bg)] text-[var(--text-primary)] font-medium'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            <Code2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSelected
                                  ? 'text-[var(--accent-text)]'
                                  : 'opacity-75'
                              }`}
                            />
                            <span className="font-mono truncate">{f.filename}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* engine/src/ folder */}
                  <button
                    type="button"
                    onClick={() =>
                      setFoldersOpen((f) => ({...f, engine: !f.engine}))
                    }
                    className="w-full px-2.5 py-1.5 flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {foldersOpen.engine ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <Folder className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-medium">engine/src</span>
                  </button>

                  {foldersOpen.engine && (
                    <div className="mb-1">
                      {cSourceFiles.map((repoPath) => {
                        const isSelected =
                          activeTab?.kind === 'readonly' && activeTab.repoPath === repoPath;
                        const label = repoPath.replace(/^src\//, '');
                        return (
                          <button
                            key={repoPath}
                            type="button"
                            onClick={() => openRepoFile(repoPath)}
                            className={`w-full pl-7 pr-2.5 py-1.5 flex items-center gap-2 text-left font-mono cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--accent-soft-bg)] text-[var(--text-primary)] font-medium'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            <span
                              className={`text-[10px] w-3 shrink-0 ${
                                isSelected
                                  ? 'text-[var(--accent-text)]'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              C
                            </span>
                            <span className="truncate">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </aside>
            </>
          )}

          {/* Center Editor + Resizable Terminal */}
          <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-[var(--bg-surface)]">
            {/* Unified Architectural Tab Strip */}
            <div className="h-10 md:h-9 shrink-0 bg-[var(--bg-app)] border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center h-full overflow-x-auto no-scrollbar">
                {tabs.map((tab) => {
                  const isActive = tab.id === activeTab?.id;
                  const zpTarget =
                    tab.kind === 'zp' ? files.find((f) => f.id === tab.fileId) : null;
                  const isDirty = zpTarget ? zpTarget.code !== zpTarget.savedCode : false;

                  return (
                    <div
                      key={tab.id}
                      onClick={() => setActiveTabId(tab.id)}
                      className={`group h-full pl-3.5 pr-2 md:px-3.5 flex items-center gap-2 border-r border-[var(--border-subtle)] text-xs cursor-pointer transition-colors whitespace-nowrap shrink-0 relative ${
                        isActive
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--accent-green)]" />
                      )}

                      <span className={tab.kind === 'zp' ? 'font-mono' : ''}>
                        {tab.title}
                      </span>

                      {isDirty && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-amber-500"
                          title="Unsaved changes"
                        />
                      )}

                      <button
                        type="button"
                        onClick={(e) => closeTab(tab.id, e)}
                        aria-label={`Close ${tab.title}`}
                        className="min-w-[28px] min-h-[28px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1 md:p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] opacity-85 md:opacity-55 md:group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => handleCreateNewFile()}
                  title="New .zp File"
                  aria-label="New .zp File"
                  className="min-w-[40px] md:min-w-0 px-2.5 h-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeZpFile && (
                <div className="hidden md:flex items-center gap-2 px-4 text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                  <span>ZP</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeLineCount} lines</span>
                </div>
              )}
            </div>

            {/* Mobile Playground Switcher (Code Editor | Output/Trace + Files + Save) */}
            <div className="md:hidden h-10 px-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
              <div className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5">
                <button
                  type="button"
                  onClick={() => setMobileEditorPane('editor')}
                  className={`min-h-[30px] px-3 rounded text-xs font-medium transition-colors cursor-pointer ${
                    mobileEditorPane === 'editor'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Editor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTerminalOpen(true);
                    setMobileEditorPane('terminal');
                  }}
                  className={`min-h-[30px] px-3 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    mobileEditorPane === 'terminal'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <span>Output</span>
                  {(execStateKind === 'error' || execStateKind === 'ok' || isRunning) && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        execStateKind === 'error'
                          ? 'bg-rose-500'
                          : isRunning
                            ? 'bg-amber-500'
                            : 'bg-[var(--accent-green)] dark:bg-[#5FCB85]'
                      }`}
                    />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((v) => !v)}
                  className={`min-h-[32px] px-2.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    sidebarOpen
                      ? 'border-[var(--accent-green)]/45 bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-primary)]'
                  }`}
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                  <span>Files</span>
                </button>
                {activeZpFile && (
                  <button
                    type="button"
                    onClick={handleSaveFile}
                    aria-label="Save File"
                    className="min-h-[32px] px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {saveFeedback ? (
                      <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    ) : (
                      <Save className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    )}
                    <span>{saveFeedback ? 'Saved' : 'Save'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active View Inside Editor Area */}
            <div
              data-tour="code-editor"
              className={`${
                mobileEditorPane === 'terminal' ? 'hidden md:flex' : 'flex'
              } flex-1 flex-col min-h-0 overflow-hidden`}
            >
              {activeTab?.kind === 'welcome' && (
                <WelcomeScreen
                  recentFiles={recentItems}
                  onStartCoding={() => enterPlayground('ws-main')}
                  onNewFile={() => handleCreateNewFile()}
                  onOpenLocalFile={() => fileInputRef.current?.click()}
                  onOpenRecent={(id) => openZpFile(id)}
                  onOpenLearn={() => {
                    setLearnLaunch({mode: 'cards', nonce: Date.now()});
                    setView('learn');
                  }}
                  onOpenHowItWorks={() => setView('how-it-works')}
                  onOpenVideos={() => setView('videos')}
                  onOpenDocs={() => setView('docs')}
                  onViewExamples={() => {
                    setFoldersOpen((f) => ({...f, examples: true}));
                    const hello = files.find((f) => f.id === 'ex-hello.zp') ?? files[0];
                    enterPlayground(hello?.id);
                  }}
                  onOpenConceptModal={setActiveConceptModal}
                />
              )}

              {activeTab?.kind === 'zp' && activeZpFile && (
                <CodeEditor
                  fontSize={fontSize}
                  showLineNumbers={showLineNumbers}
                  highlightActiveLine={highlightActiveLine}
                  value={activeZpFile.code}
                  onChange={updateActiveCode}
                  onRun={() => void runZpCode('run')}
                  onSave={handleSaveFile}
                  onCursorChange={(line, column) => setCursor({line, column})}
                  activeLine={cursor.line}
                  errorLine={
                    activeDiagnostic &&
                    activeDiagnostic.line !== null &&
                    activeDiagnostic.filename === activeZpFile.filename
                      ? activeDiagnostic.line
                      : null
                  }
                  traceLine={panelTab === 'trace' ? traceLine : null}
                  jumpToLine={jumpToLine}
                  onSelectionChange={setSelectedEditorCode}
                  onAskAiSelection={handleAskAiSelection}
                />
              )}

              {activeTab?.kind === 'readonly' && (
                <div className="flex-1 overflow-auto bg-[var(--bg-surface)] p-5">
                  <div className="text-[11px] font-mono text-[var(--text-muted)] mb-3 pb-2 border-b border-[var(--border-subtle)]">
                    ZP/{activeTab.repoPath} · Read-only C11 Source
                  </div>
                  <pre className="font-mono text-[13px] leading-6 text-[var(--text-primary)] whitespace-pre">
                    {repoContentCache[activeTab.repoPath] ?? 'Loading source file...'}
                  </pre>
                </div>
              )}
            </div>

            {/* D. Resizable Integrated Terminal / Output Panel (Full-pane on mobile Output tab, bottom split on desktop) */}
            {(terminalOpen || mobileEditorPane === 'terminal') && (
              <section
                data-tour="terminal-panel"
                style={{height: `${terminalHeight}px`}}
                className={`${
                  mobileEditorPane === 'terminal'
                    ? terminalOpen
                      ? 'flex max-md:flex-1 max-md:!h-auto'
                      : 'flex md:hidden flex-1 !h-auto'
                    : 'hidden md:flex'
                } shrink-0 bg-[var(--bg-terminal)] md:border-t border-[var(--border-subtle)] flex-col min-h-[120px]`}
              >
                <div
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label="Resize terminal panel"
                  onMouseDown={startTerminalResize}
                  className="hidden md:block h-1 cursor-row-resize hover:bg-[var(--accent-green)]/35 transition-colors shrink-0"
                />

                <div className="h-10 md:h-8 px-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 md:gap-4 shrink-0">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {(
                      [
                        {id: 'output', label: 'Output', mode: 'run'},
                        {id: 'trace', label: 'Trace & Variables', mode: 'trace'},
                        {id: 'tokens', label: 'Tokens', mode: 'tokens'},
                        {id: 'ast', label: 'AST', mode: 'ast'},
                        {id: 'check', label: 'Check', mode: 'check'},
                      ] as const
                    ).map((item) => {
                      const active = panelTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setPanelTab(item.id);
                            if (activeZpFile) {
                              void runZpCode(item.mode);
                            }
                          }}
                          className={`min-h-[30px] md:min-h-0 px-2.5 md:px-2 py-1 md:py-0.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] border border-[var(--accent-green)]/25'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {currentPanelResult && (
                      <span
                        className={`hidden sm:inline font-mono text-[11px] tabular-nums ${
                          currentPanelResult.exitCode === 0
                            ? 'text-[var(--accent-text)]'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        exit {currentPanelResult.exitCode} · {currentPanelResult.durationMs} ms
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setResultsByMode({});
                        setTraceLine(null);
                      }}
                      className="min-h-[32px] md:min-h-0 px-2 md:px-1.5 py-1 md:py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTerminalOpen(false);
                        setMobileEditorPane('editor');
                      }}
                      title="Close Terminal"
                      aria-label="Close Terminal"
                      className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1 md:p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-auto p-3.5 font-mono text-[12.5px] leading-6 select-text">
                  {panelTab === 'trace' ? (
                    <ExecutionTraceWorkbench
                      events={traceResult?.traceEvents ?? []}
                      traceTruncated={traceResult?.traceTruncated}
                      isTracing={isRunning}
                      traceError={traceResult?.stderr || runTransportError}
                      filename={activeZpFile?.filename || 'program.zp'}
                      onRunTrace={() => void runZpCode('trace')}
                      onActiveLineChange={setTraceLine}
                    />
                  ) : isRunning ? (
                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-text)]" />
                      <span>
                        Running {activeZpFile?.filename || 'program.zp'}...
                      </span>
                    </div>
                  ) : runTransportError ? (
                    <div className="text-xs text-rose-600 dark:text-rose-400">
                      {runTransportError}
                    </div>
                  ) : currentPanelResult ? (
                    <div className="space-y-3">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        <span className="text-[var(--accent-text)]">$</span> zp{' '}
                        {currentPanelResult.mode === 'run'
                          ? currentPanelResult.filename
                          : `--${currentPanelResult.mode} ${currentPanelResult.filename}`}
                      </div>

                      {currentPanelResult.stdout && (
                        <pre
                          className={`whitespace-pre-wrap ${
                            currentPanelResult.mode === 'check' && currentPanelResult.exitCode === 0
                              ? 'text-[var(--accent-text)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {currentPanelResult.stdout}
                        </pre>
                      )}

                      {currentPanelResult.stderr && (
                        <ErrorHelperPanel
                          stderr={currentPanelResult.stderr}
                          onJumpToLine={(line) => {
                            setMobileEditorPane('editor');
                            setJumpToLine({line, nonce: Date.now()});
                          }}
                          onOpenDocs={(docId) => {
                            setActiveDocArticleId(docId);
                            setView('docs');
                          }}
                          onAskAi={handleAskAiError}
                        />
                      )}

                      {!currentPanelResult.stdout && !currentPanelResult.stderr && (
                        <div className="text-xs text-[var(--text-muted)]">
                          Process exited with code {currentPanelResult.exitCode}.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--text-muted)]">
                      {activeZpFile
                        ? `Ready. Press Ctrl+Enter or click Run to execute ${activeZpFile.filename}.`
                        : 'Open a .zp file to run it with the ZP interpreter.'}
                    </div>
                  )}
                </div>
              </section>
            )}
          </main>

          {/* Resizable Right ZP AI Assistant Sidebar */}
          {aiSidebarOpen && (
            <>
              <div
                onClick={() => setAiSidebarOpen(false)}
                className="md:hidden fixed inset-0 bg-black/40 z-20"
                aria-hidden="true"
              />
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize ZP AI sidebar"
                onMouseDown={startAiSidebarResize}
                className="hidden md:block w-1 shrink-0 cursor-col-resize bg-[var(--border-subtle)] hover:bg-[var(--accent-green)]/45 transition-colors"
              />
              <aside
                style={{width: `${aiSidebarWidth}px`}}
                className="shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col min-h-0 overflow-hidden z-40 max-md:fixed max-md:inset-0 max-md:!w-full max-md:max-w-none max-md:border-l-0"
              >
                <ZpAiPanel
                  mode="sidebar"
                  chat={aiChat}
                  ideContext={ideContext}
                  onRequestApplyCode={(code) => setProposedAiCode(code)}
                  onExpandFullscreen={() => {
                    setAiSidebarOpen(false);
                    setView('ai');
                  }}
                  onClose={() => setAiSidebarOpen(false)}
                />
              </aside>
            </>
          )}
        </div>
      )}

      {/* Compact Desktop Status Bar (hidden on mobile so code & chat keep maximum vertical space) */}
      <footer className="hidden md:flex h-6 shrink-0 px-3 bg-[var(--status-bar-bg)] text-[var(--status-bar-text)] border-t border-[var(--border-subtle)] items-center justify-between gap-4 text-[11px]">
        <div className="flex items-center gap-2.5 min-w-0 truncate">
          <span className="inline-flex items-center gap-1.5 font-mono truncate">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                execStateKind === 'error'
                  ? 'bg-rose-500'
                  : execStateKind === 'stopped'
                    ? 'bg-amber-500'
                    : 'bg-[var(--accent-green)] dark:bg-[#5FCB85]'
              }`}
            />
            <span>{execStatusText}</span>
          </span>
          <span className="opacity-30">|</span>
          <span className="hidden sm:inline text-[var(--status-bar-muted)]">ZP v0.1.0</span>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-[var(--status-bar-muted)]">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden sm:inline hover:text-[var(--status-bar-text)] transition-colors cursor-pointer"
          >
            Ctrl+K Palette
          </button>
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="hidden md:inline hover:text-[var(--status-bar-text)] transition-colors cursor-pointer"
          >
            Tour
          </button>
          {view === 'editor' && activeTab?.kind === 'zp' && (
            <span>
              Ln {cursor.line}, Col {cursor.column}
            </span>
          )}
          <span className="hidden sm:inline">Spaces: 4</span>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="hover:text-[var(--status-bar-text)] transition-colors cursor-pointer"
            title="Switch Theme"
          >
            {theme === 'dark' ? 'Dark' : 'Light'}
          </button>
        </div>
      </footer>

      <ConceptModal
        concept={activeConceptModal}
        onClose={() => setActiveConceptModal(null)}
        onLearnMore={(lessonId) => {
          setLearnLaunch({lessonId, mode: 'lesson', nonce: Date.now()});
          setView('learn');
        }}
      />

      <CommandPalette
        open={commandPaletteOpen}
        commands={commands}
        onClose={() => setCommandPaletteOpen(false)}
      />

      <WelcomeTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onPrepareStep={handlePrepareTourStep}
        onOpenHelloWorld={() => {
          const hello = files.find((f) => f.id === 'ex-hello.zp') ?? files[0];
          enterPlayground(hello?.id);
        }}
      />

      <AiCodeReviewModal
        proposedCode={proposedAiCode}
        activeFilename={activeZpFile?.filename ?? null}
        activeCode={activeZpFile?.code ?? null}
        onClose={() => setProposedAiCode(null)}
        onCreateNewFile={(code, runAfter) => {
          const newName = `ai_snippet_${Date.now().toString().slice(-4)}.zp`;
          const created: WorkspaceFile = {
            id: `ws-${Date.now()}`,
            filename: newName,
            code,
            savedCode: code,
            origin: 'workspace',
          };
          setFiles((prev) => [created, ...prev]);
          openTab({
            id: `tab-${created.id}`,
            kind: 'zp',
            title: created.filename,
            fileId: created.id,
          });
          setProposedAiCode(null);
          if (runAfter) {
            void runZpCode('run', created);
          }
        }}
        onReplaceActiveFile={(code, runAfter) => {
          if (activeZpFile) {
            const updated: WorkspaceFile = {...activeZpFile, code};
            setFiles((prev) =>
              prev.map((f) => (f.id === activeZpFile.id ? updated : f)),
            );
            setProposedAiCode(null);
            if (runAfter) {
              void runZpCode('run', updated);
            }
          } else {
            setProposedAiCode(null);
          }
        }}
      />
    </div>
    </MotionConfig>
  );
}
