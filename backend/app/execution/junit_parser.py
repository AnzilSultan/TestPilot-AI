"""Module 3: turn pytest's JUnit XML report into TestPilot result records."""

from __future__ import annotations

import xml.etree.ElementTree as ET
from pathlib import Path

PASSED, FAILED, ERROR, SKIPPED = "PASSED", "FAILED", "ERROR", "SKIPPED"
MAX_MESSAGE_CHARS = 300


def _node_id(testcase: ET.Element) -> str:
    """Rebuild pytest's node id (e.g. test_mod.py::TestClass::test_x)."""
    name = testcase.get("name", "")
    classname = testcase.get("classname", "")
    file = testcase.get("file")
    if not file:
        file = classname.replace(".", "/") + ".py"
        return f"{file}::{name}"
    module_dotted = file[:-3].replace("/", ".").replace("\\", ".")
    parts = [file.replace("\\", "/")]
    if classname.startswith(module_dotted + "."):
        parts.extend(classname[len(module_dotted) + 1:].split("."))
    parts.append(name)
    return "::".join(parts)


def _first_line(text: str) -> str:
    line = (text or "").strip().splitlines()[0] if (text or "").strip() else ""
    return line[:MAX_MESSAGE_CHARS]


def parse_testcase(testcase: ET.Element) -> dict:
    failure = testcase.find("failure")
    error = testcase.find("error")
    skipped = testcase.find("skipped")

    status, message, trace = PASSED, "", ""
    if error is not None:
        status, message, trace = ERROR, error.get("message", ""), error.text or ""
    elif failure is not None:
        status, message, trace = FAILED, failure.get("message", ""), failure.text or ""
    elif skipped is not None:
        status, message, trace = SKIPPED, skipped.get("message", ""), skipped.text or ""

    properties = {
        p.get("name"): p.get("value")
        for p in testcase.findall("./properties/property")
    }
    output_parts = [
        (testcase.findtext(tag) or "").strip() for tag in ("system-out", "system-err")
    ]
    output = "\n".join(part for part in output_parts if part)

    return {
        "test_case_id": _node_id(testcase),
        "test_name": testcase.get("name", ""),
        "category": properties.get("category", "uncategorized"),
        "status": status,
        "duration_ms": round(float(testcase.get("time") or 0) * 1000),
        "error_message": _first_line(message),
        "stack_trace": trace.strip(),
        "actual_output": output,
        "file": testcase.get("file"),
        "line": int(testcase.get("line")) if testcase.get("line") else None,
    }


def parse_junit_xml(source: str | Path) -> list[dict]:
    """Parse a JUnit XML file path (or XML text starting with '<')."""
    if isinstance(source, str) and source.lstrip().startswith("<"):
        root = ET.fromstring(source)
    else:
        root = ET.parse(source).getroot()
    return [parse_testcase(tc) for tc in root.iter("testcase")]
