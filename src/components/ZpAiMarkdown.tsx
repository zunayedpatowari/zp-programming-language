import React, {useState} from 'react';
import {Check, Copy, Play} from 'lucide-react';
import {renderHighlightedZp} from '../utils/zpHighlight';

interface ZpAiMarkdownProps {
  content: string;
  onApplyZpCode?: (code: string) => void;
}

function isSafeHttpUrl(raw: string): boolean {
  if (raw.startsWith('#')) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={idx}
            href={href}
            target={href.startsWith('#') ? undefined : '_blank'}
            rel={href.startsWith('#') ? undefined : 'noopener noreferrer'}
            className="text-[var(--accent-text)] underline underline-offset-2 hover:opacity-85"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={idx}>{label}</React.Fragment>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-primary)] font-mono text-[11.5px]"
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

const AiCodeBlock: React.FC<{
  lang: string;
  code: string;
  onApplyZpCode?: (code: string) => void;
}> = ({lang, code, onApplyZpCode}) => {
  const [copied, setCopied] = useState(false);

  const normalizedLang = lang.toLowerCase();
  const looksLikeZp =
    normalizedLang === 'zp' ||
    normalizedLang === 'zpscript' ||
    (!normalizedLang && /\b(say|let|repeat|function)\b/.test(code));

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-code-block)] overflow-hidden max-w-full min-w-0">
      <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
        <span>{looksLikeZp ? 'zp' : lang || 'code'}</span>
        <div className="flex items-center gap-3">
          {looksLikeZp && onApplyZpCode && (
            <button
              type="button"
              onClick={() => onApplyZpCode(code)}
              className="min-h-[28px] md:min-h-0 inline-flex items-center gap-1 font-sans font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Run in ZP Editor</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void copyCode()}
            className="min-h-[28px] md:min-h-0 inline-flex items-center gap-1 font-sans text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
          >
            {copied ? (
              <Check className="w-3 h-3 text-[var(--accent-text)]" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="p-3 font-mono text-[12px] leading-5 text-[var(--text-primary)] overflow-x-auto max-w-full">
        <code>{looksLikeZp ? renderHighlightedZp(code) : code}</code>
      </pre>
    </div>
  );
};

export const ZpAiMarkdown: React.FC<ZpAiMarkdownProps> = ({content, onApplyZpCode}) => {
  const lines = content.split('\n');
  const nodes: React.ReactNode[] = [];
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
      if (i < lines.length) i++;
      nodes.push(
        <AiCodeBlock
          key={`cb-${i}`}
          lang={lang}
          code={codeLines.join('\n')}
          onApplyZpCode={onApplyZpCode}
        />,
      );
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      nodes.push(
        <div
          key={`h-${i}`}
          className={`font-semibold text-[var(--text-primary)] ${
            level === 1 ? 'text-sm mt-3 mb-1.5' : level === 2 ? 'text-[13px] mt-2.5 mb-1' : 'text-xs mt-2 mb-1'
          }`}
        >
          {renderInlineMarkdown(text)}
        </div>,
      );
      i++;
      continue;
    }

    if (/^[-*]\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="my-1.5 space-y-1 list-disc pl-5 text-[13px] leading-6">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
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
      nodes.push(
        <ol key={`ol-${i}`} className="my-1.5 space-y-1 list-decimal pl-5 text-[13px] leading-6">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    if (line.trim().startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2 pl-3 border-l-2 border-[var(--accent-green)] text-[12.5px] text-[var(--text-secondary)]"
        >
          {renderInlineMarkdown(quoteLines.join(' '))}
        </blockquote>,
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    nodes.push(
      <p key={`p-${i}`} className="my-1.5 text-[13px] leading-6 text-[var(--text-primary)]">
        {renderInlineMarkdown(line)}
      </p>,
    );
    i++;
  }

  return <div className="space-y-0.5 break-words min-w-0 max-w-full overflow-hidden">{nodes}</div>;
};
