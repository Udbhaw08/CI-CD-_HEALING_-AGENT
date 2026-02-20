export type RunStatus = "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
export type CiStatus = "PASSED" | "FAILED";
export type BugType = "LINTING" | "SYNTAX" | "LOGIC" | "TYPE_ERROR" | "IMPORT" | "INDENTATION";
export type FixStatus = "FIXED" | "FAILED";

export type RunStartRequest = {
    repo_url: string;
    team_name: string;
    team_leader: string;
    github_token?: string;
    retry_limit?: number;
};

export type RunStartResponse = {
    run_id: string;
    branch_name: string;
    status: RunStatus;
};

export type RunStatusResponse = {
    run_id: string;
    status: RunStatus;
    message: string;
    current_iteration: number;
    retry_limit: number;
    started_at: string;
    updated_at: string;
};

export type CommitInfo = {
    sha: string;
    message: string;
    timestamp: string;
};

export type FixItem = {
    file: string;
    bug_type: BugType;
    line_number: number;
    commit_message: string;
    status: FixStatus;
    details: string;
};

export type TimelineItem = {
    iteration: number;
    status: CiStatus;
    timestamp: string;
    summary: string;
};

export type ScoreBreakdown = {
    base: number;
    speed_bonus: number;
    efficiency_penalty: number;
    final_total: number;
};

export type ResultsJson = {
    run_id: string;
    repo_url: string;
    team_name: string;
    team_leader: string;
    branch_name: string;
    detected_ecosystem?: string;
    detected_test_runner?: string;
    lint_command?: string;
    test_command?: string;

    start_time: string;
    end_time: string;
    duration_seconds: number;

    retry_limit: number;
    iterations_used: number;
    final_status: CiStatus;

    total_failures_detected: number;
    total_fixes_applied: number;

    commits: CommitInfo[];
    fixes: FixItem[];
    ci_timeline: TimelineItem[];
    score: ScoreBreakdown;
};

export type RunLogsResponse = {
    run_id: string;
    tail: number;
    total_lines: number;
    lines: string[];
};
