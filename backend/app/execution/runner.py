"""Module 3: Automated Test Execution.

Runs a real pytest process on a test suite, collects every test's result
from pytest's JUnit XML report and returns a run summary.
"""

from __future__ import annotations

import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

from .junit_parser import ERROR, FAILED, PASSED, SKIPPED, parse_junit_xml

BACKEND_DIR = Path(__file__).resolve().parents[2]
SAMPLE_SUITE = BACKEND_DIR / "sample_app"
DEFAULT_TIMEOUT_S = 120

# pytest exit codes: 0 all passed, 1 some failed, 5 no tests collected.
# 2, 3 and 4 mean the run itself broke (interrupted, internal or usage error).
_RUN_OK_CODES = {0, 1, 5}


class ExecutionError(RuntimeError):
    """The test run could not be completed (as opposed to tests failing)."""


def _pytest_base(suite: Path) -> list[str]:
    return [sys.executable, "-m", "pytest", "-p", "no:cacheprovider", "--rootdir", str(suite)]


def discover_tests(suite_path: str | Path = SAMPLE_SUITE, timeout_s: int = 60) -> list[str]:
    """Return the node ids of all tests pytest can collect in the suite."""
    suite = Path(suite_path).resolve()
    if not suite.is_dir():
        raise ExecutionError(f"Test suite folder not found: {suite}")
    proc = subprocess.run(
        _pytest_base(suite) + ["--collect-only", "-q"],
        cwd=suite, capture_output=True, text=True, timeout=timeout_s,
    )
    return [line.strip() for line in proc.stdout.splitlines() if "::" in line]


def summarise(results: list[dict]) -> dict:
    counts = {s: 0 for s in (PASSED, FAILED, ERROR, SKIPPED)}
    for r in results:
        counts[r["status"]] = counts.get(r["status"], 0) + 1
    return {
        "total_tests": len(results),
        "passed": counts[PASSED],
        # "failed" counts every unsuccessful test (assertion failures and errors);
        # "errors" shows how many of those were errors outside the test body.
        "failed": counts[FAILED] + counts[ERROR],
        "errors": counts[ERROR],
        "skipped": counts[SKIPPED],
    }


def run_pytest(
    suite_path: str | Path = SAMPLE_SUITE,
    test_ids: list[str] | None = None,
    timeout_s: int = DEFAULT_TIMEOUT_S,
) -> dict:
    """Execute the selected tests (or the whole suite) and return results.

    test_ids must be node ids returned by discover_tests(); anything else is
    rejected so that user input can never be passed to pytest as an option.
    """
    suite = Path(suite_path).resolve()
    if not suite.is_dir():
        raise ExecutionError(f"Test suite folder not found: {suite}")

    targets = ["."]
    if test_ids:
        known = set(discover_tests(suite))
        unknown = [t for t in test_ids if t not in known]
        if unknown:
            raise ValueError(f"Unknown test id(s): {', '.join(unknown)}")
        targets = list(test_ids)

    started_at = datetime.now(timezone.utc)
    start = time.perf_counter()
    with tempfile.TemporaryDirectory() as tmp:
        report = Path(tmp) / "report.xml"
        cmd = _pytest_base(suite) + targets + [
            f"--junitxml={report}",
            "-o", "junit_family=xunit1",
            "-o", "junit_logging=all",
            "--tb=short",
        ]
        try:
            proc = subprocess.run(
                cmd, cwd=suite, capture_output=True, text=True, timeout=timeout_s,
            )
        except subprocess.TimeoutExpired as exc:
            raise ExecutionError(
                f"Test run exceeded the {timeout_s}s limit and was stopped."
            ) from exc

        if proc.returncode not in _RUN_OK_CODES or not report.exists():
            tail = (proc.stdout + proc.stderr)[-2000:]
            raise ExecutionError(
                f"pytest could not complete the run (exit code {proc.returncode}).\n{tail}"
            )
        results = parse_junit_xml(report)

    duration_ms = round((time.perf_counter() - start) * 1000)
    executed_at = started_at.isoformat()
    for r in results:
        r["executed_at"] = executed_at

    return {
        "started_at": executed_at,
        "finished_at": datetime.now(timezone.utc).isoformat(),
        "duration_ms": duration_ms,
        "exit_code": proc.returncode,
        "console_output": proc.stdout[-20000:],
        "results": results,
        **summarise(results),
    }
