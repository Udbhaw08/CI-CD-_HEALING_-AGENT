from __future__ import annotations

import os
import re
import time
from pathlib import Path

from api.schemas import ResultsJson, now_iso
from core.paths import results_path, run_dir
from core.results_writer import compute_score, write_results_json
from core.run_manager import RunMeta, append_log, update_status

from agent.repo_manager import (
    checkout_new_branch,
    clone_repo,
    ensure_clean_config,
    git_add_all,
    git_commit,
    git_has_changes,
    git_pull_rebase_branch,
    git_push_branch,
    set_origin_with_token,
)
from agent.stage_agents import (
    code_editor_batch_agent,
    code_editor_agent,
    failure_parser_agent,
    fix_planner_agent,
    repo_analyst_agent,
    test_runner_agent,
    verifier_agent,
)


def _details_string(bug_type: str, file: str, line: int, fix_summary: str) -> str:
    return f"{bug_type} error in {file} line {line} -> Fix: {fix_summary}"


def _verify_logs_for_fix(logs: str) -> tuple[bool, str]:
    log_text = (logs or "").strip()
    if not log_text:
        return False, "Tool logs are empty; cannot verify failure context."
    has_diag = bool(re.search(r"\.(py|js|ts):\d+:\d+:", log_text))
    has_summary = bool(re.search(r"\bFound\s+\d+\s+errors?\b", log_text, flags=re.IGNORECASE))
    if (
        "Traceback" in log_text
        or "AssertionError" in log_text
        or "FAILED" in log_text
        or "error:" in log_text.lower()
        or has_diag
        or has_summary
    ):
        return True, ""
    return False, "Tool logs do not contain actionable failure markers."


def _is_no_tests_output(logs: str) -> bool:
    txt = (logs or "").lower()
    return "no tests ran" in txt or "collected 0 items" in txt


def _safe_push(
    repo_path: Path,
    branch_name: str,
    run_id: str,
    commit_msg: str,
    repo_url: str | None = None,
    github_token: str | None = None,
) -> str:
    """
    Returns:
      - "pushed": push succeeded
      - "auth_failed": permission/auth issue, should switch to local-only mode
      - "failed": transient/other push issue, continue and retry later
    """
    try:
        git_push_branch(repo_path, branch_name)
        return "pushed"
    except Exception as exc:
        reason = str(exc)
        lower = reason.lower()

        # Recover common rerun conflict: remote branch moved ahead.
        if "fetch first" in lower or "non-fast-forward" in lower:
            try:
                git_pull_rebase_branch(repo_path, branch_name)
                git_push_branch(repo_path, branch_name)
                append_log(run_id, f"[phase4.1] recovered push after rebase for commit '{commit_msg}'")
                return "pushed"
            except Exception as retry_exc:
                append_log(
                    run_id,
                    (
                        f"[phase4.1][warn] push/rebase retry failed for commit '{commit_msg}'. "
                        f"reason={retry_exc}"
                    ),
                )
                return "failed"

        if "permission to" in lower or "403" in lower or "authentication failed" in lower:
            # Re-apply authenticated origin and retry once before giving up.
            if repo_url:
                try:
                    set_origin_with_token(repo_path, repo_url, github_token=github_token)
                    git_push_branch(repo_path, branch_name)
                    append_log(run_id, f"[phase4.1] recovered push after auth remote reset for commit '{commit_msg}'")
                    return "pushed"
                except Exception as retry_exc:
                    append_log(
                        run_id,
                        (
                            f"[phase4.1][warn] push auth retry failed for commit '{commit_msg}'. "
                            f"keeping local commit and continuing. reason={retry_exc}"
                        ),
                    )
            else:
                append_log(
                    run_id,
                    (
                        f"[phase4.1][warn] push failed for commit '{commit_msg}'. "
                        f"keeping local commit and continuing. reason={exc}"
                    ),
                )
            return "auth_failed"

        append_log(
            run_id,
            (
                f"[phase4.1][warn] push failed for commit '{commit_msg}'. "
                f"keeping local commit and continuing. reason={exc}"
            ),
        )
        return "failed"


