from __future__ import annotations

from agent.parser import parse_failures


def test_parse_tsc_import_error() -> None:
    logs = "src/app.ts(12,4): error TS2304: Cannot find name 'json'."
    issues = parse_failures(logs)
    assert issues
    assert issues[0].file == "src/app.ts"
    assert issues[0].bug_type == "IMPORT"


def test_parse_eslint_issue() -> None:
    logs = "src/index.js:10:5: error  'x' is not defined  no-undef"
    issues = parse_failures(logs)
    assert issues
    assert issues[0].file == "src/index.js"
    assert issues[0].bug_type in ("IMPORT", "LINTING")


def test_parse_pytest_module_not_found_collection_error() -> None:
    logs = (
        "_____________________ ERROR collecting tests/test_calc.py ______________________\n"
        "tests/test_calc.py:1: in <module>\n"
        "    from src.calculator import multiply\n"
        "E   ModuleNotFoundError: No module named 'src'\n"
    )
    issues = parse_failures(logs)
    assert issues
    assert issues[0].bug_type == "IMPORT"
