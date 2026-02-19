from __future__ import annotations

import pytest

from agent.patcher import PatchApplyError, _validate_patch_targets


def test_rejects_log_artifact_patch_targets() -> None:
    diff = (
        "diff --git a/storage/runs/abc/raw_logs.txt b/storage/runs/abc/raw_logs.txt\n"
        "--- a/storage/runs/abc/raw_logs.txt\n"
        "+++ b/storage/runs/abc/raw_logs.txt\n"
        "@@ -1 +1 @@\n"
        "-old\n"
        "+new\n"
    )
    with pytest.raises(PatchApplyError, match="protected path|log/artifact"):
        _validate_patch_targets(diff)


def test_accepts_regular_source_patch_targets() -> None:
    diff = (
        "diff --git a/src/app.py b/src/app.py\n"
        "--- a/src/app.py\n"
        "+++ b/src/app.py\n"
        "@@ -1 +1 @@\n"
        "-return a - b\n"
        "+return a + b\n"
    )
    _validate_patch_targets(diff)
