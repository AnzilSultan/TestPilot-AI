import React, { useState } from 'react';
import { 
  CheckSquare, 
  Search, 
  Filter, 
  Code, 
  Play, 
  ChevronDown, 
  ChevronRight, 
  ShieldCheck, 
  AlertCircle,
  Copy,
  Check
} from 'lucide-react';

export default function TestCasesView({ 
  testCases, 
  onUpdateStatus, 
  onTriggerExecution, 
  isExecuting 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');
  const [expandedId, setExpandedId] = useState(testCases[0]?.id || null);
  const [copiedId, setCopiedId] = useState(null);

  const categories = ['ALL', 'Functional', 'Negative', 'Boundary-Value', 'Security'];
  const priorities = ['ALL', 'High', 'Medium', 'Low'];

  const filteredCases = testCases.filter((tc) => {
    const matchesSearch = 
      tc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tc.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (tc.expected_outcome && tc.expected_outcome.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = selectedCategory === 'ALL' || tc.category === selectedCategory;
    const matchesPriority = selectedPriority === 'ALL' || tc.priority === selectedPriority;

    return matchesSearch && matchesCategory && matchesPriority;
  });

  const handleCopyCode = (id, code) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'Functional':
        return 'bg-teal-500/10 text-teal-300 border-teal-500/30';
      case 'Negative':
        return 'bg-rose-500/10 text-rose-300 border-rose-500/30';
      case 'Boundary-Value':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
      case 'Security':
        return 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white tracking-tight">AI Test Generation Repository</h2>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              Module 2
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Structured functional, negative, boundary-value, and security test scenarios generated from verified specifications.
          </p>
        </div>

        <button
          onClick={() => onTriggerExecution('demonstration')}
          disabled={isExecuting}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-slate-950 text-xs font-bold shadow-md shadow-teal-500/20 transition cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Execute Entire Test Suite</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by test name, ID, or criteria..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-teal-500/50"
          />
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <span className="text-[11px] text-slate-500 font-mono mr-1">CATEGORY:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Test Cases Count Summary */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-mono">
        <span>Showing {filteredCases.length} of {testCases.length} test cases</span>
        <span>Requirement Traceability: REQ-Linked</span>
      </div>

      {/* Test Cases Accordion / List */}
      <div className="space-y-3">
        {filteredCases.length === 0 ? (
          <div className="p-12 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400">
            <CheckSquare className="w-8 h-8 mx-auto text-slate-600 mb-2" />
            <p className="text-sm font-medium text-slate-300">No matching test cases found</p>
            <p className="text-xs text-slate-500 mt-1">Try modifying your category filter or search query.</p>
          </div>
        ) : (
          filteredCases.map((tc) => {
            const isExpanded = expandedId === tc.id;
            return (
              <div
                key={tc.id}
                className={`rounded-xl border transition-all ${
                  isExpanded 
                    ? 'bg-slate-900 border-teal-500/40 shadow-md' 
                    : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                {/* Accordion Header */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : tc.id)}
                  className="p-4 flex items-center justify-between cursor-pointer select-none"
                >
                  <div className="flex items-center gap-3">
                    <button className="text-slate-500 hover:text-slate-300">
                      {isExpanded ? <ChevronDown className="w-4 h-4 text-teal-400" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                    <span className="font-mono text-xs font-bold text-teal-300">{tc.id}</span>
                    <h3 className="text-xs sm:text-sm font-semibold text-slate-100">{tc.name}</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${getCategoryBadge(tc.category)}`}>
                      {tc.category}
                    </span>
                    <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-400 border border-slate-700">
                      {tc.priority}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                      tc.status === 'reviewed' 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {tc.status}
                    </span>
                  </div>
                </div>

                {/* Expanded Details Body */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-800/60 space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left: Preconditions & Steps */}
                      <div className="space-y-3">
                        <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
                          <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Preconditions:</span>
                          <p className="text-slate-300 text-xs">{tc.preconditions || 'None specified'}</p>
                        </div>

                        <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
                          <span className="text-[10px] font-mono text-slate-500 uppercase block mb-2">Execution Steps:</span>
                          <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                            {Array.isArray(tc.steps) ? (
                              tc.steps.map((st, i) => (
                                <li key={i} className="leading-relaxed">{st}</li>
                              ))
                            ) : (
                              <li>{tc.steps || 'Send standard request payload'}</li>
                            )}
                          </ol>
                        </div>
                      </div>

                      {/* Right: Input Data & Expected Outcome */}
                      <div className="space-y-3">
                        <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
                          <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Test Input Payload:</span>
                          <pre className="font-mono text-[11px] text-teal-300 bg-slate-900/90 p-2.5 rounded border border-slate-800 overflow-x-auto">
                            {typeof tc.input_data === 'object' ? JSON.stringify(tc.input_data, null, 2) : tc.input_data || '{}'}
                          </pre>
                        </div>

                        <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
                          <span className="text-[10px] font-mono text-emerald-400 uppercase block mb-1">Expected Outcome:</span>
                          <p className="text-slate-200 text-xs leading-relaxed">{tc.expected_outcome}</p>
                        </div>
                      </div>
                    </div>

                    {/* Generated Executable Code Snippet */}
                    {tc.code_snippet && (
                      <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                            <Code className="w-3.5 h-3.5 text-teal-400" />
                            Executable Pytest Specification
                          </span>
                          <button
                            onClick={() => handleCopyCode(tc.id, tc.code_snippet)}
                            className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 font-mono cursor-pointer"
                          >
                            {copiedId === tc.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy Code</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="font-mono text-xs text-slate-300 overflow-x-auto p-3 bg-slate-900/80 rounded border border-slate-800/80 leading-relaxed">
                          {tc.code_snippet}
                        </pre>
                      </div>
                    )}

                    {/* Status Toggle Action */}
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-[11px] font-mono text-slate-500">
                        Source Requirement: <span className="text-slate-400">{tc.requirement_id}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {tc.status !== 'reviewed' && (
                          <button
                            onClick={() => onUpdateStatus(tc.id, 'reviewed')}
                            className="px-3 py-1 text-xs font-semibold rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                          >
                            Approve & Mark Reviewed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
