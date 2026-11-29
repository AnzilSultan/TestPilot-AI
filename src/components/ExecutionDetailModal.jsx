import React from 'react';
import { X, CheckCircle2, XCircle, AlertTriangle, Clock, Terminal, ArrowRight } from 'lucide-react';

export default function ExecutionDetailModal({ result, onClose, onNavigateToDiagnosis }) {
  if (!result) return null;

  const isPass = result.status === 'PASSED';
  const isFail = result.status === 'FAILED' || result.status === 'FAIL' || result.status === 'ERROR';
  const isFlaky = result.status === 'FLAKY';

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isPass && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
            {isFail && <XCircle className="w-5 h-5 text-rose-400 shrink-0" />}
            {isFlaky && <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-teal-300">{result.test_case_id}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                  isPass ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' :
                  isFail ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' :
                  'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}>
                  {result.status}
                </span>
                <span className="text-xs text-slate-400 font-mono">({result.duration_ms} ms)</span>
              </div>
              <h3 className="text-sm font-bold text-white mt-0.5">{result.test_name}</h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Observed Output:</span>
            <p className="text-slate-200 text-xs font-mono">{result.actual_output || 'No output recorded'}</p>
          </div>

          {result.error_message && (
            <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/40">
              <span className="text-[10px] font-mono text-rose-400 uppercase block mb-1">Captured Error Assertion:</span>
              <p className="text-rose-200 text-xs leading-relaxed">{result.error_message}</p>
            </div>
          )}

          {result.stack_trace && (
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-teal-400" />
                Raw Execution Log & Traceback
              </span>
              <pre className="font-mono text-[11px] text-slate-300 overflow-x-auto p-3 bg-slate-900/90 rounded border border-slate-800/80 whitespace-pre-wrap leading-relaxed">
                {result.stack_trace}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs">
          <span className="font-mono text-slate-500 text-[11px]">Run: {result.execution_id}</span>
          <div className="flex items-center gap-2">
            {(isFail || isFlaky) && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToDiagnosis();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold cursor-pointer"
              >
                <span>Diagnose Failure</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
