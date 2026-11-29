import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Terminal, 
  CheckCircle, 
  Wrench, 
  Code, 
  ArrowRight, 
  ShieldAlert, 
  Cpu, 
  Sparkles,
  ChevronRight
} from 'lucide-react';

export default function FailureDiagnosisView({ failures, onNavigateToExecution }) {
  const [selectedReportId, setSelectedReportId] = useState(failures[0]?.id || null);

  const activeReport = failures.find(f => f.id === selectedReportId) || failures[0] || null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white tracking-tight">Intelligent Failure Diagnosis</h2>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
              Module 4
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Root-cause classification, expected vs observed behavioral diffs, and heuristic corrective recommendations.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="text-[11px] font-mono">
            Classifier: <span className="text-teal-400">Rule-Based Failure Heuristics</span>
          </span>
        </div>
      </div>

      {failures.length === 0 ? (
        <div className="p-16 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400">
          <CheckCircle className="w-10 h-10 mx-auto text-emerald-400 mb-3" />
          <h3 className="text-base font-semibold text-white">Zero Active Failures</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            All executed test scenarios currently pass cleanly. Trigger a demonstration execution with boundary tests or real pytest runner to evaluate failure diagnosis.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Reports List Column */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1 text-xs text-slate-400 font-mono">
              <span>CAPTURED FAILURES ({failures.length})</span>
            </div>

            <div className="space-y-2.5">
              {failures.map((f) => {
                const isSelected = activeReport?.id === f.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => setSelectedReportId(f.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-900 border-rose-500/50 shadow-md ring-1 ring-rose-500/30'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono text-slate-500">{f.id}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">
                        {f.failure_category}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-200 line-clamp-1">{f.test_name}</h4>
                    <p className="text-[11px] text-slate-400 font-mono mt-1">
                      Run: {f.execution_id}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed Diagnosis Card Column */}
          <div className="lg:col-span-8 space-y-4">
            {activeReport && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-5">
                {/* Title & Classification Banner */}
                <div className="border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                      {activeReport.failure_category}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs font-mono text-slate-400">Linked to {activeReport.test_case_id}</span>
                    {activeReport.confidence && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700" title="Confidence in the classification, not in the root cause">
                        Classification confidence: {activeReport.confidence}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white">{activeReport.test_name}</h3>
                </div>

                {/* Expected vs Actual Behavioral Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Expected Behavior */}
                  <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-mono font-semibold text-emerald-400 mb-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Expected Behavior Specification</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeReport.expected_behavior}
                    </p>
                  </div>

                  {/* Actual Observed Behavior */}
                  <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-mono font-semibold text-rose-400 mb-2">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                      <span>Actual Observed Behavior</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeReport.actual_behavior}
                    </p>
                  </div>
                </div>

                {/* Observed Evidence (facts from the test output) */}
                {activeReport.observed_evidence?.length > 0 && (
                  <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-mono font-semibold text-sky-400 mb-2">
                      <Code className="w-3.5 h-3.5 text-sky-400" />
                      <span>Observed Evidence (from the recorded output)</span>
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1 font-mono">
                      {activeReport.observed_evidence.map((e, i) => <li key={i}>• {e}</li>)}
                    </ul>
                  </div>
                )}

                {/* Probable Causes (possibilities, not confirmed) */}
                {activeReport.probable_causes?.length > 0 && (
                  <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-mono font-semibold text-amber-400 mb-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Possible Causes (not confirmed)</span>
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1">
                      {activeReport.probable_causes.map((c, i) => <li key={i}>• {c}</li>)}
                    </ul>
                  </div>
                )}

                {/* Captured Traceback / Error Log */}
                {activeReport.error_log && (
                  <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-rose-400" />
                        Captured Diagnostic Traceback
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">STDERR / STACK</span>
                    </div>
                    <pre className="font-mono text-xs text-rose-300/90 overflow-x-auto p-3 bg-slate-900/90 rounded border border-slate-800/80 leading-relaxed whitespace-pre-wrap">
                      {activeReport.error_log}
                    </pre>
                  </div>
                )}

                {/* Actionable Corrective Action Recommendation */}
                <div className="p-4 rounded-lg bg-gradient-to-r from-teal-950/30 to-slate-950 border border-teal-800/40">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-teal-300 mb-2">
                    <Wrench className="w-4 h-4 text-teal-400" />
                    <span>Suggested Debugging Steps</span>
                  </div>
                  <div className="text-xs text-slate-200 whitespace-pre-line leading-relaxed font-sans">
                    {activeReport.suggested_action}
                  </div>
                </div>

                {/* Transparency Attribution Footer */}
                <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Engine: {activeReport.diagnostic_engine || 'Deterministic Rule Heuristics'}{activeReport.matched_rule ? ` · rule: ${activeReport.matched_rule}` : ''}</span>
                  <span>Evaluated Hypothesis (Unverified Root Cause)</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
