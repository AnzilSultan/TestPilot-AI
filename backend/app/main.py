"""TestPilot AI backend: Module 3 (Automated Test Execution) and
Module 4 (Intelligent Failure Diagnosis) API.

Run with:  uvicorn app.main:app --reload --port 8000   (from the backend folder)
The React frontend's Vite dev server forwards /api requests here.
"""

from __future__ import annotations

from typing import Literal

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field

from .diagnosis import diagnose_results
from .execution import ExecutionError, SAMPLE_SUITE, discover_tests, run_pytest
from .execution.demo import run_demo
from .storage import Storage

app = FastAPI(title="TestPilot AI — Execution & Diagnosis API", version="1.0.0")

_storage: Storage | None = None
DEFAULT_PROJECT = "PRJ-AUTH-SERVICE"
MODE_LABELS = {"pytest": "Pytest Runner", "demonstration": "Demo Engine"}


def get_storage() -> Storage:
    global _storage
    if _storage is None:
        _storage = Storage()
    return _storage


class RunRequest(BaseModel):
    project_id: str | None = None
    mode: Literal["pytest", "demonstration"] = "pytest"
    test_ids: list[str] | None = Field(
        default=None, description="Node ids from GET /api/executions/tests; empty runs the whole suite."
    )


@app.get("/api/health")
def health():
    return {"status": "ok", "modules": ["automated-test-execution", "failure-diagnosis"]}


# ---------------------------------------------------------------- Module 3

@app.get("/api/executions/tests")
def list_available_tests():
    """Tests that can be selected for execution (collected by pytest)."""
    try:
        tests = discover_tests(SAMPLE_SUITE)
    except ExecutionError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    return {"suite": SAMPLE_SUITE.name, "tests": tests, "count": len(tests)}


@app.post("/api/executions/run")
def run_execution(req: RunRequest, storage: Storage = Depends(get_storage)):
    """Run tests (Module 3), store the results, then diagnose failures (Module 4)."""
    project_id = req.project_id or DEFAULT_PROJECT
    try:
        if req.mode == "pytest":
            run = run_pytest(SAMPLE_SUITE, test_ids=req.test_ids)
        else:
            run = run_demo(storage.next_run_number())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except ExecutionError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    execution = storage.save_execution(project_id, MODE_LABELS[req.mode], run, req.test_ids)
    results = storage.list_results(execution["id"])

    # Module 3 -> Module 4 hand-off: every FAILED / ERROR result is diagnosed.
    diagnoses = []
    for diagnosis in diagnose_results(results):
        diagnosis["project_id"] = project_id
        diagnoses.append(storage.save_diagnosis(diagnosis))

    return {"execution": execution, "results": results, "diagnoses": diagnoses}


@app.get("/api/executions")
def list_executions(project_id: str | None = None, storage: Storage = Depends(get_storage)):
    return {"executions": storage.list_executions(project_id)}


@app.get("/api/executions/{execution_id}")
def execution_details(execution_id: str, storage: Storage = Depends(get_storage)):
    execution = storage.get_execution(execution_id)
    if execution is None:
        raise HTTPException(status_code=404, detail=f"Execution {execution_id} not found")
    return {
        "execution": execution,
        "results": storage.list_results(execution_id),
        "diagnoses": storage.list_diagnoses(execution_id=execution_id),
    }


# ---------------------------------------------------------------- Module 4

@app.get("/api/failures")
def list_failures(project_id: str | None = None, execution_id: str | None = None,
                  storage: Storage = Depends(get_storage)):
    return {"failures": storage.list_diagnoses(project_id=project_id, execution_id=execution_id)}


@app.get("/api/failures/{diagnosis_id}")
def failure_details(diagnosis_id: str, storage: Storage = Depends(get_storage)):
    diagnosis = storage.get_diagnosis(diagnosis_id)
    if diagnosis is None:
        raise HTTPException(status_code=404, detail=f"Diagnosis {diagnosis_id} not found")
    return diagnosis
