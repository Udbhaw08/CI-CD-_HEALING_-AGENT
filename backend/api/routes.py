from concurrent.futures import ThreadPoolExecutor
from fastapi import APIRouter, HTTPException, Request
import json

from api.schemas import RunStartRequest, RunStartResponse, RunStatusResponse, now_iso
from core.branch import build_branch_name
from core.run_manager import RunMeta, new_run_id, init_run_folder, write_initial_results
from core.paths import logs_path, results_path
from core.auth_store import get_session
from agent.orchestrator import run_phase4_pipeline  # ✅ Phase 4/4.1

router = APIRouter(prefix="/api", tags=["runs"])

# In-memory store for hackathon MVP
RUNS: dict[str, RunMeta] = {}
RUN_EXECUTOR = ThreadPoolExecutor(max_workers=4, thread_name_prefix="run-worker")


def _bg_run(run_id: str) -> None:
    """
    Background job runner.
    Updates RUNS[run_id] when done.
    Ensures failures don't silently crash and leave runs stuck.
    """
    meta = RUNS.get(run_id)
    if not meta:
        return

    try:
        # ✅ Phase-4: full autonomous fix loop
        updated = run_phase4_pipeline(meta)
        RUNS[run_id] = updated
    except Exception as e:
        # ✅ Never let background crashes leave the run stuck
        meta.status = "FAILED"
        meta.message = f"Background task crashed: {e}"
        meta.updated_at = now_iso()
        RUNS[run_id] = meta


@router.post("/runs", response_model=RunStartResponse)
def start_run(req: RunStartRequest, request: Request):
    run_id = new_run_id()
    branch = build_branch_name(req.team_name, req.team_leader)
    session = get_session(request.cookies.get("session_id"))

    effective_token = req.github_token or (session.github_token if session else None)

    meta = RunMeta(
        run_id=run_id,
        repo_url=str(req.repo_url),
        team_name=req.team_name,
        team_leader=req.team_leader,
        branch_name=branch,
        retry_limit=req.retry_limit,
        status="QUEUED",
        started_at=now_iso(),
        updated_at=now_iso(),
        current_iteration=0,
        message="Run queued",
        github_token=effective_token,
        github_login=session.github_login if session else "",
    )

    RUNS[run_id] = meta

    init_run_folder(run_id)
    write_initial_results(meta)

    # ✅ spawn detached worker to avoid request-bound cancellation on shutdown
    RUN_EXECUTOR.submit(_bg_run, run_id)

    return RunStartResponse(run_id=run_id, branch_name=branch, status=meta.status)


@router.get("/runs/{run_id}", response_model=RunStatusResponse)
def get_run_status(run_id: str):
    meta = RUNS.get(run_id)
    if not meta:
        p = results_path(run_id)
        if p.exists():
            try:
                data = json.loads(p.read_text(encoding="utf-8"))
                return RunStatusResponse(
                    run_id=data.get("run_id", run_id),
                    status=data.get("final_status", "FAILED"),
                    message=f"Status: {data.get('final_status', 'FAILED')}",
                    current_iteration=data.get("iterations_used", 0),
                    retry_limit=data.get("retry_limit", 5),
                    started_at=data.get("start_time", now_iso()),
                    updated_at=data.get("end_time", now_iso()),
                )
            except Exception:
                pass
        raise HTTPException(status_code=404, detail="Unknown run_id")

    return RunStatusResponse(
        run_id=meta.run_id,
        status=meta.status,
        message=meta.message,
        current_iteration=meta.current_iteration,
        retry_limit=meta.retry_limit,
        started_at=meta.started_at,
        updated_at=meta.updated_at,
    )


@router.get("/runs/{run_id}/results")
def get_run_results(run_id: str):
    """
    ✅ Return parsed JSON instead of raw string,
    so frontend can use it directly without JSON.parse().
    """
    p = results_path(run_id)
    if not p.exists():
        raise HTTPException(status_code=404, detail="results.json not found")

    return json.loads(p.read_text(encoding="utf-8"))


@router.get("/runs/{run_id}/logs")
def get_run_logs(run_id: str, tail: int = 400):
    """
    Returns recent log lines for live frontend streaming.
    """
    p = logs_path(run_id)
    if not p.exists():
        raise HTTPException(status_code=404, detail="raw_logs.txt not found")

    if tail < 1:
        tail = 1
    if tail > 5000:
        tail = 5000

    lines = p.read_text(encoding="utf-8", errors="ignore").splitlines()
    return {
        "run_id": run_id,
        "tail": tail,
        "total_lines": len(lines),
        "lines": lines[-tail:],
    }
