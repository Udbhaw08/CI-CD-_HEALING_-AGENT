from __future__ import annotations

import json
import os
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from agent.parser import Issue
from agent.patcher import apply_unified_diff
from agent.fixer_rules import (
    fix_indentation,
    fix_missing_module_package,
    fix_missing_colon,
    fix_missing_indented_block,
    fix_unclosed_brace,
    fix_undefined_name,
    fix_unindent_mismatch,
    fix_unexpected_indentation,
    fix_unused_import,
    fix_unused_variable,
)


def llm_generate_patch(prompt: str) -> str:
    from agent.llm_client import llm_generate_patch as _llm_generate_patch

    return _llm_generate_patch(prompt)


def llm_generate_text(system_prompt: str, user_prompt: str) -> str:
    from agent.llm_client import llm_generate_text as _llm_generate_text

    return _llm_generate_text(system_prompt=system_prompt, user_prompt=user_prompt, temperature=0.0)


def llm_generate_patch_with_model(prompt: str, model_override: str | None = None, temperature: float = 0.2) -> str:
    from agent.llm_client import llm_generate_patch_with_model as _llm_generate_patch_with_model

    return _llm_generate_patch_with_model(prompt=prompt, model_override=model_override, temperature=temperature)


def llm_generate_text_with_model(
    system_prompt: str,
    user_prompt: str,
    model_override: str | None = None,
    max_tokens_override: int | None = None,
) -> str:
    from agent.llm_client import llm_generate_text_with_model as _llm_generate_text_with_model

    return _llm_generate_text_with_model(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        model_override=model_override,
        max_tokens_override=max_tokens_override,
    )


def _extract_json_object(text: str) -> str:
    raw = (text or "").strip()
    if raw.startswith("```"):
        lines = raw.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        raw = "\n".join(lines).strip()

    start = raw.find("{")
    end = raw.rfind("}")
    if start < 0 or end < 0 or end <= start:
        raise ValueError("No JSON object found in model output")
    return raw[start : end + 1]


def _is_safe_repo_relative_path(rel: str) -> bool:
    p = (rel or "").replace("\\", "/").strip().lstrip("./")
    if not p:
        return False
    if p.startswith("/") or ".." in p.split("/"):
        return False
    if p.startswith(".git/") or p.startswith("storage/"):
        return False
    return True


def _apply_structured_file_edits(repo_dir: Path, raw_json: str) -> tuple[bool, str]:
    """
    Apply LLM-emitted JSON edits safely.
    Expected shape:
      {"edits":[{"file":"path.py","content":"...full file content..."}]}
    """
    try:
        payload = json.loads(_extract_json_object(raw_json))
    except Exception as exc:
        return False, f"structured edit parse failed: {exc}"

    edits = payload.get("edits")
    if not isinstance(edits, list) or not edits:
        return False, "structured edit payload contains no edits"

    changed = 0
    for item in edits:
        if not isinstance(item, dict):
            continue
        file_path = _resolve_issue_file(repo_dir, str(item.get("file", "")))
        content = item.get("content")
        if not isinstance(content, str):
            continue
        if not _is_safe_repo_relative_path(file_path):
            continue

        target = (repo_dir / file_path).resolve()
        if not str(target).startswith(str(repo_dir.resolve())):
            continue

        target.parent.mkdir(parents=True, exist_ok=True)
        old = ""
        if target.exists() and target.is_file():
            old = target.read_text(encoding="utf-8", errors="ignore")
        if old == content:
            continue
        target.write_text(content, encoding="utf-8")
        changed += 1

    if changed == 0:
        return False, "structured edits produced no file changes"
    return True, f"applied structured edits to {changed} file(s)"


