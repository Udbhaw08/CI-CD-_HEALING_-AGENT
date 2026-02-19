from __future__ import annotations

from pathlib import Path

from agent.fixer import propose_and_apply_fix
from agent.parser import Issue


def test_lint_f401_is_fixed_deterministically(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("FIX_STRATEGY", "deterministic_first")

    repo = tmp_path / "repo"
    src_dir = repo / "src"
    src_dir.mkdir(parents=True)

    target = src_dir / "app.py"
    target.write_text(
        "import os\n\n"
        "def ok() -> int:\n"
        "    return 1\n",
        encoding="utf-8",
    )

    def _should_not_call_llm(_: str) -> str:
        raise AssertionError("LLM should not be called for deterministic LINTING fix")

    monkeypatch.setattr("agent.fixer.llm_generate_patch", _should_not_call_llm)

    issue = Issue(file="src/app.py", line=1, bug_type="LINTING", message="F401 `os` imported but unused")
    applied, summary = propose_and_apply_fix(repo, issue, recent_logs="")

    assert applied is True
    assert summary == "remove the unused import statement"
    assert "import os" not in target.read_text(encoding="utf-8")


def test_prefixed_path_resolves_for_deterministic_lint_fix(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("FIX_STRATEGY", "deterministic_first")

    repo = tmp_path / "repo"
    src_dir = repo / "src"
    src_dir.mkdir(parents=True)

    target = src_dir / "config.py"
    target.write_text(
        "import json\n"
        "x = 1\n",
        encoding="utf-8",
    )

    def _should_not_call_llm(_: str) -> str:
        raise AssertionError("LLM should not be called for deterministic LINTING fix")

    monkeypatch.setattr("agent.fixer.llm_generate_patch", _should_not_call_llm)

    issue = Issue(
        file="broken-ci-project/src/config.py",
        line=1,
        bug_type="LINTING",
        message="F401 `json` imported but unused",
    )
    applied, summary = propose_and_apply_fix(repo, issue, recent_logs="")

    assert applied is True
    assert summary == "remove the unused import statement"
    assert "import json" not in target.read_text(encoding="utf-8")


def test_indentation_block_fix_indents_statement_under_def(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("FIX_STRATEGY", "deterministic_first")

    repo = tmp_path / "repo"
    src_dir = repo / "src"
    src_dir.mkdir(parents=True)

    target = src_dir / "parser.py"
    target.write_text(
        "def parse():\n"
        "print('start')\n",
        encoding="utf-8",
    )

    def _should_not_call_llm(_: str) -> str:
        raise AssertionError("LLM should not be called for deterministic indentation fix")

    monkeypatch.setattr("agent.fixer.llm_generate_patch", _should_not_call_llm)

    issue = Issue(
        file="src/parser.py",
        line=2,
        bug_type="INDENTATION",
        message="invalid-syntax Expected an indented block after function definition",
    )
    applied, summary = propose_and_apply_fix(repo, issue, recent_logs="")
    assert applied is True
    assert summary in ("indent statement under block opener", "add missing indented block with pass")
    content = target.read_text(encoding="utf-8")
    assert "def parse():\n    print('start')\n" in content


def test_f821_undefined_json_adds_import(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("FIX_STRATEGY", "deterministic_first")

    repo = tmp_path / "repo"
    src_dir = repo / "src"
    src_dir.mkdir(parents=True)
    target = src_dir / "config.py"
    target.write_text(
        "def to_payload(data):\n"
        "    return json.dumps(data)\n",
        encoding="utf-8",
    )

    def _should_not_call_llm(_: str) -> str:
        raise AssertionError("LLM should not be called for deterministic F821 fix")

    monkeypatch.setattr("agent.fixer.llm_generate_patch", _should_not_call_llm)

    issue = Issue(
        file="src/config.py",
        line=2,
        bug_type="LINTING",
        message="F821 Undefined name `json`",
    )
    applied, summary = propose_and_apply_fix(repo, issue, recent_logs="")
    assert applied is True
    assert "import for undefined name 'json'" in summary
    assert target.read_text(encoding="utf-8").startswith("import json\n")


def test_import_error_creates_package_marker(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("FIX_STRATEGY", "deterministic_first")
    repo = tmp_path / "repo"
    (repo / "src").mkdir(parents=True)

    def _should_not_call_llm(_: str) -> str:
        raise AssertionError("LLM should not be called for deterministic import fix")

    monkeypatch.setattr("agent.fixer.llm_generate_patch", _should_not_call_llm)

    issue = Issue(
        file="tests/test_calc.py",
        line=1,
        bug_type="IMPORT",
        message="ModuleNotFoundError: src",
    )
    applied, summary = propose_and_apply_fix(repo, issue, recent_logs="")
    assert applied is True
    assert "package marker" in summary
    assert (repo / "src" / "__init__.py").exists()


def test_syntax_unindent_mismatch_gets_normalized(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("FIX_STRATEGY", "deterministic_first")
    repo = tmp_path / "repo"
    src = repo / "src"
    src.mkdir(parents=True)
    p = src / "app.py"
    p.write_text(
        "def start():\n"
        "      print('x')\n",
        encoding="utf-8",
    )

    def _should_not_call_llm(_: str) -> str:
        raise AssertionError("LLM should not be called for deterministic syntax fix")

    monkeypatch.setattr("agent.fixer.llm_generate_patch", _should_not_call_llm)
    issue = Issue(
        file="src/app.py",
        line=2,
        bug_type="SYNTAX",
        message="invalid-syntax unindent does not match any outer indentation level",
    )
    applied, _ = propose_and_apply_fix(repo, issue, recent_logs="")
    assert applied is True
    assert p.read_text(encoding="utf-8").splitlines()[1].startswith("    ")


def test_syntax_unclosed_brace_gets_closed(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("FIX_STRATEGY", "deterministic_first")
    repo = tmp_path / "repo"
    src = repo / "src"
    src.mkdir(parents=True)
    p = src / "parser.py"
    p.write_text(
        "def parse_single():\n"
        "    data = {'name': 'broken'\n"
        "    return data\n",
        encoding="utf-8",
    )

    def _should_not_call_llm(_: str) -> str:
        raise AssertionError("LLM should not be called for deterministic syntax fix")

    monkeypatch.setattr("agent.fixer.llm_generate_patch", _should_not_call_llm)
    issue = Issue(
        file="src/parser.py",
        line=2,
        bug_type="SYNTAX",
        message="invalid-syntax Expected `}`, found newline",
    )
    applied, _ = propose_and_apply_fix(repo, issue, recent_logs="")
    assert applied is True
    assert "}\n" in p.read_text(encoding="utf-8")