def run_phase4_pipeline(meta: RunMeta) -> RunMeta:
    t0 = time.time()

    base = run_dir(meta.run_id)
    repo_path = base / "repo"
    commits: list[dict] = []
    fixes: list[dict] = []
    timeline: list[dict] = []
    push_enabled = True

    # track latest parse count (for dashboard)
    last_detected = 0
    detected_ecosystem = "python"
    detected_runner = "pytest"
    lint_command = "ruff check . --output-format=concise --no-cache"
    test_command = "pytest -q"

    def persist(final_status: str, iterations_used: int):
        duration_seconds = int(time.time() - t0)
        score = compute_score(
            duration_seconds=duration_seconds,
            commits_count=len(commits),
            final_status=final_status,
            unresolved_failures=last_detected,
        )
        payload = ResultsJson(
            run_id=meta.run_id,
            repo_url=str(meta.repo_url),
            team_name=meta.team_name,
            team_leader=meta.team_leader,
            branch_name=meta.branch_name,
            detected_ecosystem=detected_ecosystem,
            detected_test_runner=detected_runner,
            lint_command=lint_command,
            test_command=test_command,
            start_time=meta.started_at,
            end_time=meta.updated_at,
            duration_seconds=duration_seconds,
            retry_limit=meta.retry_limit,
            iterations_used=iterations_used,
            final_status=final_status,
            total_failures_detected=last_detected,
            total_fixes_applied=sum(1 for f in fixes if f["status"] == "FIXED"),
            commits=commits,
            fixes=fixes,
            ci_timeline=timeline,
            score=score,
        )
        write_results_json(results_path(meta.run_id), payload)

    def run_phase(mode: str, iteration: int, summary: str, profile) -> tuple[bool, str]:
        append_log(meta.run_id, f"[phase4.1] iteration {iteration}: {summary} (docker)")
        stage = test_runner_agent(profile=profile, mode=mode, timeout_s=240)
        ok = stage.ok
        if mode == "test" and not ok and _is_no_tests_output(stage.logs):
            allow_no_tests = os.getenv("CI_ALLOW_NO_TESTS", "true").strip().lower() in ("1", "true", "yes")
            if allow_no_tests:
                ok = True
                append_log(meta.run_id, "[phase4.1] no tests discovered; treating test phase as PASSED (CI_ALLOW_NO_TESTS=true)")
        append_log(meta.run_id, stage.logs)
        timeline.append(
            {
                "iteration": iteration,
                "status": "PASSED" if ok else "FAILED",
                "timestamp": now_iso(),
                "summary": f"{summary} (docker)",
            }
        )
        return ok, stage.logs

    def run_verify_command(
        iteration: int,
        command: str,
        profile,
        summary_suffix: str = "",
    ) -> tuple[bool, str]:
        summary_cmd = f"{command} {summary_suffix}".strip()
        append_log(meta.run_id, f"[phase4.1] iteration {iteration}: verify '{summary_cmd}' (docker)")
        stage = verifier_agent(profile=profile, command=command, timeout_s=240)
        append_log(meta.run_id, stage.logs)
        timeline.append(
            {
                "iteration": iteration,
                "status": "PASSED" if stage.ok else "FAILED",
                "timestamp": now_iso(),
                "summary": f"verify: {summary_cmd}",
            }
        )
        return stage.ok, stage.logs

    def try_fix_issues(issues, logs: str) -> bool:
        nonlocal push_enabled
        planned = fix_planner_agent(issues)
        fixed_any = False
        max_fixes = int(os.getenv("FIXES_PER_ITERATION_MAX", "3"))
        batch = planned[:max_fixes] if max_fixes > 0 else planned
        if not batch:
            return False

        for issue in batch:
            append_log(meta.run_id, f"[phase4.1] issue: {issue.bug_type} {issue.file}:{issue.line} {issue.message}")

        append_log(meta.run_id, f"[phase4.1] agent.code_editor attempting batch patch for {len(batch)} issue(s)")
        applied, fix_summary = code_editor_batch_agent(repo_dir=profile.root_dir, issues=batch, recent_logs=logs)
        if not applied:
            append_log(meta.run_id, f"[phase4.1] batch patch failed: {fix_summary}")
            # Fallback: try issue-by-issue with the same LLM stack.
            for issue in batch:
                append_log(meta.run_id, "[phase4.1] agent.code_editor attempting single-issue fallback patch")
                ok, summary = code_editor_agent(repo_dir=profile.root_dir, issue=issue, recent_logs=logs)
                if not ok:
                    fixes.append(
                        {
                            "file": issue.file,
                            "bug_type": issue.bug_type,
                            "line_number": issue.line,
                            "commit_message": "",
                            "status": "FAILED",
                            "details": _details_string(issue.bug_type, issue.file, issue.line, summary),
                        }
                    )
                    append_log(meta.run_id, f"[phase4.1] patch failed for issue: {issue.file}:{issue.line}")
                    continue

                git_add_all(profile.root_dir)
                if not git_has_changes(profile.root_dir):
                    append_log(meta.run_id, "[phase4.1] patch applied but produced no repo changes")
                    continue

                commit_msg = f"[AI-AGENT] Fix {issue.bug_type} in {issue.file}:{issue.line}"
                sha = git_commit(profile.root_dir, commit_msg)
                if push_enabled:
                    push_state = _safe_push(
                        profile.root_dir,
                        meta.branch_name,
                        meta.run_id,
                        commit_msg,
                        repo_url=meta.repo_url,
                        github_token=meta.github_token,
                    )
                    if push_state == "auth_failed":
                        push_enabled = False
                        append_log(meta.run_id, "[phase4.1] switching to local-only mode (no push permission).")
                commits.append({"sha": sha, "message": commit_msg, "timestamp": now_iso()})
                fixes.append(
                    {
                        "file": issue.file,
                        "bug_type": issue.bug_type,
                        "line_number": issue.line,
                        "commit_message": commit_msg,
                        "status": "FIXED",
                        "details": _details_string(issue.bug_type, issue.file, issue.line, "apply patch"),
                    }
                )
                append_log(meta.run_id, f"[phase4.1] patch committed: {commit_msg}")
                fixed_any = True
            return fixed_any

        git_add_all(profile.root_dir)
        if not git_has_changes(profile.root_dir):
            append_log(meta.run_id, "[phase4.1] batch patch applied but produced no repo changes")
            return False

        primary = batch[0]
        commit_msg = f"[AI-AGENT] Fix {primary.bug_type} in {primary.file}:{primary.line}"
        sha = git_commit(profile.root_dir, commit_msg)
        if push_enabled:
            push_state = _safe_push(
                profile.root_dir,
                meta.branch_name,
                meta.run_id,
                commit_msg,
                repo_url=meta.repo_url,
                github_token=meta.github_token,
            )
            if push_state == "auth_failed":
                push_enabled = False
                append_log(meta.run_id, "[phase4.1] switching to local-only mode (no push permission).")
        commits.append({"sha": sha, "message": commit_msg, "timestamp": now_iso()})
        for issue in batch:
            fixes.append(
                {
                    "file": issue.file,
                    "bug_type": issue.bug_type,
                    "line_number": issue.line,
                    "commit_message": commit_msg,
                    "status": "FIXED",
                    "details": _details_string(issue.bug_type, issue.file, issue.line, fix_summary),
                }
            )
        append_log(meta.run_id, f"[phase4.1] batch patch committed: {commit_msg}")
        return True

    def _final_validation_after_last_fix(iteration: int, profile) -> RunMeta:
        nonlocal last_detected
        append_log(meta.run_id, "[phase4.1] last-iteration fix applied; running final stabilization pass")

        # Allow a small number of repair attempts after the retry limit so the
        # final status reflects true repository health, not loop boundary timing.
        stabilization_budget = int(os.getenv("FINAL_VALIDATION_REPAIR_PASSES", "2"))
        if stabilization_budget < 1:
            stabilization_budget = 1
        if stabilization_budget > 5:
            stabilization_budget = 5

        for attempt in range(1, stabilization_budget + 1):
            lint_ok, lint_logs = run_phase("lint", iteration, f"{profile.lint_cmd} [final-check#{attempt}]", profile)
            if not lint_ok:
                issues = failure_parser_agent(lint_logs)
                last_detected = len(issues)
                fixed_any = try_fix_issues(issues, lint_logs) if issues else False
                if fixed_any and attempt < stabilization_budget:
                    append_log(meta.run_id, f"[phase4.1] final-check#{attempt}: lint repaired; re-validating")
                    continue
                final_msg = "Final validation failed at lint stage."
                final_meta = update_status(meta, "FAILED", final_msg, iteration=iteration)
                persist("FAILED", iteration)
                return final_meta

            verify_failed = False
            for verify_cmd in profile.verify_cmds:
                v_ok, v_logs = run_verify_command(
                    iteration,
                    verify_cmd,
                    profile,
                    summary_suffix=f"[final-check#{attempt}]",
                )
                if v_ok:
                    continue
                verify_failed = True
                issues = failure_parser_agent(v_logs)
                last_detected = len(issues)
                fixed_any = try_fix_issues(issues, v_logs) if issues else False
                if fixed_any and attempt < stabilization_budget:
                    append_log(meta.run_id, f"[phase4.1] final-check#{attempt}: verify repaired; re-validating")
                    break
                final_msg = f"Final validation failed at verify stage: {verify_cmd}"
                final_meta = update_status(meta, "FAILED", final_msg, iteration=iteration)
                persist("FAILED", iteration)
                return final_meta
            if verify_failed:
                continue

            tests_ok, test_logs = run_phase("test", iteration, f"{profile.test_cmd} [final-check#{attempt}]", profile)
            if tests_ok:
                last_detected = 0
                final_meta = update_status(meta, "COMPLETED", "All tests passed after final validation.", iteration=iteration)
                persist("PASSED", iteration)
                return final_meta

            issues = failure_parser_agent(test_logs)
            last_detected = len(issues)
            fixed_any = try_fix_issues(issues, test_logs) if issues else False
            if fixed_any and attempt < stabilization_budget:
                append_log(meta.run_id, f"[phase4.1] final-check#{attempt}: test repaired; re-validating")
                continue

            final_meta = update_status(meta, "FAILED", "Final validation failed at test stage.", iteration=iteration)
            persist("FAILED", iteration)
            return final_meta

        final_meta = update_status(meta, "FAILED", "Final validation exhausted stabilization budget.", iteration=iteration)
        persist("FAILED", iteration)
        return final_meta

    try:
        meta = update_status(meta, "RUNNING", "Cloning repository...", iteration=0)
        append_log(meta.run_id, f"[phase4.1] clone -> {repo_path}")
        clone_repo(meta.repo_url, repo_path, github_token=meta.github_token)

        ensure_clean_config(repo_path)
        checkout_new_branch(repo_path, meta.branch_name)
        append_log(meta.run_id, f"[phase4.1] checkout branch -> {meta.branch_name}")
        set_origin_with_token(repo_path, meta.repo_url, github_token=meta.github_token)

        # Agent: Repo Analyst
        profile = repo_analyst_agent(repo_path)
        detected_ecosystem = profile.ecosystem
        detected_runner = profile.runner_label
        lint_command = os.getenv("CI_LINT_CMD", profile.lint_cmd).strip()
        test_command = os.getenv("CI_TEST_CMD", profile.test_cmd).strip()
        verify_override = os.getenv("CI_VERIFY_CMDS", "").strip()
        verify_cmds = [c.strip() for c in verify_override.split(";;") if c.strip()] if verify_override else profile.verify_cmds
        append_log(
            meta.run_id,
            (
                f"[phase4.1] agent.repo_analyst ecosystem={detected_ecosystem} "
                f"root={profile.root_dir} lint='{lint_command}' verify={verify_cmds} test='{test_command}'"
            ),
        )

        # Respect optional env overrides.
        profile = profile.__class__(
            ecosystem=profile.ecosystem,
            root_dir=profile.root_dir,
            docker_image=os.getenv("CI_DOCKER_IMAGE", profile.docker_image).strip() or profile.docker_image,
            lint_cmd=lint_command,
            test_cmd=test_command,
            setup_cmd=profile.setup_cmd,
            runner_label=profile.runner_label,
            verify_cmds=verify_cmds,
        )

        meta.detected_ecosystem = detected_ecosystem
        meta.detected_test_runner = detected_runner
        meta.lint_command = lint_command
        meta.test_command = test_command

        for iteration in range(1, meta.retry_limit + 1):
            meta = update_status(meta, "RUNNING", f"Iteration {iteration}: analyzing...", iteration=iteration)

            # Agent: Test Runner (lint first)
            lint_ok, lint_logs = run_phase("lint", iteration, profile.lint_cmd, profile)
            if not lint_ok:
                logs_ok, logs_reason = _verify_logs_for_fix(lint_logs)
                if not logs_ok:
                    meta = update_status(meta, "FAILED", logs_reason, iteration=iteration)
                    persist("FAILED", iteration)
                    return meta

                issues = failure_parser_agent(lint_logs)
                last_detected = len(issues)
                if not issues:
                    meta = update_status(meta, "FAILED", "Lint failed but parser found no actionable issues.", iteration=iteration)
                    persist("FAILED", iteration)
                    return meta

                fixed_any = try_fix_issues(issues, lint_logs)
                if fixed_any and iteration == meta.retry_limit:
                    return _final_validation_after_last_fix(iteration, profile)
                msg = "Applied lint fix; continuing..." if fixed_any else "No lint issue could be fixed; retrying."
                meta = update_status(meta, "RUNNING", msg, iteration=iteration)
                persist("FAILED", iteration)
                continue

            # Agent: Verifier (tests)
            verify_failed = False
            for verify_cmd in profile.verify_cmds:
                v_ok, v_logs = run_verify_command(iteration, verify_cmd, profile)
                if v_ok:
                    continue
                logs_ok, logs_reason = _verify_logs_for_fix(v_logs)
                if not logs_ok:
                    meta = update_status(meta, "FAILED", logs_reason, iteration=iteration)
                    persist("FAILED", iteration)
                    return meta
                issues = failure_parser_agent(v_logs)
                last_detected = len(issues)
                if not issues:
                    meta = update_status(meta, "FAILED", "Verifier failed but parser found no actionable issues.", iteration=iteration)
                    persist("FAILED", iteration)
                    return meta
                fixed_any = try_fix_issues(issues, v_logs)
                if fixed_any and iteration == meta.retry_limit:
                    return _final_validation_after_last_fix(iteration, profile)
                msg = f"Applied verify fix for '{verify_cmd}'." if fixed_any else f"No verify issue fixed for '{verify_cmd}'."
                meta = update_status(meta, "RUNNING", msg, iteration=iteration)
                persist("FAILED", iteration)
                verify_failed = True
                break
            if verify_failed:
                continue

            # Agent: Verifier (tests)
            tests_ok, test_logs = run_phase("test", iteration, profile.test_cmd, profile)
            if tests_ok:
                last_detected = 0
                meta = update_status(meta, "COMPLETED", "All tests passed.", iteration=iteration)
                persist("PASSED", iteration)
                return meta

            logs_ok, logs_reason = _verify_logs_for_fix(test_logs)
            if not logs_ok:
                meta = update_status(meta, "FAILED", logs_reason, iteration=iteration)
                persist("FAILED", iteration)
                return meta

            issues = failure_parser_agent(test_logs)
            last_detected = len(issues)
            if not issues:
                meta = update_status(meta, "FAILED", "Tests failed but parser found no actionable issues.", iteration=iteration)
                persist("FAILED", iteration)
                return meta

            fixed_any = try_fix_issues(issues, test_logs)
            if fixed_any and iteration == meta.retry_limit:
                return _final_validation_after_last_fix(iteration, profile)
            msg = "Applied test fix; re-testing..." if fixed_any else "No test issue could be fixed; retrying."
            meta = update_status(meta, "RUNNING", msg, iteration=iteration)
            persist("FAILED", iteration)

        meta = update_status(meta, "FAILED", "Retry limit reached; still failing.", iteration=meta.retry_limit)
        persist("FAILED", meta.retry_limit)
        return meta

    except Exception as e:
        append_log(meta.run_id, f"[phase4.1][error] {repr(e)}")
        meta = update_status(meta, "FAILED", f"Pipeline failed: {e}", iteration=meta.current_iteration or 0)
        try:
            persist("FAILED", meta.current_iteration or 0)
        except Exception:
            pass
        return meta
