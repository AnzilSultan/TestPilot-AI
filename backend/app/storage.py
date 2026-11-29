"""SQLite storage for execution history (Module 3) and diagnoses (Module 4)."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from pathlib import Path

DEFAULT_DB = Path(__file__).resolve().parents[1] / "data" / "testpilot.db"

_SCHEMA = """
CREATE TABLE IF NOT EXISTS executions (
    id TEXT PRIMARY KEY,
    seq INTEGER NOT NULL,
    project_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    created_at TEXT NOT NULL,
    finished_at TEXT,
    total_tests INTEGER, passed INTEGER, failed INTEGER, errors INTEGER, skipped INTEGER,
    duration_ms INTEGER,
    exit_code INTEGER,
    selection TEXT,
    console_output TEXT
);
CREATE TABLE IF NOT EXISTS results (
    id TEXT PRIMARY KEY,
    execution_id TEXT NOT NULL REFERENCES executions(id),
    test_case_id TEXT, test_name TEXT, category TEXT, status TEXT,
    duration_ms INTEGER, error_message TEXT, stack_trace TEXT, actual_output TEXT,
    executed_at TEXT
);
CREATE TABLE IF NOT EXISTS diagnoses (
    id TEXT PRIMARY KEY,
    result_id TEXT NOT NULL REFERENCES results(id),
    execution_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    test_case_id TEXT, test_name TEXT,
    failure_category TEXT, confidence TEXT, matched_rule TEXT,
    observed_evidence TEXT, expected_behavior TEXT, actual_behavior TEXT,
    probable_causes TEXT, debugging_steps TEXT, suggested_action TEXT,
    error_log TEXT, diagnostic_engine TEXT, created_at TEXT
);
"""

_JSON_FIELDS = ("observed_evidence", "probable_causes", "debugging_steps", "selection")


def _short_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8].upper()}"


class Storage:
    def __init__(self, db_path: str | Path | None = None) -> None:
        self.db_path = Path(db_path or os.environ.get("TESTPILOT_DB") or DEFAULT_DB)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.executescript(_SCHEMA)

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    @staticmethod
    def _row(row: sqlite3.Row | None) -> dict | None:
        if row is None:
            return None
        data = dict(row)
        for field in _JSON_FIELDS:
            if field in data and data[field] is not None:
                data[field] = json.loads(data[field])
        return data

    # ---------- executions (Module 3) ----------

    def next_run_number(self) -> int:
        with self._connect() as conn:
            return (conn.execute("SELECT COALESCE(MAX(seq), 0) FROM executions").fetchone()[0]) + 1

    def save_execution(self, project_id: str, mode: str, run: dict, selection: list[str] | None) -> dict:
        seq = self.next_run_number()
        execution_id = f"EXE-{seq:04d}"
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO executions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (execution_id, seq, project_id, mode, run["started_at"], run["finished_at"],
                 run["total_tests"], run["passed"], run["failed"], run["errors"], run["skipped"],
                 run["duration_ms"], run["exit_code"], json.dumps(selection or []),
                 run.get("console_output", "")),
            )
            for r in run["results"]:
                r["id"] = _short_id("RES")
                r["execution_id"] = execution_id
                conn.execute(
                    "INSERT INTO results VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                    (r["id"], execution_id, r["test_case_id"], r["test_name"], r["category"],
                     r["status"], r["duration_ms"], r["error_message"], r["stack_trace"],
                     r["actual_output"], r["executed_at"]),
                )
        return self.get_execution(execution_id)

    def get_execution(self, execution_id: str) -> dict | None:
        with self._connect() as conn:
            return self._row(conn.execute(
                "SELECT * FROM executions WHERE id = ?", (execution_id,)).fetchone())

    def list_executions(self, project_id: str | None = None) -> list[dict]:
        sql = "SELECT * FROM executions"
        args: tuple = ()
        if project_id:
            sql += " WHERE project_id = ?"
            args = (project_id,)
        with self._connect() as conn:
            rows = conn.execute(sql + " ORDER BY seq DESC", args).fetchall()
        out = []
        for row in rows:
            data = self._row(row)
            data.pop("console_output", None)  # large; only needed in the detail view
            out.append(data)
        return out

    def list_results(self, execution_id: str) -> list[dict]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM results WHERE execution_id = ? ORDER BY rowid", (execution_id,)
            ).fetchall()
        return [self._row(r) for r in rows]

    # ---------- diagnoses (Module 4) ----------

    def save_diagnosis(self, diagnosis: dict) -> dict:
        diagnosis = dict(diagnosis)
        diagnosis["id"] = _short_id("DIAG")
        cols = [
            "id", "result_id", "execution_id", "project_id", "test_case_id", "test_name",
            "failure_category", "confidence", "matched_rule", "observed_evidence",
            "expected_behavior", "actual_behavior", "probable_causes", "debugging_steps",
            "suggested_action", "error_log", "diagnostic_engine", "created_at",
        ]
        values = [
            json.dumps(diagnosis[c]) if c in _JSON_FIELDS else diagnosis.get(c) for c in cols
        ]
        with self._connect() as conn:
            conn.execute(
                f"INSERT INTO diagnoses ({','.join(cols)}) VALUES ({','.join('?' * len(cols))})",
                values,
            )
        return diagnosis

    def list_diagnoses(self, project_id: str | None = None, execution_id: str | None = None) -> list[dict]:
        clauses, args = [], []
        if project_id:
            clauses.append("project_id = ?")
            args.append(project_id)
        if execution_id:
            clauses.append("execution_id = ?")
            args.append(execution_id)
        sql = "SELECT * FROM diagnoses"
        if clauses:
            sql += " WHERE " + " AND ".join(clauses)
        with self._connect() as conn:
            rows = conn.execute(sql + " ORDER BY created_at DESC, rowid DESC", args).fetchall()
        return [self._row(r) for r in rows]

    def get_diagnosis(self, diagnosis_id: str) -> dict | None:
        with self._connect() as conn:
            return self._row(conn.execute(
                "SELECT * FROM diagnoses WHERE id = ?", (diagnosis_id,)).fetchone())
