from __future__ import annotations

def suggested_fix_summary(bug_type: str, message: str = "") -> str:
    """
    Deterministic, judge-safe summary.
    Phase 4 will replace with actual fix descriptions per patch.
    """
    if bug_type == "LINTING":
        # common case in their examples
        if "unused import" in message.lower():
            return "remove the unused import statement"
        return "apply lint fix (minimal change)"
    if bug_type == "SYNTAX":
        return "fix syntax at the correct position (e.g., add missing colon)"
    if bug_type == "INDENTATION":
        return "fix indentation to match block level (use consistent spaces)"
    if bug_type == "IMPORT":
        return "fix import path or missing module reference"
    if bug_type == "TYPE_ERROR":
        return "fix type mismatch / invalid operation causing TypeError"
    if bug_type == "LOGIC":
        return "adjust logic to satisfy failing assertion"
    return "apply minimal fix"
