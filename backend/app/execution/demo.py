"""Module 3: Demo mode.

Produces a predictable set of results for presentations without running
pytest. Outcomes are fixed except one test that fails on every third run,
so repeated runs show changing history. Results use the same format as
real runs, so Module 4 can diagnose them in the same way.
Real execution is done by runner.run_pytest().
"""

from __future__ import annotations

from datetime import datetime, timezone

from .runner import summarise

_SCENARIOS = [
    ("demo/test_auth.py::test_login_with_valid_credentials", "functional", 42, None),
    ("demo/test_auth.py::test_login_rejects_wrong_password", "negative", 38, None),
    ("demo/test_auth.py::test_password_reset_token_expiry", "boundary", 55, (
        "FAILED",
        "AssertionError: assert 3601 <= 3600",
        "demo/test_auth.py:48: in test_password_reset_token_expiry\n"
        "    assert token.ttl_seconds <= 3600\n"
        "E   AssertionError: assert 3601 <= 3600\n"
        "E    +  where 3601 = <Token>.ttl_seconds",
    )),
    ("demo/test_auth.py::test_session_cache_connection", "integration", 310, (
        "FAILED",
        "ConnectionRefusedError: [Errno 111] Connection refused",
        "demo/test_auth.py:71: in test_session_cache_connection\n"
        "    cache.connect('localhost', 6379)\n"
        "E   ConnectionRefusedError: [Errno 111] Connection refused",
    )),
    ("demo/test_auth.py::test_profile_update_persists", "functional", 61, None),
]
# Fails on every third demo run to show changing history.
_INTERMITTENT = (
    "demo/test_auth.py::test_token_refresh_under_load", "integration", 480, (
        "FAILED",
        "TimeoutError: refresh did not complete within 0.5s",
        "demo/test_auth.py:93: in test_token_refresh_under_load\n"
        "    result = refresh_future.result(timeout=0.5)\n"
        "E   TimeoutError: refresh did not complete within 0.5s",
    ),
)


def run_demo(run_number: int) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    scenarios = list(_SCENARIOS)
    intermittent_fails = run_number % 3 == 0
    nid, cat, ms, failure = _INTERMITTENT
    scenarios.append((nid, cat, ms, failure if intermittent_fails else None))

    results = []
    for node_id, category, duration_ms, failure in scenarios:
        status, message, trace = ("PASSED", "", "") if failure is None else failure
        results.append({
            "test_case_id": node_id,
            "test_name": node_id.split("::")[-1],
            "category": category,
            "status": status,
            "duration_ms": duration_ms,
            "error_message": message,
            "stack_trace": trace,
            "actual_output": "" if failure else "Verified successfully",
            "executed_at": now,
        })
    return {
        "started_at": now,
        "finished_at": now,
        "duration_ms": sum(r["duration_ms"] for r in results),
        "exit_code": 1 if any(r["status"] != "PASSED" for r in results) else 0,
        "console_output": "",
        "results": results,
        **summarise(results),
    }