def _resolve_issue_file(repo_dir: Path, issue_file: str) -> str:
    """
    Resolve tool-reported file paths to a repo-relative path.
    Handles prefixed paths like 'broken-ci-project/src/app.py' when repo root is already that project.
    """
    raw = (issue_file or "").replace("\\", "/").lstrip("./")
    if not raw:
        return issue_file

    if (repo_dir / raw).exists():
        return raw

    parts = [p for p in raw.split("/") if p]
    for i in range(1, len(parts)):
        candidate = "/".join(parts[i:])
        if (repo_dir / candidate).exists():
            return candidate

    return issue_file


def _try_deterministic_fix(repo_dir: Path, issue: Issue) -> tuple[bool, str]:
    """
    Fast path for common deterministic issues.
    """
    message_l = (issue.message or "").lower()

    if issue.bug_type == "LINTING":
        if "f821" in message_l or "undefined name" in message_l:
            ok, summary = fix_undefined_name(repo_dir, issue)
            if ok:
                return True, summary
        if "f401" in message_l or "unused import" in message_l:
            ok, summary = fix_unused_import(repo_dir, issue)
            if ok:
                return True, summary
        if "f841" in message_l or "assigned to but never used" in message_l:
            ok, summary = fix_unused_variable(repo_dir, issue)
            if ok:
                return True, summary

    if issue.bug_type == "IMPORT":
        ok, summary = fix_missing_module_package(repo_dir, issue)
        if ok:
            return True, summary

    if issue.bug_type == "SYNTAX":
        if "unindent does not match any outer indentation level" in message_l or "expected dedent" in message_l:
            ok, summary = fix_unindent_mismatch(repo_dir, issue)
            if ok:
                return True, summary
        if "expected `}`" in message_l or "expected `,`, found `return`" in message_l:
            ok, summary = fix_unclosed_brace(repo_dir, issue)
            if ok:
                return True, summary
        ok, summary = fix_missing_colon(repo_dir, issue)
        if ok:
            return True, summary

    if issue.bug_type == "INDENTATION":
        if "unexpected indentation" in message_l:
            ok, summary = fix_unexpected_indentation(repo_dir, issue)
            if ok:
                return True, summary
        ok, summary = fix_missing_indented_block(repo_dir, issue)
        if ok:
            return True, summary
        ok, summary = fix_indentation(repo_dir, issue)
        if ok:
            return True, summary

    if issue.bug_type == "SYNTAX":
        if "unexpected indentation" in message_l:
            ok, summary = fix_unexpected_indentation(repo_dir, issue)
            if ok:
                return True, summary

    return False, "no deterministic rule matched"

