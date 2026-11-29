"""Tests for Module 4: Intelligent Failure Diagnosis.

Tracebacks below are copied from real pytest runs (pytest 9, --tb=short).
"""

from app.diagnosis import diagnose, diagnose_results
from app.diagnosis import engine


def failed(trace, message="", status="FAILED", **extra):
    return {"id": "RES-1", "execution_id": "EXE-0001", "test_case_id": "t.py::test_x",
            "test_name": "test_x", "status": status, "error_message": message,
            "stack_trace": trace, "duration_ms": 5, **extra}


ASSERTION = """test_registration.py:67: in test_password_of_exactly_minimum_length_is_accepted
    assert validate_password("Secure12") == []
E   AssertionError: assert ['must be at ...8 characters'] == []
E
E     Left contains one more item: 'must be at least 8 characters'
E     Use -v to get more diff"""

TYPE_ERROR = """test_registration.py:76: in test_profile_lookup_is_case_insensitive
    assert profile["email"] == "alice@example.com"
           ^^^^^^^^^^^^^^^^
E   TypeError: 'NoneType' object is not subscriptable"""

TIMEOUT = """test_registration.py:85: in test_verification_email_is_sent_within_time_limit
    assert future.result(timeout=0.3) == "delivered"
           ^^^^^^^^^^^^^^^^^^^^^^^^^^
/usr/local/lib/python3.13/concurrent/futures/_base.py:462: in result
    raise TimeoutError()
E   TimeoutError"""

ENV_VAR = """test_registration.py:93: in test_smtp_host_is_configured
    assert load_smtp_host()
           ^^^^^^^^^^^^^^^^
registration.py:84: in load_smtp_host
    return os.environ["TESTPILOT_SMTP_HOST"]
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
<frozen os>:717: in __getitem__
    ???
E   KeyError: 'TESTPILOT_SMTP_HOST'"""

MISSING_MODULE = """test_registration.py:98: in test_users_can_be_exported_to_excel
    out = export_users_xlsx([{"username": "anzil", "email": "a@example.com"}], str(tmp_path / "u.xlsx"))
registration.py:91: in export_users_xlsx
    import xlsxwriter  # optional dependency, imported only when used
    ^^^^^^^^^^^^^^^^^
E   ModuleNotFoundError: No module named 'xlsxwriter'"""

SETUP_FILE = """conftest.py:28: in seed_users
    with open(path, encoding="utf-8") as fh:
         ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
E   FileNotFoundError: [Errno 2] No such file or directory: '/app/sample_app/data/seed_users.json'"""


def test_passed_and_skipped_results_are_not_diagnosed():
    assert diagnose({"status": "PASSED"}) is None
    assert diagnose({"status": "SKIPPED"}) is None


def test_assertion_failure():
    d = diagnose(failed(ASSERTION, "AssertionError: assert ['must be at ...8 characters'] == []"))
    assert d["failure_category"] == engine.ASSERTION_FAILURE
    assert d["confidence"] == engine.HIGH
    assert '`validate_password("Secure12") == []`' in d["expected_behavior"]
    assert "Left contains one more item: 'must be at least 8 characters'" in d["actual_behavior"]
    assert "Failing line in project code: assert validate_password(\"Secure12\") == []" in d["observed_evidence"]


def test_unhandled_exception_with_none_hint():
    d = diagnose(failed(TYPE_ERROR, "TypeError: 'NoneType' object is not subscriptable"))
    assert d["failure_category"] == engine.UNHANDLED_EXCEPTION
    assert d["matched_rule"] == "exception:TypeError"
    assert "may have returned None" in d["probable_causes"][0]
    assert 'profile["email"]' in d["actual_behavior"]


def test_timeout_is_classified_and_limit_extracted():
    d = diagnose(failed(TIMEOUT, "TimeoutError"))
    assert d["failure_category"] == engine.TIMEOUT
    assert d["confidence"] == engine.HIGH
    assert "0.3 s" in d["expected_behavior"]
    # the failing line comes from project code, not the standard library
    assert "Failing line in project code: assert future.result(timeout=0.3) == \"delivered\"" in d["observed_evidence"]


