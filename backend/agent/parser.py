from __future__ import annotations

from dataclasses import dataclass
import re
from typing import List, Optional, Tuple

BugType = str  # validation happens via Pydantic in results.json


@dataclass(frozen=True)
class Issue:
    file: str
    line: int
    bug_type: BugType
    message: str  # contains rule code (e.g., "F401 ...") or token (e.g., "invalid-syntax ...")


# ---------------------------
# Regex patterns
# ---------------------------

_TRACE_FILE_RE = re.compile(r'File "([^"]+)", line (\d+)')
_SYNTAXERR_RE = re.compile(r"SyntaxError:")
_INDENT_RE = re.compile(r"(IndentationError:|TabError:)")
_IMPORT_RE = re.compile(r"(ModuleNotFoundError:|ImportError:)")
_TYPE_RE = re.compile(r"(TypeError:)")
_NODE_IMPORT_RE = re.compile(r"(Cannot find module|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND)")

# Pytest often prints: path/to/file.py:12: AssertionError
_PYTEST_LOC_ASSERT_RE = re.compile(r"^(.+\.py):(\d+):\s*AssertionError", re.MULTILINE)
_PYTEST_FAILED_LINE_RE = re.compile(r"^FAILED\s+([^\s]+?\.py)::", re.MULTILINE)
_PYTEST_IMPORT_LOC_RE = re.compile(r"^(.+\.py):(\d+):\s+in\s+<module>", re.MULTILINE)
_PYTEST_MOD_NOT_FOUND_RE = re.compile(r"ModuleNotFoundError:\s+No module named ['\"]([^'\"]+)['\"]")
_JEST_ASSERT_RE = re.compile(r"^\s*at .*?\((.+?\.(?:js|ts|tsx)):(\d+):(\d+)\)", re.MULTILINE)
_JEST_TEST_FILE_RE = re.compile(r"^(?:FAIL|FAILURE)\s+(.+?\.(?:test|spec)\.(?:js|ts|tsx))", re.MULTILINE)

# Ruff concise can be:
#   src/app.py:1:14: F401 `os` imported but unused
# OR
#   src/app.py:1:14: invalid-syntax: Expected `:`, found newline
_RUFF_RE = re.compile(
    r"^(.+?):(\d+):(\d+):\s+([A-Za-z0-9-]+):\s*(.*)$",
    re.MULTILINE,
)

# Flake8 output is similar:
_FLAKE8_RE = re.compile(r"^(.+?):(\d+):(\d+):\s+([A-Z]\d+)\s+(.*)$", re.MULTILINE)

# Ruff fatal errors (config parse, invalid pyproject, etc.)
_RUFF_FATAL_RE = re.compile(r"^error:\s*(.+)$", re.MULTILINE)

# ESLint compact/stylish-like:
#   src/index.ts:10:5: error  ...  no-undef
_ESLINT_RE = re.compile(
    r"^(.+?\.(?:js|jsx|ts|tsx)):(\d+):(\d+):\s+(?:error|warning)\s+(.+?)\s+([@/\w-]+)$",
    re.MULTILINE,
)

# TypeScript compiler:
#   src/app.ts(12,4): error TS2304: Cannot find name 'x'.
_TSC_RE = re.compile(
    r"^(.+?\.(?:ts|tsx))\((\d+),(\d+)\):\s+error\s+(TS\d+):\s+(.+)$",
    re.MULTILINE,
)


# ---------------------------
# Helpers
# ---------------------------

def _normalize_path(p: str) -> str:
    """
    Docker mounts repo at /repo; normalize to repo-relative paths.
    """
    p = (p or "").replace("\\", "/")
    if p.startswith("/repo/"):
        p = p[len("/repo/"):]
    p = re.sub(r"^.*/repo/", "", p)
    return p.strip()


def _first_trace_location(logs: str) -> Optional[Tuple[str, int]]:
    m = _TRACE_FILE_RE.search(logs)
    if not m:
        return None
    return _normalize_path(m.group(1)), int(m.group(2))


def _all_trace_locations(logs: str) -> List[Tuple[str, int]]:
    out: List[Tuple[str, int]] = []
    for m in _TRACE_FILE_RE.finditer(logs):
        out.append((_normalize_path(m.group(1)), int(m.group(2))))
    return out


def _dedupe_issues(issues: List[Issue]) -> List[Issue]:
    seen = set()
    unique: List[Issue] = []
    for it in issues:
        key = (it.file, it.line, it.bug_type, it.message)
        if key in seen:
            continue
        seen.add(key)
        unique.append(it)
    return unique


# ---------------------------
# Main parser
# ---------------------------

