const BASE_URL = '/api';

export async function fetchHealth() {
  const res = await fetch(`${BASE_URL}/health`);
  return res.json();
}

export async function fetchProjects() {
  const res = await fetch(`${BASE_URL}/projects`);
  return res.json();
}

export async function createProject(data) {
  const res = await fetch(`${BASE_URL}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function fetchRequirements(projectId) {
  const url = projectId ? `${BASE_URL}/requirements?project_id=${projectId}` : `${BASE_URL}/requirements`;
  const res = await fetch(url);
  return res.json();
}

export async function analyzeRequirement(payload) {
  const res = await fetch(`${BASE_URL}/requirements/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Analysis failed' }));
    throw new Error(err.detail || 'Requirement analysis failed');
  }
  return res.json();
}

export async function fetchTestCases(projectId, requirementId) {
  let url = `${BASE_URL}/test-cases`;
  const params = new URLSearchParams();
  if (projectId) params.append('project_id', projectId);
  if (requirementId) params.append('requirement_id', requirementId);
  if (params.toString()) url += `?${params.toString()}`;
  const res = await fetch(url);
  return res.json();
}

export async function updateTestCaseStatus(testId, status) {
  const res = await fetch(`${BASE_URL}/test-cases/${testId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return res.json();
}

export async function runExecution(payload) {
  const res = await fetch(`${BASE_URL}/executions/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Execution failed' }));
    throw new Error(err.detail || 'Execution failed');
  }
  return res.json();
}

export async function fetchAvailableTests() {
  const res = await fetch(`${BASE_URL}/executions/tests`);
  if (!res.ok) throw new Error('Could not load test list');
  return res.json();
}

export async function fetchExecutions(projectId) {
  const url = projectId ? `${BASE_URL}/executions?project_id=${projectId}` : `${BASE_URL}/executions`;
  const res = await fetch(url);
  return res.json();
}

export async function fetchExecutionDetails(executionId) {
  const res = await fetch(`${BASE_URL}/executions/${executionId}`);
  if (!res.ok) throw new Error('Execution details not found');
  return res.json();
}

export async function fetchFailures(projectId) {
  const url = projectId ? `${BASE_URL}/failures?project_id=${projectId}` : `${BASE_URL}/failures`;
  const res = await fetch(url);
  return res.json();
}

export async function fetchAnalytics(projectId) {
  const url = projectId ? `${BASE_URL}/analytics?project_id=${projectId}` : `${BASE_URL}/analytics`;
  const res = await fetch(url);
  return res.json();
}
