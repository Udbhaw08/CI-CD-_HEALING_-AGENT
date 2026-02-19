from pydantic import BaseModel, Field, HttpUrl, field_validator
from typing import Literal, List
import re
from datetime import datetime

BugType = Literal["LINTING", "SYNTAX", "LOGIC", "TYPE_ERROR", "IMPORT", "INDENTATION"]
FixStatus = Literal["FIXED", "FAILED"]
RunStatus = Literal["QUEUED", "RUNNING", "COMPLETED", "FAILED"]
CiStatus = Literal["PASSED", "FAILED"]

def sanitize_upper_underscores(s: str) -> str:
    s = s.strip()
    # keep alnum and spaces only; convert everything else to space
    s = re.sub(r"[^A-Za-z0-9 ]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s.replace(" ", "_").upper()

class RunStartRequest(BaseModel):
    repo_url: HttpUrl
    team_name: str = Field(min_length=2, max_length=60)
    team_leader: str = Field(min_length=2, max_length=60)
    retry_limit: int = Field(default=5, ge=1, le=10)
    github_token: str | None = Field(default=None, min_length=20, max_length=300)

    @field_validator("team_name", "team_leader")
    @classmethod
    def non_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Must not be empty")
        return v

    @field_validator("github_token")
    @classmethod
    def normalize_token(cls, v: str | None) -> str | None:
        if v is None:
            return None
        val = v.strip()
        return val or None

class RunStartResponse(BaseModel):
    run_id: str
    branch_name: str
    status: RunStatus

class RunStatusResponse(BaseModel):
    run_id: str
    status: RunStatus
    message: str = ""
    current_iteration: int = 0
    retry_limit: int = 5
    started_at: str
    updated_at: str

class CommitInfo(BaseModel):
    sha: str
    message: str
    timestamp: str

class FixItem(BaseModel):
    file: str
    bug_type: BugType
    line_number: int = Field(ge=1)
    commit_message: str
    status: FixStatus
    details: str  # must be deterministic template, not LLM freestyle

class TimelineItem(BaseModel):
    iteration: int = Field(ge=1)
    status: CiStatus
    timestamp: str
    summary: str

class ScoreBreakdown(BaseModel):
    base: int = 100
    speed_bonus: int = 0
    efficiency_penalty: int = 0
    final_total: int

class ResultsJson(BaseModel):
    run_id: str
    repo_url: str
    team_name: str
    team_leader: str
    branch_name: str
    detected_ecosystem: str = "python"
    detected_test_runner: str = "pytest"
    lint_command: str = ""
    test_command: str = ""

    start_time: str
    end_time: str
    duration_seconds: int

    retry_limit: int
    iterations_used: int
    final_status: CiStatus

    total_failures_detected: int
    total_fixes_applied: int

    commits: List[CommitInfo]
    fixes: List[FixItem]
    ci_timeline: List[TimelineItem]
    score: ScoreBreakdown


class AuthMeResponse(BaseModel):
    authenticated: bool
    github_login: str = ""

def now_iso() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")
