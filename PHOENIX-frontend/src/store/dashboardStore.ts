import { create } from "zustand";

type State = {
    repoUrl: string;
    teamName: string;
    leaderName: string;

    runId: string | null;
    branchName: string | null;

    setRepoUrl: (v: string) => void;
    setTeamName: (v: string) => void;
    setLeaderName: (v: string) => void;

    setRun: (runId: string, branchName: string) => void;
    clearRun: () => void;
};

export const useRunStore = create<State>((set) => ({
    repoUrl: "",
    teamName: "",
    leaderName: "",

    runId: null,
    branchName: null,

    setRepoUrl: (repoUrl) => set({ repoUrl }),
    setTeamName: (teamName) => set({ teamName }),
    setLeaderName: (leaderName) => set({ leaderName }),

    setRun: (runId, branchName) => set({ runId, branchName }),
    clearRun: () => set({ runId: null, branchName: null })
}));
