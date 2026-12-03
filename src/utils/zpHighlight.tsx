import React from 'react';

const KEYWORDS = new Set([
  'let',
  'say',
  'if',
  'else',
  'repeat',
  'function',
  'return',
  'and',
  'or',
  'not',
]);

const LITERAL_KEYWORDS = new Set(['true', 'false', 'null']);

export type HighlightKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'literal'
  | 'builtin'
  | 'function'
  | 'operator'
  | 'punctuation';

interface SpanToken {
  text: string;
  kind: HighlightKind;
}

function tokenizeZpForHighlight(code: string): SpanToken[] {
  const tokens: SpanToken[] = [];
  let i = 0;
  const n = code.length;

  const push = (text: string, kind: HighlightKind) => {
    if (text.length > 0) tokens.push({text, kind});
  };

  while (i < n) {
    const ch = code[i];

    if (ch === '/' && code[i + 1] === '/') {
      const start = i;
      i += 2;
      while (i < n && code[i] !== '\n') i++;
      push(code.slice(start, i), 'comment');
      continue;
    }

    if (ch === '/' && code[i + 1] === '*') {
      const start = i;
      i += 2;
      while (i < n && !(code[i] === '*' && code[i + 1] === '/')) i++;
      if (i < n) i += 2;
      push(code.slice(start, i), 'comment');
      continue;
    }

    if (ch === '"') {
      const start = i;
      i++;
      while (i < n) {
        if (code[i] === '\\' && i + 1 < n) {
          i += 2;
          continue;
        }
        if (code[i] === '"' || code[i] === '\n') {
          if (code[i] === '"') i++;
          break;
        }
        i++;
      }
      push(code.slice(start, i), 'string');
      continue;
    }

    if (ch >= '0' && ch <= '9') {
      const start = i;
      while (i < n && code[i] >= '0' && code[i] <= '9') i++;
      if (code[i] === '.' && code[i + 1] >= '0' && code[i + 1] <= '9') {
        i++;
        while (i < n && code[i] >= '0' && code[i] <= '9') i++;
      }
      push(code.slice(start, i), 'number');
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      const start = i;
      while (
        i < n &&
        ((code[i] >= 'a' && code[i] <= 'z') ||
          (code[i] >= 'A' && code[i] <= 'Z') ||
          (code[i] >= '0' && code[i] <= '9') ||
          code[i] === '_')
      ) {
        i++;
      }
      const word = code.slice(start, i);

      let j = i;
      while (j < n && (code[j] === ' ' || code[j] === '\t')) j++;
      const followedByParen = code[j] === '(';

      if (word === 'say') {
        push(word, 'builtin');
      } else if (KEYWORDS.has(word)) {
        push(word, 'keyword');
      } else if (LITERAL_KEYWORDS.has(word)) {
        push(word, 'literal');
      } else if (followedByParen) {
        push(word, 'function');
      } else {
        push(word, 'plain');
      }
      continue;
    }

    const two = code.slice(i, i + 2);
    if (two === '==' || two === '!=' || two === '<=' || two === '>=') {
      push(two, 'operator');
      i += 2;
      continue;
    }

    if ('+-*/%=<>'.includes(ch)) {
      push(ch, 'operator');
      i++;
      continue;
    }

    if ('(){},;'.includes(ch)) {
      push(ch, 'punctuation');
      i++;
      continue;
    }

    const start = i;
    i++;
    while (
      i < n &&
      (code[i] === ' ' || code[i] === '\t' || code[i] === '\n' || code[i] === '\r')
    ) {
      i++;
    }
    push(code.slice(start, i), 'plain');
  }

  return tokens;
}

const CLASS_MAP: Record<HighlightKind, string> = {
  plain: 'text-[#17251D] dark:text-[#EDF5EF]',
  comment: 'text-[#64746A] dark:text-[#8EA595] italic',
  string: 'text-[#14532D] dark:text-[#86EFAC]',
  number: 'text-[#9A5B13] dark:text-[#FCD34D]',
  keyword: 'text-[#0F4C81] dark:text-[#7DD3FC] font-medium',
  literal: 'text-[#16803C] dark:text-[#5FCB85] font-medium',
  builtin: 'text-[#16803C] dark:text-[#5FCB85] font-semibold',
  function: 'text-[#1E4E79] dark:text-[#93C5FD]',
  operator: 'text-[#4D6055] dark:text-[#A9BDAF]',
  punctuation: 'text-[#64746A] dark:text-[#8EA595]',
};

export function renderHighlightedZp(code: string): React.ReactNode {
  const spans = tokenizeZpForHighlight(code);
  return spans.map((tok, idx) => (
    <span key={idx} className={CLASS_MAP[tok.kind]}>
      {tok.text}
    </span>
  ));
}
