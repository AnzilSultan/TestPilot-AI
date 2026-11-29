"""Sample application under test: a minimal user registration service.

TestPilot AI's Module 3 (Automated Test Execution) runs the pytest suite in
this folder as a real target, and Module 4 (Intelligent Failure Diagnosis)
analyses whatever fails.

This code contains a few deliberately seeded defects so that the demo shows
genuine failures. Each one is marked with "SEEDED DEFECT".
"""

from __future__ import annotations

import os
import re
import time

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$")
MIN_PASSWORD_LENGTH = 8


def validate_email(email: str) -> bool:
    """Return True when the address looks like name@domain.tld."""
    return bool(email) and EMAIL_PATTERN.match(email) is not None


def validate_password(password: str) -> list[str]:
    """Return a list of rule violations; an empty list means the password is valid."""
    problems = []
    # SEEDED DEFECT: the rule is "at least 8 characters", but this uses '>'
    # so a password of exactly 8 characters is wrongly rejected.
    if len(password) > MIN_PASSWORD_LENGTH:
        pass
    else:
        problems.append(f"must be at least {MIN_PASSWORD_LENGTH} characters")
    if not any(ch.isdigit() for ch in password):
        problems.append("must contain a digit")
    if not any(ch.isupper() for ch in password):
        problems.append("must contain an uppercase letter")
    return problems


def normalize_username(username: str) -> str:
    return username.strip().lower()


class RegistrationService:
    """Stores registered users in memory."""

    def __init__(self) -> None:
        self._users: dict[str, dict] = {}

    def register(self, username: str, email: str, password: str) -> dict:
        key = normalize_username(username)
        if not key:
            raise ValueError("username is required")
        if not validate_email(email):
            raise ValueError(f"invalid email address: {email!r}")
        problems = validate_password(password)
        if problems:
            raise ValueError("weak password: " + ", ".join(problems))
        if key in self._users:
            raise ValueError(f"username already registered: {key}")
        profile = {"username": key, "email": email.lower()}
        self._users[key] = profile
        return profile

    def get_profile(self, username: str) -> dict | None:
        # SEEDED DEFECT: the lookup does not normalise the username,
        # so "Alice" cannot find the user stored as "alice".
        return self._users.get(username)

    def count(self) -> int:
        return len(self._users)


def send_verification_email(delay_seconds: float) -> str:
    """Stands in for a slow external mail service."""
    time.sleep(delay_seconds)
    return "delivered"


def load_smtp_host() -> str:
    """Read the outgoing mail server from the environment."""
    return os.environ["TESTPILOT_SMTP_HOST"]


def export_users_xlsx(users: list[dict], path: str) -> str:
    """Export users to an Excel file. Needs the optional 'xlsxwriter' package."""
    import xlsxwriter  # optional dependency, imported only when used

    workbook = xlsxwriter.Workbook(path)
    sheet = workbook.add_worksheet()
    for row, user in enumerate(users):
        sheet.write(row, 0, user["username"])
        sheet.write(row, 1, user["email"])
    workbook.close()
    return path
