import React from 'react';
import { AlertOctagon, ShieldCheck, EyeOff, Lock } from 'lucide-react';

export default function ShadowDiffView({ shadowTokens, draftBrief }) {
  return (
    <div className="p-5 space-y-5 overflow-y-auto h-full">
      <div className="rounded-xl bg-rose-950/30 border border-rose-500/30 p-4">
        <div className="flex items-start gap-3">
          <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-rose-200">
              Why Standard AI Causes Scope Creep: The "Silent Hallucination" Diff
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              When you paste a vague client DM into ChatGPT, it invents missing pages, timelines, and features to sound helpful. BriefReady runs a deterministic substring check and locks every unverified parameter to{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">To be confirmed</code>.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Standard Unguarded LLM */}
        <div className="rounded-xl bg-slate-900 border border-rose-500/40 overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-rose-950/40 border-b border-rose-500/30 flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
              <EyeOff className="w-4 h-4" />
              Standard Unguarded LLM Output
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
              High Dispute Risk
            </span>
          </div>
          <div className="p-4 text-sm leading-7 text-slate-200 space-y-3">
            <p>
              {shadowTokens.map((tok, idx) =>
                tok.is_hallucinated ? (
                  <span
                    key={idx}
                    title={tok.reason}
                    className="bg-rose-500/25 text-rose-200 border-b-2 border-rose-500 px-1 py-0.5 rounded mx-0.5 cursor-help"
                  >
                    {tok.text}
                  </span>
                ) : (
                  <span key={idx}>{tok.text}</span>
                )
              )}
            </p>
            <div className="pt-3 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-rose-400">
                Detected Fabrications (0 Matches in Client Text):
              </div>
              {shadowTokens
                .filter((t) => t.is_hallucinated)
                .map((t, idx) => (
                  <div key={idx} className="text-xs text-slate-400 flex items-start gap-2">
                    <span className="text-rose-400 font-mono">✕</span>
                    <span>
                      <strong className="text-rose-300">"{t.text}"</strong> — {t.reason}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Right: BriefReady Zero-Assumption Output */}
        <div className="rounded-xl bg-slate-900 border border-emerald-500/40 overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-emerald-950/40 border-b border-emerald-500/30 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              BriefReady Zero-Assumption Lock
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
              100% Verbatim Grounded
            </span>
          </div>
          <div className="p-4 space-y-2.5">
            {draftBrief.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/80 border border-slate-800"
              >
                <span className="text-xs text-slate-400">{field.label}</span>
                {field.status === 'tbc' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <Lock className="w-3 h-3" />
                    To be confirmed
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {field.value}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
