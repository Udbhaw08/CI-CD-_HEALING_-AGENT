from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
import uuid

from api.schemas import RunStatus, ResultsJson, now_iso
from core.paths import run_dir, results_path, logs_path
from core.results_writer import write_results_json, compute_score

@dataclass
class RunMeta:
    run_id: str
    repo_url: str
    team_name: str
    team_leader: str
    branch_name: str
    retry_limit: int
    status: RunStatus
    started_at: str
    updated_at: str
    current_iteration: int = 0
    message: str = ""
    github_token: str | None = None
    github_login: str = ""
    detected_ecosystem: str = "python"
    detected_test_runner: str = "pytest"
    lint_command: str = ""
    test_command: str = ""

def new_run_id() -> str:
    # stable-ish, unique, readable
    return datetime.now().strftime("%Y%m%d_%H%M%S") + "_" + uuid.uuid4().hex[:8]

def init_run_folder(run_id: str) -> None:
    d = run_dir(run_id)
    d.mkdir(parents=True, exist_ok=True)
    # create empty logs file
    logs_path(run_id).write_text("", encoding="utf-8")

def append_log(run_id: str, text: str) -> None:
    p = logs_path(run_id)
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("a", encoding="utf-8") as f:
        f.write(text)
        if not text.endswith("\n"):
            f.write("\n")

def write_initial_results(meta: RunMeta) -> None:
    # PHASE-1: we write a valid ResultsJson even before agent runs
    start = meta.started_at
    end = meta.updated_at
    duration = 0
    commits_count = 0
    score = compute_score(
        duration_seconds=duration,
        commits_count=commits_count,
        final_status="FAILED",
        unresolved_failures=0,
    )

    payload = ResultsJson(
        run_id=meta.run_id,
        repo_url=str(meta.repo_url),
        team_name=meta.team_name,
        team_leader=meta.team_leader,
        branch_name=meta.branch_name,
        detected_ecosystem=meta.detected_ecosystem,
        detected_test_runner=meta.detected_test_runner,
        lint_command=meta.lint_command,
        test_command=meta.test_command,
        start_time=start,
        end_time=end,
        duration_seconds=duration,
        retry_limit=meta.retry_limit,
        iterations_used=0,
        final_status="FAILED",  # placeholder until agent finishes
        total_failures_detected=0,
        total_fixes_applied=0,
        commits=[],
        fixes=[],
        ci_timeline=[],
        score=score,
    )
    write_results_json(results_path(meta.run_id), payload)

def update_status(meta: RunMeta, status: RunStatus, message: str = "", iteration: int | None = None) -> RunMeta:
    meta.status = status
    meta.message = message
    meta.updated_at = now_iso()
    if iteration is not None:
        meta.current_iteration = iteration
    return meta
