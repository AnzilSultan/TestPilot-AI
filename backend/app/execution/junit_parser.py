"""Module 3: turn pytest's JUnit XML report into TestPilot result records."""

from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from pathlib import Path

PASSED, FAILED, ERROR, SKIPPED = "PASSED", "FAILED", "ERROR", "SKIPPED"
MAX_MESSAGE_CHARS = 300

# pytest (with junit_logging=all) writes a header for each captured stream,
# e.g. "------ Captured Out ------", even when the stream is empty.
_SECTION_HEADER = re.compile(r"^-{3,} (Captured [^-]+?) -{3,}$")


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


def _clean_output(text: str) -> str:
    """Drop empty "Captured ..." sections so a silent test records no output."""
    sections: list[tuple[str | None, list[str]]] = [(None, [])]
    for line in (text or "").splitlines():
        m = _SECTION_HEADER.match(line.strip())
        if m:
            sections.append((m.group(1), []))
        else:
            sections[-1][1].append(line)
    parts = []
    for title, lines in sections:
        body = "\n".join(lines).strip()
        if body:
            parts.append(f"[{title}]\n{body}" if title else body)
    return "\n".join(parts)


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
        _clean_output(testcase.findtext(tag) or "") for tag in ("system-out", "system-err")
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
