import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  FileText,
  Languages,
  Menu,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ZP_DOC_ARTICLES,
  ZP_DOC_SECTIONS,
  ZpDocArticle,
  ZpDocStatus,
} from '../data/zpDocs';
import {renderHighlightedZp} from '../utils/zpHighlight';
import {ZpLogo} from './ZpLogo';

interface RepoDocItem {
  path: string;
  label: string;
}

interface MarkdownViewerProps {
  docs: RepoDocItem[];
  activeDocPath: string;
  onSelectDoc: (path: string) => void;
  content: string;
  allContents: Record<string, string>;
  activeArticleId?: string | null;
  onSelectArticle?: (articleId: string | null) => void;
  onTryCodeInPlayground?: (filename: string, code: string) => void;
  onNavigateTarget?: (target: 'about' | 'founder' | 'how-it-works' | 'tests' | 'ai', docTopic?: string) => void;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-primary)] font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const StatusTag: React.FC<{status: ZpDocStatus}> = ({status}) => {
  const cls =
    status === 'Available'
      ? 'text-[var(--accent-text)] border-[var(--accent-green)]/30 bg-[var(--accent-soft-bg)]'
      : status === 'Experimental'
        ? 'text-amber-700 dark:text-amber-300 border-amber-500/30 bg-amber-500/[0.08]'
        : 'text-[var(--text-muted)] border-[var(--border-subtle)] bg-[var(--bg-app)]';
  return (
    <span className={`px-2 py-0.5 rounded border text-[11px] font-medium ${cls}`}>
      {status}
    </span>
  );
};

