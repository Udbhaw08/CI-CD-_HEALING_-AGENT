from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from agent.parser import Issue, parse_failures
from agent.fixer import propose_and_apply_batch_fix, propose_and_apply_fix
from agent.test_detector import RepoProfile, detect_repo_profile
from agent.sandbox_runner import run_command_in_docker, run_lint_in_docker, run_tests_in_docker


@dataclass(frozen=True)
class StageResult:
    ok: bool
    logs: str


def repo_analyst_agent(repo_dir: Path) -> RepoProfile:
    return detect_repo_profile(repo_dir)


def test_runner_agent(profile: RepoProfile, mode: str, timeout_s: int = 240) -> StageResult:
    if mode == "lint":
        ok, logs = run_lint_in_docker(
            profile.root_dir,
            lint_cmd=profile.lint_cmd,
            docker_image=profile.docker_image,
            setup_cmd=profile.setup_cmd,
            timeout_s=timeout_s,
        )
        return StageResult(ok=ok, logs=logs)

    ok, logs = run_tests_in_docker(
        profile.root_dir,
        test_cmd=profile.test_cmd,
        docker_image=profile.docker_image,
        setup_cmd=profile.setup_cmd,
        timeout_s=timeout_s,
    )
    return StageResult(ok=ok, logs=logs)


def failure_parser_agent(raw_logs: str) -> list[Issue]:
    return parse_failures(raw_logs)


def fix_planner_agent(issues: list[Issue]) -> list[Issue]:
    # Priority: syntax/indent/import/type before generic logic.
    order = {
        "SYNTAX": 0,
        "INDENTATION": 1,
        "IMPORT": 2,
        "TYPE_ERROR": 3,
        "LINTING": 4,
        "LOGIC": 5,
    }
    return sorted(issues, key=lambda i: (order.get(i.bug_type, 99), i.file, i.line))


def code_editor_agent(repo_dir: Path, issue: Issue, recent_logs: str) -> tuple[bool, str]:
    return propose_and_apply_fix(repo_dir=repo_dir, issue=issue, recent_logs=recent_logs)


def code_editor_batch_agent(repo_dir: Path, issues: list[Issue], recent_logs: str) -> tuple[bool, str]:
    return propose_and_apply_batch_fix(repo_dir=repo_dir, issues=issues, recent_logs=recent_logs)


def verifier_agent(profile: RepoProfile, command: str, timeout_s: int = 240) -> StageResult:
    ok, logs = run_command_in_docker(
        profile.root_dir,
        command=command,
        docker_image=profile.docker_image,
        setup_cmd=profile.setup_cmd,
        timeout_s=timeout_s,
    )
    return StageResult(ok=ok, logs=logs)
