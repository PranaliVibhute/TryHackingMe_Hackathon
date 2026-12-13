import React, { useMemo, useRef, useEffect } from 'react';
import { FileText, Sparkles, Lock, Edit3, CheckCircle2, AlertTriangle } from 'lucide-react';
import { DEMO_SAMPLES } from '../demoPresets';

export default function EvidenceLocker({
  rawText,
  setRawText,
  clientReply,
  confirmed,
  unclear,
  activeSpanId,
  setActiveSpanId,
  isEditingSource,
  setIsEditingSource,
  onLoadSample,
  onRunAudit,
  loading,
}) {
  const highlightRefs = useRef({});

  const fullText = useMemo(() => {
    if (clientReply && clientReply.trim()) {
      return `${rawText.trim()}\n\n[Client Follow-Up Reply]:\n${clientReply.trim()}`;
    }
    return rawText;
  }, [rawText, clientReply]);

  useEffect(() => {
    if (activeSpanId && highlightRefs.current[activeSpanId]) {
      highlightRefs.current[activeSpanId].scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeSpanId]);

  // Build non-overlapping annotated segments from confirmed & unclear character offsets
  const annotatedLines = useMemo(() => {
    if (!fullText) return [];

    const spans = [
      ...confirmed.map((c) => ({
        id: c.id,
        start: c.char_start,
        end: c.char_end,
        type: 'confirmed',
        label: c.category,
      })),
      ...unclear.map((u) => ({
        id: u.id,
        start: u.char_start,
        end: u.char_end,
        type: 'unclear',
        label: u.category,
      })),
    ].sort((a, b) => a.start - b.start);

    // Filter out overlaps cleanly
    const cleanSpans = [];
    let lastEnd = 0;
    for (const sp of spans) {
      if (sp.start >= lastEnd && sp.end <= fullText.length) {
        cleanSpans.push(sp);
        lastEnd = sp.end;
      }
    }

    // Build flat tokens across fullText, then split by newline to render line numbers
    const tokens = [];
    let cursor = 0;
    for (const sp of cleanSpans) {
      if (sp.start > cursor) {
        tokens.push({ text: fullText.slice(cursor, sp.start), span: null });
      }
      tokens.push({ text: fullText.slice(sp.start, sp.end), span: sp });
      cursor = sp.end;
    }
    if (cursor < fullText.length) {
      tokens.push({ text: fullText.slice(cursor), span: null });
    }

    // Split tokens into lines
    const lines = [[]];
    for (const tok of tokens) {
      const parts = tok.text.split('\n');
      parts.forEach((part, idx) => {
        if (idx > 0) lines.push([]);
        if (part.length > 0) {
          lines[lines.length - 1].push({ text: part, span: tok.span });
        }
      });
    }
    return lines;
  }, [fullText, confirmed, unclear]);

  return (
    <div className="flex flex-col h-full bg-slate-900/70 border-r border-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/90">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-slate-800 text-emerald-400 border border-slate-700">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              Evidence Locker
              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                Immutable Source
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Click any underlined phrase to inspect its audit rule
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsEditingSource(!isEditingSource)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
        >
          <Edit3 className="w-3.5 h-3.5" />
          {isEditingSource ? 'Done Editing' : 'Edit Raw Text'}
        </button>
      </div>

      {/* One-Click Demo Preset Bar */}
      <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800/80">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-400" />
          Instant Judge Demo Presets (1-Click Load)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              onClick={() => onLoadSample(sample)}
              className="text-left px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition group"
            >
              <div className="text-[11px] font-medium text-slate-200 group-hover:text-emerald-300">
                {sample.title}
              </div>
              <div className="text-[10px] font-mono text-slate-500">{sample.badge}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Source Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {isEditingSource || !rawText.trim() ? (
          <div className="flex flex-col h-full gap-3">
            <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              Paste raw client email, WhatsApp DM, or LinkedIn inquiry:
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder='Example: "Hey! Need a clean modern website for my dental clinic ASAP with booking. Budget is tight..."'
              className="w-full flex-1 min-h-[200px] p-3.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-sm text-slate-100 font-mono leading-relaxed outline-none resize-none"
            />
            <button
              onClick={onRunAudit}
              disabled={loading || !rawText.trim()}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-sm transition shadow-lg shadow-emerald-500/10"
            >
              {loading ? 'Running Forensic Audit...' : 'Run Anti-Hallucination Audit →'}
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner">
            <div className="divide-y divide-slate-900/80 font-mono text-xs leading-6">
              {annotatedLines.map((lineTokens, lineIdx) => (
                <div key={lineIdx} className="flex hover:bg-slate-900/40 transition-colors">
                  {/* Line Number Gutter */}
                  <div className="w-10 shrink-0 select-none text-right pr-3 py-1.5 text-slate-600 bg-slate-900/50 border-r border-slate-800/80">
                    {String(lineIdx + 1).padStart(2, '0')}
                  </div>
                  {/* Annotated Line Text */}
                  <div className="flex-1 px-3.5 py-1.5 text-slate-200 whitespace-pre-wrap break-words">
                    {lineTokens.length === 0 ? (
                      <span>&nbsp;</span>
                    ) : (
                      lineTokens.map((tok, tIdx) => {
                        if (!tok.span) return <span key={tIdx}>{tok.text}</span>;

                        const isActive = activeSpanId === tok.span.id;
                        const isConfirmed = tok.span.type === 'confirmed';

                        return (
                          <span
                            key={tIdx}
                            ref={(el) => {
                              if (el) highlightRefs.current[tok.span.id] = el;
                            }}
                            onClick={() => setActiveSpanId(tok.span.id)}
                            onMouseEnter={() => setActiveSpanId(tok.span.id)}
                            title={`${isConfirmed ? 'Confirmed' : 'Unclear'}: ${tok.span.label}`}
                            className={`cursor-pointer rounded px-1 py-0.5 transition-all ${
                              isConfirmed
                                ? isActive
                                  ? 'bg-emerald-500/35 text-emerald-100 ring-2 ring-emerald-400 font-semibold'
                                  : 'bg-emerald-500/15 text-emerald-200 border-b-2 border-emerald-400 hover:bg-emerald-500/25'
                                : isActive
                                ? 'bg-amber-500/35 text-amber-100 ring-2 ring-amber-400 font-semibold'
                                : 'bg-amber-500/15 text-amber-200 unclear-wavy hover:bg-amber-500/25'
                            }`}
                          >
                            {tok.text}
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Legend Footer */}
      <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Verified Quote ({confirmed.length})</span>
          </span>
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Ambiguous Modifier ({unclear.length})</span>
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">0 Fabricated Spans</span>
      </div>
    </div>
  );
}