const DocCodeBlock: React.FC<{
  lang: string;
  code: string;
  filename?: string;
  onTryInPlayground?: (filename: string, code: string) => void;
}> = ({lang, code, filename, onTryInPlayground}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const isZp = lang.toLowerCase() === 'zp';

  return (
    <div className="my-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] overflow-hidden">
      <div className="px-3 sm:px-3.5 py-2 sm:py-1.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
        <span className="truncate">{filename ? `${filename} · ${lang || 'zp'}` : lang || 'text'}</span>
        <div className="flex items-center gap-3 shrink-0">
          {isZp && onTryInPlayground && (
            <button
              type="button"
              onClick={() => onTryInPlayground(filename || 'doc_example.zp', code)}
              className="min-h-[30px] sm:min-h-0 inline-flex items-center gap-1 font-sans font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Try in Playground</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[30px] sm:min-h-0 inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3 h-3 text-[var(--accent-text)]" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span className={copied ? 'text-[var(--accent-text)]' : ''}>
              {copied ? 'Copied' : 'Copy'}
            </span>
          </button>
        </div>
      </div>
      <pre className="p-3 sm:p-4 text-[12px] sm:text-[12.5px] font-mono leading-6 text-[var(--text-primary)] overflow-x-auto">
        <code>{isZp ? renderHighlightedZp(code) : code}</code>
      </pre>
    </div>
  );
};

export const MarkdownViewer: React.FC<MarkdownViewerProps> = ({
  docs,
  activeDocPath,
  onSelectDoc,
  content,
  allContents,
  activeArticleId: controlledArticleId,
  onSelectArticle,
  onTryCodeInPlayground,
  onNavigateTarget,
}) => {
  const [internalArticleId, setInternalArticleId] = useState<string | null>('what-is-zp');
  const [viewMode, setViewMode] = useState<'guide' | 'raw'>('guide');
  const [showBangla, setShowBangla] = useState<boolean>(false);
  const [query, setQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const selectedArticleId =
    controlledArticleId !== undefined ? controlledArticleId : internalArticleId;

  const setArticle = (id: string) => {
    setViewMode('guide');
    if (onSelectArticle) {
      onSelectArticle(id);
    } else {
      setInternalArticleId(id);
    }
    setMobileNavOpen(false);
  };

  const selectRawDoc = (docPath: string) => {
    setViewMode('raw');
    onSelectDoc(docPath);
    setMobileNavOpen(false);
  };

  const currentArticleIndex = useMemo(() => {
    const idx = ZP_DOC_ARTICLES.findIndex((a) => a.id === selectedArticleId);
    return idx >= 0 ? idx : 0;
  }, [selectedArticleId]);

  const activeArticle: ZpDocArticle = ZP_DOC_ARTICLES[currentArticleIndex];
  const prevArticle = currentArticleIndex > 0 ? ZP_DOC_ARTICLES[currentArticleIndex - 1] : null;
  const nextArticle =
    currentArticleIndex < ZP_DOC_ARTICLES.length - 1
      ? ZP_DOC_ARTICLES[currentArticleIndex + 1]
      : null;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return {articles: [] as ZpDocArticle[], rawDocs: [] as {docPath: string; docLabel: string; heading: string; headingId: string}[]};

    const articles = ZP_DOC_ARTICLES.filter((a) => {
      const hay = [
        a.title,
        a.summary,
        a.banglaSummary,
        ...a.explanation,
        ...a.banglaExplanation,
        a.syntax ?? '',
        a.exampleCode ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    const rawDocs: {docPath: string; docLabel: string; heading: string; headingId: string}[] = [];
    for (const doc of docs) {
      const docText = allContents[doc.path] || '';
      const lines = docText.split('\n');
      let currentHeading = doc.label;
      let currentId = '';
      for (const line of lines) {
        const hm = line.match(/^(#{1,3})\s+(.*)$/);
        if (hm) {
          currentHeading = hm[2];
          currentId = slugify(hm[2]);
        }
        if (line.toLowerCase().includes(q)) {
          const exists = rawDocs.some(
            (r) => r.docPath === doc.path && r.headingId === currentId,
          );
          if (!exists) {
            rawDocs.push({
              docPath: doc.path,
              docLabel: doc.label,
              heading: currentHeading,
              headingId: currentId,
            });
          }
        }
        if (rawDocs.length >= 8) break;
      }
    }
    return {articles: articles.slice(0, 12), rawDocs};
  }, [allContents, docs, query]);

  const rawHeadings = useMemo(() => {
    const items: {level: number; text: string; id: string}[] = [];
    for (const line of content.split('\n')) {
      const m = line.match(/^(#{2,3})\s+(.*)$/);
      if (m) {
        items.push({level: m[1].length, text: m[2], id: slugify(m[2])});
      }
    }
    return items;
  }, [content]);

  const rawBlocks = useMemo(() => {
    const lines = content.split('\n');
    const out: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.trim().startsWith('```')) {
        const lang = line.trim().slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        out.push(
          <DocCodeBlock
            key={`code-${i}`}
            lang={lang}
            code={codeLines.join('\n')}
            onTryInPlayground={onTryCodeInPlayground}
          />,
        );
        continue;
      }

      if (/^---+$/.test(line.trim())) {
        out.push(<hr key={`hr-${i}`} className="my-6 border-[var(--border-subtle)]" />);
        i++;
        continue;
      }

      const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        const id = slugify(text);
        if (level === 1) {
          out.push(
            <h1
              key={`h1-${i}`}
              id={id}
              className="text-xl font-semibold text-[var(--text-primary)] tracking-tight mt-1 mb-4"
            >
              {renderInline(text)}
            </h1>,
          );
        } else if (level === 2) {
          out.push(
            <h2
              key={`h2-${i}`}
              id={id}
              className="text-base font-semibold text-[var(--text-primary)] mt-8 mb-3 pb-2 border-b border-[var(--border-subtle)] scroll-mt-6"
            >
              {renderInline(text)}
            </h2>,
          );
        } else {
          out.push(
            <h3
              key={`h3-${i}`}
              id={id}
              className="text-sm font-semibold text-[var(--text-primary)] mt-5 mb-2 scroll-mt-6"
            >
              {renderInline(text)}
            </h3>,
          );
        }
        i++;
        continue;
      }

      if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
        const headerCells = line
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(
            lines[i]
              .split('|')
              .slice(1, -1)
              .map((c) => c.trim()),
          );
          i++;
        }
        out.push(
          <div
            key={`tbl-${i}`}
            className="my-4 overflow-x-auto rounded border border-[var(--border-subtle)]"
          >
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-primary)]">
                <tr>
                  {headerCells.map((h, idx) => (
                    <th
                      key={idx}
                      className="px-3.5 py-2.5 font-semibold border-b border-[var(--border-subtle)]"
                    >
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                {rows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    {r.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2.5">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      if (line.trim().startsWith('- ')) {
        const items: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('- ')) {
          items.push(lines[i].trim().slice(2));
          i++;
        }
        out.push(
          <ul
            key={`ul-${i}`}
            className="my-3 space-y-1.5 list-disc pl-5 text-sm text-[var(--text-secondary)]"
          >
            {items.map((item, idx) => (
              <li key={idx} className="leading-6">
                {renderInline(item)}
              </li>
            ))}
          </ul>,
        );
        continue;
      }

      if (/^\d+\.\s+/.test(line.trim())) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        out.push(
          <ol
            key={`ol-${i}`}
            className="my-3 space-y-1.5 list-decimal pl-5 text-sm text-[var(--text-secondary)]"
          >
            {items.map((item, idx) => (
              <li key={idx} className="leading-6">
                {renderInline(item)}
              </li>
            ))}
          </ol>,
        );
        continue;
      }

      if (line.trim() === '') {
        i++;
        continue;
      }

      out.push(
        <p key={`p-${i}`} className="my-3 text-sm leading-6 text-[var(--text-secondary)]">
          {renderInline(line)}
        </p>,
      );
      i++;
    }
    return out;
  }, [content, onTryCodeInPlayground]);

  const jumpToRawResult = (docPath: string, headingId: string) => {
    selectRawDoc(docPath);
    if (headingId) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          document.getElementById(headingId)?.scrollIntoView({behavior: 'smooth'});
        }, 60);
      });
    }
  };

  const navRailContent = (
    <div className="flex flex-col gap-5 p-4">
      {/* Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search ZP docs..."
          aria-label="Search documentation"
          className="w-full pl-8 pr-2.5 py-2 md:py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-base md:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-green)] transition-colors"
        />
      </div>

      {query.trim() ? (
        <div className="space-y-4">
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
              Guide Articles ({searchResults.articles.length})
            </div>
            {searchResults.articles.length === 0 ? (
              <p className="px-2 text-xs text-[var(--text-muted)]">No matching guide pages.</p>
            ) : (
              searchResults.articles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setArticle(art.id)}
                  className="w-full min-h-[40px] md:min-h-0 text-left px-2.5 py-2 md:py-1.5 rounded hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {art.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {ZP_DOC_SECTIONS.find((s) => s.id === art.section)?.title}
                  </div>
                </button>
              ))
            )}
          </div>

          {searchResults.rawDocs.length > 0 && (
            <div className="space-y-1">
              <div className="px-2 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                Reference Files ({searchResults.rawDocs.length})
              </div>
              {searchResults.rawDocs.map((res, idx) => (
                <button
                  key={`${res.docPath}-${res.headingId}-${idx}`}
                  type="button"
                  onClick={() => jumpToRawResult(res.docPath, res.headingId)}
                  className="w-full min-h-[40px] md:min-h-0 text-left px-2.5 py-2 md:py-1.5 rounded hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {res.heading}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {res.docLabel}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {ZP_DOC_SECTIONS.map((sec) => {
            const items = ZP_DOC_ARTICLES.filter((a) => a.section === sec.id);
            return (
              <div key={sec.id} className="space-y-1">
                <div className="px-2 pb-1 text-[11px] font-semibold text-[var(--text-muted)] tracking-wide">
                  {sec.title}
                </div>
                {items.map((art) => {
                  const active = viewMode === 'guide' && activeArticle.id === art.id;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setArticle(art.id)}
                      className={`w-full min-h-[40px] md:min-h-0 text-left px-2.5 py-2 md:py-1.5 rounded text-xs font-medium transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] border border-[var(--accent-green)]/25'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] border border-transparent'
                      }`}
                    >
                      <span className="truncate">{art.title}</span>
                      {art.status === 'Planned' && (
                        <span className="text-[10px] font-normal text-[var(--text-muted)] shrink-0">
                          Planned
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold text-[var(--text-muted)]">
              Repository Specs
            </div>
            {docs.map((doc) => {
              const active = viewMode === 'raw' && doc.path === activeDocPath;
              return (
                <button
                  key={doc.path}
                  type="button"
                  onClick={() => selectRawDoc(doc.path)}
                  className={`w-full min-h-[40px] md:min-h-0 text-left px-2.5 py-2 md:py-1.5 rounded text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 ${
                    active
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] border border-[var(--accent-green)]/25'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] border border-transparent'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{doc.label}</span>
                </button>
              );
            })}
          </div>

          {viewMode === 'raw' && rawHeadings.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
              <div className="px-2 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                On this page
              </div>
              {rawHeadings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={`block px-2.5 py-1 rounded text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors truncate ${
                    h.level === 3 ? 'pl-5' : ''
                  }`}
                >
                  {h.text}
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );

  const activeSectionTitle =
    ZP_DOC_SECTIONS.find((s) => s.id === activeArticle.section)?.title ?? 'Documentation';

  return (
    <div className="flex-1 flex min-h-0 bg-[var(--bg-surface)] overflow-hidden relative">
      {/* Desktop Documentation Sidebar */}
      <aside className="hidden md:flex w-68 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-app)] overflow-y-auto">
        {navRailContent}
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="md:hidden fixed inset-x-0 top-[56px] bottom-0 z-40 flex">
          <div
            className="fixed inset-x-0 top-[56px] bottom-0 bg-black/45"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--bg-app)] border-r border-[var(--border-subtle)] overflow-y-auto overscroll-contain">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Documentation
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 -mr-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Close docs menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {navRailContent}
          </aside>
        </div>
      )}

      {/* Main Reading Column */}
      <div className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-10 py-5 sm:py-8">
        {/* Mobile Docs Bar */}
        <div className="flex md:hidden items-center justify-between gap-2 mb-5 pb-3 border-b border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="min-w-0 flex-1 min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)]"
          >
            <Menu className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {viewMode === 'guide' ? activeArticle.title : 'Repository Spec'}
            </span>
          </button>

          {viewMode === 'guide' && (
            <button
              type="button"
              onClick={() => setShowBangla((b) => !b)}
              className={`shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs ${
                showBangla
                  ? 'border-[var(--accent-green)]/40 bg-[var(--accent-soft-bg)] text-[var(--accent-text)] font-medium'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{showBangla ? 'বাংলা ON' : 'বাংলা'}</span>
            </button>
          )}
        </div>

        {viewMode === 'raw' ? (
          <article className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-6 pb-5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-4">
                <ZpLogo size={48} />
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    ZP Repository Reference
                  </div>
                  <div className="text-xs font-mono text-[var(--text-muted)]">
                    ZP/{activeDocPath}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('guide')}
                className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
              >
                Back to Guide
              </button>
            </div>
            {rawBlocks}
          </article>
        ) : (
          <article className="max-w-3xl mx-auto space-y-8">
            {/* Article Header */}
            <header className="space-y-4 pb-6 border-b border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
                  <span>{activeSectionTitle}</span>
                  <span>/</span>
                  <StatusTag status={activeArticle.status} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBangla((b) => !b)}
                    className={`hidden md:inline-flex h-7 items-center gap-1.5 px-2.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                      showBangla
                        ? 'border-[var(--accent-green)]/40 bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>{showBangla ? 'Hide বাংলা' : 'Show বাংলা'}</span>
                  </button>

                  {onNavigateTarget && (
                    <button
                      type="button"
                      onClick={() => onNavigateTarget('ai', activeArticle.title)}
                      className="min-h-[36px] md:min-h-0 h-8 md:h-7 inline-flex items-center gap-1.5 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/40 hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      <span>Ask ZP AI</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
                  {activeArticle.title}
                </h1>
                <p className="text-sm leading-6 text-[var(--text-secondary)]">
                  {activeArticle.summary}
                </p>
                {showBangla && (
                  <p className="text-[13.5px] leading-6 text-[var(--text-primary)] p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)]">
                    {activeArticle.banglaSummary}
                  </p>
                )}
              </div>
            </header>

            {/* Clear Explanation */}
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Explanation
              </h2>
              <div className="space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
                {activeArticle.explanation.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              {showBangla && (
                <div className="mt-3 p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-soft-green)] space-y-2 text-[13px] leading-6 text-[var(--text-primary)]">
                  <div className="text-[11px] font-semibold text-[var(--accent-text)]">
                    বাংলা ব্যাখ্যা
                  </div>
                  {activeArticle.banglaExplanation.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              )}
            </section>

            {/* Syntax */}
            {activeArticle.syntax && (
              <section className="space-y-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Syntax</h2>
                <DocCodeBlock lang="text" code={activeArticle.syntax} />
              </section>
            )}

            {/* Runnable Example & Expected Output */}
            {activeArticle.exampleCode && (
              <section className="space-y-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Example</h2>
                <DocCodeBlock
                  lang="zp"
                  filename={activeArticle.exampleFilename}
                  code={activeArticle.exampleCode}
                  onTryInPlayground={onTryCodeInPlayground}
                />
                {activeArticle.expectedOutput && (
                  <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-terminal)] overflow-hidden">
                    <div className="px-3.5 py-1.5 border-b border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-muted)]">
                      Expected Output
                    </div>
                    <pre className="p-3.5 font-mono text-xs leading-5 text-[var(--text-primary)] whitespace-pre-wrap">
                      {activeArticle.expectedOutput}
                    </pre>
                  </div>
                )}
              </section>
            )}

            {/* Common Mistakes */}
            {activeArticle.commonMistakes && activeArticle.commonMistakes.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Common Mistakes
                </h2>
                <div className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--bg-app)]">
                  {activeArticle.commonMistakes.map((m, idx) => (
                    <div key={idx} className="p-3.5 space-y-1 text-xs">
                      <div className="font-medium text-rose-700 dark:text-rose-300">
                        Mistake: {m.mistake}
                      </div>
                      <div className="text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--accent-text)]">Fix:</span> {m.fix}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Practice Exercise */}
            {activeArticle.practiceExercise && (
              <section className="p-4 rounded border border-[var(--accent-green)]/30 bg-[var(--bg-soft-green)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Practice Exercise
                  </h2>
                  {onTryCodeInPlayground && (
                    <button
                      type="button"
                      onClick={() =>
                        onTryCodeInPlayground(
                          `${activeArticle.id.replace(/[^a-z0-9]/gi, '_')}_practice.zp`,
                          activeArticle.practiceExercise!.starterCode,
                        )
                      }
                      className="min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Open Starter in Playground</span>
                    </button>
                  )}
                </div>
                <p className="text-xs leading-5 text-[var(--text-secondary)]">
                  {activeArticle.practiceExercise.prompt}
                </p>
              </section>
            )}

            {/* Action Link */}
            {activeArticle.actionLink && onNavigateTarget && (
              <div>
                <button
                  type="button"
                  onClick={() => onNavigateTarget(activeArticle.actionLink!.target)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  <span>{activeArticle.actionLink.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Previous / Next Navigation */}
            <footer className="pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
              {prevArticle ? (
                <button
                  type="button"
                  onClick={() => setArticle(prevArticle.id)}
                  className="group min-h-[46px] sm:min-h-0 flex items-center gap-2 text-left px-3 py-2.5 sm:py-2 rounded border border-[var(--border-subtle)] hover:border-[var(--accent-green)]/40 transition-colors cursor-pointer min-w-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-[var(--text-muted)]">Previous</div>
                    <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {prevArticle.title}
                    </div>
                  </div>
                </button>
              ) : (
                <span className="hidden sm:inline" />
              )}

              {nextArticle && (
                <button
                  type="button"
                  onClick={() => setArticle(nextArticle.id)}
                  className="group min-h-[46px] sm:min-h-0 flex items-center justify-between sm:justify-end gap-2 text-left sm:text-right px-3 py-2.5 sm:py-2 rounded border border-[var(--border-subtle)] hover:border-[var(--accent-green)]/40 transition-colors cursor-pointer min-w-0"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] text-[var(--text-muted)]">Next</div>
                    <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {nextArticle.title}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] shrink-0" />
                </button>
              )}
            </footer>
          </article>
        )}
      </div>
    </div>
  );
};
