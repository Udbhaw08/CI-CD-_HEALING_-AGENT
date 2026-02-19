from __future__ import annotations

from pathlib import Path

from agent.test_detector import detect_repo_profile


def test_detect_python_profile(tmp_path: Path) -> None:
    repo = tmp_path / "repo"
    repo.mkdir()
    (repo / "requirements.txt").write_text("pytest\nruff\n", encoding="utf-8")

    profile = detect_repo_profile(repo)
    assert profile.ecosystem == "python"
    assert profile.runner_label == "pytest"
    assert profile.root_dir == repo
    assert "ruff check" in profile.lint_cmd
    assert "compileall" in " ".join(profile.verify_cmds)


def test_detect_node_profile(tmp_path: Path) -> None:
    repo = tmp_path / "repo"
    repo.mkdir()
    (repo / "package.json").write_text(
        '{"name":"x","scripts":{"test":"jest","lint":"eslint ."}}',
        encoding="utf-8",
    )

    profile = detect_repo_profile(repo)
    assert profile.ecosystem == "node"
    assert profile.runner_label == "npm test"
    assert profile.root_dir == repo
    assert profile.test_cmd.startswith("npm test")
    assert isinstance(profile.verify_cmds, list)
