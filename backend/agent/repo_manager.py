from __future__ import annotations

from pathlib import Path
import os
import subprocess
from typing import Optional
from urllib.parse import urlparse, urlunparse


class GitError(RuntimeError):
    pass


def _run(cmd: list[str], cwd: Optional[Path] = None) -> str:
    """
    Runs a git (or shell) command and returns combined stdout+stderr.
    Raises GitError on non-zero exit.
    """
    p = subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        capture_output=True,
        text=True,
    )
    out = (p.stdout or "") + (p.stderr or "")
    if p.returncode != 0:
        raise GitError(f"Command failed: {' '.join(cmd)}\n{out}")
    return out


def _inject_token_if_needed(repo_url: str, github_token: str | None = None) -> str:
    """
    If GITHUB_TOKEN is present and URL is https GitHub, inject token for clone/push.
    Format:
      https://x-access-token:<TOKEN>@github.com/<owner>/<repo>.git

    IMPORTANT:
      - Never print the returned URL to logs (it contains token).
    """
    token = (github_token or os.getenv("GITHUB_TOKEN", "")).strip()
    if not token:
        return repo_url

    u = urlparse(repo_url)
    if u.scheme != "https":
        return repo_url

    host = (u.netloc or "").lower()
    if host not in ("github.com", "www.github.com"):
        return repo_url

    netloc = f"x-access-token:{token}@{u.netloc}"
    return urlunparse((u.scheme, netloc, u.path, u.params, u.query, u.fragment))


# ---------------------------
# Repo operations
# ---------------------------

def clone_repo(repo_url: str, dest_dir: Path, github_token: str | None = None) -> None:
    dest_dir.parent.mkdir(parents=True, exist_ok=True)
    if dest_dir.exists():
        # avoid weird states
        raise GitError(f"Destination already exists: {dest_dir}")

    url = _inject_token_if_needed(repo_url, github_token=github_token)
    # IMPORTANT: don't print URL (it may include token)
    _run(["git", "clone", "--depth", "1", url, str(dest_dir)])


def checkout_new_branch(repo_dir: Path, branch_name: str) -> None:
    # Reuse existing local branch if present.
    try:
        _run(["git", "show-ref", "--verify", f"refs/heads/{branch_name}"], cwd=repo_dir)
        _run(["git", "checkout", branch_name], cwd=repo_dir)
        return
    except GitError:
        pass

    # If the branch already exists on remote, track it to avoid non-fast-forward push failures.
    remote = subprocess.run(
        ["git", "ls-remote", "--heads", "origin", branch_name],
        cwd=str(repo_dir),
        capture_output=True,
        text=True,
    )
    if remote.returncode == 0 and (remote.stdout or "").strip():
        _run(["git", "fetch", "origin", branch_name], cwd=repo_dir)
        _run(["git", "checkout", "-b", branch_name, "--track", f"origin/{branch_name}"], cwd=repo_dir)
        return

    _run(["git", "checkout", "-b", branch_name], cwd=repo_dir)


def get_current_commit(repo_dir: Path) -> str:
    return _run(["git", "rev-parse", "HEAD"], cwd=repo_dir).strip()


def ensure_clean_config(repo_dir: Path) -> None:
    """
    Minimal identity config for committing.
    """
    _run(["git", "config", "user.name", "AI-AGENT"], cwd=repo_dir)
    _run(["git", "config", "user.email", "ai-agent@local"], cwd=repo_dir)


def set_origin_with_token(repo_dir: Path, repo_url: str, github_token: str | None = None) -> None:
    """
    Ensures `origin` remote uses token-injected URL (when GITHUB_TOKEN exists),
    so pushing works for private repos or when auth is required.

    Safe to call even if no token is set (it will just set the same URL).
    """
    url = _inject_token_if_needed(repo_url, github_token=github_token)
    # IMPORTANT: don't print URL (it may include token)
    _run(["git", "remote", "set-url", "origin", url], cwd=repo_dir)


# ---------------------------
# Commit + push (Phase 4/4.1)
# ---------------------------

def git_add_all(repo_dir: Path) -> None:
    _run(["git", "add", "-A"], cwd=repo_dir)


def git_has_changes(repo_dir: Path) -> bool:
    out = _run(["git", "status", "--porcelain"], cwd=repo_dir)
    return bool(out.strip())


def git_commit(repo_dir: Path, message: str) -> str:
    """
    Creates a commit and returns the commit SHA.
    """
    _run(["git", "commit", "-m", message], cwd=repo_dir)
    return get_current_commit(repo_dir)


def git_push_branch(repo_dir: Path, branch_name: str) -> None:
    """
    Push branch to origin and set upstream.
    Requires origin URL to be pushable (use set_origin_with_token if needed).
    """
    _run(["git", "push", "-u", "origin", branch_name], cwd=repo_dir)


def git_pull_rebase_branch(repo_dir: Path, branch_name: str) -> None:
    _run(["git", "pull", "--rebase", "origin", branch_name], cwd=repo_dir)
