export type RunStatus = "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
export type CiStatus = "PASSED" | "FAILED";
export type BugType = "LINTING" | "SYNTAX" | "LOGIC" | "TYPE_ERROR" | "IMPORT" | "INDENTATION";
export type FixStatus = "FIXED" | "FAILED";

export type RunStartRequest = {
    repo_url: string;
    team_name: string;
    team_leader: string;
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

export type ScoreBreakdownData = {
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
    score: ScoreBreakdownData;
};

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            ...(init?.headers ?? {})
        }
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`API ${res.status}: ${text || res.statusText}`);
    }

    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
        return (await res.json()) as T;
    }
    const text = await res.text();
    try {
        return JSON.parse(text) as T;
    } catch {
        return text as unknown as T;
    }
}

export function startRun(body: RunStartRequest) {
    return apiFetch<RunStartResponse>("/api/runs", {
        method: "POST",
        body: JSON.stringify(body)
    });
}

export function getRunStatus(runId: string) {
    return apiFetch<RunStatusResponse>(`/api/runs/${runId}`);
}

export function getRunResults(runId: string) {
    return apiFetch<ResultsJson>(`/api/runs/${runId}/results`);
}
