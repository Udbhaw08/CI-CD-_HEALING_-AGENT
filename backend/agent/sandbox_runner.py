from __future__ import annotations

from pathlib import Path
import subprocess
import os


class SandboxError(RuntimeError):
    pass


def _run(cmd: list[str], timeout_s: int, cwd: Path | None = None) -> tuple[int, str]:
    try:
        p = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout_s,
            cwd=str(cwd.resolve()) if cwd else None,
        )
        out = (p.stdout or "") + (p.stderr or "")
        return p.returncode, out
    except subprocess.TimeoutExpired as e:
        out = (e.stdout or "") + (e.stderr or "")
        return 124, out + "\n[timeout] command exceeded limit"


def _docker_base_cmd(repo_dir: Path, docker_image: str) -> list[str]:
    """
    Base docker invocation for sandbox runs.
    Mounts repo at /repo and sets workdir to /repo.
    """
    return [
        "docker",
        "run",
        "--rm",
        "-v",
        f"{str(repo_dir.resolve())}:/repo",
        "-w",
        "/repo",
        docker_image,
    ]


def _install_deps_snippet(repo_dir: Path) -> str:
    """
    If requirements.txt exists, install dependencies before running tools.
    """
    req = repo_dir / "requirements.txt"
    if req.exists():
        return "pip install -r requirements.txt && "
    return ""


def _lint_cmd() -> str:
    return os.getenv("CI_LINT_CMD", "ruff check . --output-format=concise --no-cache").strip()


def _test_cmd() -> str:
    return os.getenv("CI_TEST_CMD", "pytest -q").strip()


def _local_shell_cmd(command: str) -> list[str]:
    if os.name == "nt":
        return ["cmd", "/c", command]
    return ["bash", "-lc", command]


def _lint_bootstrap_snippet(lint_cmd: str) -> str:
    cmd_l = (lint_cmd or "").lower()
    installs: list[str] = []
    if "ruff" in cmd_l:
        installs.append("pip install -q ruff")
    if "flake8" in cmd_l:
        installs.append("pip install -q flake8")
    if not installs:
        return ""
    return " && ".join(installs) + " && "


def _test_bootstrap_snippet(test_cmd: str) -> str:
    cmd_l = (test_cmd or "").lower()
    installs: list[str] = []
    if "pytest" in cmd_l:
        installs.append("pip install -q pytest")
    if "python -m pytest" in cmd_l and "pytest" not in installs:
        installs.append("pip install -q pytest")
    if not installs:
        return ""
    return " && ".join(installs) + " && "



def _is_docker_unavailable(out: str) -> bool:
    low = (out or "").lower()
    return any(marker in low for marker in (
        "docker:", "error getting credentials", "failed to connect to the docker api",
        "daemon is running", "cannot connect to the docker daemon", "docker daemon",
        "npipe://", "dockerdesktoplinuxengine", "the system cannot find the file specified"
    ))


def run_lint_in_docker(
    repo_dir: Path,
    lint_cmd: str,
    docker_image: str,
    setup_cmd: str = "",
    timeout_s: int = 240,
) -> tuple[bool, str]:
    """
    Runs `ruff check .` in Docker. Fallbacks to local if docker fails.
    """
    if not repo_dir.exists():
        raise SandboxError(f"repo_dir not found: {repo_dir}")

    install_cmd = setup_cmd or _install_deps_snippet(repo_dir)
    lint_bootstrap = _lint_bootstrap_snippet(lint_cmd)
    cmd = _docker_base_cmd(repo_dir, docker_image=docker_image) + [
        "bash",
        "-lc",
        f"python -V || node -v; pip -V || npm -v; {install_cmd}{lint_bootstrap}{lint_cmd}",
    ]

    code, out = _run(cmd, timeout_s=timeout_s)
    
    # Fallback to local if docker fails due to environment issues (like credentials or daemon down)
    if code != 0 and _is_docker_unavailable(out):
        local_cmd = _local_shell_cmd(f"{_lint_bootstrap_snippet(lint_cmd)}{lint_cmd or _lint_cmd()}")
        code, out = _run(local_cmd, timeout_s=timeout_s, cwd=repo_dir)
        out = f"[fallback level=local] Docker failed, running locally:\n{out}"

    return (code == 0), out


def run_tests_in_docker(
    repo_dir: Path,
    test_cmd: str,
    docker_image: str,
    setup_cmd: str = "",
    timeout_s: int = 240,
) -> tuple[bool, str]:
    """
    Runs `pytest -q` in Docker. Fallbacks to local if docker fails.
    """
    if not repo_dir.exists():
        raise SandboxError(f"repo_dir not found: {repo_dir}")

    install_cmd = setup_cmd or _install_deps_snippet(repo_dir)
    test_bootstrap = _test_bootstrap_snippet(test_cmd)
    cmd = _docker_base_cmd(repo_dir, docker_image=docker_image) + [
        "bash",
        "-lc",
        f"python -V || node -v; pip -V || npm -v; {install_cmd}{test_bootstrap}{test_cmd}",
    ]

    code, out = _run(cmd, timeout_s=timeout_s)

    # Fallback to local if docker fails
    if code != 0 and _is_docker_unavailable(out):
        local_cmd = _local_shell_cmd(test_cmd or _test_cmd())
        code, out = _run(local_cmd, timeout_s=timeout_s, cwd=repo_dir)
        out = f"[fallback level=local] Docker failed, running locally:\n{out}"

    return (code == 0), out


def run_command_in_docker(
    repo_dir: Path,
    command: str,
    docker_image: str,
    setup_cmd: str = "",
    timeout_s: int = 240,
) -> tuple[bool, str]:
    if not repo_dir.exists():
        raise SandboxError(f"repo_dir not found: {repo_dir}")

    install_cmd = setup_cmd or _install_deps_snippet(repo_dir)
    cmd = _docker_base_cmd(repo_dir, docker_image=docker_image) + [
        "bash",
        "-lc",
        f"python -V || node -v; pip -V || npm -v; {install_cmd}{command}",
    ]
    code, out = _run(cmd, timeout_s=timeout_s)

    if code != 0 and _is_docker_unavailable(out):
        local_cmd = _local_shell_cmd(command)
        code, out = _run(local_cmd, timeout_s=timeout_s, cwd=repo_dir)
        out = f"[fallback level=local] Docker failed, running locally:\n{out}"

    return (code == 0), out

