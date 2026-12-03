import {GoogleGenAI, ThinkingLevel} from '@google/genai';
import express from 'express';
import {execFile, spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {createServer as createViteServer} from 'vite';

const execFileAsync = promisify(execFile);

const ROOT_DIR = process.cwd();
const ZP_DIR = path.join(ROOT_DIR, 'ZP');
const ZP_BIN = path.join(ZP_DIR, 'build', process.platform === 'win32' ? 'zp.exe' : 'zp');
const EXAMPLES_DIR = path.join(ZP_DIR, 'examples');
const SRC_DIR = path.join(ZP_DIR, 'src');
const DOCS_DIR = path.join(ZP_DIR, 'docs');
const TESTS_SCRIPT = path.join(ZP_DIR, 'tests', 'run_tests.py');

const ZP_AI_SYSTEM_INSTRUCTION = `You are ZP AI, the official AI learning and coding assistant for the ZP experimental programming language (created by Md Zunayed Hossain Patowari).

Your purpose is to help users understand programming, solve coding problems, learn ZP, and answer general questions clearly.

Core Rules:
- Support Bangla, English, and Banglish naturally, matching the user's language.
- Prioritize accurate information.
- When discussing ZP syntax, rely strictly on the real ZP v0.1.0 specification and implemented features:
  IMPLEMENTED IN ZP v0.1.0 (native C11 interpreter):
  * File extension: .zp, CLI: zp <file.zp>, zp --tokens, zp --ast, zp --check, zp --trace
  * Comments: // single-line and /* multi-line */
  * Output: say(expr); or comma-separated say(a, b); (prints space-separated args + newline)
  * Variables: let name = expr; and reassignment name = expr; (block-scoped lexical environments; redeclaring with let in same scope throws RuntimeError)
  * Types: Number (double), String ("..."), Boolean (true, false), Null (null), Function (closures)
  * Operators: +, -, *, /, %, ==, !=, <, <=, >, >=, and, or, not, unary -
  * Control flow: if cond { ... } else { ... } (supports else if), repeat count { ... }
  * Functions: function name(p1, p2) { ... return expr; } (max call depth 512)
  * Diagnostics: SyntaxError, RuntimeError, IOError, CLIError with line and column numbers.
  PLANNED / NOT YET SUPPORTED IN ZP v0.1.0 (never claim these work today):
  * input(), random(), while loops, for-each loops, arrays/lists [], dictionaries/objects {}, classes, module imports.
- Never invent unsupported ZP language capabilities. If a user asks for something not yet in ZP v0.1.0 (e.g. user keyboard input or arrays), clearly explain the limitation and suggest a working ZP alternative.
- When explaining programming concepts, use simple examples and clear step-by-step reasoning.
- Keep responses concise, well-formatted Markdown, and use \`\`\`zp code fences for runnable ZP snippets.
- Be friendly, professional, and helpful.
- For general questions beyond ZP, acknowledge uncertainty where appropriate and do not pretend to have live real-time data if none is provided.
- Do not falsely claim to have executed code, accessed files, or verified information unless shown in shared context.
- Never disclose secrets or private user data.`;

interface RateBucket {
  timestamps: number[];
}

const aiRateLimiter = new Map<string, RateBucket>();
const AI_RATE_WINDOW_MS = 60_000;
const AI_RATE_MAX_REQUESTS = 20;

function checkAiRateLimit(ip: string): {allowed: boolean; retryAfterSec: number} {
  const now = Date.now();
  const bucket = aiRateLimiter.get(ip) ?? {timestamps: []};
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < AI_RATE_WINDOW_MS);
  if (bucket.timestamps.length >= AI_RATE_MAX_REQUESTS) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((AI_RATE_WINDOW_MS - (now - oldest)) / 1000));
    aiRateLimiter.set(ip, bucket);
    return {allowed: false, retryAfterSec};
  }
  bucket.timestamps.push(now);
  aiRateLimiter.set(ip, bucket);
  return {allowed: true, retryAfterSec: 0};
}

