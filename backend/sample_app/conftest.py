"""pytest configuration for the sample suite.

Records each test's category marker as a JUnit XML property so that
TestPilot's execution module can show it, and provides the seed_users fixture.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

CATEGORIES = ("functional", "negative", "boundary", "integration", "environment")


@pytest.fixture(autouse=True)
def _record_category(request, record_property):
    for name in CATEGORIES:
        if request.node.get_closest_marker(name):
            record_property("category", name)
            break


@pytest.fixture
def seed_users():
    path = Path(__file__).parent / "data" / "seed_users.json"
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)
