import React from 'react';
import { Play, RefreshCw, Folder, Sparkles, CheckCircle2 } from 'lucide-react';

export default function TopNav({ 
  projects, 
  activeProjectId, 
  onSelectProject, 
  onRefresh, 
  onTriggerExecution, 
  isExecuting,
  title,
  subtitle 
}) {
  const currentProject = projects.find(p => p.id === activeProjectId) || projects[0] || {};

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Title & Path */}
      <div>
        <h1 className="text-base font-semibold text-slate-100 flex items-center gap-2">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Project Selector */}
        <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
          <Folder className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="text-slate-500 text-[11px] font-mono">PROJECT:</span>
          <select 
            value={activeProjectId || ''} 
            onChange={(e) => onSelectProject(e.target.value)}
            className="bg-transparent text-slate-200 text-xs font-medium focus:outline-none cursor-pointer max-w-[200px] truncate"
          >
            {projects.map(p => (
              <option key={p.id} value={p.id} className="bg-slate-900 text-slate-200">
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Engine Transparency Pill */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-950/40 border border-teal-800/40 text-[11px] text-teal-300 font-mono">
          <Sparkles className="w-3 h-3 text-teal-400" />
          <span>Rule & AI Intelligence Active</span>
        </div>

        {/* Refresh Button */}
        <button
          onClick={onRefresh}
          title="Refresh Data from SQLite Backend"
          className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg border border-slate-800 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Quick Run Execution Button */}
        <button
          onClick={() => onTriggerExecution('demonstration')}
          disabled={isExecuting}
          className="flex items-center gap-2 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-slate-950 font-semibold px-3.5 py-1.5 rounded-lg text-xs shadow-md shadow-teal-500/10 transition-all disabled:opacity-50 cursor-pointer"
        >
          {isExecuting ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Running...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Suite</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
