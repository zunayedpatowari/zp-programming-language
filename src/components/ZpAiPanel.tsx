import React, {useEffect, useMemo, useRef, useState} from 'react';
import {motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  Check,
  Copy,
  Eraser,
  History,
  Maximize2,
  MessageSquarePlus,
  Paperclip,
  Pencil,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {AiConversation, AiIdeContext, AiMessage} from '../types/ai';
import {ZpAiMarkdown} from './ZpAiMarkdown';
import {ZpLogo} from './ZpLogo';

export interface ZpAiController {
  conversations: AiConversation[];
  activeConversation: AiConversation;
  isStreaming: boolean;
  newChat: () => string;
  selectChat: (id: string) => void;
  renameChat: (id: string, title: string) => void;
  deleteChat: (id: string) => void;
  clearActiveChat: () => void;
  sendMessage: (text: string, ideContext?: AiIdeContext, overrideConvId?: string) => Promise<void>;
  stopGeneration: () => void;
  regenerateLast: (ideContext?: AiIdeContext) => Promise<void>;
  editAndResend: (messageId: string, nextText: string, ideContext?: AiIdeContext) => Promise<void>;
}

interface ZpAiPanelProps {
  mode: 'sidebar' | 'fullscreen';
  chat: ZpAiController;
  ideContext: AiIdeContext;
  onRequestApplyCode?: (code: string) => void;
  onExpandFullscreen?: () => void;
  onClose?: () => void;
}

const STARTER_PROMPTS = [
  {
    title: 'Explain ZP programming',
    prompt: 'What is ZP programming language and how does it work? Explain simply with a short example.',
  },
  {
    title: 'Write my first ZP program',
    prompt: 'Write a beginner-friendly first ZP program using say(), variables, and a repeat loop.',
  },
  {
    title: 'Help me fix an error',
    prompt: 'How do I read and fix SyntaxError and RuntimeError messages in ZP?',
  },
  {
    title: 'Explain how variables work',
    prompt: 'Explain how let variables and reassignment work in ZP with simple examples.',
  },
];

export const ZpAiPanel: React.FC<ZpAiPanelProps> = ({
  mode,
  chat,
  ideContext,
  onRequestApplyCode,
  onExpandFullscreen,
  onClose,
}) => {
  const [input, setInput] = useState('');
  const [attachContext, setAttachContext] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const messages = chat.activeConversation.messages;

  const hasAvailableContext = Boolean(
    ideContext.filename ||
      ideContext.selectedCode?.trim() ||
      ideContext.lastError?.trim() ||
      ideContext.docTopic ||
      ideContext.lessonTitle,
  );

  const effectiveContext: AiIdeContext | undefined = useMemo(() => {
    if (!attachContext || !hasAvailableContext) return undefined;
    return ideContext;
  }, [attachContext, hasAvailableContext, ideContext]);

  const contextTags = useMemo(() => {
    const tags: string[] = [];
    if (ideContext.selectedCode?.trim()) {
      const lineCount = ideContext.selectedCode.split('\n').length;
      tags.push(
        ideContext.filename
          ? `${ideContext.filename} (${lineCount} selected lines)`
          : `${lineCount} selected lines`,
      );
    } else if (ideContext.filename) {
      tags.push(ideContext.filename);
    }
    if (ideContext.lastError?.trim()) tags.push('Latest error');
    if (ideContext.docTopic) tags.push(`Doc: ${ideContext.docTopic}`);
    if (ideContext.lessonTitle) tags.push(`Lesson: ${ideContext.lessonTitle}`);
    return tags;
  }, [ideContext]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 140) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, chat.isStreaming]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distance > 140);
  };

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({top: el.scrollHeight, behavior: 'smooth'});
    }
  };

  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return chat.conversations;
    return chat.conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [chat.conversations, historySearch]);

  const handleSend = (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || chat.isStreaming) return;
    if (!promptOverride) setInput('');
    void chat.sendMessage(text, effectiveContext);
  };

  const handleCopyMessage = async (msg: AiMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const historySidebarBody = (
    <div className="flex flex-col h-full bg-[var(--bg-app)]">
      <div className="p-3 border-b border-[var(--border-subtle)] space-y-2">
        <button
          type="button"
          onClick={() => {
            chat.newChat();
            if (mode === 'sidebar') setShowHistory(false);
          }}
          className="w-full min-h-[40px] md:min-h-0 h-10 md:h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>

        <input
          type="search"
          value={historySearch}
          onChange={(e) => setHistorySearch(e.target.value)}
          placeholder="Search conversations..."
          aria-label="Search ZP AI conversations"
          className="w-full px-2.5 py-2 md:py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-base sm:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-green)]"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredConversations.map((conv) => {
          const isActive = conv.id === chat.activeConversation.id;
          const isRenaming = renamingId === conv.id;

          if (isRenaming) {
            return (
              <form
                key={conv.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  chat.renameChat(conv.id, renameText);
                  setRenamingId(null);
                }}
                className="p-1"
              >
                <input
                  type="text"
                  autoFocus
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                  onBlur={() => {
                    chat.renameChat(conv.id, renameText);
                    setRenamingId(null);
                  }}
                  className="w-full px-2 py-1 rounded border border-[var(--accent-green)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none"
                />
              </form>
            );
          }

          return (
            <div
              key={conv.id}
              onClick={() => {
                chat.selectChat(conv.id);
                if (mode === 'sidebar') setShowHistory(false);
              }}
              className={`group px-2.5 py-2 rounded flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[var(--accent-soft-bg)] text-[var(--text-primary)] font-medium border border-[var(--accent-green)]/25'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] border border-transparent'
              }`}
            >
              <span className="truncate">{conv.title}</span>
              <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 shrink-0">
                <button
                  type="button"
                  title="Rename chat"
                  aria-label={`Rename ${conv.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingId(conv.id);
                    setRenameText(conv.title);
                  }}
                  className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 p-1.5 md:p-0.5 flex items-center justify-center hover:text-[var(--accent-text)]"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Delete chat"
                  aria-label={`Delete ${conv.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    chat.deleteChat(conv.id);
                  }}
                  className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 p-1.5 md:p-0.5 flex items-center justify-center hover:text-rose-500"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 min-h-0 bg-[var(--bg-surface)] overflow-hidden relative">
      {/* Desktop Conversation Sidebar in Fullscreen Mode */}
      {mode === 'fullscreen' && (
        <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)]">
          {historySidebarBody}
        </aside>
      )}

      {/* Main Conversation Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        {/* Compact Header */}
        <div className="h-11 px-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">ZP AI</span>
                {mode === 'fullscreen' && (
                  <span className="hidden sm:inline text-[11px] text-[var(--text-muted)] truncate">
                    Your intelligent coding companion
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => chat.newChat()}
              title="New Chat"
              aria-label="New Chat"
              className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 flex items-center justify-center p-2 md:p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4 md:w-3.5 md:h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              title="Conversation History"
              aria-label="Conversation History"
              className={`min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 flex items-center justify-center p-2 md:p-1.5 rounded transition-colors cursor-pointer ${
                mode === 'fullscreen' ? 'md:hidden' : ''
              } ${
                showHistory
                  ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <History className="w-4 h-4 md:w-3.5 md:h-3.5" />
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => chat.clearActiveChat()}
                title="Clear Current Chat"
                aria-label="Clear Current Chat"
                className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 flex items-center justify-center p-2 md:p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <Eraser className="w-4 h-4 md:w-3.5 md:h-3.5" />
              </button>
            )}

            {mode === 'sidebar' && onExpandFullscreen && (
              <button
                type="button"
                onClick={onExpandFullscreen}
                title="Open Full-Screen ZP AI Workspace"
                aria-label="Open Full-Screen ZP AI Workspace"
                className="hidden md:inline-flex p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}

            {mode === 'sidebar' && onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Close ZP AI Sidebar"
                aria-label="Close ZP AI Sidebar"
                className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 flex items-center justify-center p-2 md:p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 md:w-3.5 md:h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* History Popover / Drawer */}
        {showHistory && (
          <div className="absolute top-11 left-0 right-0 bottom-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex flex-col">
            <div className="px-3 py-2 border-b border-[var(--border-subtle)] flex items-center justify-between text-xs font-medium text-[var(--text-primary)]">
              <span>Chat History</span>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                aria-label="Close chat history"
                className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1.5 md:p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4 md:w-3.5 md:h-3.5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">{historySidebarBody}</div>
          </div>
        )}

        {/* Messages Scroll Area */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-4 py-4 sm:py-5 select-text"
        >
          {messages.length === 0 ? (
            <div
              className={`min-h-full flex flex-col items-center justify-center ${
                mode === 'fullscreen' ? 'max-w-2xl mx-auto' : ''
              } space-y-5 sm:space-y-6 py-4`}
            >
              <div className="text-center space-y-2.5 px-2">
                <div className="flex justify-center">
                  <ZpLogo
                    size={mode === 'fullscreen' ? 76 : 56}
                    className="max-sm:!w-14 max-sm:!h-14"
                  />
                </div>
                <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] tracking-tight">
                  ZP AI — Your intelligent coding companion.
                </h2>
                <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
                  Ask anything about ZP, programming, or technology in English, বাংলা, or Banglish.
                </p>
              </div>

              <div
                className={`w-full grid gap-2.5 ${
                  mode === 'fullscreen' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handleSend(item.prompt)}
                    className="min-h-[46px] p-3.5 sm:p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] hover:border-[var(--accent-green)]/45 hover:bg-[var(--bg-soft-green)] active:bg-[var(--bg-soft-green)] text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-[var(--text-primary)]">
                      {item.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div
              className={`space-y-4 ${
                mode === 'fullscreen' ? 'max-w-3xl mx-auto' : ''
              }`}
            >
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLast = idx === messages.length - 1;
                const isEditing = editingMsgId === msg.id;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{opacity: 0, y: 4}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.14}}
                    className={`group flex flex-col gap-1.5 ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    {isUser ? (
                      <div className="max-w-[92%] sm:max-w-[90%] min-w-0 space-y-1">
                        {msg.contextLabel && (
                          <div className="text-[10.5px] font-mono text-[var(--text-muted)] text-right truncate">
                            Shared: {msg.contextLabel}
                          </div>
                        )}
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const next = editingText.trim();
                              setEditingMsgId(null);
                              if (next) void chat.editAndResend(msg.id, next, effectiveContext);
                            }}
                            className="p-2.5 rounded border border-[var(--accent-green)] bg-[var(--bg-app)] space-y-2 w-full min-w-[220px]"
                          >
                            <textarea
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              rows={3}
                              className="w-full bg-transparent text-base sm:text-xs text-[var(--text-primary)] focus:outline-none resize-y"
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingMsgId(null)}
                                className="min-h-[34px] md:min-h-0 px-2.5 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="min-h-[34px] md:min-h-0 px-3 py-1 rounded bg-[var(--accent-green)] text-white text-[11px] font-medium cursor-pointer"
                              >
                                Send
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="px-3.5 py-2.5 rounded-lg border border-[var(--accent-green)]/25 bg-[var(--bg-soft-green)] text-[13.5px] sm:text-[13px] leading-6 text-[var(--text-primary)] whitespace-pre-wrap break-words">
                            {msg.content}
                          </div>
                        )}

                        {!isEditing && !chat.isStreaming && (
                          <div className="flex justify-end gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity text-[11px] text-[var(--text-muted)]">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsgId(msg.id);
                                setEditingText(msg.content);
                              }}
                              className="min-h-[30px] md:min-h-0 px-1 inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCopyMessage(msg)}
                              className="min-h-[30px] md:min-h-0 px-1 inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="w-full min-w-0 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-text)]">
                          <Sparkles className="w-3 h-3" />
                          <span>ZP AI</span>
                        </div>

                        {msg.content && (
                          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 sm:px-3.5 py-2.5 min-w-0 max-w-full overflow-hidden">
                            <ZpAiMarkdown
                              content={msg.content}
                              onApplyZpCode={onRequestApplyCode}
                            />
                          </div>
                        )}

                        {msg.error && (
                          <div className="p-3 rounded border border-rose-500/35 bg-rose-500/[0.06] space-y-2">
                            <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span className="break-words min-w-0">{msg.error}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void chat.regenerateLast(effectiveContext)}
                              className="min-h-[36px] md:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 md:px-2.5 md:py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/40 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Retry</span>
                            </button>
                          </div>
                        )}

                        {!msg.content && !msg.error && isLast && chat.isStreaming && (
                          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3.5 py-2.5 inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1" aria-hidden="true">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-text)] animate-pulse" />
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-text)] animate-pulse [animation-delay:150ms]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-text)] animate-pulse [animation-delay:300ms]" />
                            </span>
                            <span>ZP AI is thinking...</span>
                          </div>
                        )}

                        {!msg.content && !msg.error && !(isLast && chat.isStreaming) && (
                          <div className="p-3 rounded border border-rose-500/35 bg-rose-500/[0.06] space-y-2">
                            <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>ZP AI couldn&apos;t complete the response. Please try again.</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void chat.regenerateLast(effectiveContext)}
                              className="min-h-[36px] md:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 md:px-2.5 md:py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-green)]/40 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Retry</span>
                            </button>
                          </div>
                        )}

                        {!msg.error && msg.content && !(isLast && chat.isStreaming) && (
                          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                            <button
                              type="button"
                              onClick={() => void handleCopyMessage(msg)}
                              className="min-h-[32px] md:min-h-0 inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              {copiedMsgId === msg.id ? (
                                <Check className="w-3 h-3 text-[var(--accent-text)]" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                            </button>
                            {isLast && (
                              <button
                                type="button"
                                onClick={() => void chat.regenerateLast(effectiveContext)}
                                className="min-h-[32px] md:min-h-0 inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Regenerate</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Scroll-to-bottom helper */}
        {showScrollDown && (
          <button
            type="button"
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            className="absolute bottom-24 right-4 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-md hover:border-[var(--accent-green)] cursor-pointer z-10"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        )}

        {/* Composer + Visible Shared Context Strip */}
        <div
          className={`border-t border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shrink-0 ${
            mode === 'fullscreen' ? 'sm:px-8' : ''
          }`}
        >
          <div className={mode === 'fullscreen' ? 'max-w-3xl mx-auto space-y-2' : 'space-y-2'}>
            {hasAvailableContext && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Paperclip className="w-3 h-3 text-[var(--accent-text)] shrink-0" />
                  <span
                    className={`truncate ${
                      attachContext
                        ? 'text-[var(--text-secondary)]'
                        : 'text-[var(--text-muted)] line-through'
                    }`}
                  >
                    Context: {contextTags.join(' · ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachContext((v) => !v)}
                  className="text-[11px] font-medium text-[var(--accent-text)] hover:underline shrink-0 cursor-pointer"
                >
                  {attachContext ? 'Detach' : 'Attach'}
                </button>
              </div>
            )}

            <div className="rounded border border-[var(--border-strong)] focus-within:border-[var(--accent-green)] bg-[var(--bg-surface)] p-2 flex items-end gap-2 transition-colors">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                rows={2}
                placeholder="Ask ZP AI in English, বাংলা, or Banglish..."
                aria-label="Message ZP AI"
                className="flex-1 min-w-0 bg-transparent text-base sm:text-[13px] leading-5 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none resize-none max-h-36"
              />

              {chat.isStreaming ? (
                <button
                  type="button"
                  onClick={() => chat.stopGeneration()}
                  title="Stop generation"
                  className="h-10 sm:h-8 min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium shrink-0 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 sm:w-3 sm:h-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!input.trim()}
                  title="Send message (Enter)"
                  aria-label="Send message"
                  className="h-10 sm:h-8 min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white text-xs font-semibold disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
