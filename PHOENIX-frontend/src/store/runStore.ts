import { create } from 'zustand';
import { startRun, getRunStatus, getRunResults, getRunLogs } from '../services/runs';
import type { ResultsJson, RunLogsResponse, RunStatusResponse } from '../api/types';

interface RunState {
    // Input fields
    repoUrl: string;
    teamName: string;
    leaderName: string;
    githubToken: string;

    // App state
    runId: string | null;
    branchName: string | null;
    status: RunStatusResponse | null;
    results: ResultsJson | null;
    logs: RunLogsResponse | null;
    isPending: boolean;
    error: string | null;
    pollHandle: number | null;

    // Actions
    setRepoUrl: (url: string) => void;
    setTeamName: (name: string) => void;
    setLeaderName: (name: string) => void;
    setGithubToken: (token: string) => void;

    executeRun: () => Promise<void>;
    pollStatus: () => Promise<void>;
    stopPolling: () => void;
    clearRun: () => void;
}

export const useRunStore = create<RunState>((set, get) => ({
    repoUrl: '',
    teamName: '',
    leaderName: '',
    githubToken: '',

    runId: null,
    branchName: null,
    status: null,
    results: null,
    logs: null,
    isPending: false,
    error: null,
    pollHandle: null,

    setRepoUrl: (url) => set({ repoUrl: url }),
    setTeamName: (name) => set({ teamName: name }),
    setLeaderName: (name) => set({ leaderName: name }),
    setGithubToken: (token) => set({ githubToken: token }),

    executeRun: async () => {
        const { repoUrl, teamName, leaderName, githubToken } = get();
        get().stopPolling();
        set({ isPending: true, error: null, results: null, status: null, logs: null });

        try {
            const data = await startRun({
                repo_url: repoUrl,
                team_name: teamName,
                team_leader: leaderName,
                github_token: githubToken || undefined
            });
            set({ runId: data.run_id, branchName: data.branch_name, isPending: false });
            await get().pollStatus();
        } catch (err: any) {
            set({ error: err.message, isPending: false });
        }
    },

    pollStatus: async () => {
        const { runId, pollHandle } = get();
        if (!runId) return;
        if (pollHandle) {
            clearTimeout(pollHandle);
            set({ pollHandle: null });
        }

        try {
            const [statusData, resultsData, logsData] = await Promise.all([
                getRunStatus(runId),
                getRunResults(runId).catch(() => null),
                getRunLogs(runId, 500).catch(() => null),
            ]);
            set({
                status: statusData,
                results: resultsData ?? get().results,
                logs: logsData ?? get().logs,
                isPending: statusData.status === 'QUEUED' || statusData.status === 'RUNNING',
                error: null,
            });

            if (statusData.status === 'COMPLETED' || statusData.status === 'FAILED') {
                set({ pollHandle: null, isPending: false });
                return;
            }

            const handle = window.setTimeout(() => {
                void get().pollStatus();
            }, 2000);
            set({ pollHandle: handle });
        } catch (err: any) {
            const handle = window.setTimeout(() => {
                void get().pollStatus();
            }, 4000);
            set({
                pollHandle: handle,
                error: err?.message || 'Polling failed',
            });
        }
    },

    stopPolling: () => {
        const h = get().pollHandle;
        if (h) {
            clearTimeout(h);
        }
        set({ pollHandle: null });
    },

    clearRun: () => {
        get().stopPolling();
        set({
            repoUrl: '',
            teamName: '',
            leaderName: '',
            githubToken: '',
            runId: null,
            branchName: null,
            status: null,
            results: null,
            logs: null,
            error: null,
            isPending: false,
        });
    }
}));