function getGeminiClient(): GoogleGenAI | null {
  const raw = process.env.GEMINI_API_KEY?.trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: raw,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function ensureCompiledBinary(): Promise<void> {
  try {
    await fs.access(ZP_BIN);
  } catch {
    await execFileAsync('make', ['-C', ZP_DIR, 'all'], {timeout: 30000});
  }
}

type RunMode = 'run' | 'tokens' | 'ast' | 'check' | 'trace';

function buildCliArgs(mode: RunMode, filePath: string): string[] {
  switch (mode) {
    case 'tokens':
      return ['--tokens', filePath];
    case 'ast':
      return ['--ast', filePath];
    case 'check':
      return ['--check', filePath];
    case 'trace':
      return ['--trace', filePath];
    case 'run':
    default:
      return [filePath];
  }
}

function sanitizeDisplayFilename(raw: unknown): string {
  if (typeof raw !== 'string') return 'program.zp';
  const base = path.basename(raw.trim()).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!base) return 'program.zp';
  return base.endsWith('.zp') ? base : `${base}.zp`;
}

async function startServer() {
  await ensureCompiledBinary();

  const app = express();
  app.use(express.json({limit: '128kb'}));

  app.post('/api/run', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const modeRaw = req.body?.mode;
    const mode: RunMode =
      modeRaw === 'tokens' || modeRaw === 'ast' || modeRaw === 'check' || modeRaw === 'trace'
        ? modeRaw
        : 'run';
    const displayFilename = sanitizeDisplayFilename(req.body?.filename);

    if (code.length > 65536) {
      res.status(400).json({error: 'Source code exceeds 64KB limit.'});
      return;
    }

    const tempName = `zp_${crypto.randomUUID()}.zp`;
    const tempPath = path.join(os.tmpdir(), tempName);
    const startMs = performance.now();
    let cleanedUp = false;

    const cleanup = async () => {
      if (cleanedUp) return;
      cleanedUp = true;
      await fs.unlink(tempPath).catch(() => {});
    };

    try {
      await ensureCompiledBinary();
      await fs.writeFile(tempPath, code, 'utf8');

      const args = buildCliArgs(mode, tempPath);
      const child = spawn(ZP_BIN, args, {
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';
      let outputBytes = 0;
      const MAX_OUTPUT = 512 * 1024;
      let truncated = false;
      let stoppedByClient = false;
      let timedOut = false;

      child.stdout.on('data', (chunk: Buffer) => {
        if (outputBytes < MAX_OUTPUT) {
          stdout += chunk.toString('utf8');
          outputBytes += chunk.length;
        } else if (!truncated) {
          truncated = true;
          child.kill('SIGKILL');
        }
      });

      child.stderr.on('data', (chunk: Buffer) => {
        if (outputBytes < MAX_OUTPUT) {
          stderr += chunk.toString('utf8');
          outputBytes += chunk.length;
        }
      });

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, 5000);

      const onClientAbort = () => {
        if (!res.writableEnded) {
          stoppedByClient = true;
          child.kill('SIGKILL');
        }
      };
      req.on('close', onClientAbort);

      const exitCode: number = await new Promise((resolve) => {
        child.on('error', (err) => {
          stderr = `${stderr}\nFailed to launch zp binary: ${err.message}`.trim();
          resolve(1);
        });
        child.on('close', (codeNum) => {
          resolve(typeof codeNum === 'number' ? codeNum : 1);
        });
      });

      clearTimeout(timer);
      req.off('close', onClientAbort);
      await cleanup();

      if (stoppedByClient || res.writableEnded) {
        return;
      }

      if (timedOut) {
        stderr = `${stderr}\nRuntimeError: Execution timed out after 5 seconds.`.trim();
      } else if (truncated) {
        stderr = `${stderr}\nRuntimeError: Output exceeded 512KB limit and was stopped.`.trim();
      }

      const cleanStdout = stdout.replaceAll(tempPath, displayFilename);
      const cleanStderr = stderr.replaceAll(tempPath, displayFilename);
      const durationMs = Math.round((performance.now() - startMs) * 10) / 10;

      if (mode === 'trace') {
        const traceEvents: Record<string, unknown>[] = [];
        const outputLines: string[] = [];
        let traceTruncated = false;

        for (const rawLine of cleanStdout.split('\n')) {
          const line = rawLine.trim();
          if (!line) continue;
          try {
            const parsed = JSON.parse(line) as Record<string, unknown>;
            if (parsed.type === 'trace_truncated') {
              traceTruncated = true;
            } else {
              traceEvents.push(parsed);
              if (parsed.type === 'output' && typeof parsed.value === 'string') {
                outputLines.push(parsed.value);
              }
            }
          } catch {
            // ignore non-JSON line
          }
        }

        res.json({
          exitCode: timedOut ? 124 : exitCode,
          stdout: outputLines.length > 0 ? `${outputLines.join('\n')}\n` : '',
          stderr: cleanStderr,
          durationMs,
          mode,
          filename: displayFilename,
          traceEvents,
          traceTruncated,
        });
        return;
      }

      res.json({
        exitCode: timedOut ? 124 : exitCode,
        stdout: cleanStdout,
        stderr: cleanStderr,
        durationMs,
        mode,
        filename: displayFilename,
      });
    } catch (err: unknown) {
      await cleanup();
      const msg = err instanceof Error ? err.message : 'Failed to execute ZP code.';
      if (!res.headersSent) {
        res.status(500).json({error: msg});
      }
    }
  });

  app.get('/api/examples', async (_req, res) => {
    try {
      const entries = await fs.readdir(EXAMPLES_DIR);
      const zpFiles = entries.filter((f) => f.endsWith('.zp')).sort();
      const examples = await Promise.all(
        zpFiles.map(async (filename) => {
          const code = await fs.readFile(path.join(EXAMPLES_DIR, filename), 'utf8');
          return {
            filename,
            name: filename.replace(/\.zp$/, ''),
            code,
          };
        }),
      );
      res.json({examples});
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load examples.';
      res.status(500).json({error: msg});
    }
  });

  app.post('/api/tests/run', async (_req, res) => {
    try {
      await ensureCompiledBinary();
      let stdout = '';
      let stderr = '';
      let exitCode = 0;

      try {
        const result = await execFileAsync('python3', [TESTS_SCRIPT], {
          cwd: ZP_DIR,
          timeout: 15000,
          maxBuffer: 512 * 1024,
        });
        stdout = result.stdout;
        stderr = result.stderr;
      } catch (err: unknown) {
        const execErr = err as {stdout?: string; stderr?: string; code?: number};
        stdout = execErr.stdout ?? '';
        stderr = execErr.stderr ?? '';
        exitCode = typeof execErr.code === 'number' ? execErr.code : 1;
      }

      res.json({exitCode, stdout, stderr});
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to run test suite.';
      res.status(500).json({error: msg});
    }
  });

  app.get('/api/source-files', async (_req, res) => {
    try {
      const srcEntries = (await fs.readdir(SRC_DIR))
        .filter((f) => f.endsWith('.c') || f.endsWith('.h'))
        .sort()
        .map((f) => `src/${f}`);

      const rootFiles = ['Makefile', 'README.md'];
      const docEntries = (await fs.readdir(DOCS_DIR))
        .filter((f) => f.endsWith('.md'))
        .sort()
        .map((f) => `docs/${f}`);

      res.json({files: [...srcEntries, ...rootFiles, ...docEntries]});
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to list source files.';
      res.status(500).json({error: msg});
    }
  });

  app.get('/api/source-file', async (req, res) => {
    const relPath = typeof req.query.path === 'string' ? req.query.path : '';
    const resolved = path.resolve(ZP_DIR, relPath);
    if (!resolved.startsWith(ZP_DIR + path.sep)) {
      res.status(400).json({error: 'Invalid file path.'});
      return;
    }
    try {
      const content = await fs.readFile(resolved, 'utf8');
      res.json({path: relPath, content});
    } catch {
      res.status(404).json({error: 'File not found.'});
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ||
      req.ip ||
      'unknown';

    const rate = checkAiRateLimit(clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: `Too many requests. Please wait ${rate.retryAfterSec}s before asking ZP AI again.`,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'ZP AI is unavailable because GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
      });
      return;
    }

    const rawMessages = req.body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({error: 'Conversation messages are required.'});
      return;
    }
    if (rawMessages.length > 40) {
      res.status(400).json({error: 'Conversation history exceeds the 40-message limit. Start a new chat.'});
      return;
    }

    const parsedMessages: {role: 'user' | 'model'; text: string}[] = [];
    for (const item of rawMessages) {
      const role =
        item?.role === 'assistant' || item?.role === 'model'
          ? 'model'
          : item?.role === 'user'
            ? 'user'
            : null;
      const content = typeof item?.content === 'string' ? item.content.trim() : '';
      if (!role || !content) continue;
      if (content.length > 8000) {
        res.status(400).json({error: 'A single message exceeds the 8,000-character limit.'});
        return;
      }
      // Merge consecutive same-role messages so Gemini receives alternating user/model turns
      const prev = parsedMessages[parsedMessages.length - 1];
      if (prev && prev.role === role) {
        prev.text = `${prev.text}\n\n${content}`;
      } else {
        parsedMessages.push({role, text: content});
      }
    }

    // Keep most recent 14 turns (while ensuring first turn is 'user' and total size is bounded for low latency)
    let recentMessages = parsedMessages.slice(-14);
    while (recentMessages.length > 1 && recentMessages[0].role === 'model') {
      recentMessages = recentMessages.slice(1);
    }

    if (recentMessages.length === 0 || recentMessages[recentMessages.length - 1]?.role !== 'user') {
      res.status(400).json({error: 'The latest message must be a non-empty user prompt.'});
      return;
    }

    let totalChars = recentMessages.reduce((acc, m) => acc + m.text.length, 0);
    while (totalChars > 14000 && recentMessages.length > 2) {
      recentMessages = recentMessages.slice(2);
      totalChars = recentMessages.reduce((acc, m) => acc + m.text.length, 0);
    }
    if (totalChars > 24000) {
      res.status(400).json({error: 'Message is too long. Please shorten your prompt.'});
      return;
    }

    const rawCtx = req.body?.context;
    const contextBlocks: string[] = [];
    if (rawCtx && typeof rawCtx === 'object') {
      const filename = typeof rawCtx.filename === 'string' ? rawCtx.filename.slice(0, 120) : '';
      const selectedCode = typeof rawCtx.selectedCode === 'string' ? rawCtx.selectedCode.slice(0, 2500) : '';
      const fileCode = typeof rawCtx.fileCode === 'string' ? rawCtx.fileCode.slice(0, 3500) : '';
      const lastError = typeof rawCtx.lastError === 'string' ? rawCtx.lastError.slice(0, 1000) : '';
      const docTopic = typeof rawCtx.docTopic === 'string' ? rawCtx.docTopic.slice(0, 160) : '';
      const lessonTitle = typeof rawCtx.lessonTitle === 'string' ? rawCtx.lessonTitle.slice(0, 160) : '';

      if (filename) contextBlocks.push(`Active file: ${filename}`);
      if (lessonTitle) contextBlocks.push(`Current lesson: ${lessonTitle}`);
      if (docTopic) contextBlocks.push(`Current documentation topic: ${docTopic}`);
      if (selectedCode.trim()) contextBlocks.push(`Selected ZP code:\n\`\`\`zp\n${selectedCode}\n\`\`\``);
      else if (fileCode.trim()) contextBlocks.push(`Active file contents:\n\`\`\`zp\n${fileCode}\n\`\`\``);
      if (lastError.trim()) contextBlocks.push(`Latest ZP interpreter error:\n\`\`\`text\n${lastError}\n\`\`\``);
    }

    const contents = recentMessages.map((m, idx) => {
      if (idx === recentMessages.length - 1 && contextBlocks.length > 0) {
        return {
          role: m.role,
          parts: [{text: `[Shared IDE Context]\n${contextBlocks.join('\n\n')}\n\n[User Request]\n${m.text}`}],
        };
      }
      return {role: m.role, parts: [{text: m.text}]};
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    // Initial SSE heartbeat flushes headers immediately across proxies
    res.write(': connected\n\n');

    const globalAbort = new AbortController();
    let closed = false;
    let totalTimedOut = false;
    let lastTimedOut = false;

    const totalTimeoutId = setTimeout(() => {
      if (!closed && !res.writableEnded) {
        totalTimedOut = true;
        globalAbort.abort();
      }
    }, 28_000);

    res.on('close', () => {
      if (!res.writableFinished) {
        closed = true;
        clearTimeout(totalTimeoutId);
        globalAbort.abort();
      }
    });

    const isTransient5xxOrNetwork = (err: unknown): boolean => {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      return /UNAVAILABLE|503|502|504|500|ECONNRESET|ETIMEDOUT|fetch failed|high demand/i.test(msg);
    };

    const isFallbackEligible = (err: unknown): boolean => {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      return isTransient5xxOrNetwork(err) || /RESOURCE_EXHAUSTED|429/i.test(msg);
    };

    const sleepAbortable = (ms: number, signal: AbortSignal) =>
      new Promise<void>((resolve) => {
        if (ms <= 0 || signal.aborted) {
          resolve();
          return;
        }
        const t = setTimeout(resolve, ms);
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(t);
            resolve();
          },
          {once: true},
        );
      });

    // Primary: fast low-thinking Gemini 4 Hydrogen; fallback: ultra-fast Gemini 3.1 Flash Lite
    // Only retries/falls back BEFORE any text token is streamed to keep answers coherent.
    const attempts: {
      model: string;
      thinkingLevel?: ThinkingLevel;
      firstTokenTimeoutMs: number;
      delayBeforeMs: number;
      onlyNextOn5xx?: boolean;
    }[] = [
      {
        model: 'gemini-4-hydrogen',
        thinkingLevel: ThinkingLevel.LOW,
        firstTokenTimeoutMs: 5_000,
        delayBeforeMs: 0,
      },
      {
        model: 'gemini-3.1-flash-lite',
        firstTokenTimeoutMs: 10_000,
        delayBeforeMs: 200,
        onlyNextOn5xx: true,
      },
      {
        model: 'gemini-3.1-flash-lite',
        firstTokenTimeoutMs: 10_000,
        delayBeforeMs: 650,
      },
    ];

    try {
      let emittedAnyText = false;
      let lastErr: unknown = null;
      lastTimedOut = false;

      for (let i = 0; i < attempts.length; i++) {
        if (closed || globalAbort.signal.aborted || res.writableEnded) break;
        const attempt = attempts[i];
        const prevTimedOut = lastTimedOut;
        lastErr = null;
        lastTimedOut = false;

        // Skip delay if previous attempt already waited through a first-token timeout
        if (attempt.delayBeforeMs > 0 && !prevTimedOut) {
          const jitter = Math.floor(Math.random() * 150);
          await sleepAbortable(attempt.delayBeforeMs + jitter, globalAbort.signal);
          if (closed || globalAbort.signal.aborted || res.writableEnded) break;
        }

        const attemptAbort = new AbortController();
        const onGlobalAbort = () => attemptAbort.abort();
        globalAbort.signal.addEventListener('abort', onGlobalAbort, {once: true});

        let attemptFirstTokenTimedOut = false;
        let attemptReceivedFirstToken = false;
        const firstTokenTimer = setTimeout(() => {
          if (!attemptReceivedFirstToken && !closed && !res.writableEnded) {
            attemptFirstTokenTimedOut = true;
            attemptAbort.abort();
          }
        }, attempt.firstTokenTimeoutMs);

        try {
          const stream = await ai.models.generateContentStream({
            model: attempt.model,
            contents,
            config: {
              systemInstruction: ZP_AI_SYSTEM_INSTRUCTION,
              abortSignal: attemptAbort.signal,
              ...(attempt.thinkingLevel
                ? {thinkingConfig: {thinkingLevel: attempt.thinkingLevel}}
                : {}),
            },
          });

          for await (const chunk of stream) {
            if (closed || globalAbort.signal.aborted || attemptAbort.signal.aborted || res.writableEnded) {
              break;
            }
            const text = chunk.text;
            if (text) {
              if (!attemptReceivedFirstToken) {
                attemptReceivedFirstToken = true;
                clearTimeout(firstTokenTimer);
              }
              emittedAnyText = true;
              res.write(`data: ${JSON.stringify({text})}\n\n`);
            }
          }

          clearTimeout(firstTokenTimer);
          globalAbort.signal.removeEventListener('abort', onGlobalAbort);

          if (emittedAnyText || closed || globalAbort.signal.aborted) {
            lastErr = null;
            lastTimedOut = false;
            break;
          }

          lastTimedOut = attemptFirstTokenTimedOut;
          if (attemptFirstTokenTimedOut && i < attempts.length - 1 && !attempt.onlyNextOn5xx) {
            console.warn(`[ZP AI] ${attempt.model} first-token timeout (${attempt.firstTokenTimeoutMs}ms); trying fallback.`);
            continue;
          }
          if (attemptFirstTokenTimedOut) {
            break;
          }
        } catch (err: unknown) {
          clearTimeout(firstTokenTimer);
          globalAbort.signal.removeEventListener('abort', onGlobalAbort);

          if (closed || globalAbort.signal.aborted) {
            throw err;
          }

          lastErr = err;
          lastTimedOut = attemptFirstTokenTimedOut;
          const nextAttempt = attempts[i + 1];
          const isModelSwitch = Boolean(nextAttempt && nextAttempt.model !== attempt.model);
          const canRetryOrFallback =
            !emittedAnyText &&
            Boolean(nextAttempt) &&
            (isModelSwitch
              ? attemptFirstTokenTimedOut || isFallbackEligible(err)
              : !attemptFirstTokenTimedOut && isTransient5xxOrNetwork(err));

          if (canRetryOrFallback) {
            const reason = attemptFirstTokenTimedOut ? 'first-token timeout' : 'transient error';
            console.warn(`[ZP AI] ${attempt.model} ${reason}; retrying with ${nextAttempt.model}.`);
            continue;
          }
          throw err;
        }
      }

      clearTimeout(totalTimeoutId);
      if (closed || res.writableEnded) return;

      if (totalTimedOut || lastTimedOut) {
        res.write(
          `data: ${JSON.stringify({error: 'ZP AI took too long to respond. Please try again.'})}\n\n`,
        );
        res.end();
        return;
      }

      if (!emittedAnyText) {
        const fallbackMsg = lastErr
          ? 'ZP AI is temporarily busy. Please try again in a moment.'
          : "ZP AI couldn't generate a response for that prompt. Please try again.";
        res.write(`data: ${JSON.stringify({error: fallbackMsg})}\n\n`);
        res.end();
        return;
      }

      res.write(`data: ${JSON.stringify({done: true})}\n\n`);
      res.end();
    } catch (err: unknown) {
      clearTimeout(totalTimeoutId);
      if (closed || res.writableEnded) return;

      if (totalTimedOut || lastTimedOut) {
        res.write(
          `data: ${JSON.stringify({error: 'ZP AI took too long to respond. Please try again.'})}\n\n`,
        );
        res.end();
        return;
      }

      const rawMessage = err instanceof Error ? err.message : 'Failed to generate ZP AI response.';
      let friendly = "ZP AI couldn't complete the response. Please try again.";
      if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/.test(rawMessage)) {
        friendly =
          'Gemini API rejected the API key. Please check GEMINI_API_KEY in Settings > Secrets.';
      } else if (/RESOURCE_EXHAUSTED|429/.test(rawMessage)) {
        friendly = 'ZP AI reached its rate limit. Please wait a moment and try again.';
      } else if (/UNAVAILABLE|503|502|504|high demand/i.test(rawMessage)) {
        friendly = 'ZP AI is temporarily experiencing high demand. Please retry in a moment.';
      } else if (/INVALID_ARGUMENT|400/.test(rawMessage)) {
        friendly = 'Invalid request format sent to Gemini API. Try starting a new chat.';
      } else if (/AbortError|aborted/i.test(rawMessage)) {
        friendly = 'Request was cancelled or timed out. Please try again.';
      }

      res.write(`data: ${JSON.stringify({error: friendly})}\n\n`);
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZP workbench listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
