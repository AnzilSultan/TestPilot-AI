import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  CheckSquare, 
  PlayCircle, 
  AlertTriangle, 
  BarChart3, 
  FolderKanban, 
  ShieldCheck, 
  Terminal,
  Cpu,
  Layers
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, healthStatus, flakyCount }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'requirements', label: 'Req Intelligence', icon: FileText, badge: 'AI Gen' },
    { id: 'test-cases', label: 'Test Cases', icon: CheckSquare },
    { id: 'execution', label: 'Test Execution', icon: PlayCircle },
    { 
      id: 'failures', 
      label: 'Failure Diagnosis', 
      icon: AlertTriangle, 
      badge: flakyCount > 0 ? `${flakyCount} Alert` : null,
      badgeColor: 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
    },
    { id: 'analytics', label: 'Reliability Analytics', icon: BarChart3 },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
  ];

  return (
    <aside className="w-64 bg-slate-900/95 border-r border-slate-800 flex flex-col justify-between h-screen shrink-0 sticky top-0 select-none">
      <div>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-slate-950 font-bold shadow-md shadow-teal-500/10">
              <ShieldCheck className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-base tracking-tight text-white">TestPilot AI</span>
                <span className="px-1.5 py-0.5 text-[10px] uppercase font-mono font-bold tracking-wider bg-teal-500/10 text-teal-400 border border-teal-500/20 rounded">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">Software Test & Reliability Platform</p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
            Core Modules
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-teal-500/15 to-emerald-500/5 text-teal-300 border border-teal-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${item.badgeColor || 'bg-slate-800 text-teal-300 border border-slate-700'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* System Status / Academic Footer */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Engine Ready
          </span>
          <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
            SQLite
          </span>
        </div>

        <div className="rounded-md bg-slate-900/90 border border-slate-800 p-2.5 text-[11px] text-slate-400 space-y-1">
          <div className="flex items-center justify-between text-slate-300 font-medium">
            <span className="flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-teal-400" />
              Runtime
            </span>
            <span className="text-[10px] font-mono text-teal-400">Deterministic</span>
          </div>
          <p className="text-[10px] text-slate-500 truncate">CHRIST Univ · Team 5</p>
        </div>
      </div>
    </aside>
  );
}
