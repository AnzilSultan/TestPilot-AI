"""Automated tests for the sample registration service.

Most tests pass. Tests marked "INTENTIONAL FAILURE" fail for a real reason
(a seeded defect, a slow dependency, missing configuration or a missing
package) so that Module 4 has genuine failures to diagnose.
"""

from __future__ import annotations

import concurrent.futures

import pytest

from registration import (
    RegistrationService,
    export_users_xlsx,
    load_smtp_host,
    send_verification_email,
    validate_email,
    validate_password,
)


@pytest.fixture
def service():
    return RegistrationService()


# ---------- passing tests ----------

@pytest.mark.functional
def test_valid_email_is_accepted():
    assert validate_email("anzil@example.com")


@pytest.mark.negative
def test_invalid_email_is_rejected():
    assert not validate_email("anzil.example.com")
    assert not validate_email("anzil@example")
    assert not validate_email("")


@pytest.mark.functional
def test_new_user_can_register(service):
    profile = service.register("Anzil", "Anzil@Example.com", "Secure123")
    assert profile == {"username": "anzil", "email": "anzil@example.com"}
    assert service.count() == 1


@pytest.mark.negative
def test_duplicate_username_is_rejected(service):
    service.register("anzil", "a@example.com", "Secure123")
    with pytest.raises(ValueError, match="already registered"):
        service.register("ANZIL", "b@example.com", "Secure123")


@pytest.mark.negative
def test_weak_password_is_rejected():
    assert "must contain a digit" in validate_password("NoDigitsHere")


# ---------- INTENTIONAL FAILURES ----------

@pytest.mark.boundary
def test_password_of_exactly_minimum_length_is_accepted():
    # INTENTIONAL FAILURE: exposes the off-by-one defect in validate_password.
    assert validate_password("Secure12") == []


@pytest.mark.functional
def test_profile_lookup_is_case_insensitive(service):
    # INTENTIONAL FAILURE: get_profile does not normalise the username,
    # so it returns None and indexing it raises TypeError.
    service.register("Alice", "alice@example.com", "Secure123")
    profile = service.get_profile("Alice")
    assert profile["email"] == "alice@example.com"


@pytest.mark.integration
def test_verification_email_is_sent_within_time_limit():
    # INTENTIONAL FAILURE: the mail service takes 1.5 s but the limit is 0.3 s.
    executor = concurrent.futures.ThreadPoolExecutor(max_workers=1)
    try:
        future = executor.submit(send_verification_email, 1.5)
        assert future.result(timeout=0.3) == "delivered"
    finally:
        executor.shutdown(wait=False)


@pytest.mark.environment
def test_smtp_host_is_configured():
    # INTENTIONAL FAILURE unless the TESTPILOT_SMTP_HOST environment variable is set.
    assert load_smtp_host()


@pytest.mark.integration
def test_users_can_be_exported_to_excel(tmp_path):
    # INTENTIONAL FAILURE unless the optional 'xlsxwriter' package is installed.
    out = export_users_xlsx([{"username": "anzil", "email": "a@example.com"}], str(tmp_path / "u.xlsx"))
    assert out.endswith(".xlsx")


@pytest.mark.functional
def test_seeded_users_can_log_in(seed_users):
    # INTENTIONAL ERROR: the seed_users fixture needs data/seed_users.json,
    # which does not exist, so pytest reports an error during setup.
    assert len(seed_users) > 0
