from pathlib import Path
from .config import settings

def runs_root() -> Path:
    return Path(settings.runs_dir).resolve()

def run_dir(run_id: str) -> Path:
    return runs_root() / run_id

def results_path(run_id: str) -> Path:
    return run_dir(run_id) / "results.json"

def logs_path(run_id: str) -> Path:
    return run_dir(run_id) / "raw_logs.txt"
