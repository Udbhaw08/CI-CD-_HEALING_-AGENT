import json
from datetime import datetime
from api.schemas import ResultsJson, ScoreBreakdown

def compute_score(
    duration_seconds: int,
    commits_count: int,
    final_status: str = "FAILED",
    unresolved_failures: int = 0,
) -> ScoreBreakdown:
    base = 100
    speed_bonus = 10 if duration_seconds < 300 else 0
    efficiency_penalty = max(0, commits_count - 20) * 2
    if str(final_status).upper() != "PASSED":
        efficiency_penalty += 35
    efficiency_penalty += max(0, int(unresolved_failures)) * 5
    final_total = base + speed_bonus - efficiency_penalty
    final_total = max(0, final_total)
    return ScoreBreakdown(
        base=base,
        speed_bonus=speed_bonus,
        efficiency_penalty=efficiency_penalty,
        final_total=final_total,
    )

def write_results_json(path, payload: ResultsJson) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(payload.model_dump(), f, indent=2, ensure_ascii=False)
        f.write("\n")