def parse_failures(raw_logs: str, max_items: int = 25) -> List[Issue]:
    """
    Deterministic extraction:
      - Ruff/flake8: file:line:col diagnostics
        * "expected an indented block" -> INDENTATION (PRIORITY)
        * invalid-syntax / E999 -> SYNTAX
        * F/E/W/I codes -> LINTING
        * unknown -> LINTING
      - Ruff fatal errors -> synthetic LINTING issue at pyproject.toml:1
      - Traceback tokens -> SYNTAX / INDENTATION / IMPORT / TYPE_ERROR
      - Pytest AssertionError location -> LOGIC
      - Fallback -> LOGIC when traceback exists but nothing else parses
    """
    logs = raw_logs or ""
    issues: List[Issue] = []

    # 1) Ruff (preferred)
    ruff_found = False
    for m in _RUFF_RE.finditer(logs):
        ruff_found = True
        file = _normalize_path(m.group(1))
        line = int(m.group(2))

        rule = (m.group(4) or "").strip()  # e.g. F401 OR invalid-syntax
        msg = (m.group(5) or "").strip()

        msg_l = msg.lower()
        rule_u = rule.upper()

        # ✅ PRIORITY: "expected an indented block" MUST be INDENTATION
        if "expected an indented block" in msg_l or "an indented block" in msg_l:
            bug_type = "INDENTATION"
        # ✅ Syntax diagnostics from ruff
        elif rule == "invalid-syntax" or rule_u in ("E999", "SYNTAXERROR"):
            bug_type = "SYNTAX"
        # ✅ Most common lint rule families
        elif rule_u.startswith(("F", "E", "W", "I")):
            bug_type = "LINTING"
        else:
            bug_type = "LINTING"

        issues.append(
            Issue(
                file=file,
                line=line,
                bug_type=bug_type,
                message=f"{rule} {msg}".strip(),
            )
        )

    # 1.1) Ruff fatal errors (config parse etc.) -> synthetic LINTING issue
    m = _RUFF_FATAL_RE.search(logs)
    if m:
        issues.append(Issue(file="pyproject.toml", line=1, bug_type="LINTING", message=m.group(1).strip()))

    # 1.2) If no ruff lines, try flake8 (LINTING only)
    if not ruff_found:
        for m in _FLAKE8_RE.finditer(logs):
            file = _normalize_path(m.group(1))
            line = int(m.group(2))
            code = (m.group(4) or "").strip()
            msg = (m.group(5) or "").strip()
            issues.append(Issue(file=file, line=line, bug_type="LINTING", message=f"{code} {msg}".strip()))

    # 2) Traceback-driven categories (secondary signal)
    loc = _first_trace_location(logs)
    if loc:
        f, ln = loc
        if _SYNTAXERR_RE.search(logs):
            issues.append(Issue(file=f, line=ln, bug_type="SYNTAX", message="SyntaxError"))
        if _INDENT_RE.search(logs):
            issues.append(Issue(file=f, line=ln, bug_type="INDENTATION", message="Indentation/Tab error"))
        if _IMPORT_RE.search(logs):
            issues.append(Issue(file=f, line=ln, bug_type="IMPORT", message="Import error"))
        if _TYPE_RE.search(logs):
            issues.append(Issue(file=f, line=ln, bug_type="TYPE_ERROR", message="TypeError"))
        if _NODE_IMPORT_RE.search(logs):
            issues.append(Issue(file=f, line=ln, bug_type="IMPORT", message="Module not found"))

    # 3) LOGIC (pytest AssertionError locations)
    for m in _PYTEST_LOC_ASSERT_RE.finditer(logs):
        file = _normalize_path(m.group(1))
        line = int(m.group(2))
        issues.append(Issue(file=file, line=line, bug_type="LOGIC", message="AssertionError"))

    # 3.0) Pytest failed test summary lines (fallback when no direct AssertionError line)
    for m in _PYTEST_FAILED_LINE_RE.finditer(logs):
        file = _normalize_path(m.group(1))
        issues.append(Issue(file=file, line=1, bug_type="LOGIC", message="Pytest failed test"))

    # 3.0.1) Pytest import collection errors
    import_m = _PYTEST_MOD_NOT_FOUND_RE.search(logs)
    if import_m:
        mod = import_m.group(1).strip()
        loc_m = _PYTEST_IMPORT_LOC_RE.search(logs)
        if loc_m:
            file = _normalize_path(loc_m.group(1))
            line = int(loc_m.group(2))
        else:
            file = ""
            line = 1
        issues.append(Issue(file=file, line=line, bug_type="IMPORT", message=f"ModuleNotFoundError: {mod}"))

    # 3.1) ESLint diagnostics
    for m in _ESLINT_RE.finditer(logs):
        file = _normalize_path(m.group(1))
        line = int(m.group(2))
        message = f"{m.group(5)} {m.group(4)}".strip()
        rule = (m.group(5) or "").lower()
        msg_l = (m.group(4) or "").lower()
        if "no-undef" in rule or "cannot find name" in msg_l:
            bug_type = "IMPORT"
        elif "indent" in rule:
            bug_type = "INDENTATION"
        elif "parsing error" in msg_l or "unexpected token" in msg_l:
            bug_type = "SYNTAX"
        else:
            bug_type = "LINTING"
        issues.append(Issue(file=file, line=line, bug_type=bug_type, message=message))

    # 3.2) TypeScript diagnostics
    for m in _TSC_RE.finditer(logs):
        file = _normalize_path(m.group(1))
        line = int(m.group(2))
        code = (m.group(4) or "").upper()
        msg = (m.group(5) or "").strip()
        msg_l = msg.lower()
        if code in ("TS2307", "TS2304") or "cannot find module" in msg_l:
            bug_type = "IMPORT"
        elif code.startswith("TS1") or code.startswith("TS2"):
            bug_type = "TYPE_ERROR"
        else:
            bug_type = "TYPE_ERROR"
        issues.append(Issue(file=file, line=line, bug_type=bug_type, message=f"{code} {msg}".strip()))

    # 3.3) Jest assertion-like stack traces
    for m in _JEST_ASSERT_RE.finditer(logs):
        file = _normalize_path(m.group(1))
        line = int(m.group(2))
        issues.append(Issue(file=file, line=line, bug_type="LOGIC", message="Jest assertion failure"))
    for m in _JEST_TEST_FILE_RE.finditer(logs):
        file = _normalize_path(m.group(1))
        issues.append(Issue(file=file, line=1, bug_type="LOGIC", message="Jest test failure"))

    # 4) Fallback: if nothing found but traceback exists, treat as LOGIC
    if not issues:
        locs = _all_trace_locations(logs)
        if locs:
            file, line = locs[-1]
            issues.append(Issue(file=file, line=line, bug_type="LOGIC", message="Test failure (fallback)"))

    issues = _dedupe_issues(issues)
    return issues[:max_items]