def propose_and_apply_fix(repo_dir: Path, issue: Issue, recent_logs: str = "") -> tuple[bool, str]:
    """
    Fix strategy:
      1) Try deterministic rule-based fixer for common cases.
      2) Ask LLM for a minimal unified diff patch (git-style) as fallback.
      3) Apply patch directly.

    Returns: (applied_ok, fix_summary_for_details_string)
    """
    issue = Issue(
        file=_resolve_issue_file(repo_dir, issue.file),
        line=issue.line,
        bug_type=issue.bug_type,
        message=issue.message,
    )

    def _safe_read(rel_path: str, max_chars: int = 2000) -> str:
        p = repo_dir / rel_path
        if not p.exists() or not p.is_file():
            return ""
        try:
            return p.read_text(encoding="utf-8", errors="ignore")[:max_chars]
        except Exception:
            return ""

    def _safe_read_many(rel_paths: list[str], max_chars: int = 2500) -> dict[str, str]:
        out: dict[str, str] = {}
        uniq = [p for i, p in enumerate(rel_paths) if p and p not in rel_paths[:i]]
        if not uniq:
            return out
        with ThreadPoolExecutor(max_workers=min(6, len(uniq))) as ex:
            futures = {ex.submit(_safe_read, rp, max_chars): rp for rp in uniq}
            for fut in as_completed(futures):
                rp = futures[fut]
                try:
                    out[rp] = fut.result()
                except Exception:
                    out[rp] = ""
        return out

    def _repo_tree(max_items: int = 250) -> str:
        items: list[str] = []
        for p in repo_dir.rglob("*"):
            if not p.is_file():
                continue
            rel = p.relative_to(repo_dir).as_posix()
            if rel.startswith(".git/") or rel.startswith("storage/") or "/node_modules/" in f"/{rel}/":
                continue
            items.append(rel)
            if len(items) >= max_items:
                break
        return "\n".join(items)

    def _related_paths() -> list[str]:
        out: list[str] = []
        issue_text = _safe_read(issue.file, max_chars=12000)
        import_re = re.compile(r'^\s*(?:from\s+([A-Za-z0-9_\.]+)\s+import|import\s+([A-Za-z0-9_\.]+))', re.MULTILINE)
        for m in import_re.finditer(issue_text):
            mod = (m.group(1) or m.group(2) or "").strip().split(",")[0].strip()
            if not mod:
                continue
            mod_path = mod.replace(".", "/")
            candidates = [
                f"{mod_path}.py",
                f"{mod_path}.ts",
                f"{mod_path}.tsx",
                f"{mod_path}.js",
                f"{mod_path}.jsx",
                f"{mod_path}/__init__.py",
                f"src/{mod_path}.py",
                f"src/{mod_path}.ts",
                f"src/{mod_path}.js",
            ]
            for c in candidates:
                if (repo_dir / c).exists() and c not in out:
                    out.append(c)
                if len(out) >= 4:
                    return out

        # include likely test file from logs
        test_file_re = re.compile(r"([A-Za-z0-9_\-./]+(?:test|spec)[A-Za-z0-9_\-./]*\.(?:py|js|ts|tsx))")
        for m in test_file_re.finditer(recent_logs or ""):
            p = _resolve_issue_file(repo_dir, m.group(1))
            if (repo_dir / p).exists() and p not in out:
                out.append(p)
            if len(out) >= 6:
                break
        return out

    def _build_prompt(extra: str = "") -> str:
        related = _related_paths()
        read_map = _safe_read_many([issue.file] + related, max_chars=3000)
        issue_file_text = read_map.get(issue.file, "")
        related_blocks = []
        for rp in related:
            related_blocks.append(f"\nRelated file ({rp}) content:\n{read_map.get(rp, '')}\n")
        related_text = "\n".join(related_blocks) if related_blocks else ""

        return (
            "Fix the repository so lint/tests pass.\n"
            "Return ONLY a unified diff patch starting with 'diff --git'. "
            "No explanations, no markdown.\n"
            "Patch must apply cleanly with git apply against current files.\n"
            "Patch should touch the minimum number of files possible.\n"
            "Never modify log files or generated run artifacts (e.g. raw_logs.txt, results.json, storage/*).\n"
            "Avoid changing test behavior; however, non-behavioral test lint cleanups are allowed (e.g., unused imports).\n"
            f"Issue:\n- file: {issue.file}\n- line: {issue.line}\n- type: {issue.bug_type}\n"
            f"- message: {issue.message}\n\n"
            "Recent tool logs (for context):\n"
            f"{(recent_logs or '')[-4000:]}\n\n"
            f"Repository file tree (partial):\n{_repo_tree()}\n\n"
            f"Current file ({issue.file}) content:\n{issue_file_text}\n\n"
            f"{related_text}\n"
            f"{extra}"
        )

    def _build_plan(issue_prompt: str) -> str:
        system = (
            "You are a software repair planner. "
            "Return strict JSON with keys: root_cause, files_to_edit, why. "
            "files_to_edit must be an array of repo-relative paths."
        )
        user = (
            "Analyze the failure and propose minimal fix plan.\n"
            "Do NOT output code or patches.\n\n"
            f"{issue_prompt}"
        )
        return llm_generate_text(system_prompt=system, user_prompt=user)

    def _build_plan_with_model(issue_prompt: str, model_override: str | None) -> str:
        system = (
            "You are a software repair planner. "
            "Return strict JSON with keys: root_cause, files_to_edit, why, risk. "
            "files_to_edit must be an array of repo-relative paths."
        )
        user = (
            "Analyze failure and propose minimal safe fix plan.\n"
            "Do NOT output code or patches.\n\n"
            f"{issue_prompt}"
        )
        return llm_generate_text_with_model(
            system_prompt=system,
            user_prompt=user,
            model_override=model_override,
            max_tokens_override=int(os.getenv("LLM_ANALYSIS_MAX_TOKENS", "2500")),
        )

    def _attempt_llm_fix() -> tuple[bool, str]:
        try:
            base_prompt = _build_prompt()
            analyzer_model = os.getenv("OPENAI_ANALYZER_MODEL", "").strip() or None
            fixer_model = os.getenv("OPENAI_FIXER_MODEL", "").strip() or None
            fixer_model_b = os.getenv("OPENAI_FIXER_MODEL_B", "").strip() or None

            # Agent-1 (analyzer): root-cause plan
            plan = _build_plan_with_model(base_prompt, model_override=analyzer_model)

            patch_prompt = _build_prompt(
                "Use this analysis JSON as strict guidance for the patch.\n"
                f"{plan}\n\n"
                "Generate a valid unified diff implementing this plan.\n"
                "Prefer touching only the failing file and direct dependencies.\n"
            )

            # Agent-2 / Agent-3 (parallel fixers): generate candidate patches.
            candidates: list[tuple[str | None, float]] = [(fixer_model, 0.15)]
            if fixer_model_b and fixer_model_b != fixer_model:
                candidates.append((fixer_model_b, 0.2))
            elif os.getenv("DUAL_LLM_PARALLEL", "true").strip().lower() in ("1", "true", "yes"):
                candidates.append((fixer_model, 0.3))

            errors: list[str] = []
            with ThreadPoolExecutor(max_workers=min(2, len(candidates))) as ex:
                futs = {
                    ex.submit(llm_generate_patch_with_model, patch_prompt, model, temp): (model, temp)
                    for model, temp in candidates
                }
                for fut in as_completed(futs):
                    model, temp = futs[fut]
                    try:
                        diff = fut.result()
                        apply_unified_diff(repo_dir, diff)
                        tag = model or "default-model"
                        return True, f"apply minimal patch (LLM planned, {tag}, temp={temp})"
                    except Exception as exc:
                        errors.append(f"model={model or 'default'} temp={temp} err={exc}")

            # Retry once with apply diagnostics.
            retry_prompt = _build_prompt(
                "Previous patch candidates failed to apply.\n"
                f"Errors:\n{chr(10).join(errors)}\n\n"
                "Regenerate corrected unified diff with exact context and exact file paths.\n"
            )
            retry_diff = llm_generate_patch_with_model(retry_prompt, model_override=fixer_model, temperature=0.1)
            apply_unified_diff(repo_dir, retry_diff)
            return True, "apply minimal patch (LLM planned retry)"
        except Exception as exc:
            patch_error = str(exc)
            # Robust fallback: ask LLM for structured file edits instead of unified diff.
            try:
                structured_prompt = _build_prompt(
                    "Unified diff application failed. Return STRICT JSON only with this schema:\n"
                    "{\n"
                    '  "edits": [\n'
                    '    {"file": "repo/relative/path.py", "content": "FULL NEW FILE CONTENT"}\n'
                    "  ]\n"
                    "}\n"
                    "Do not include markdown fences.\n"
                    "Only include files that need changes.\n"
                    f"Patch apply failure context:\n{patch_error}\n"
                )
                structured = llm_generate_text_with_model(
                    system_prompt=(
                        "You are a code-repair engine. Output ONLY strict JSON for full-file edits. "
                        "No markdown, no commentary."
                    ),
                    user_prompt=structured_prompt,
                    model_override=fixer_model,
                    max_tokens_override=int(os.getenv("LLM_STRUCTURED_MAX_TOKENS", "12000")),
                )
                ok, summary = _apply_structured_file_edits(repo_dir, structured)
                if ok:
                    return True, summary
                return False, f"LLM patch failed: {patch_error}; structured fallback failed: {summary}"
            except Exception as s_exc:
                if exc.__class__.__name__ == "LLMNotConfigured":
                    return False, f"LLM not configured: {exc}"
                return False, f"LLM patch failed: {patch_error}; structured fallback error: {s_exc}"

    strategy = os.getenv("FIX_STRATEGY", "llm_only").strip().lower()

    if strategy == "deterministic_first":
        applied, summary = _try_deterministic_fix(repo_dir, issue)
        if applied:
            return True, summary
        return _attempt_llm_fix()

    # Default behavior: apply edits via LLM first, then fallback.
    applied, summary = _attempt_llm_fix()
    if applied:
        return True, summary

    if strategy == "llm_only":
        return False, summary

    det_applied, det_summary = _try_deterministic_fix(repo_dir, issue)
    if det_applied:
        return True, det_summary
    return False, summary


