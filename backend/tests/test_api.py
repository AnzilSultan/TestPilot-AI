"""Integration tests: Module 3 -> Module 4 through the HTTP API."""

import pytest
from fastapi.testclient import TestClient

from app import main
from app.storage import Storage


@pytest.fixture
def client(tmp_path):
    storage = Storage(tmp_path / "test.db")
    main.app.dependency_overrides[main.get_storage] = lambda: storage
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_available_tests_are_listed(client):
    data = client.get("/api/executions/tests").json()
    assert data["count"] == 11
    assert "test_registration.py::test_valid_email_is_accepted" in data["tests"]


def test_pytest_run_records_results_and_diagnoses_every_failure(client):
    res = client.post("/api/executions/run", json={"project_id": "PRJ-T", "mode": "pytest"})
    assert res.status_code == 200
    body = res.json()

    execution = body["execution"]
    assert execution["id"] == "EXE-0001"
    assert execution["mode"] == "Pytest Runner"
    assert execution["total_tests"] == 11
    assert execution["passed"] + execution["failed"] == 11

    unsuccessful = [r for r in body["results"] if r["status"] in ("FAILED", "ERROR")]
    assert len(body["diagnoses"]) == len(unsuccessful) == execution["failed"]
    assert {d["result_id"] for d in body["diagnoses"]} == {r["id"] for r in unsuccessful}

    categories = {d["test_name"]: d["failure_category"] for d in body["diagnoses"]}
    assert categories["test_password_of_exactly_minimum_length_is_accepted"] == "ASSERTION_FAILURE"
    assert categories["test_verification_email_is_sent_within_time_limit"] == "TIMEOUT"
    assert categories["test_smtp_host_is_configured"] == "ENVIRONMENT_ERROR"


def test_history_details_and_failures_are_kept(client):
    client.post("/api/executions/run", json={"project_id": "PRJ-T", "mode": "pytest"})
    client.post("/api/executions/run", json={"project_id": "PRJ-T", "mode": "demonstration"})
    client.post("/api/executions/run", json={"project_id": "OTHER", "mode": "demonstration"})

    history = client.get("/api/executions", params={"project_id": "PRJ-T"}).json()["executions"]
    assert [e["id"] for e in history] == ["EXE-0002", "EXE-0001"]

    detail = client.get("/api/executions/EXE-0001").json()
    assert len(detail["results"]) == 11
    assert detail["diagnoses"]

    failures = client.get("/api/failures", params={"project_id": "PRJ-T"}).json()["failures"]
    assert failures and all(f["project_id"] == "PRJ-T" for f in failures)
    one = client.get(f"/api/failures/{failures[0]['id']}").json()
    assert one["observed_evidence"] and one["debugging_steps"]


def test_selected_tests_only(client):
    tid = "test_registration.py::test_valid_email_is_accepted"
    body = client.post("/api/executions/run", json={"mode": "pytest", "test_ids": [tid]}).json()
    assert body["execution"]["total_tests"] == 1
    assert body["execution"]["selection"] == [tid]
    assert body["diagnoses"] == []


def test_bad_requests(client):
    assert client.post("/api/executions/run", json={"mode": "pytest", "test_ids": ["--help"]}).status_code == 400
    assert client.post("/api/executions/run", json={"mode": "nonsense"}).status_code == 422
    assert client.get("/api/executions/EXE-9999").status_code == 404
    assert client.get("/api/failures/DIAG-NOPE").status_code == 404
