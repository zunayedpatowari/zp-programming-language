import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AiConversation, AiIdeContext, AiMessage} from '../types/ai';

const AI_STORAGE_KEY = 'zp_ai_conversations_v1';
const CLIENT_INACTIVITY_TIMEOUT_MS = 20_000;
const CLIENT_TOTAL_TIMEOUT_MS = 35_000;

function createEmptyConversation(): AiConversation {
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New chat',
    messages: [],
    updatedAt: Date.now(),
  };
}

function sanitizeLoadedConversations(rawList: AiConversation[]): AiConversation[] {
  return rawList.map((conv) => ({
    ...conv,
    messages: Array.isArray(conv.messages)
      ? conv.messages.map((m) => {
          // Recover any incomplete empty assistant bubble persisted before page reload
          if (m.role === 'assistant' && !m.content?.trim() && !m.error) {
            return {
              ...m,
              error: "ZP AI couldn't complete the previous response. Click Retry to ask again.",
            };
          }
          return m;
        })
      : [],
  }));
}

function summarizeContext(ctx?: AiIdeContext): string | undefined {
  if (!ctx) return undefined;
  const parts: string[] = [];
  if (ctx.selectedCode?.trim()) {
    parts.push(ctx.filename ? `Selection from ${ctx.filename}` : 'Selected code');
  } else if (ctx.filename) {
    parts.push(ctx.filename);
  }
  if (ctx.lastError?.trim()) parts.push('Error log');
  if (ctx.docTopic) parts.push(`Doc: ${ctx.docTopic}`);
  if (ctx.lessonTitle) parts.push(`Lesson: ${ctx.lessonTitle}`);
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

function deriveTitle(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'New chat';
  return clean.length > 42 ? `${clean.slice(0, 42)}...` : clean;
}

export function useZpAiChat() {
  const [conversations, setConversations] = useState<AiConversation[]>(() => {
    try {
      const raw = localStorage.getItem(AI_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AiConversation[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sanitizeLoadedConversations(parsed);
        }
      }
    } catch {
      // ignore malformed storage
    }
    return [createEmptyConversation()];
  });

  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    return conversations[0]?.id ?? '';
  });
  const [isStreaming, setIsStreaming] = useState<boolean>(false);

  const conversationsRef = useRef<AiConversation[]>(conversations);
  conversationsRef.current = conversations;

  const activeConvIdRef = useRef<string>(activeConversationId);
  activeConvIdRef.current = activeConversationId;

  const abortRef = useRef<AbortController | null>(null);
  const abortReasonRef = useRef<'user' | 'timeout' | 'switched' | null>(null);
  const inFlightRef = useRef<boolean>(false);
  const requestTokenRef = useRef<number>(0);
  const lastContextByConvRef = useRef<Record<string, AiIdeContext | undefined>>({});

  // Persist to localStorage outside hot streaming loops to keep token rendering fast
  useEffect(() => {
    if (isStreaming) return;
    try {
      localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(conversations.slice(0, 30)));
    } catch {
      // ignore storage quota errors
    }
  }, [conversations, isStreaming]);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === activeConversationId) ??
      conversations[0] ??
      createEmptyConversation(),
    [conversations, activeConversationId],
  );

  const abortActiveRequest = useCallback((reason: 'user' | 'timeout' | 'switched') => {
    abortReasonRef.current = reason;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    inFlightRef.current = false;
    setIsStreaming(false);
  }, []);

  const stopGeneration = useCallback(() => {
    abortActiveRequest('user');
  }, [abortActiveRequest]);

  const newChat = useCallback(() => {
    abortActiveRequest('switched');
    const fresh = createEmptyConversation();
    activeConvIdRef.current = fresh.id;
    conversationsRef.current = [fresh, ...conversationsRef.current];
    setConversations((prev) => [fresh, ...prev]);
    setActiveConversationId(fresh.id);
    return fresh.id;
  }, [abortActiveRequest]);

  const selectChat = useCallback(
    (id: string) => {
      if (id !== activeConvIdRef.current) {
        abortActiveRequest('switched');
      }
      activeConvIdRef.current = id;
      setActiveConversationId(id);
    },
    [abortActiveRequest],
  );

  const renameChat = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? {...c, title: trimmed, updatedAt: Date.now()} : c)),
    );
  }, []);

  const deleteChat = useCallback(
    (id: string) => {
      if (activeConvIdRef.current === id) {
        abortActiveRequest('switched');
      }
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (remaining.length === 0) {
          const fresh = createEmptyConversation();
          activeConvIdRef.current = fresh.id;
          setActiveConversationId(fresh.id);
          return [fresh];
        }
        if (activeConvIdRef.current === id) {
          activeConvIdRef.current = remaining[0].id;
          setActiveConversationId(remaining[0].id);
        }
        return remaining;
      });
    },
    [abortActiveRequest],
  );

  const clearActiveChat = useCallback(() => {
    abortActiveRequest('switched');
    const targetId = activeConvIdRef.current;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetId
          ? {...c, title: 'New chat', messages: [], updatedAt: Date.now()}
          : c,
      ),
    );
  }, [abortActiveRequest]);

  const streamConversation = useCallback(
    async (
      convId: string,
      historyMessages: AiMessage[],
      assistantMsgId: string,
      ideContext?: AiIdeContext,
    ) => {
      if (abortRef.current) {
        abortReasonRef.current = 'switched';
        abortRef.current.abort();
      }

      const myToken = ++requestTokenRef.current;
      const controller = new AbortController();
      abortRef.current = controller;
      abortReasonRef.current = null;
      inFlightRef.current = true;
      setIsStreaming(true);

      let inactivityTimer: number | null = null;
      let totalTimer: number | null = null;

      const clearWatchdogs = () => {
        if (inactivityTimer !== null) {
          window.clearTimeout(inactivityTimer);
          inactivityTimer = null;
        }
        if (totalTimer !== null) {
          window.clearTimeout(totalTimer);
          totalTimer = null;
        }
      };

      const resetInactivityWatchdog = () => {
        if (inactivityTimer !== null) {
          window.clearTimeout(inactivityTimer);
        }
        inactivityTimer = window.setTimeout(() => {
          if (requestTokenRef.current === myToken) {
            abortReasonRef.current = 'timeout';
            controller.abort();
          }
        }, CLIENT_INACTIVITY_TIMEOUT_MS);
      };

      totalTimer = window.setTimeout(() => {
        if (requestTokenRef.current === myToken) {
          abortReasonRef.current = 'timeout';
          controller.abort();
        }
      }, CLIENT_TOTAL_TIMEOUT_MS);
      resetInactivityWatchdog();

      const updateAssistant = (updater: (msg: AiMessage) => AiMessage) => {
        if (requestTokenRef.current !== myToken) return;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) => (m.id === assistantMsgId ? updater(m) : m)),
                }
              : c,
          ),
        );
      };

      try {
        // Only send valid non-error recent turns so prompts stay lean and fast
        const payloadMessages = historyMessages
          .filter((m) => !m.error && m.content.trim().length > 0)
          .slice(-14)
          .map((m) => ({role: m.role, content: m.content}));

        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            messages: payloadMessages,
            context: ideContext,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          let errMsg =
            res.status === 429
              ? 'Too many requests. Please wait a moment and try again.'
              : res.status >= 500
                ? 'ZP AI service is temporarily unavailable. Please try again.'
                : `Request failed (${res.status}).`;
          try {
            const errJson = (await res.json()) as {error?: string};
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // ignore non-json error body
          }
          updateAssistant((m) => ({...m, error: errMsg}));
          return;
        }

        if (!res.body) {
          updateAssistant((m) => ({
            ...m,
            error: "ZP AI couldn't complete the response. Please try again.",
          }));
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let receivedDone = false;
        let receivedError = false;
        let receivedText = false;

        const processEvents = (eventsText: string) => {
          const blocks = eventsText.split('\n\n');
          for (const rawBlock of blocks) {
            const lines = rawBlock.split('\n');
            for (const line of lines) {
              if (!line.startsWith('data:')) continue;
              const jsonPart = line.slice(5).trim();
              if (!jsonPart) continue;
              try {
                const parsed = JSON.parse(jsonPart) as {
                  text?: string;
                  error?: string;
                  done?: boolean;
                };
                if (parsed.error) {
                  receivedError = true;
                  updateAssistant((m) => ({...m, error: parsed.error}));
                } else if (parsed.text) {
                  receivedText = true;
                  updateAssistant((m) => ({...m, content: m.content + parsed.text}));
                } else if (parsed.done) {
                  receivedDone = true;
                }
              } catch {
                // ignore malformed SSE fragment
              }
            }
          }
        };

        while (true) {
          const {value, done} = await reader.read();
          if (done) break;
          resetInactivityWatchdog();
          const decoded = decoder.decode(value, {stream: true}).replace(/\r\n/g, '\n');
          buffer += decoded;

          const lastSep = buffer.lastIndexOf('\n\n');
          if (lastSep !== -1) {
            const completePart = buffer.slice(0, lastSep);
            buffer = buffer.slice(lastSep + 2);
            processEvents(completePart);
          }
        }

        // Flush any remaining buffered SSE bytes after EOF
        const tail = (buffer + decoder.decode()).replace(/\r\n/g, '\n').trim();
        if (tail) {
          processEvents(tail);
        }

        if (!receivedError) {
          if (!receivedText) {
            updateAssistant((m) => ({
              ...m,
              error: "ZP AI couldn't complete the response. Please try again.",
            }));
          } else if (!receivedDone) {
            updateAssistant((m) => ({
              ...m,
              error: 'Connection ended before the answer finished. You can Retry below.',
            }));
          }
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          const reason = abortReasonRef.current;
          if (reason === 'timeout') {
            updateAssistant((m) => ({
              ...m,
              error: 'ZP AI took too long to respond. Please try again.',
            }));
          } else if (reason === 'user') {
            updateAssistant((m) =>
              m.content.trim()
                ? m
                : {...m, content: '', error: 'Generation stopped.'},
            );
          }
        } else {
          updateAssistant((m) => ({
            ...m,
            error: 'Network error while reaching ZP AI. Check your connection and try again.',
          }));
        }
      } finally {
        clearWatchdogs();
        if (requestTokenRef.current === myToken) {
          abortRef.current = null;
          abortReasonRef.current = null;
          inFlightRef.current = false;
          setIsStreaming(false);
        }
      }
    },
    [],
  );

  const sendMessage = useCallback(
    async (text: string, ideContext?: AiIdeContext, overrideConvId?: string) => {
      const trimmed = text.trim();
      if (!trimmed || inFlightRef.current) return;

      const convId = overrideConvId ?? activeConvIdRef.current;
      lastContextByConvRef.current[convId] = ideContext;

      const userMsg: AiMessage = {
        id: `msg-u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
        contextLabel: summarizeContext(ideContext),
      };

      const assistantMsg: AiMessage = {
        id: `msg-a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
      };

      const currentConv = conversationsRef.current.find((c) => c.id === convId);
      const historyForRequest = [...(currentConv?.messages ?? []), userMsg];

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          const shouldTitle = c.messages.length === 0 || c.title === 'New chat';
          return {
            ...c,
            title: shouldTitle ? deriveTitle(trimmed) : c.title,
            updatedAt: Date.now(),
            messages: [...c.messages, userMsg, assistantMsg],
          };
        }),
      );

      await streamConversation(convId, historyForRequest, assistantMsg.id, ideContext);
    },
    [streamConversation],
  );

  const regenerateLast = useCallback(
    async (ideContext?: AiIdeContext) => {
      if (inFlightRef.current) return;
      const conv =
        conversationsRef.current.find((c) => c.id === activeConvIdRef.current) ??
        conversationsRef.current[0];
      if (!conv) return;

      const msgs = conv.messages;
      const lastUserIdx = [...msgs].reverse().findIndex((m) => m.role === 'user');
      if (lastUserIdx < 0) return;

      const realUserIdx = msgs.length - 1 - lastUserIdx;
      const baseHistory = msgs.slice(0, realUserIdx + 1);
      const assistantMsg: AiMessage = {
        id: `msg-a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
      };

      const ctx = ideContext ?? lastContextByConvRef.current[conv.id];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conv.id
            ? {...c, updatedAt: Date.now(), messages: [...baseHistory, assistantMsg]}
            : c,
        ),
      );
      await streamConversation(conv.id, baseHistory, assistantMsg.id, ctx);
    },
    [streamConversation],
  );

  const editAndResend = useCallback(
    async (messageId: string, nextText: string, ideContext?: AiIdeContext) => {
      const trimmed = nextText.trim();
      if (!trimmed || inFlightRef.current) return;
      const conv =
        conversationsRef.current.find((c) => c.id === activeConvIdRef.current) ??
        conversationsRef.current[0];
      if (!conv) return;

      const idx = conv.messages.findIndex((m) => m.id === messageId);
      if (idx < 0) return;

      const updatedUser: AiMessage = {
        ...conv.messages[idx],
        content: trimmed,
        createdAt: Date.now(),
      };
      const baseHistory = [...conv.messages.slice(0, idx), updatedUser];
      const assistantMsg: AiMessage = {
        id: `msg-a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
      };

      const ctx = ideContext ?? lastContextByConvRef.current[conv.id];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conv.id
            ? {...c, updatedAt: Date.now(), messages: [...baseHistory, assistantMsg]}
            : c,
        ),
      );
      await streamConversation(conv.id, baseHistory, assistantMsg.id, ctx);
    },
    [streamConversation],
  );

  return {
    conversations,
    activeConversation,
    isStreaming,
    newChat,
    selectChat,
    renameChat,
    deleteChat,
    clearActiveChat,
    sendMessage,
    stopGeneration,
    regenerateLast,
    editAndResend,
  };
}
