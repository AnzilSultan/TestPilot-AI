import React from 'react';
import MetricCard from '../components/MetricCard';
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Play, 
  FileText, 
  Clock, 
  Cpu, 
  Layers, 
  ShieldCheck, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

export default function DashboardView({ 
  analytics, 
  recentExecutions, 
  testCases, 
  failures, 
  onNavigate, 
  onTriggerExecution,
  isExecuting,
  currentProject 
}) {
  const metrics = analytics?.metrics || {
    total_executions: 0,
    total_test_cases: testCases.length || 0,
    passed_count: 0,
    failed_count: 0,
    flaky_test_count: 0,
    pass_rate: 0,
    failure_rate: 0,
    flakiness_index: 0,
    health_status: 'HEALTHY'
  };

  const totalEvaluated = (metrics.passed_count + metrics.failed_count + metrics.flaky_test_count) || 1;
  const passPercent = Math.round((metrics.passed_count / totalEvaluated) * 100);
  const failPercent = Math.round((metrics.failed_count / totalEvaluated) * 100);
  const flakyPercent = Math.max(0, 100 - passPercent - failPercent);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-teal-950/40 border border-slate-800 p-6 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 text-[11px] font-mono font-medium rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20">
                ACTIVE WORKSPACE
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-slate-400 font-mono">SQLite Persistent Backend</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {currentProject?.name || 'User Authentication & Registration API'}
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl mt-1 leading-relaxed">
              {currentProject?.description || 'AI-assisted requirement intelligence, automated test synthesis, and test suite flakiness analytics.'}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => onNavigate('requirements')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700/80 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-teal-400" />
              <span>Analyze Requirement</span>
            </button>
            <button
              onClick={() => onTriggerExecution('demonstration')}
              disabled={isExecuting}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-slate-950 text-xs font-bold shadow-md shadow-teal-500/20 transition cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Execution Suite</span>
            </button>
          </div>
        </div>

        {/* Evaluation Transparency Note */}
        <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-teal-400"></span>
            <span>Seed dataset available for immediate review. Create new requirements or execute tests to append live records.</span>
          </div>
          <button 
            onClick={() => onTriggerExecution('pytest')} 
            className="text-teal-400 hover:text-teal-300 font-medium underline cursor-pointer"
          >
            Launch Real Pytest Runner →
          </button>
        </div>
      </div>

      {/* Summary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Test Cases"
          value={metrics.total_test_cases}
          subtext="Functional, Negative & Boundary"
          icon={Layers}
          color="slate"
        />
        <MetricCard
          title="Suite Pass Rate"
          value={`${metrics.pass_rate}%`}
          subtext={`${metrics.passed_count} of ${metrics.total_outcomes_recorded || metrics.total_test_cases} executed runs`}
          icon={CheckCircle2}
          color="emerald"
          trend={metrics.pass_rate >= 80 ? 'Optimal' : 'Investigate'}
          trendType={metrics.pass_rate >= 80 ? 'positive' : 'warning'}
        />
        <MetricCard
          title="Active Failures"
          value={metrics.failed_count}
          subtext="Regressions or assertion defects"
          icon={XCircle}
          color="rose"
          trend={metrics.failed_count > 0 ? `${metrics.failure_rate}% Rate` : 'Zero'}
          trendType={metrics.failed_count > 0 ? 'negative' : 'positive'}
        />
        <MetricCard
          title="Flaky Test Count"
          value={metrics.flaky_test_count}
          subtext="Inconsistent outcomes across runs"
          icon={AlertTriangle}
          color="amber"
          trend={metrics.flaky_test_count > 0 ? `${metrics.flakiness_index}% Index` : 'Stable'}
          trendType={metrics.flaky_test_count > 0 ? 'warning' : 'positive'}
        />
      </div>

      {/* Two-Column Middle Section: Outcome Chart & Health Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Outcome Breakdown Visualizer */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Test Outcome Distribution</h3>
              <p className="text-xs text-slate-400">Proportional aggregate of historical test execution outcomes</p>
            </div>
            <span className="text-[11px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
              {metrics.total_outcomes_recorded || 0} Runs
            </span>
          </div>

          {/* Progress Stack Bar */}
          <div className="w-full h-4 bg-slate-800 rounded-full overflow-hidden flex mb-4">
            <div 
              style={{ width: `${passPercent}%` }} 
              className="bg-emerald-500 transition-all duration-500" 
              title={`Passed: ${passPercent}%`} 
            />
            <div 
              style={{ width: `${failPercent}%` }} 
              className="bg-rose-500 transition-all duration-500" 
              title={`Failed: ${failPercent}%`} 
            />
            <div 
              style={{ width: `${flakyPercent}%` }} 
              className="bg-amber-500 transition-all duration-500" 
              title={`Flaky: ${flakyPercent}%`} 
            />
          </div>

          {/* Legend */}
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 shrink-0"></span>
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-mono">Passed</p>
                <p className="text-sm font-bold text-white font-mono">{metrics.passed_count} <span className="text-xs font-normal text-slate-400">({passPercent}%)</span></p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 shrink-0"></span>
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-mono">Failed</p>
                <p className="text-sm font-bold text-white font-mono">{metrics.failed_count} <span className="text-xs font-normal text-slate-400">({failPercent}%)</span></p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 shrink-0"></span>
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-mono">Flaky / Intermittent</p>
                <p className="text-sm font-bold text-white font-mono">{metrics.flaky_test_count} <span className="text-xs font-normal text-slate-400">({flakyPercent}%)</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Suite Health Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Suite Health Index</span>
              <ShieldCheck className="w-4 h-4 text-teal-400" />
            </div>
            <div className="flex items-center gap-2 mb-2">
              <span className={`px-2.5 py-1 text-xs font-bold font-mono uppercase rounded-md ${
                metrics.health_status === 'HEALTHY' 
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' 
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}>
                {metrics.health_status}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mt-2">
              {metrics.health_reason || 'Outcomes are consistent across runs.'}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-xs">
            <button
              onClick={() => onNavigate('analytics')}
              className="text-teal-400 hover:text-teal-300 font-medium flex items-center justify-between w-full cursor-pointer"
            >
              <span>View Reliability Math & Formulas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Executions & Failure Previews */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Executions Table */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Recent Test Executions</h3>
              <p className="text-xs text-slate-400">History of automated test runs and live execution metrics</p>
            </div>
            <button
              onClick={() => onNavigate('execution')}
              className="text-xs text-teal-400 hover:text-teal-300 font-medium cursor-pointer"
            >
              All Executions →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
                  <th className="pb-2.5 font-medium">Run ID</th>
                  <th className="pb-2.5 font-medium">Execution Engine</th>
                  <th className="pb-2.5 font-medium">Pass / Total</th>
                  <th className="pb-2.5 font-medium">Duration</th>
                  <th className="pb-2.5 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {recentExecutions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-slate-500">
                      No executions recorded yet. Click 'Run Suite' to initiate your first test run.
                    </td>
                  </tr>
                ) : (
                  recentExecutions.slice(0, 5).map((exec) => (
                    <tr key={exec.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 font-semibold text-teal-300">{exec.id}</td>
                      <td className="py-3 text-slate-300 font-sans">{exec.mode}</td>
                      <td className="py-3">
                        <span className="text-emerald-400 font-semibold">{exec.passed}</span>
                        <span className="text-slate-500"> / </span>
                        <span className="text-slate-300">{exec.total_tests}</span>
                        {exec.failed > 0 && (
                          <span className="ml-1.5 px-1.5 py-0.2 text-[10px] bg-rose-500/20 text-rose-300 rounded border border-rose-500/30">
                            {exec.failed} fail
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{exec.duration_ms} ms</span>
                      </td>
                      <td className="py-3 text-right text-slate-500 text-[11px]">
                        {new Date(exec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Failure Diagnosis Quick Panel */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">Active Failure Insights</h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/20">
                {failures.length} Reports
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Failure causes mapped to heuristics and corrective recommendations
            </p>

            {failures.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 text-center text-xs text-slate-400">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
                No unhandled failures in current suite.
              </div>
            ) : (
              <div className="space-y-3">
                {failures.slice(0, 2).map((f) => (
                  <div key={f.id} className="p-3 rounded-lg bg-slate-950/60 border border-rose-900/30 text-xs">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="font-semibold text-rose-300 truncate max-w-[170px]" title={f.test_name}>{f.test_name}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-rose-300 border border-slate-800 shrink-0">{f.failure_category}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2">
                      {f.suggested_action}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800">
            <button
              onClick={() => onNavigate('failures')}
              className="w-full text-center py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700/80 text-xs font-semibold text-slate-200 transition cursor-pointer"
            >
              Open Failure Diagnosis Panel →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
