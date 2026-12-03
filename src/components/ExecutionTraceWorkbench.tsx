import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Terminal,
} from 'lucide-react';
import {ZpRuntimeVariable, ZpTraceEvent} from '../types/trace';

export type TraceSpeed = 'slow' | 'normal' | 'fast';

const SPEED_DELAY_MS: Record<TraceSpeed, number> = {
  slow: 1350,
  normal: 750,
  fast: 320,
};

interface VariableVisualizerProps {
  variables: ZpRuntimeVariable[];
  changedNames: Set<string>;
  hasTrace: boolean;
  errorMessage?: string | null;
}

export const VariableVisualizerTable: React.FC<VariableVisualizerProps> = ({
  variables,
  changedNames,
  hasTrace,
  errorMessage,
}) => {
  if (errorMessage) {
    return (
      <div className="p-3 rounded border border-rose-500/30 bg-rose-500/[0.04] text-xs text-[var(--text-secondary)] flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
        <div>
          <div className="font-medium text-[var(--text-primary)]">Runtime state unavailable</div>
          <p className="mt-0.5 leading-5">
            Fix the error first, then run a trace to inspect live variable values.
          </p>
        </div>
      </div>
    );
  }

  if (!hasTrace) {
    return (
      <div className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
        No trace recorded yet. Click <span className="font-medium text-[var(--text-primary)]">Trace Execution</span> to inspect real runtime variables from the ZP interpreter.
      </div>
    );
  }

  if (variables.length === 0) {
    return (
      <div className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
        No variables are defined at this point in execution.
      </div>
    );
  }

  const hasMultipleScopes = variables.some((v) => v.scopeDepth > 0);

  return (
    <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
      <table className="w-full text-left text-xs border-collapse min-w-[260px]">
        <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
          <tr>
            <th className="px-3 py-1.5 font-medium">Name</th>
            <th className="px-3 py-1.5 font-medium">Type</th>
            <th className="px-3 py-1.5 font-medium">Value</th>
            {hasMultipleScopes && <th className="px-3 py-1.5 font-medium text-right">Scope</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
          {variables.map((v) => {
            const changed = changedNames.has(`${v.scopeDepth}:${v.name}`);
            return (
              <tr
                key={`${v.scopeDepth}:${v.name}`}
                className={`transition-colors duration-150 ${
                  changed ? 'bg-[var(--accent-soft-bg)]' : 'hover:bg-[var(--bg-app)]'
                }`}
              >
                <td className="px-3 py-1.5 text-[var(--text-primary)] font-medium whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    {changed && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[var(--accent-text)] shrink-0"
                        title="Updated in this step"
                      />
                    )}
                    <span className="truncate max-w-[110px]" title={v.name}>
                      {v.name}
                    </span>
                  </span>
                </td>
                <td className="px-3 py-1.5 text-[var(--text-secondary)] whitespace-nowrap font-sans">
                  {v.type}
                </td>
                <td
                  className="px-3 py-1.5 text-[var(--accent-text)] max-w-[200px] truncate"
                  title={v.value}
                >
                  {v.type === 'String' ? `"${v.value}"` : v.value}
                </td>
                {hasMultipleScopes && (
                  <td className="px-3 py-1.5 text-right text-[11px] font-sans text-[var(--text-muted)] whitespace-nowrap">
                    {v.scopeLabel} ({v.scopeDepth})
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

interface ExecutionTraceWorkbenchProps {
  events: ZpTraceEvent[];
  traceTruncated?: boolean;
  isTracing: boolean;
  traceError?: string | null;
  filename: string;
  onRunTrace: () => void;
  onActiveLineChange?: (line: number | null) => void;
  compact?: boolean;
}

function describeEvent(ev: ZpTraceEvent): {title: string; detail: string; evalBadge?: string} {
  switch (ev.type) {
    case 'variable_declaration':
      return {
        title: `Line ${ev.line} · Declare variable`,
        detail: `${ev.name} = ${ev.valueType === 'String' ? `"${ev.value}"` : ev.value}`,
      };
    case 'variable_update':
      return {
        title: `Line ${ev.line} · Update variable`,
        detail: `${ev.name} → ${ev.valueType === 'String' ? `"${ev.value}"` : ev.value}`,
      };
    case 'expression_eval':
      return {
        title: `Line ${ev.line} · Evaluate expression`,
        detail: `${ev.left} ${ev.op} ${ev.right} = ${ev.value}`,
        evalBadge: `${ev.left} ${ev.op} ${ev.right} = ${ev.value}`,
      };
    case 'output':
      return {
        title: `Line ${ev.line} · Terminal output`,
        detail: ev.value || '(empty line)',
      };
    case 'branch':
      return {
        title: `Line ${ev.line} · Condition check`,
        detail: `Condition evaluated to ${ev.conditionValue} → ${ev.taken === 'none' ? 'skipped' : `${ev.taken} branch`}`,
      };
    case 'loop_iteration':
      return {
        title: `Line ${ev.line} · Repeat iteration`,
        detail: `Iteration ${ev.index} of ${ev.total}`,
      };
    case 'call_enter':
      return {
        title: `Line ${ev.line} · Enter function`,
        detail: `Calling ${ev.callee}()`,
      };
    case 'call_return':
      return {
        title: `Line ${ev.line} · Return from function`,
        detail: `${ev.callee}() returned ${ev.value ?? 'null'}`,
      };
  }
}

export const ExecutionTraceWorkbench: React.FC<ExecutionTraceWorkbenchProps> = ({
  events,
  traceTruncated = false,
  isTracing,
  traceError,
  filename,
  onRunTrace,
  onActiveLineChange,
  compact = false,
}) => {
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<TraceSpeed>('normal');

  useEffect(() => {
    if (events.length > 0) {
      setStepIndex(0);
      setPlaying(false);
    } else {
      setStepIndex(-1);
      setPlaying(false);
    }
  }, [events]);

  const currentEvent = stepIndex >= 0 && stepIndex < events.length ? events[stepIndex] : null;
  const previousEvent = stepIndex > 0 && stepIndex < events.length ? events[stepIndex - 1] : null;

  useEffect(() => {
    onActiveLineChange?.(currentEvent ? currentEvent.line : null);
  }, [currentEvent, onActiveLineChange]);

  useEffect(() => {
    if (!playing || events.length === 0) return;
    if (stepIndex >= events.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((i) => Math.min(events.length - 1, i + 1));
    }, SPEED_DELAY_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [events.length, playing, speed, stepIndex]);

  const changedNames = useMemo(() => {
    const changed = new Set<string>();
    if (!currentEvent) return changed;
    if (currentEvent.type === 'variable_declaration' || currentEvent.type === 'variable_update') {
      changed.add(`${currentEvent.scopeDepth}:${currentEvent.name}`);
      return changed;
    }
    const prevMap = new Map<string, string>();
    for (const v of previousEvent?.variables ?? []) {
      prevMap.set(`${v.scopeDepth}:${v.name}`, `${v.type}:${v.value}`);
    }
    for (const v of currentEvent.variables) {
      const key = `${v.scopeDepth}:${v.name}`;
      if (prevMap.get(key) !== `${v.type}:${v.value}`) {
        changed.add(key);
      }
    }
    return changed;
  }, [currentEvent, previousEvent]);

  const accumulatedOutputs = useMemo(() => {
    if (stepIndex < 0) return [];
    return events
      .slice(0, stepIndex + 1)
      .filter((e): e is Extract<ZpTraceEvent, {type: 'output'}> => e.type === 'output')
      .map((e) => e.value);
  }, [events, stepIndex]);

  const currentVars = currentEvent?.variables ?? [];
  const info = currentEvent ? describeEvent(currentEvent) : null;

  return (
    <div className="space-y-3 font-sans">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRunTrace}
            disabled={isTracing}
            className="min-h-[36px] md:min-h-0 h-8 md:h-7 inline-flex items-center gap-1.5 px-3 md:px-2.5 rounded text-xs font-semibold bg-[var(--accent-green)] hover:bg-[var(--accent-green-hover)] text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isTracing ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Play className="w-3 h-3 fill-current" />
            )}
            <span>{isTracing ? 'Tracing...' : `Trace ${filename}`}</span>
          </button>

          {events.length > 0 && (
            <div className="inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
                disabled={stepIndex <= 0}
                title="Previous Step"
                aria-label="Previous Step"
                className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 p-1.5 md:p-1 flex items-center justify-center rounded-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (stepIndex >= events.length - 1) setStepIndex(0);
                  setPlaying((p) => !p);
                }}
                title={playing ? 'Pause' : 'Play'}
                aria-label={playing ? 'Pause' : 'Play'}
                className="min-h-[36px] md:min-h-0 px-2.5 md:px-2 py-1 rounded-sm text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1 cursor-pointer"
              >
                {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((i) => Math.min(events.length - 1, i + 1));
                }}
                disabled={stepIndex >= events.length - 1}
                title="Next Step"
                aria-label="Next Step"
                className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 p-1.5 md:p-1 flex items-center justify-center rounded-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(0);
                }}
                title="Restart Trace"
                aria-label="Restart Trace"
                className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 p-1.5 md:p-1 flex items-center justify-center rounded-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Speed Selector & Counter */}
        {events.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <div className="inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5">
              {(['slow', 'normal', 'fast'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`min-h-[30px] md:min-h-0 px-2.5 md:px-2 py-0.5 rounded-sm capitalize transition-colors cursor-pointer ${
                    speed === s
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] font-medium'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <span className="font-mono tabular-nums text-[var(--text-muted)]">
              Step {stepIndex + 1}/{events.length}
            </span>
          </div>
        )}
      </div>

      {traceTruncated && (
        <div className="text-[11px] text-amber-600 dark:text-amber-400">
          Trace capped at 1,500 steps to keep the debugger responsive.
        </div>
      )}

      {/* Active Step Summary + Variable Table + Terminal Preview */}
      {currentEvent && info ? (
        <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
          <div className="space-y-3">
            {/* Step Banner */}
            <div className="p-3 rounded border border-[var(--accent-green)]/30 bg-[var(--accent-soft-bg)] space-y-1">
              <div className="text-[11px] font-medium text-[var(--accent-text)]">
                {info.title}
              </div>
              <div className="font-mono text-xs text-[var(--text-primary)]">
                {info.detail}
              </div>
            </div>

            {/* Output so far */}
            <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] overflow-hidden">
              <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                <Terminal className="w-3 h-3" />
                <span>Output at Step {stepIndex + 1}</span>
              </div>
              <pre className="p-2.5 font-mono text-xs text-[var(--text-primary)] min-h-[42px] whitespace-pre-wrap">
                {accumulatedOutputs.length > 0 ? accumulatedOutputs.join('\n') : '(no output yet)'}
              </pre>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              Runtime Variables (ZP C11 Trace)
            </div>
            <VariableVisualizerTable
              variables={currentVars}
              changedNames={changedNames}
              hasTrace={true}
              errorMessage={traceError}
            />
          </div>
        </div>
      ) : (
        <VariableVisualizerTable
          variables={[]}
          changedNames={changedNames}
          hasTrace={events.length > 0}
          errorMessage={traceError}
        />
      )}
    </div>
  );
};
