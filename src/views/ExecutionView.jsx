import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Terminal, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Cpu, 
  ExternalLink,
  RefreshCw,
  Eye,
  ShieldCheck,
  ChevronRight,
  MinusCircle
} from 'lucide-react';
import { fetchAvailableTests } from '../api';

export default function ExecutionView({ 
  executions, 
  currentExecution, 
  executionResults, 
  onRunExecution, 
  isExecuting, 
  onSelectExecution,
  onInspectResult,
  onNavigateToDiagnosis
}) {
  const [selectedMode, setSelectedMode] = useState('demonstration'); // 'demonstration' | 'pytest'
  const [availableTests, setAvailableTests] = useState([]);
  const [selectedTests, setSelectedTests] = useState([]); // empty = run the whole suite
  const [testListError, setTestListError] = useState(null);

  useEffect(() => {
    if (selectedMode !== 'pytest' || availableTests.length > 0) return;
    fetchAvailableTests()
      .then((data) => { setAvailableTests(data.tests || []); setTestListError(null); })
      .catch((err) => setTestListError(err.message));
  }, [selectedMode, availableTests.length]);

  const toggleTest = (id) =>
    setSelectedTests((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));

  const activeRun = currentExecution || executions[0] || null;
  const results = executionResults || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white tracking-tight">Automated Test Execution Center</h2>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              Module 3
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Orchestrate deterministic test suites or launch live pytest subprocess runners in application-controlled environments.
          </p>
        </div>

        {/* Primary Run Trigger */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => onRunExecution(selectedMode, selectedTests)}
            disabled={isExecuting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-slate-950 text-xs font-bold shadow-md shadow-teal-500/20 transition cursor-pointer disabled:opacity-50"
          >
            {isExecuting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Running Suite ({selectedMode === 'pytest' ? 'Pytest Subprocess' : 'Demo Engine'})...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Trigger New Execution Run</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mode Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Mode 1: Demonstration Execution Engine */}
        <div
          onClick={() => setSelectedMode('demonstration')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            selectedMode === 'demonstration'
              ? 'bg-slate-900 border-teal-500/50 shadow-md ring-1 ring-teal-500/30'
              : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${selectedMode === 'demonstration' ? 'bg-teal-400' : 'bg-slate-700'}`}></span>
              <h3 className="text-sm font-semibold text-white">Demonstration Execution Engine</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              Deterministic Simulation
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Processes full suite scenarios with deterministic results, simulated network latencies, and intermittent flakiness simulation across repeated runs.
          </p>
        </div>

        {/* Mode 2: Real Pytest Subprocess Engine */}
        <div
          onClick={() => setSelectedMode('pytest')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            selectedMode === 'pytest'
              ? 'bg-slate-900 border-teal-500/50 shadow-md ring-1 ring-teal-500/30'
              : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${selectedMode === 'pytest' ? 'bg-teal-400' : 'bg-slate-700'}`}></span>
              <h3 className="text-sm font-semibold text-white">Real Pytest Subprocess Runner</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Live Python Process
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Invokes live <code className="text-teal-300 font-mono">pytest</code> on <code className="text-teal-300 font-mono">backend/sample_app/test_registration.py</code>. Captures real standard output and short tracebacks.
          </p>
        </div>
      </div>

      {/* Test Selection (pytest mode) */}
      {selectedMode === 'pytest' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-slate-300 uppercase font-mono">
              Select Tests ({selectedTests.length === 0 ? `all ${availableTests.length}` : `${selectedTests.length} of ${availableTests.length}`})
            </h3>
            <div className="flex gap-2 text-[11px] font-mono">
              <button onClick={() => setSelectedTests(availableTests)} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer">Select all</button>
              <button onClick={() => setSelectedTests([])} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer">Clear (run all)</button>
            </div>
          </div>
          {testListError && <p className="text-xs text-rose-300">{testListError}</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto">
            {availableTests.map((id) => (
              <label key={id} className="flex items-center gap-2 text-[11px] font-mono text-slate-300 px-2 py-1 rounded hover:bg-slate-800/50 cursor-pointer">
                <input type="checkbox" checked={selectedTests.includes(id)} onChange={() => toggleTest(id)} className="accent-teal-500" />
                <span className="truncate" title={id}>{id.split('::').slice(1).join('::')}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Execution Run Summary Banner */}
      {activeRun && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-sm font-bold text-teal-300">{activeRun.id}</span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-300 font-medium">{activeRun.mode}</span>
              </div>
              <p className="text-xs text-slate-500">
                Executed on {new Date(activeRun.created_at).toLocaleString()}
              </p>
            </div>

            {/* Metric Pills */}
            <div className="flex items-center gap-2">
              <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
                <span className="text-slate-400">Total: </span>
                <span className="font-bold text-white">{activeRun.total_tests}</span>
              </div>
              <div className="px-3 py-1 rounded-lg bg-emerald-950/40 border border-emerald-800/40 text-xs font-mono">
                <span className="text-emerald-400">Passed: </span>
                <span className="font-bold text-emerald-300">{activeRun.passed}</span>
              </div>
              {activeRun.failed > 0 && (
                <div className="px-3 py-1 rounded-lg bg-rose-950/40 border border-rose-800/40 text-xs font-mono">
                  <span className="text-rose-400">Failed: </span>
                  <span className="font-bold text-rose-300">{activeRun.failed}</span>
                </div>
              )}
              {activeRun.errors > 0 && (
                <div className="px-3 py-1 rounded-lg bg-orange-950/40 border border-orange-800/40 text-xs font-mono">
                  <span className="text-orange-400">of which errors: </span>
                  <span className="font-bold text-orange-300">{activeRun.errors}</span>
                </div>
              )}
              {activeRun.skipped > 0 && (
                <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
                  <span className="text-slate-400">Skipped: </span>
                  <span className="font-bold text-slate-300">{activeRun.skipped}</span>
                </div>
              )}
              <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono flex items-center gap-1.5 text-slate-400">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>{activeRun.duration_ms} ms</span>
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 font-medium">Test Case</th>
                  <th className="pb-2.5 font-medium">Category</th>
                  <th className="pb-2.5 font-medium">Latency</th>
                  <th className="pb-2.5 font-medium">Result Detail</th>
                  <th className="pb-2.5 font-medium text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {results.map((res) => {
                  const isFail = res.status === 'FAILED' || res.status === 'FAIL';
                  const isError = res.status === 'ERROR';
                  const isSkipped = res.status === 'SKIPPED';
                  const isFlaky = res.status === 'FLAKY';
                  const isPass = res.status === 'PASSED';

                  return (
                    <tr key={res.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3">
                        {isPass && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            PASSED
                          </span>
                        )}
                        {isFail && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            <XCircle className="w-3 h-3 text-rose-400" />
                            FAILED
                          </span>
                        )}
                        {isError && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-orange-500/15 text-orange-300 border border-orange-500/30">
                            <AlertTriangle className="w-3 h-3 text-orange-400" />
                            ERROR
                          </span>
                        )}
                        {isSkipped && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-500/15 text-slate-300 border border-slate-500/30">
                            <MinusCircle className="w-3 h-3 text-slate-400" />
                            SKIPPED
                          </span>
                        )}
                        {isFlaky && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                            FLAKY
                          </span>
                        )}
                      </td>
                      <td className="py-3">
                        <p className="font-semibold text-slate-100">{res.test_name}</p>
                        <p className="text-[10px] font-mono text-slate-500">{res.test_case_id}</p>
                      </td>
                      <td className="py-3 text-slate-400 text-xs font-mono">{res.category}</td>
                      <td className="py-3 text-slate-400 text-xs font-mono">{res.duration_ms} ms</td>
                      <td className="py-3 text-slate-300 text-xs max-w-xs truncate">
                        {res.error_message ? (
                          <span className="text-rose-300 truncate block">{res.error_message}</span>
                        ) : (
                          <span className="text-slate-400 truncate block">{res.actual_output || 'Verified successfully'}</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => onInspectResult(res)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Historical Executions Selector */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <h3 className="text-xs font-semibold text-slate-300 uppercase font-mono mb-3">
          Historical Execution Runs ({executions.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {executions.map((ex) => (
            <div
              key={ex.id}
              onClick={() => onSelectExecution(ex.id)}
              className={`p-3 rounded-lg border cursor-pointer transition ${
                activeRun?.id === ex.id
                  ? 'bg-teal-950/30 border-teal-500/40 text-teal-300'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs mb-1">
                <span className="font-bold text-slate-200">{ex.id}</span>
                <span className="text-[10px] text-slate-500">
                  {new Date(ex.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mb-2">{ex.mode}</p>
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-emerald-400">{ex.passed} Pass</span>
                {ex.failed > 0 && <span className="text-rose-400">{ex.failed} Fail</span>}
                <span className="text-slate-500">{ex.duration_ms}ms</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