def propose_and_apply_batch_fix(repo_dir: Path, issues: list[Issue], recent_logs: str = "") -> tuple[bool, str]:
    """
    Batch LLM fixer:
      - analyzes all issues together
      - generates multi-file patch candidates in parallel
      - applies the first valid patch
    """
    if not issues:
        return False, "no issues supplied"

    normalized: list[Issue] = [
        Issue(
            file=_resolve_issue_file(repo_dir, it.file),
            line=it.line,
            bug_type=it.bug_type,
            message=it.message,
        )
        for it in issues
    ]

    max_issues = int(os.getenv("BATCH_FIX_ISSUE_LIMIT", "8"))
    normalized = normalized[:max_issues]

    def _safe_read(rel_path: str, max_chars: int = 4500) -> str:
        p = repo_dir / rel_path
        if not p.exists() or not p.is_file():
            return ""
        try:
            return p.read_text(encoding="utf-8", errors="ignore")[:max_chars]
        except Exception:
            return ""

    def _safe_read_many(rel_paths: list[str], max_chars: int = 4500) -> dict[str, str]:
        uniq = []
        seen = set()
        for p in rel_paths:
            if p and p not in seen:
                seen.add(p)
                uniq.append(p)
        out: dict[str, str] = {}
        with ThreadPoolExecutor(max_workers=min(8, max(1, len(uniq)))) as ex:
            futs = {ex.submit(_safe_read, p, max_chars): p for p in uniq}
            for fut in as_completed(futs):
                rp = futs[fut]
                try:
                    out[rp] = fut.result()
                except Exception:
                    out[rp] = ""
        return out

    def _repo_tree(max_items: int = 300) -> str:
        items: list[str] = []
        for p in repo_dir.rglob("*"):
            if not p.is_file():
                continue
            rel = p.relative_to(repo_dir).as_posix()
            if rel.startswith(".git/") or rel.startswith("storage/") or "/node_modules/" in f"/{rel}/":
                continue
            items.append(rel)
            if len(items) >= max_items:
                break
        return "\n".join(items)

    target_files = [it.file for it in normalized]
    file_text_map = _safe_read_many(target_files, max_chars=5000)
    issues_block = "\n".join(
        f"- {it.bug_type} {it.file}:{it.line} :: {it.message}" for it in normalized
    )
    file_blocks = "\n".join(
        f"\nFile: {fp}\n{file_text_map.get(fp, '')}\n" for fp in target_files
    )

    base_prompt = (
        "You are an autonomous repo repair model.\n"
        "Fix ALL listed issues in one patch when possible.\n"
        "Return ONLY a unified diff patch starting with 'diff --git'. No markdown.\n"
        "Patch must apply cleanly with git apply.\n"
        "Do not touch generated artifacts/logs/storage/. Do not hardcode outputs.\n"
        "Avoid changing test behavior; non-behavioral test lint cleanups are allowed.\n"
        "Preserve intended functionality while fixing syntax/import/lint issues.\n\n"
        f"Issues to resolve:\n{issues_block}\n\n"
        f"Recent logs:\n{(recent_logs or '')[-6000:]}\n\n"
        f"Repository tree (partial):\n{_repo_tree()}\n\n"
        f"Target file snapshots:\n{file_blocks}\n"
    )

    analyzer_model = os.getenv("OPENAI_ANALYZER_MODEL", "").strip() or None
    fixer_model = os.getenv("OPENAI_FIXER_MODEL", "").strip() or None
    fixer_model_b = os.getenv("OPENAI_FIXER_MODEL_B", "").strip() or None

    try:
        plan = llm_generate_text_with_model(
            system_prompt=(
                "You are a software repair planner. "
                "Return strict JSON with keys: root_cause, files_to_edit, ordered_steps, guardrails."
            ),
            user_prompt=base_prompt,
            model_override=analyzer_model,
            max_tokens_override=int(os.getenv("LLM_ANALYSIS_MAX_TOKENS", "3000")),
        )
    except Exception as exc:
        return False, f"batch planner failed: {exc}"

    patch_prompt = (
        f"{base_prompt}\n"
        "Use this planning JSON as constraints for your patch:\n"
        f"{plan}\n\n"
        "Now output a single valid unified diff that resolves all listed issues.\n"
        "If one issue cannot be safely fixed, still fix all other issues in this patch.\n"
    )

    candidates: list[tuple[str | None, float]] = [(fixer_model, 0.1)]
    if fixer_model_b and fixer_model_b != fixer_model:
        candidates.append((fixer_model_b, 0.2))
    elif os.getenv("DUAL_LLM_PARALLEL", "true").strip().lower() in ("1", "true", "yes"):
        candidates.append((fixer_model, 0.25))

    errors: list[str] = []
    try:
        with ThreadPoolExecutor(max_workers=min(2, len(candidates))) as ex:
            futs = {
                ex.submit(llm_generate_patch_with_model, patch_prompt, model, temp): (model, temp)
                for model, temp in candidates
            }
            for fut in as_completed(futs):
                model, temp = futs[fut]
                try:
                    diff = fut.result()
                    apply_unified_diff(repo_dir, diff)
                    return True, f"batch patch applied via {model or 'default'} temp={temp}"
                except Exception as exc:
                    errors.append(f"model={model or 'default'} temp={temp} err={exc}")
    except Exception as exc:
        errors.append(str(exc))

    retry_prompt = (
        f"{patch_prompt}\n"
        "Previous candidates failed to apply. Correct the patch context and paths.\n"
        f"Apply errors:\n{chr(10).join(errors)}\n"
    )
    try:
        retry_diff = llm_generate_patch_with_model(retry_prompt, model_override=fixer_model, temperature=0.05)
        apply_unified_diff(repo_dir, retry_diff)
        return True, "batch patch applied via retry"
    except Exception as exc:
        patch_error = str(exc)
        try:
            structured_prompt = (
                f"{base_prompt}\n"
                "Unified diff generation failed. Return STRICT JSON only with this schema:\n"
                "{\n"
                '  "edits": [\n'
                '    {"file": "repo/relative/path.py", "content": "FULL NEW FILE CONTENT"}\n'
                "  ]\n"
                "}\n"
                "No markdown. Do not include unchanged files.\n"
                f"Patch apply errors:\n{chr(10).join(errors)}\n"
            )
            structured = llm_generate_text_with_model(
                system_prompt=(
                    "You are a repository repair engine. Output ONLY strict JSON full-file edits. "
                    "No markdown, no explanation."
                ),
                user_prompt=structured_prompt,
                model_override=fixer_model,
                max_tokens_override=int(os.getenv("LLM_STRUCTURED_MAX_TOKENS", "18000")),
            )
            ok, summary = _apply_structured_file_edits(repo_dir, structured)
            if ok:
                return True, summary
            return False, f"batch patch failed: {patch_error}; structured fallback failed: {summary}"
        except Exception as s_exc:
            return False, f"batch patch failed: {patch_error}; structured fallback error: {s_exc}"
