import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TopNav from './components/TopNav';
import DashboardView from './views/DashboardView';
import RequirementsView from './views/RequirementsView';
import TestCasesView from './views/TestCasesView';
import ExecutionView from './views/ExecutionView';
import FailureDiagnosisView from './views/FailureDiagnosisView';
import AnalyticsView from './views/AnalyticsView';
import ProjectsView from './views/ProjectsView';
import ExecutionDetailModal from './components/ExecutionDetailModal';
import { 
  fetchProjects, 
  createProject, 
  fetchRequirements, 
  analyzeRequirement, 
  fetchTestCases, 
  updateTestCaseStatus, 
  runExecution, 
  fetchExecutions, 
  fetchExecutionDetails, 
  fetchFailures, 
  fetchAnalytics 
} from './api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  
  const [requirements, setRequirements] = useState([]);
  const [testCases, setTestCases] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [currentExecution, setCurrentExecution] = useState(null);
  const [executionResults, setExecutionResults] = useState([]);
  const [failures, setFailures] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [inspectingResult, setInspectingResult] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Initial load
  useEffect(() => {
    loadInitialData();
  }, []);

  // Reload project data when active project changes
  useEffect(() => {
    if (activeProjectId) {
      loadProjectData(activeProjectId);
    }
  }, [activeProjectId]);

  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      const projRes = await fetchProjects();
      const projList = projRes.projects || [];
      setProjects(projList);

      const defaultProjId = projList[0]?.id || 'PRJ-AUTH-SERVICE';
      setActiveProjectId(defaultProjId);
    } catch (err) {
      console.error('Failed to load initial data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProjectData = async (projId) => {
    try {
      const [reqRes, tcRes, exRes, failRes, anaRes] = await Promise.all([
        fetchRequirements(projId),
        fetchTestCases(projId),
        fetchExecutions(projId),
        fetchFailures(projId),
        fetchAnalytics(projId),
      ]);

      setRequirements(reqRes.requirements || []);
      setTestCases(tcRes.test_cases || []);
      
      const execList = exRes.executions || [];
      setExecutions(execList);
      
      if (execList.length > 0) {
        const latestExec = execList[0];
        setCurrentExecution(latestExec);
        const details = await fetchExecutionDetails(latestExec.id);
        setExecutionResults(details.results || []);
      } else {
        setCurrentExecution(null);
        setExecutionResults([]);
      }

      setFailures(failRes.failures || []);
      setAnalytics(anaRes || null);
    } catch (err) {
      console.error('Failed to load project details:', err);
    }
  };

  const handleSelectExecution = async (execId) => {
    try {
      const details = await fetchExecutionDetails(execId);
      setCurrentExecution(details.execution);
      setExecutionResults(details.results || []);
    } catch (err) {
      console.error('Failed to fetch execution details:', err);
    }
  };

  const handleAnalyzeRequirement = async (payload) => {
    setIsAnalyzing(true);
    try {
      const res = await analyzeRequirement(payload);
      showToast(`Synthesized ${res.count} test scenarios from requirement`);
      await loadProjectData(activeProjectId);
      return res;
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateTestCaseStatus = async (testId, status) => {
    try {
      await updateTestCaseStatus(testId, status);
      showToast(`Test ${testId} marked as ${status}`);
      const updated = await fetchTestCases(activeProjectId);
      setTestCases(updated.test_cases || []);
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  const handleTriggerExecution = async (mode = 'demonstration', testIds = []) => {
    setIsExecuting(true);
    try {
      const res = await runExecution({
        project_id: activeProjectId,
        mode: mode,
        test_ids: mode === 'pytest' && testIds.length > 0 ? testIds : null,
      });

      const modeLabel = mode === 'pytest' ? 'Pytest live runner' : 'Demonstration runner';
      showToast(`Execution finished via ${modeLabel}: ${res.execution.passed} passed, ${res.execution.failed} failed`);
      
      await loadProjectData(activeProjectId);
      setActiveTab('execution');
    } catch (err) {
      alert('Execution failed: ' + err.message);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleCreateProject = async (data) => {
    const res = await createProject(data);
    showToast(`Project '${data.name}' created`);
    const projRes = await fetchProjects();
    setProjects(projRes.projects || []);
    setActiveProjectId(res.id);
  };

  const currentProject = projects.find(p => p.id === activeProjectId) || projects[0] || {};

  const titles = {
    'dashboard': 'Platform Reliability Overview',
    'requirements': 'Requirement Intelligence & Synthesis',
    'test-cases': 'AI Test Generation Repository',
    'execution': 'Automated Test Execution Center',
    'failures': 'Intelligent Failure Diagnosis',
    'analytics': 'Test Suite Reliability & Flakiness Analytics',
    'projects': 'Project Workspaces'
  };

  const subtitles = {
    'dashboard': 'Consolidated software quality metrics and live execution telemetry',
    'requirements': 'Extract behavioral rules and synthesize structured test suites from specifications',
    'test-cases': 'Full repository of functional, negative, boundary-value, and security test cases',
    'execution': 'Run deterministic demonstration suites or execute real Python pytest subprocesses',
    'failures': 'Root-cause classification, expected vs observed behavioral diffs, and corrective actions',
    'analytics': 'Statistical flakiness analysis across executions and suite stability KPIs',
    'projects': 'Active software repositories and service targets'
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex flex-row font-sans antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-teal-500/50 text-teal-300 px-4 py-2.5 rounded-xl shadow-xl text-xs font-mono flex items-center gap-2 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-teal-400"></span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Persistent Left Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        healthStatus={analytics?.metrics?.health_status}
        flakyCount={analytics?.metrics?.flaky_test_count || 0}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto h-screen">
        {/* Sticky Top Navigation */}
        <TopNav 
          projects={projects}
          activeProjectId={activeProjectId}
          onSelectProject={setActiveProjectId}
          onRefresh={() => loadProjectData(activeProjectId)}
          onTriggerExecution={handleTriggerExecution}
          isExecuting={isExecuting}
          title={titles[activeTab]}
          subtitle={subtitles[activeTab]}
        />

        {/* View Switcher Container */}
        <main className="p-6 md:p-8 max-w-7xl w-full mx-auto pb-16">
          {activeTab === 'dashboard' && (
            <DashboardView
              analytics={analytics}
              recentExecutions={executions}
              testCases={testCases}
              failures={failures}
              onNavigate={setActiveTab}
              onTriggerExecution={handleTriggerExecution}
              isExecuting={isExecuting}
              currentProject={currentProject}
            />
          )}

          {activeTab === 'requirements' && (
            <RequirementsView
              currentProject={currentProject}
              requirements={requirements}
              onAnalyze={handleAnalyzeRequirement}
              isAnalyzing={isAnalyzing}
              onExecuteTests={handleTriggerExecution}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'test-cases' && (
            <TestCasesView
              testCases={testCases}
              onUpdateStatus={handleUpdateTestCaseStatus}
              onTriggerExecution={handleTriggerExecution}
              isExecuting={isExecuting}
            />
          )}

          {activeTab === 'execution' && (
            <ExecutionView
              executions={executions}
              currentExecution={currentExecution}
              executionResults={executionResults}
              onRunExecution={handleTriggerExecution}
              isExecuting={isExecuting}
              onSelectExecution={handleSelectExecution}
              onInspectResult={setInspectingResult}
              onNavigateToDiagnosis={() => setActiveTab('failures')}
            />
          )}

          {activeTab === 'failures' && (
            <FailureDiagnosisView
              failures={failures}
              onNavigateToExecution={() => setActiveTab('execution')}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              analytics={analytics}
              onTriggerExecution={handleTriggerExecution}
              isExecuting={isExecuting}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsView
              projects={projects}
              activeProjectId={activeProjectId}
              onSelectProject={setActiveProjectId}
              onCreateProject={handleCreateProject}
            />
          )}
        </main>
      </div>

      {/* Test Result Inspector Modal */}
      {inspectingResult && (
        <ExecutionDetailModal
          result={inspectingResult}
          onClose={() => setInspectingResult(null)}
          onNavigateToDiagnosis={() => setActiveTab('failures')}
        />
      )}
    </div>
  );
}
