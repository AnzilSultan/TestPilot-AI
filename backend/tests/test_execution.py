"""Tests for Module 3: Automated Test Execution."""

import pytest

from app.execution import ExecutionError, SAMPLE_SUITE, discover_tests, run_pytest
from app.execution.demo import run_demo
from app.execution.junit_parser import parse_junit_xml

SAMPLE_XML = """<?xml version="1.0" encoding="utf-8"?>
<testsuites><testsuite name="pytest" tests="3">
  <testcase classname="pkg.test_mod" name="test_ok" file="pkg/test_mod.py" line="3" time="0.012">
    <properties><property name="category" value="functional"/></properties>
    <system-out>printed text</system-out>
  </testcase>
  <testcase classname="pkg.test_mod.TestThing" name="test_bad" file="pkg/test_mod.py" line="9" time="0.5">
    <failure message="AssertionError: assert 1 == 2">pkg/test_mod.py:10: in test_bad
    assert 1 == 2
E   AssertionError: assert 1 == 2</failure>
  </testcase>
  <testcase classname="pkg.test_mod" name="test_skip" file="pkg/test_mod.py" line="14" time="0">
    <skipped type="pytest.skip" message="not ready"/>
  </testcase>
</testsuite></testsuites>"""


def test_parser_reads_status_duration_and_category():
    results = parse_junit_xml(SAMPLE_XML)
    assert [r["status"] for r in results] == ["PASSED", "FAILED", "SKIPPED"]
    ok, bad, skip = results
    assert ok["category"] == "functional"
    assert ok["duration_ms"] == 12
    assert ok["actual_output"] == "printed text"
    assert bad["error_message"] == "AssertionError: assert 1 == 2"
    assert "E   AssertionError" in bad["stack_trace"]
    assert skip["category"] == "uncategorized"


def test_parser_rebuilds_pytest_node_ids():
    ids = [r["test_case_id"] for r in parse_junit_xml(SAMPLE_XML)]
    assert ids == [
        "pkg/test_mod.py::test_ok",
        "pkg/test_mod.py::TestThing::test_bad",
        "pkg/test_mod.py::test_skip",
    ]


def test_discover_lists_every_test(mini_suite):
    tests = discover_tests(mini_suite)
    assert "test_mini.py::test_passes" in tests
    assert "test_mini.py::TestGroup::test_in_class" in tests
    assert len(tests) == 6


def test_run_executes_real_tests_and_records_each_outcome(mini_suite):
    run = run_pytest(mini_suite)
    by_name = {r["test_name"]: r for r in run["results"]}

    assert by_name["test_passes"]["status"] == "PASSED"
    assert "hello from test" in by_name["test_passes"]["actual_output"]
    assert by_name["test_assertion_fails"]["status"] == "FAILED"
    assert "assert 'ABC' == 'abd'" in by_name["test_assertion_fails"]["stack_trace"]
    assert by_name["test_missing_module"]["status"] == "FAILED"
    assert "ModuleNotFoundError" in by_name["test_missing_module"]["error_message"]
    assert by_name["test_setup_error"]["status"] == "ERROR"
    assert by_name["test_skipped"]["status"] == "SKIPPED"

    assert run["total_tests"] == 6
    assert run["passed"] == 2
    assert run["failed"] == 3       # 2 failures + 1 error
    assert run["errors"] == 1
    assert run["skipped"] == 1
    assert run["exit_code"] == 1
    assert run["duration_ms"] > 0
    assert all(r["executed_at"] == run["started_at"] for r in run["results"])


def test_run_only_selected_tests(mini_suite):
    run = run_pytest(mini_suite, test_ids=["test_mini.py::test_passes"])
    assert run["total_tests"] == 1
    assert run["results"][0]["status"] == "PASSED"
    assert run["exit_code"] == 0


def test_unknown_or_option_like_test_ids_are_rejected(mini_suite):
    with pytest.raises(ValueError, match="Unknown test id"):
        run_pytest(mini_suite, test_ids=["--collect-only"])
    with pytest.raises(ValueError):
        run_pytest(mini_suite, test_ids=["test_mini.py::does_not_exist"])


def test_missing_suite_folder_raises_execution_error(tmp_path):
    with pytest.raises(ExecutionError):
        run_pytest(tmp_path / "nope")


def test_run_that_exceeds_time_limit_is_stopped(tmp_path):
    suite = tmp_path / "slow"
    suite.mkdir()
    (suite / "pytest.ini").write_text("[pytest]\n")
    (suite / "test_slow.py").write_text("import time\ndef test_slow():\n    time.sleep(10)\n")
    with pytest.raises(ExecutionError, match="limit"):
        run_pytest(suite, timeout_s=3)


def test_sample_suite_is_runnable():
    run = run_pytest(SAMPLE_SUITE)
    assert run["total_tests"] == 11
    statuses = {r["test_name"]: r["status"] for r in run["results"]}
    assert statuses["test_valid_email_is_accepted"] == "PASSED"
    assert statuses["test_password_of_exactly_minimum_length_is_accepted"] == "FAILED"
    assert statuses["test_seeded_users_can_log_in"] == "ERROR"
    categories = {r["test_name"]: r["category"] for r in run["results"]}
    assert categories["test_password_of_exactly_minimum_length_is_accepted"] == "boundary"


def test_demo_mode_is_predictable_and_fails_every_third_run():
    first, third = run_demo(1), run_demo(3)
    assert first["total_tests"] == third["total_tests"] == 6
    assert first["failed"] == 2
    assert third["failed"] == 3
    assert [r["status"] for r in run_demo(1)["results"]] == [r["status"] for r in first["results"]]


def test_empty_captured_sections_are_not_recorded_as_output():
    # pytest 9.2 on Windows writes these headers even when a test prints nothing
    xml = """<testsuites><testsuite><testcase classname="t" name="test_quiet" file="t.py" time="0.001">
<system-out>--------------------------------- Captured Log ---------------------------------

--------------------------------- Captured Out ---------------------------------
--------------------------------- Captured Err ---------------------------------</system-out>
</testcase><testcase classname="t" name="test_loud" file="t.py" time="0.001">
<system-out>--------------------------------- Captured Out ---------------------------------
hello
--------------------------------- Captured Err ---------------------------------</system-out>
</testcase></testsuite></testsuites>"""
    quiet, loud = parse_junit_xml(xml)
    assert quiet["actual_output"] == ""
    assert loud["actual_output"] == "[Captured Out]\nhello"
