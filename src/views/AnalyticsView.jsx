import React from 'react';
import MetricCard from '../components/MetricCard';
import { 
  BarChart3, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  ShieldCheck, 
  Clock, 
  Layers, 
  TrendingUp,
  Cpu
} from 'lucide-react';

export default function AnalyticsView({ analytics, onTriggerExecution, isExecuting }) {
  const metrics = analytics?.metrics || {
    total_executions: 0,
    total_test_cases: 0,
    total_outcomes_recorded: 0,
    passed_count: 0,
    failed_count: 0,
    flaky_test_count: 0,
    pass_rate: 0,
    failure_rate: 0,
    flakiness_index: 0,
    health_status: 'HEALTHY'
  };

  const flakyTests = analytics?.flaky_tests || [];
  const formulas = analytics?.formula_explanations || {};
  const recentRuns = analytics?.recent_executions || [];
  const categories = analytics?.category_distribution || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white tracking-tight">Test Quality & Reliability Analytics</h2>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              Module 5 & 6
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Statistical consistency analysis, empirical flakiness scoring across repeated runs, and test suite health KPIs.
          </p>
        </div>

        <button
          onClick={() => onTriggerExecution('demonstration')}
          disabled={isExecuting}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer disabled:opacity-50"
        >
          <span>Run Repeat Execution for Flake Check</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Suite Pass Rate"
          value={`${metrics.pass_rate}%`}
          subtext={`${metrics.passed_count} of ${metrics.total_outcomes_recorded} recorded runs`}
          icon={CheckCircle2}
          color="emerald"
        />
        <MetricCard
          title="Failure Rate"
          value={`${metrics.failure_rate}%`}
          subtext={`${metrics.failed_count} failing runs recorded`}
          icon={XCircle}
          color="rose"
        />
        <MetricCard
          title="Confirmed Flaky Tests"
          value={metrics.flaky_test_count}
          subtext="Tests with conflicting outcomes"
          icon={AlertTriangle}
          color="amber"
        />
        <MetricCard
          title="Flakiness Index"
          value={`${metrics.flakiness_index}%`}
          subtext="Flaky tests / evaluated tests"
          icon={TrendingUp}
          color="indigo"
        />
      </div>

      {/* Confirmed Flaky Tests Section */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Flaky Test Detection Engine (Module 5)</h3>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
            {flakyTests.length} Inconsistent Test Case(s)
          </span>
        </div>

        {flakyTests.length === 0 ? (
          <div className="p-8 text-center rounded-lg bg-slate-950/50 border border-slate-800 text-slate-400">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400 mb-2" />
            <p className="text-xs font-semibold text-slate-200">Zero Flakiness Detected</p>
            <p className="text-[11px] text-slate-500 mt-1">
              All test cases have yielded deterministic, identical outcomes across repeated executions under recorded conditions.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
                  <th className="pb-2.5 pr-4 font-medium w-1/4">Test Case</th>
                  <th className="pb-2.5 px-3 font-medium w-28">Category</th>
                  <th className="pb-2.5 px-3 font-medium w-36">Runs (Pass / Fail)</th>
                  <th className="pb-2.5 px-3 font-medium w-28">Flake Score</th>
                  <th className="pb-2.5 px-3 font-medium w-1/4">Hypothesis</th>
                  <th className="pb-2.5 pl-3 font-medium w-1/4">Remediation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {flakyTests.map((ft) => (
                  <tr key={ft.test_case_id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-100">{ft.test_name}</p>
                      <p className="text-[10px] font-mono text-teal-300">{ft.test_case_id}</p>
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-xs font-mono">{ft.category}</td>
                    <td className="py-3 px-3 font-mono whitespace-nowrap">
                      <span className="text-slate-300">{ft.total_runs} runs</span>
                      <span className="text-slate-500"> (</span>
                      <span className="text-emerald-400 font-semibold">{ft.pass_runs}P</span>
                      <span className="text-slate-500"> / </span>
                      <span className="text-rose-400 font-semibold">{ft.fail_runs}F</span>
                      <span className="text-slate-500">)</span>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {ft.flakiness_score}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300 text-xs leading-relaxed">
                      {ft.suspected_cause}
                    </td>
                    <td className="py-3 pl-3 text-teal-300 text-xs leading-relaxed font-sans">
                      {ft.recommended_fix}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Two Column Section: Mathematical Formulas & Historical Execution Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mathematical Formulas Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-semibold text-white">Empirical Metric Calculation Formulas</h3>
          </div>
          <p className="text-xs text-slate-400">
            For academic evaluation and verification, all KPIs are calculated directly from stored SQLite execution records without arbitrary approximations.
          </p>

          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
              <span className="text-[10px] font-mono uppercase text-teal-400 block mb-1">Pass Rate Formula:</span>
              <code className="text-slate-200 font-mono text-[11px] block bg-slate-900 p-2 rounded border border-slate-800/80">
                {formulas.pass_rate || "Pass Rate = (Total Passing Test Runs / Total Recorded Test Runs) * 100"}
              </code>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
              <span className="text-[10px] font-mono uppercase text-rose-400 block mb-1">Failure Rate Formula:</span>
              <code className="text-slate-200 font-mono text-[11px] block bg-slate-900 p-2 rounded border border-slate-800/80">
                {formulas.failure_rate || "Failure Rate = (Total Failing Test Runs / Total Recorded Test Runs) * 100"}
              </code>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
              <span className="text-[10px] font-mono uppercase text-amber-400 block mb-1">Flakiness Detection Rule:</span>
              <p className="text-slate-300 text-xs leading-relaxed">
                {formulas.flaky_detection_rule || "A test is identified as Flaky when outcomes vary across repeated executions without application code modifications."}
              </p>
            </div>
          </div>
        </div>

        {/* Recent Execution Runs & Duration Trend */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">Execution Trend Log</h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">Last 10 Runs</span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {recentRuns.map((r) => (
              <div key={r.id} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-200">{r.id}</span>
                    <span className="text-[10px] text-slate-400">({r.mode})</span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {new Date(r.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </p>
                </div>

                <div className="flex items-center gap-3 font-mono">
                  <div className="text-right">
                    <span className="text-emerald-400 font-bold">{r.passed}P</span>
                    {r.failed > 0 && <span className="text-rose-400 font-bold ml-1.5">{r.failed}F</span>}
                  </div>
                  <span className="text-slate-400 text-[11px] bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {r.duration_ms}ms
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
