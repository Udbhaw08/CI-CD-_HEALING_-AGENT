from __future__ import annotations
from pathlib import Path
from dataclasses import dataclass
import json
from typing import List


@dataclass(frozen=True)
class RepoProfile:
    ecosystem: str
    root_dir: Path
    docker_image: str
    lint_cmd: str
    test_cmd: str
    setup_cmd: str
    runner_label: str
    verify_cmds: List[str]


def _has_python_markers(repo_dir: Path) -> bool:
    markers = ("pyproject.toml", "pytest.ini", "requirements.txt", "setup.cfg", "setup.py")
    return any((repo_dir / m).exists() for m in markers)


def _load_package_json(repo_dir: Path) -> dict:
    p = repo_dir / "package.json"
    if not p.exists():
        return {}
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _has_node_markers(repo_dir: Path) -> bool:
    if (repo_dir / "package.json").exists():
        return True
    return any((repo_dir / m).exists() for m in ("pnpm-lock.yaml", "yarn.lock", "package-lock.json"))


def _detect_repo_root(repo_dir: Path) -> Path:
    # Some repos are cloned as wrapper dirs with the project one level below.
    if _has_python_markers(repo_dir) or _has_node_markers(repo_dir):
        return repo_dir

    dirs = [d for d in repo_dir.iterdir() if d.is_dir()]
    if len(dirs) == 1 and (_has_python_markers(dirs[0]) or _has_node_markers(dirs[0])):
        return dirs[0]
    return repo_dir


def detect_repo_profile(repo_dir: Path) -> RepoProfile:
    project_root = _detect_repo_root(repo_dir)

    if _has_python_markers(project_root):
        setup_cmd = "pip install -r requirements.txt && " if (project_root / "requirements.txt").exists() else ""
        return RepoProfile(
            ecosystem="python",
            root_dir=project_root,
            docker_image="python:3.11-slim",
            lint_cmd="ruff check . --output-format=concise --no-cache",
            test_cmd="python -m pytest -q",
            setup_cmd=setup_cmd,
            runner_label="pytest",
            verify_cmds=["python -m compileall -q ."],
        )

    if _has_node_markers(project_root):
        pkg = _load_package_json(project_root)
        scripts = pkg.get("scripts", {}) if isinstance(pkg, dict) else {}
        has_lint = "lint" in scripts
        has_test = "test" in scripts
        has_typecheck = "typecheck" in scripts
        install_cmd = "npm ci || npm install"
        lint_cmd = "npm run lint" if has_lint else "npx --yes eslint ."
        test_cmd = "npm test -- --runInBand" if has_test else "npx --yes jest --runInBand"
        typecheck_cmd = "npm run typecheck" if has_typecheck else ""
        if not typecheck_cmd and (project_root / "tsconfig.json").exists():
            typecheck_cmd = "npx --yes tsc --noEmit"
        verify_cmds = [typecheck_cmd] if typecheck_cmd else []
        return RepoProfile(
            ecosystem="node",
            root_dir=project_root,
            docker_image="node:20-bookworm-slim",
            lint_cmd=lint_cmd,
            test_cmd=test_cmd,
            setup_cmd=f"{install_cmd} && ",
            runner_label="npm test",
            verify_cmds=verify_cmds,
        )

    # Safe default: Python testbed fallback.
    return RepoProfile(
        ecosystem="python",
        root_dir=project_root,
        docker_image="python:3.11-slim",
        lint_cmd="ruff check . --output-format=concise --no-cache",
        test_cmd="python -m pytest -q",
        setup_cmd="",
        runner_label="pytest",
        verify_cmds=["python -m compileall -q ."],
    )
