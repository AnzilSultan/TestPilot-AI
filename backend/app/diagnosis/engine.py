"""Module 4: Intelligent Failure Diagnosis.

A transparent, rule-based engine. It reads the error message and traceback
that Module 3 recorded for a failed test and produces:

* observed_evidence - facts copied or extracted from the actual output
* failure_category  - which rule matched, with a confidence level for the
                      classification (not for the root cause)
* probable_causes   - possible explanations, worded as possibilities
* debugging_steps   - concrete things the developer can do next

No machine-learning model or external API is used: every conclusion can be
traced back to a rule and the evidence it matched.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import datetime, timezone

ENGINE_NAME = "TestPilot Rule-Based Diagnosis Engine v1"

ASSERTION_FAILURE = "ASSERTION_FAILURE"
UNHANDLED_EXCEPTION = "UNHANDLED_EXCEPTION"
TIMEOUT = "TIMEOUT"
MISSING_DEPENDENCY = "MISSING_DEPENDENCY"
ENVIRONMENT_ERROR = "ENVIRONMENT_ERROR"
TEST_SETUP_ERROR = "TEST_SETUP_ERROR"
UNCLASSIFIED = "UNCLASSIFIED"

HIGH, MEDIUM, LOW = "HIGH", "MEDIUM", "LOW"

DIAGNOSABLE_STATUSES = {"FAILED", "FAIL", "ERROR"}

_FRAME = re.compile(r"^(?P<file>[^\s:][^:]*?\.py|<[^>]+>):(?P<line>\d+): in (?P<func>\S+)", re.M)
_E_LINE = re.compile(r"^E {1,4}(?P<text>.*)$", re.M)
_EXCEPTION = re.compile(r"^(?P<type>[A-Za-z_][\w.]*)(?::\s?(?P<msg>.*))?$")
_LIBRARY_HINTS = ("site-packages", "/lib/python", "\\lib\\python", "<frozen")


@dataclass
class Evidence:
    """Facts extracted from a single failed result."""
    status: str
    phase: str
    exception_type: str | None
    exception_message: str
    error_lines: list[str]
    frames: list[dict]
    source_lines: list[str]
    raw_message: str
    raw_trace: str

    @property
    def test_frame(self) -> dict | None:
        return self.frames[0] if self.frames else None

    @property
    def origin_frame(self) -> dict | None:
        """Deepest frame in project code (skips standard library / packages)."""
        own = [f for f in self.frames if not any(h in f["file"] for h in _LIBRARY_HINTS)]
        return own[-1] if own else (self.frames[-1] if self.frames else None)

    @property
    def text(self) -> str:
        return f"{self.raw_message}\n{self.raw_trace}"


@dataclass
class Finding:
    category: str
    rule: str
    confidence: str
    expected: str
    actual: str
    causes: list[str] = field(default_factory=list)
    steps: list[str] = field(default_factory=list)


def _looks_like_exception(name: str) -> bool:
    last = name.split(".")[-1]
    return last[:1].isupper() and (
        last.endswith(("Error", "Exception", "Exit", "Interrupt", "Iteration", "Expired", "Timeout"))
        or last in {"Failed", "Timeout"}
    )


def extract_evidence(result: dict) -> Evidence:
    message = result.get("error_message") or ""
    trace = result.get("stack_trace") or ""
    status = (result.get("status") or "").upper()

    phase = "call"
    lowered = message.lower()
    if "failed on setup" in lowered:
        phase = "setup"
    elif "failed on teardown" in lowered:
        phase = "teardown"

    error_lines = [m.group("text").rstrip() for m in _E_LINE.finditer(trace)]
    error_lines = [line for line in error_lines if line.strip()]

    exc_type, exc_msg = None, ""
    candidates = error_lines + [message.replace('failed on setup with "', "").replace(
        'failed on teardown with "', "").rstrip('"')]
    for line in candidates:
        m = _EXCEPTION.match(line.strip())
        if m and _looks_like_exception(m.group("type")):
            exc_type, exc_msg = m.group("type"), (m.group("msg") or "").strip()
            # Python escapes backslashes in repr() text, so Windows paths arrive
            # as C:\\Users\\...; show them as the user would type them.
            exc_msg = exc_msg.replace("\\\\", "\\")
            break
    if exc_type is None and any(line.lstrip().startswith("assert ") for line in error_lines):
        exc_type = "AssertionError"

    frames: list[dict] = []
    source_lines: list[str] = []
    for line in trace.splitlines():
        m = _FRAME.match(line)
        if m:
            frames.append({**m.groupdict(), "source": None})
            continue
        code = line.strip()
        if line.startswith("    ") and code and code != "???" and not set(code) <= {"^", "~"}:
            source_lines.append(code)
            if frames and frames[-1]["source"] is None:
                frames[-1]["source"] = code

    return Evidence(status, phase, exc_type, exc_msg, error_lines, frames,
                    source_lines, message, trace)


def _where(frame: dict | None) -> str:
    return f"{frame['file']}:{frame['line']} (in {frame['func']})" if frame else "an unknown location"


def _rerun_step(result: dict) -> str:
    return f"Re-run only this test with full detail: pytest \"{result.get('test_case_id')}\" -vv"


# ---------------------------------------------------------------- rules

def _rule_missing_dependency(ev: Evidence, result: dict) -> Finding | None:
    if ev.exception_type not in ("ModuleNotFoundError", "ImportError"):
        return None
    module = re.search(r"No module named '([^']+)'", ev.text)
    name = re.search(r"cannot import name '([^']+)' from '([^']+)'", ev.text)
    if module:
        what = f"the module '{module.group(1)}'"
        package = module.group(1).split(".")[0]
        causes = [
            f"The package that provides '{package}' is not installed in the Python environment running the tests.",
            "The tests may be running in a different virtual environment from the one where it was installed.",
            f"'{package}' may be a project module that is missing or not on the import path.",
        ]
        steps = [
            f"Check whether it is installed: python -m pip show {package}",
            f"If it is a third-party package, install it (python -m pip install {package}) and add it to requirements.txt.",
            "Confirm which interpreter runs the tests: python -c \"import sys; print(sys.executable)\"",
            _rerun_step(result),
        ]
    elif name:
        what = f"'{name.group(1)}' from '{name.group(2)}'"
        causes = [
            f"'{name.group(2)}' does not define '{name.group(1)}' (renamed, removed or misspelt).",
            f"An installed version of '{name.group(2)}' differs from the version the code expects.",
            "A circular import may stop the module from finishing loading.",
        ]
        steps = [
            f"Open '{name.group(2)}' and search for '{name.group(1)}'.",
            f"Check the installed version: python -m pip show {name.group(2).split('.')[0]}",
            _rerun_step(result),
        ]
    else:
        what = "a module"
        causes = ["A required module could not be imported."]
        steps = ["Read the full import error in the traceback.", _rerun_step(result)]
    return Finding(
        MISSING_DEPENDENCY, "import-error", HIGH,
        expected=f"The test environment should be able to import {what}.",
        actual=f"Python raised {ev.exception_type}: {ev.exception_message} at {_where(ev.origin_frame)}.",
        causes=causes, steps=steps,
    )


def _rule_timeout(ev: Evidence, result: dict) -> Finding | None:
    exc = (ev.exception_type or "").split(".")[-1]
    by_type = exc in ("TimeoutError", "TimeoutExpired", "Timeout", "ReadTimeout", "ConnectTimeout")
    # Only the reported error is searched, not the source code, so a line such
    # as "assert x == y  # timeout handled" is not mistaken for a timeout.
    reported = "\n".join([ev.raw_message, *ev.error_lines])
    by_text = re.search(r"\btimed?[ -]?out\b", reported, re.I) is not None
    if not (by_type or by_text):
        return None
    limit = re.search(r"timeout\s*=\s*([\d.]+)", ev.raw_trace)
    limit_text = f" (a limit of {limit.group(1)} s appears in the failing line)" if limit else ""
    return Finding(
        TIMEOUT, "timeout-exception" if by_type else "timeout-message", HIGH if by_type else MEDIUM,
        expected=f"The operation called at {_where(ev.test_frame)} should finish within its time limit{limit_text}.",
        actual=(f"It did not finish in time: {ev.exception_type or 'timeout'}"
                f"{': ' + ev.exception_message if ev.exception_message else ''}. "
                f"Test duration was {result.get('duration_ms', '?')} ms."),
        causes=[
            "The called operation (for example a network, mail or database call) is slower than the limit allows.",
            "The time limit in the test may be too strict for this machine or environment.",
            "The operation may be blocked or waiting on a resource that never responds.",
        ],
        steps=[
            f"Time the operation on its own, outside the test, to see how long it really takes.",
            "Check whether an external service it depends on is running and reachable.",
            "Decide with the team whether the limit or the implementation should change.",
            _rerun_step(result),
        ],
    )


def _rule_environment(ev: Evidence, result: dict) -> Finding | None:
    exc = (ev.exception_type or "").split(".")[-1]
    trace = ev.raw_trace

    if exc == "KeyError" and ("environ" in trace or "getenv" in trace):
        var = ev.exception_message.strip("'\"") or "an environment variable"
        return Finding(
            ENVIRONMENT_ERROR, "missing-environment-variable", HIGH,
            expected=f"The environment variable {var} should be set when the tests run.",
            actual=f"Reading it raised KeyError: {ev.exception_message} at {_where(ev.origin_frame)}.",
            causes=[
                f"{var} is not defined in the shell or CI job that started the test run.",
                "It may be set in a .env file or IDE run configuration that this run did not load.",
            ],
            steps=[
                f"Check it in your terminal (Windows: echo %{var}%  /  PowerShell: $env:{var}  /  Linux/macOS: echo ${var}).",
                f"Set it for this session and re-run, e.g. PowerShell: $env:{var}=\"localhost\"",
                "Document the variable in the README so other developers set it too.",
                _rerun_step(result),
            ],
        )

    if exc in ("FileNotFoundError", "PermissionError", "IsADirectoryError", "NotADirectoryError"):
        path = re.search(r"'([^']+)'", ev.exception_message)
        path_text = path.group(1) if path else "the referenced path"
        return Finding(
            ENVIRONMENT_ERROR, "filesystem-error", HIGH,
            expected=f"{path_text} should exist and be accessible when the test runs.",
            actual=f"{ev.exception_type}: {ev.exception_message} at {_where(ev.origin_frame)}.",
            causes=[
                "A required data or configuration file has not been created or committed." if exc == "FileNotFoundError"
                else "The process does not have permission to access this path.",
                "The test may be run from a different working directory than the code assumes.",
            ],
            steps=[
                f"Check whether the path exists: {path_text}",
                "If the file should be generated, run the step that creates it; if it should be committed, check git status.",
                "Prefer paths built from __file__ or pytest's tmp_path over relative paths.",
                _rerun_step(result),
            ],
        )

    if exc in ("ConnectionRefusedError", "ConnectionResetError", "ConnectionError", "gaierror") \
            or re.search(r"connection refused|name or service not known|getaddrinfo failed", ev.text, re.I):
        return Finding(
            ENVIRONMENT_ERROR, "service-unreachable", MEDIUM,
            expected=f"The service contacted at {_where(ev.test_frame)} should accept connections.",
            actual=f"{ev.exception_type or 'Connection failure'}: {ev.exception_message}.",
            causes=[
                "The service (database, cache, API) is not running on this machine.",
                "The host name or port in the configuration is wrong for this environment.",
                "A firewall or network setting is blocking the connection.",
            ],
            steps=[
                "Check that the service is running and listening on the expected port.",
                "Compare the host and port in the test configuration with the actual service.",
                "If the test should not need a live service, consider mocking it.",
                _rerun_step(result),
            ],
        )
    return None


def _rule_assertion(ev: Evidence, result: dict) -> Finding | None:
    if (ev.exception_type or "").split(".")[-1] != "AssertionError":
        return None
    assert_src = next((s for s in ev.source_lines if s.startswith("assert ")), None)
    details = [line.strip() for line in ev.error_lines[1:]
               if line.strip() and not line.strip().startswith("Use -v")]
    reported = ev.error_lines[0] if ev.error_lines else ev.raw_message
    actual = f"The assertion failed at {_where(ev.test_frame)}. pytest reported: {reported}"
    if details:
        actual += " — " + "; ".join(details[:3])
    return Finding(
        ASSERTION_FAILURE, "assertion-error", HIGH,
        expected=(f"The condition `{assert_src[len('assert '):]}` should be true."
                  if assert_src else "The test's assertion should hold."),
        actual=actual,
        causes=[
            "The code under test may return a different value from the one the test expects (a possible defect).",
            "The expected value in the test may be out of date if the requirement changed.",
            "The test data or setup may not match what the assertion assumes.",
        ],
        steps=[
            f"Open {_where(ev.test_frame)} and read the assertion and the values pytest printed.",
            "Call the function under test with the same input in a Python shell and inspect the result.",
            "Check the requirement to decide whether the code or the test is wrong.",
            _rerun_step(result),
        ],
    )


_EXCEPTION_HINTS = {
    "TypeError": ("'NoneType'", "A value used here is None; a function called just before it (for example a lookup) may have returned None."),
    "AttributeError": ("'NoneType'", "An object here is None; a function called just before it may have returned None."),
}


def _rule_setup(ev: Evidence, result: dict) -> Finding | None:
    if ev.phase not in ("setup", "teardown"):
        return None
    return Finding(
        TEST_SETUP_ERROR, f"{ev.phase}-error", MEDIUM,
        expected=f"Test {ev.phase} (fixtures) should complete so the test body can run.",
        actual=f"pytest reported an error during {ev.phase}: {ev.exception_type or ''} {ev.exception_message}".strip(),
        causes=[
            f"A fixture used by this test raised an exception during {ev.phase}.",
            "The fixture may depend on data or services that are not available.",
        ],
        steps=[
            f"Open the fixture at {_where(ev.origin_frame)}.",
            "Run the fixture's code on its own to reproduce the error.",
            _rerun_step(result),
        ],
    )


def _rule_unhandled_exception(ev: Evidence, result: dict) -> Finding | None:
    if not ev.exception_type:
        return None
    exc = ev.exception_type.split(".")[-1]
    causes = [f"The code raised {exc} and nothing handled it."]
    hint = _EXCEPTION_HINTS.get(exc)
    if hint and hint[0] in ev.exception_message:
        causes.insert(0, hint[1])
    causes.append("The input or state at this point may differ from what the code assumes.")
    origin = ev.origin_frame
    failing_line = origin.get("source") if origin else None
    return Finding(
        UNHANDLED_EXCEPTION, f"exception:{exc}", MEDIUM,
        expected=f"The code at {_where(ev.origin_frame)} should run without raising an exception.",
        actual=(f"It raised {ev.exception_type}: {ev.exception_message}"
                + (f" on the line `{failing_line}`." if failing_line else ".")),
        causes=causes,
        steps=[
            f"Open {_where(ev.origin_frame)} and check the values used on the failing line.",
            "Add a print or breakpoint just before that line to inspect them.",
            "Trace where those values come from (the function called before it).",
            _rerun_step(result),
        ],
    )


RULES = [
    _rule_missing_dependency,
    _rule_timeout,
    _rule_environment,
    _rule_assertion,
    _rule_setup,
    _rule_unhandled_exception,
]


def _fallback(ev: Evidence, result: dict) -> Finding:
    return Finding(
        UNCLASSIFIED, "no-rule-matched", LOW,
        expected="The test should pass.",
        actual=f"The test ended with status {ev.status}: {ev.raw_message or 'no error message recorded'}.",
        causes=["None of the diagnostic rules matched the recorded output, so no cause can be suggested."],
        steps=["Read the full traceback and test output.", _rerun_step(result)],
    )


def _evidence_list(ev: Evidence, result: dict) -> list[str]:
    items = [f"Status: {ev.status} (during test {ev.phase})"]
    if ev.exception_type:
        items.append(f"Exception: {ev.exception_type}" + (f": {ev.exception_message}" if ev.exception_message else ""))
    if ev.test_frame:
        items.append(f"Traceback starts at: {_where(ev.test_frame)}")
    origin = ev.origin_frame
    if origin and origin is not ev.test_frame:
        items.append(f"Raised in project code at: {_where(origin)}")
    if origin and origin.get("source"):
        items.append(f"Failing line in project code: {origin['source']}")
    for line in ev.error_lines[1:4]:
        if not line.strip().startswith("Use -v"):
            items.append(f"pytest detail: {line.strip()}")
    if result.get("duration_ms") is not None:
        items.append(f"Duration: {result['duration_ms']} ms")
    return items


def diagnose(result: dict) -> dict | None:
    """Diagnose one Module 3 result. Returns None for results that did not fail."""
    if (result.get("status") or "").upper() not in DIAGNOSABLE_STATUSES:
        return None
    ev = extract_evidence(result)
    finding = next((f for rule in RULES if (f := rule(ev, result))), None) or _fallback(ev, result)

    # A setup failure that matched a more specific rule keeps that category,
    # but the evidence must say the test body never ran.
    if ev.phase == "setup" and finding.category != TEST_SETUP_ERROR:
        finding.causes.insert(0, "The error happened while preparing the test (in a fixture), before the test body ran.")

    steps_text = "\n".join(f"{i}. {s}" for i, s in enumerate(finding.steps, 1))
    return {
        "result_id": result.get("id"),
        "execution_id": result.get("execution_id"),
        "test_case_id": result.get("test_case_id"),
        "test_name": result.get("test_name"),
        "failure_category": finding.category,
        "confidence": finding.confidence,
        "matched_rule": finding.rule,
        "observed_evidence": _evidence_list(ev, result),
        "expected_behavior": finding.expected,
        "actual_behavior": finding.actual,
        "probable_causes": finding.causes,
        "debugging_steps": finding.steps,
        "suggested_action": steps_text,
        "error_log": ev.raw_trace or ev.raw_message,
        "diagnostic_engine": ENGINE_NAME,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


def diagnose_results(results: list[dict]) -> list[dict]:
    """Diagnose every eligible failure in a run (the Module 3 -> Module 4 hand-off)."""
    return [d for d in (diagnose(r) for r in results) if d is not None]
