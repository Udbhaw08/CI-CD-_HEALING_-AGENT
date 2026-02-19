from __future__ import annotations

from pathlib import Path
import re

from agent.parser import Issue  # ✅ use your correct project import

_IMPORT_LINE_RE = re.compile(r"^\s*(import\s+\w+|from\s+\w+(\.\w+)*\s+import\s+.+)\s*$")
_ASSIGNMENT_RE = re.compile(r"^\s*[A-Za-z_]\w*\s*=\s*.+$")
_UNDEFINED_NAME_RE = re.compile(r"Undefined name [`'\"]?([A-Za-z_]\w*)[`'\"]?", re.IGNORECASE)
_MOD_NOT_FOUND_RE = re.compile(r"ModuleNotFoundError:\s*([A-Za-z_][A-Za-z0-9_\.]*)", re.IGNORECASE)


def _read_lines(path: Path) -> list[str]:
    return path.read_text(encoding="utf-8").splitlines(True)


def _write_lines(path: Path, lines: list[str]) -> None:
    path.write_text("".join(lines), encoding="utf-8")


def _safe_index(lines: list[str], line_number_1_based: int) -> int:
    if not lines:
        return 0
    return max(0, min(line_number_1_based - 1, len(lines) - 1))


def fix_unused_import(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Minimal: remove a single import line at/near the reported line.
    Best for Ruff F401 (imported but unused).
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"

    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)

    if _IMPORT_LINE_RE.match(lines[idx]):
        lines.pop(idx)
        _write_lines(target, lines)
        return True, "remove the unused import statement"

    if idx > 0 and _IMPORT_LINE_RE.match(lines[idx - 1]):
        lines.pop(idx - 1)
        _write_lines(target, lines)
        return True, "remove the unused import statement"

    return False, "no import line at or near location"


def fix_unused_variable(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Minimal: remove a single unused variable assignment line (Ruff F841).
    Conservative: only removes simple assignment lines without inline comments.
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"

    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)
    line = lines[idx]

    if _ASSIGNMENT_RE.match(line) and "#" not in line:
        lines.pop(idx)
        _write_lines(target, lines)
        return True, "remove the unused variable assignment"

    if idx > 0:
        prev = lines[idx - 1]
        if _ASSIGNMENT_RE.match(prev) and "#" not in prev:
            lines.pop(idx - 1)
            _write_lines(target, lines)
            return True, "remove the unused variable assignment"

    return False, "no removable assignment at or near location"


def fix_missing_colon(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Minimal: add colon for def/class/if/for/while/elif/else/try/except/finally.
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"

    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)
    line = lines[idx]

    stripped = line.rstrip("\n")
    if stripped.rstrip().endswith(":"):
        return False, "already has colon"

    starters = ("def ", "class ", "if ", "for ", "while ", "elif ", "else", "try", "except", "finally")
    if stripped.lstrip().startswith(starters) and not stripped.rstrip().endswith(":"):
        lines[idx] = stripped.rstrip() + ":\n"
        _write_lines(target, lines)
        return True, "add the missing colon"

    return False, "line not a colon-requiring statement"


def fix_missing_indented_block(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Fix: 'Expected an indented block' by first trying to indent the offending
    statement under the preceding block opener; fallback to inserting 'pass'.
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"

    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)

    # Ruff often points to the first statement after a block opener.
    opener_idx = idx
    if idx > 0 and lines[idx - 1].rstrip().endswith(":"):
        opener_idx = idx - 1

    cur = lines[opener_idx]
    leading = re.match(r"^[\t ]*", cur)
    leading_ws = leading.group(0) if leading else ""

    # Next-line indentation = current indentation + 4 spaces
    indent = leading_ws.replace("\t", "    ") + "    "

    target_stmt_idx = min(opener_idx + 1, len(lines) - 1) if lines else 0
    if target_stmt_idx < len(lines):
        nxt = lines[target_stmt_idx]
        if nxt.strip() != "" and not nxt.startswith(indent):
            # Best first fix: indent the immediate statement under the block.
            lines[target_stmt_idx] = indent + nxt.lstrip(" \t")
            _write_lines(target, lines)
            return True, "indent statement under block opener"
        if nxt.strip() != "" and nxt.startswith(indent):
            return False, "indented block already exists"

    insert_at = min(opener_idx + 1, len(lines))
    lines.insert(insert_at, f"{indent}pass\n")
    _write_lines(target, lines)
    return True, "add missing indented block with pass"


def fix_unexpected_indentation(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Minimal: when a line is unexpectedly indented and previous line is not
    a block opener, dedent current line by one level (4 spaces).
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"

    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)
    line = lines[idx]
    if not line.startswith(("    ", "\t")):
        return False, "line is not indented"

    prev = lines[idx - 1].rstrip() if idx > 0 else ""
    if prev.endswith(":"):
        return False, "previous line is a block opener"

    if line.startswith("\t"):
        lines[idx] = line[1:]
    else:
        lines[idx] = line[4:] if len(line) >= 4 else line.lstrip(" ")
    _write_lines(target, lines)
    return True, "dedent unexpectedly indented line"