def test_timeout_word_in_source_code_alone_is_not_a_timeout():
    trace = """t.py:3: in test_x
    assert compute(timeout=5) == 3
E   AssertionError: assert 2 == 3"""
    assert diagnose(failed(trace, "AssertionError: assert 2 == 3"))["failure_category"] == engine.ASSERTION_FAILURE


def test_missing_environment_variable():
    d = diagnose(failed(ENV_VAR, "KeyError: 'TESTPILOT_SMTP_HOST'"))
    assert d["failure_category"] == engine.ENVIRONMENT_ERROR
    assert d["matched_rule"] == "missing-environment-variable"
    assert "TESTPILOT_SMTP_HOST" in d["expected_behavior"]
    assert "registration.py:84" in d["actual_behavior"]


def test_missing_dependency():
    d = diagnose(failed(MISSING_MODULE, "ModuleNotFoundError: No module named 'xlsxwriter'"))
    assert d["failure_category"] == engine.MISSING_DEPENDENCY
    assert any("pip install xlsxwriter" in s for s in d["debugging_steps"])


def test_setup_error_on_missing_file_notes_test_body_never_ran():
    msg = 'failed on setup with "FileNotFoundError: [Errno 2] No such file or directory: \'/app/x.json\'"'
    d = diagnose(failed(SETUP_FILE, msg, status="ERROR"))
    assert d["failure_category"] == engine.ENVIRONMENT_ERROR
    assert d["observed_evidence"][0] == "Status: ERROR (during test setup)"
    assert "before the test body ran" in d["probable_causes"][0]


def test_setup_error_with_generic_exception_is_setup_category():
    trace = """t.py:6: in broken
    raise RuntimeError("fixture exploded")
E   RuntimeError: fixture exploded"""
    d = diagnose(failed(trace, 'failed on setup with "RuntimeError: fixture exploded"', status="ERROR"))
    assert d["failure_category"] == engine.TEST_SETUP_ERROR


def test_connection_refused_is_environment_with_medium_confidence():
    trace = """t.py:71: in test_cache
    cache.connect('localhost', 6379)
E   ConnectionRefusedError: [Errno 111] Connection refused"""
    d = diagnose(failed(trace, "ConnectionRefusedError: [Errno 111] Connection refused"))
    assert d["failure_category"] == engine.ENVIRONMENT_ERROR
    assert d["confidence"] == engine.MEDIUM


def test_unrecognised_output_is_unclassified_not_guessed():
    d = diagnose(failed("", "something odd happened"))
    assert d["failure_category"] == engine.UNCLASSIFIED
    assert d["confidence"] == engine.LOW
    assert "no cause can be suggested" in d["probable_causes"][0]


def test_every_diagnosis_separates_evidence_causes_and_steps():
    d = diagnose(failed(ASSERTION, "AssertionError"))
    for key in ("observed_evidence", "probable_causes", "debugging_steps"):
        assert isinstance(d[key], list) and d[key]
    assert d["suggested_action"].startswith("1. ")
    assert d["error_log"] == ASSERTION
    assert d["diagnostic_engine"] == engine.ENGINE_NAME


def test_diagnose_results_only_returns_failures():
    results = [{"status": "PASSED"}, failed(ASSERTION, "AssertionError"), {"status": "SKIPPED"}]
    assert len(diagnose_results(results)) == 1


def test_windows_paths_are_shown_with_single_backslashes():
    trace = """conftest.py:28: in seed_users
    with open(path, encoding="utf-8") as fh:
E   FileNotFoundError: [Errno 2] No such file or directory: 'C:\\\\Users\\\\austi\\\\TestPilot-AI\\\\backend\\\\sample_app\\\\data\\\\seed_users.json'"""
    msg = "failed on setup with \"FileNotFoundError: [Errno 2] No such file or directory: 'C:\\\\Users\\\\austi\\\\data.json'\""
    d = diagnose(failed(trace, msg, status="ERROR"))
    assert "C:\\Users\\austi\\TestPilot-AI\\backend\\sample_app\\data\\seed_users.json should exist" in d["expected_behavior"]
    assert "\\\\" not in d["expected_behavior"]
