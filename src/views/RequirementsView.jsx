import React, { useState } from 'react';
import { 
  FileText, 
  Sparkles, 
  Send, 
  Code, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight, 
  Check, 
  Play, 
  ShieldAlert,
  Layers,
  HelpCircle
} from 'lucide-react';

export default function RequirementsView({ 
  currentProject, 
  requirements, 
  onAnalyze, 
  isAnalyzing, 
  onExecuteTests, 
  onNavigate 
}) {
  const sampleRegistrationSpec = 
    "The registration API must accept a valid email address and a password containing at least eight characters. It must reject malformed email addresses, missing passwords, and passwords shorter than eight characters.";

  const samplePaymentSpec = 
    "The checkout payment processor must validate a 16-digit credit card number, a 3-digit CVV, and an expiry date in the future. It must reject expired cards, non-numeric CVVs, and amounts less than or equal to zero.";

  const [reqText, setReqText] = useState(sampleRegistrationSpec);
  const [reqTitle, setReqTitle] = useState("User Registration Credential Validation");
  const [targetType, setTargetType] = useState("REST API");
  const [selectedReq, setSelectedReq] = useState(requirements[0] || null);
  const [analysisFeedback, setAnalysisFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reqText.trim()) return;

    try {
      setAnalysisFeedback(null);
      const res = await onAnalyze({
        project_id: currentProject.id,
        raw_text: reqText,
        title: reqTitle,
        target_type: targetType
      });
      setSelectedReq(res.requirement);
      setAnalysisFeedback({
        type: 'success',
        message: `Successfully synthesized ${res.count} structured test scenarios from requirement.`
      });
    } catch (err) {
      setAnalysisFeedback({
        type: 'error',
        message: err.message || 'Requirement parsing failed'
      });
    }
  };

  const currentParsed = selectedReq?.parsed_entities || {};

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white tracking-tight">Requirement Intelligence Workspace</h2>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              Module 1 & 2
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Transform unstructured software specifications into verified behavioral models and structured test suites.
          </p>
        </div>

        {/* Engine Transparency Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="text-[11px] font-mono">
            Engine: <span className="text-teal-400">Deterministic Natural Language Parser</span>
          </span>
        </div>
      </div>

      {analysisFeedback && (
        <div className={`p-3 rounded-lg text-xs flex items-center justify-between ${
          analysisFeedback.type === 'success' 
            ? 'bg-emerald-950/40 border border-emerald-800/40 text-emerald-300' 
            : 'bg-rose-950/40 border border-rose-800/40 text-rose-300'
        }`}>
          <span>{analysisFeedback.message}</span>
          <button onClick={() => setAnalysisFeedback(null)} className="text-xs opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Main Grid: Form on Left, Extracted Model on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Form Column */}
        <div className="lg:col-span-5 space-y-4">
          <form onSubmit={handleSubmit} className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 uppercase font-mono">
                Specification Input
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setReqText(sampleRegistrationSpec);
                    setReqTitle("User Registration Credential Validation");
                  }}
                  className="text-[10px] text-teal-400 hover:text-teal-300 font-medium px-2 py-0.5 rounded bg-teal-500/10 border border-teal-500/20 cursor-pointer"
                >
                  Load Registration Spec
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReqText(samplePaymentSpec);
                    setReqTitle("Payment Gateway Validation Spec");
                  }}
                  className="text-[10px] text-slate-400 hover:text-slate-300 font-medium px-2 py-0.5 rounded bg-slate-800 border border-slate-700 cursor-pointer"
                >
                  Payment Spec
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Requirement Title
              </label>
              <input
                type="text"
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="e.g. User Registration Credential Validation"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-500/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Target Interface
                </label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-teal-500/50"
                >
                  <option value="REST API">REST API</option>
                  <option value="Python Module">Python Module</option>
                  <option value="Microservice">Microservice</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Synthesis Depth
                </label>
                <div className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-teal-400 font-mono">
                  Full Suite (6 Scenarios)
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center justify-between">
                <span>Natural Language Requirement</span>
                <span className="text-[10px] text-slate-500">{reqText.length} chars</span>
              </label>
              <textarea
                rows={6}
                value={reqText}
                onChange={(e) => setReqText(e.target.value)}
                placeholder="Paste product requirement, acceptance criteria, or API contract..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-100 font-sans focus:outline-none focus:border-teal-500/50 leading-relaxed"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isAnalyzing || !reqText.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-slate-950 text-xs font-bold shadow-md shadow-teal-500/20 transition cursor-pointer disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Test Scenarios...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Synthesize & Generate Test Suite</span>
                </>
              )}
            </button>
          </form>

          {/* Past Requirements List for Current Project */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-slate-300 uppercase font-mono mb-3">
              Stored Requirements ({requirements.length})
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {requirements.map((req) => (
                <button
                  key={req.id}
                  onClick={() => setSelectedReq(req)}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs transition cursor-pointer ${
                    selectedReq?.id === req.id
                      ? 'bg-teal-950/30 border-teal-500/40 text-teal-300'
                      : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-500 mb-1">
                    <span>{req.id}</span>
                    <span>{req.target_type}</span>
                  </div>
                  <p className="font-medium text-slate-200 line-clamp-1">{req.title}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Extracted Model & Generated Scenarios Column */}
        <div className="lg:col-span-7 space-y-4">
          {selectedReq ? (
            <div className="space-y-4">
              {/* Extracted Requirement Model Card */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                  <div>
                    <span className="text-[10px] font-mono text-teal-400 uppercase tracking-wider">Requirement Model</span>
                    <h3 className="text-sm font-bold text-white mt-0.5">{selectedReq.title}</h3>
                  </div>
                  <button
                    onClick={() => onExecuteTests('demonstration')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 text-xs font-semibold border border-teal-500/30 transition cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Run Test Cases</span>
                  </button>
                </div>

                {/* Behavioral Entities Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs mb-4">
                  {/* Expected Behaviors */}
                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                    <span className="text-[11px] font-mono text-emerald-400 font-semibold flex items-center gap-1.5 mb-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Expected Behaviors
                    </span>
                    <ul className="space-y-1 text-slate-300 text-[11px]">
                      {(currentParsed.expected_behaviors || [
                        "Accept registration with valid RFC 5322 email and password >= 8 chars",
                        "Return HTTP 201 Created on valid submission"
                      ]).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-slate-500">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Constraints */}
                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                    <span className="text-[11px] font-mono text-cyan-400 font-semibold flex items-center gap-1.5 mb-2">
                      <Layers className="w-3.5 h-3.5 text-cyan-400" />
                      Extracted Constraints
                    </span>
                    <ul className="space-y-1 text-slate-300 text-[11px]">
                      {(currentParsed.constraints || [
                        "email: RFC 5322 syntax required",
                        "password: length >= 8 characters"
                      ]).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-slate-500">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Boundary Conditions */}
                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                    <span className="text-[11px] font-mono text-amber-400 font-semibold flex items-center gap-1.5 mb-2">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                      Boundary Vectors
                    </span>
                    <ul className="space-y-1 text-slate-300 text-[11px]">
                      {(currentParsed.boundary_conditions || [
                        "Boundary: Password length 7 (must fail)",
                        "Boundary: Password length 8 (must pass)"
                      ]).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-slate-500">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Negative Conditions */}
                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                    <span className="text-[11px] font-mono text-rose-400 font-semibold flex items-center gap-1.5 mb-2">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                      Negative Scenarios
                    </span>
                    <ul className="space-y-1 text-slate-300 text-[11px]">
                      {(currentParsed.negative_conditions || [
                        "Reject malformed email without @ or domain",
                        "Reject missing password key"
                      ]).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-slate-500">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Raw Requirement Text Drawer */}
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/80 text-[11px] font-mono text-slate-400">
                  <span className="text-slate-500 block mb-1">SOURCE SPECIFICATION TEXT:</span>
                  <p className="text-slate-300 font-sans italic">"{selectedReq.raw_text}"</p>
                </div>
              </div>

              {/* Action Link to Full Test Cases View */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 to-teal-950/30 border border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-white">Synthesized Test Suite Generated</h4>
                  <p className="text-[11px] text-slate-400">Functional, negative, boundary, and security test cases are linked to this requirement.</p>
                </div>
                <button
                  onClick={() => onNavigate('test-cases')}
                  className="flex items-center gap-1.5 text-xs font-semibold text-teal-400 hover:text-teal-300 cursor-pointer"
                >
                  <span>Explore in Test Cases View</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400">
              <FileText className="w-8 h-8 mx-auto text-slate-600 mb-2" />
              <p className="text-sm font-medium text-slate-300">No requirement selected</p>
              <p className="text-xs text-slate-500 mt-1">Submit a new requirement or select an existing one to view synthesized criteria.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