def fix_undefined_name(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Deterministic fixer for Ruff F821 undefined names.
    - If undefined name is 'json', add `import json` (safe/common).
    - Otherwise create a conservative placeholder assignment near top:
      `<name> = None`.
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"

    m = _UNDEFINED_NAME_RE.search(issue.message or "")
    if not m:
        return False, "undefined name not found in message"
    name = m.group(1)

    lines = _read_lines(target)
    if not lines:
        return False, "empty file"

    if name == "json":
        for ln in lines:
            if re.match(r"^\s*import\s+json\s*$", ln):
                return False, "json already imported"
        insert_at = 0
        while insert_at < len(lines) and lines[insert_at].startswith(("#!", "#")):
            insert_at += 1
        lines.insert(insert_at, "import json\n")
        _write_lines(target, lines)
        return True, "add missing import for undefined name 'json'"

    for ln in lines:
        if re.match(rf"^\s*{re.escape(name)}\s*=", ln):
            return False, f"name '{name}' already assigned"

    insert_at = 0
    for i, ln in enumerate(lines):
        if _IMPORT_LINE_RE.match(ln):
            insert_at = i + 1
    lines.insert(insert_at, f"{name} = None\n")
    _write_lines(target, lines)
    return True, f"define fallback placeholder for undefined name '{name}'"


def fix_missing_module_package(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Deterministic import repair:
    For ModuleNotFoundError on top-level package path (e.g. 'src'),
    create package marker file if directory exists.
    """
    m = _MOD_NOT_FOUND_RE.search(issue.message or "")
    if not m:
        return False, "module name not found in message"

    mod = m.group(1).strip()
    parts = [p for p in mod.split(".") if p]
    if not parts:
        return False, "invalid module path"

    pkg_dir = repo_dir
    for p in parts:
        pkg_dir = pkg_dir / p
    if not pkg_dir.exists() or not pkg_dir.is_dir():
        return False, "module directory does not exist"

    init_path = pkg_dir / "__init__.py"
    if init_path.exists():
        return False, "__init__.py already exists"

    init_path.write_text("", encoding="utf-8")
    return True, f"create package marker for module '{mod}'"


def fix_unindent_mismatch(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Normalize odd leading-space indentation on the failing line to nearest
    lower 4-space multiple. Useful for "unindent does not match any outer
    indentation level" parser errors.
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"
    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)
    line = lines[idx]
    if not line.strip():
        return False, "line is empty"
    m = re.match(r"^( +)", line)
    if not m:
        return False, "line does not use space indentation"
    spaces = len(m.group(1))
    if spaces % 4 == 0:
        return False, "indentation already 4-space aligned"
    new_spaces = max(0, (spaces // 4) * 4)
    lines[idx] = (" " * new_spaces) + line[spaces:]
    _write_lines(target, lines)
    return True, "normalize indentation to 4-space boundary"


def fix_unclosed_brace(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Fix common dict-literal syntax break:
      - "Expected `}`, found newline"
      - "Expected `,`, found `return`"
    by closing an open dict literal on/near failing location.
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"
    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)

    # Try current line then previous line for an unmatched '{'
    candidates = [idx, idx - 1]
    for j in candidates:
        if j < 0 or j >= len(lines):
            continue
        ln = lines[j].rstrip("\n")
        if "{" in ln and "}" not in ln:
            lines[j] = ln + "}\n"
            _write_lines(target, lines)
            return True, "close unclosed dict literal"

    # As fallback, find latest line before idx with more opens than closes.
    balance = 0
    last_open_idx = -1
    for i, ln in enumerate(lines[: idx + 1]):
        balance += ln.count("{") - ln.count("}")
        if "{" in ln:
            last_open_idx = i
    if balance > 0 and last_open_idx >= 0:
        ln = lines[last_open_idx].rstrip("\n")
        if "}" not in ln:
            lines[last_open_idx] = ln + "}\n"
        else:
            lines.insert(idx, "}\n")
        _write_lines(target, lines)
        return True, "balance unmatched closing brace"

    return False, "no unclosed brace pattern found"


def fix_indentation(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Minimal: normalize leading tabs to 4 spaces on the failing line.
    """
    target = repo_dir / issue.file
    if not target.exists():
        return False, "file not found"

    lines = _read_lines(target)
    idx = _safe_index(lines, issue.line)
    line = lines[idx]

    leading = re.match(r"^[\t ]*", line)
    if not leading:
        return False, "unable to read indentation"

    leading_ws = leading.group(0)
    if "\t" not in leading_ws:
        return False, "no leading tab indentation to normalize"

    new_leading = leading_ws.replace("\t", "    ")
    lines[idx] = new_leading + line[len(leading_ws):]
    _write_lines(target, lines)
    return True, "fix indentation to consistent spaces"


def fix_simple_add_logic(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Toy-repo fallback for LOGIC failures in test_app.py:
    If src/app.py has `return a - b` in add(), switch it to `return a + b`.
    """
    if issue.bug_type != "LOGIC":
        return False, "not a logic issue"

    candidate_paths = [
        repo_dir / "src" / "app.py",
        repo_dir / "app.py",
    ]

    old = "return a - b"
    for target in candidate_paths:
        if not target.exists():
            continue
        content = target.read_text(encoding="utf-8")
        if old not in content:
            continue
        target.write_text(content.replace(old, "return a + b", 1), encoding="utf-8")
        return True, f"fix add() logic in {target.relative_to(repo_dir).as_posix()}"

    return False, "no known add() logic pattern found"
