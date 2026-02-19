from __future__ import annotations
from pathlib import Path
import subprocess
import tempfile
import re
import os

class PatchApplyError(RuntimeError):
    pass

_DIFF_FILE_RE = re.compile(r"^diff --git a/(.+?) b/(.+)$", re.MULTILINE)
_DISALLOWED_PATH_PARTS = ("storage/", ".git/")
_DISALLOWED_FILES = ("raw_logs.txt", "results.json")

def _validate_patch_targets(diff_text: str) -> None:
    targets = _DIFF_FILE_RE.findall(diff_text or "")
    if not targets:
        raise PatchApplyError("Patch does not contain valid file targets")
    max_patch_files = int(os.getenv("MAX_PATCH_FILES", "8"))
    unique_targets = {a.replace("\\", "/").strip() for a, _ in targets}
    if len(unique_targets) > max_patch_files:
        raise PatchApplyError(f"Patch touches too many files ({len(unique_targets)} > {max_patch_files})")

    for a_path, b_path in targets:
        for p in (a_path, b_path):
            p_norm = p.replace("\\", "/").strip()
            if p_norm.startswith("/"):
                raise PatchApplyError(f"Patch path must be repo-relative: {p_norm}")
            if ".." in p_norm.split("/"):
                raise PatchApplyError(f"Patch path traversal is not allowed: {p_norm}")
            if any(part in p_norm for part in _DISALLOWED_PATH_PARTS):
                raise PatchApplyError(f"Patch cannot modify protected path: {p_norm}")
            if any(p_norm.endswith(name) for name in _DISALLOWED_FILES):
                raise PatchApplyError(f"Patch cannot modify log/artifact file: {p_norm}")

def apply_unified_diff(repo_dir: Path, diff_text: str) -> None:
    """
    Applies a unified diff using `git apply`.
    Safer than manual string replace.
    """
    if not diff_text.strip():
        raise PatchApplyError("Empty diff")
    _validate_patch_targets(diff_text)

    with tempfile.NamedTemporaryFile("w", delete=False, encoding="utf-8", suffix=".patch") as f:
        f.write(diff_text)
        patch_path = f.name

    pre = subprocess.run(
        ["git", "apply", "--check", "--whitespace=nowarn", patch_path],
        cwd=str(repo_dir),
        capture_output=True,
        text=True,
    )
    pre_out = (pre.stdout or "") + (pre.stderr or "")
    if pre.returncode != 0:
        raise PatchApplyError(f"git apply --check failed:\n{pre_out}")

    p = subprocess.run(
        ["git", "apply", "--whitespace=nowarn", patch_path],
        cwd=str(repo_dir),
        capture_output=True,
        text=True,
    )
    out = (p.stdout or "") + (p.stderr or "")
    if p.returncode != 0:
        raise PatchApplyError(f"git apply failed:\n{out}")
