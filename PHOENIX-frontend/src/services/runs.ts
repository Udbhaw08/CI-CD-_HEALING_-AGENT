import apiClient from './api';
import type { RunStartRequest, RunStartResponse, RunStatusResponse, ResultsJson, RunLogsResponse } from '../api/types';

export const startRun = async (body: RunStartRequest): Promise<RunStartResponse> => {
    const { data } = await apiClient.post<RunStartResponse>('/api/runs', body);
    return data;
};

export const getRunStatus = async (runId: string): Promise<RunStatusResponse> => {
    const { data } = await apiClient.get<RunStatusResponse>(`/api/runs/${runId}`);
    return data;
};

export const getRunResults = async (runId: string): Promise<ResultsJson> => {
    const { data } = await apiClient.get<any>(`/api/runs/${runId}/results`);
    // Handle backend returning text or JSON
    if (typeof data === 'string') {
        return JSON.parse(data) as ResultsJson;
    }
    return data as ResultsJson;
};

export const getRunLogs = async (runId: string, tail = 400): Promise<RunLogsResponse> => {
    const { data } = await apiClient.get<RunLogsResponse>(`/api/runs/${runId}/logs`, { params: { tail } });
    return data;
};
