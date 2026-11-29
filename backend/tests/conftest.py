import sys
import textwrap
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))


@pytest.fixture
def mini_suite(tmp_path):
    """A small throwaway pytest suite with one test per outcome type."""
    suite = tmp_path / "suite"
    suite.mkdir()
    (suite / "pytest.ini").write_text("[pytest]\n")
    (suite / "test_mini.py").write_text(textwrap.dedent('''
        import pytest

        def test_passes():
            print("hello from test")
            assert 1 + 1 == 2

        def test_assertion_fails():
            assert "abc".upper() == "abd"

        def test_missing_module():
            import definitely_not_installed_pkg_tp  # noqa: F401

        @pytest.fixture
        def broken():
            raise RuntimeError("fixture exploded")

        def test_setup_error(broken):
            assert True

        @pytest.mark.skip(reason="not ready")
        def test_skipped():
            pass

        class TestGroup:
            def test_in_class(self):
                assert True
    '''))
    return suite
