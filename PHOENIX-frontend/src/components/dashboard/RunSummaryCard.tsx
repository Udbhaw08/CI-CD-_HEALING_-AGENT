import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Info, GitBranch, ShieldAlert, Cpu, Timer, Users, Copy, Check, SlidersHorizontal } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useRunStore } from '../../store/runStore';

interface FieldProps {
    label: string;
    value: string | number;
    icon: any;
    chipBg: string;
    chipColor: string;
}

const Field: React.FC<FieldProps> = ({ label, value, icon: Icon, chipBg, chipColor }) => (
    <div className="flex items-center justify-between py-3.5 border-b border-black/[0.05] last:border-0 group">
        <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl ${chipBg} ${chipColor} flex items-center justify-center transition-transform group-hover:scale-105`}>
                <Icon className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{label}</span>
        </div>
        <span className="text-xs font-semibold text-neutral-900 truncate max-w-[200px] sf-mono">
            {value || '—'}
        </span>
    </div>
);

export const RunSummaryCard: React.FC = () => {
    const { results, status, runId, branchName, teamName, leaderName, repoUrl } = useRunStore();
    const [copiedSession, setCopiedSession] = useState(false);
    const [copiedJson, setCopiedJson] = useState(false);
    const [showJson, setShowJson] = useState(false);

    const liveStatus = status?.status ?? 'QUEUED';
    const displayStatus =
        liveStatus === 'RUNNING' || liveStatus === 'QUEUED'
            ? liveStatus
            : (results?.final_status || liveStatus);

    const iterationsUsed = results?.iterations_used ?? status?.current_iteration ?? 0;
    const retryLimit = results?.retry_limit ?? status?.retry_limit ?? 5;
    const timeTaken = results
        ? `${Math.floor(results.duration_seconds / 60)}m ${results.duration_seconds % 60}s`
        : '—';
    const scoreFinal = results?.score?.final_total ?? 0;

    const copySessionId = () => {
        if (!runId) return;
        navigator.clipboard.writeText(runId);
        setCopiedSession(true);
        setTimeout(() => setCopiedSession(false), 1800);
    };

    const copyJsonPayload = () => {
        const payload = JSON.stringify(
            results ?? {
                repo_url: repoUrl,
                team_name: teamName,
                leader_name: leaderName,
                branch_name: branchName,
                final_status: displayStatus,
            },
            null,
            2
        );
        navigator.clipboard.writeText(payload);
        setCopiedJson(true);
        setTimeout(() => setCopiedJson(false), 1800);
    };

    const downloadResultsJson = React.useCallback(() => {
        if (!results) return;
        const payload = JSON.stringify(results, null, 2);
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${results.run_id}_results.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }, [results]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="apple-glass rounded-[2rem] p-8 shadow-xl"
        >
            {/* Inspector Header */}
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-black/[0.06]">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-black/[0.04] flex items-center justify-center text-neutral-700">
                        <SlidersHorizontal className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-neutral-900 tracking-tight sf-display">
                            Inspector & Session
                        </h3>
                        <p className="text-[11px] text-neutral-500 font-medium">Telemetry & diagnostic parameters</p>
                    </div>
                </div>
                <StatusBadge status={displayStatus || 'IDLE'} />
            </div>

            {/* Structured Metadata Rows */}
            <div className="space-y-0.5">
                <Field
                    label="Repository"
                    value={results?.repo_url || repoUrl || 'Not configured'}
                    icon={Info}
                    chipBg="bg-blue-500/10"
                    chipColor="text-blue-600"
                />
                <Field
                    label="Identity"
                    value={results ? `${results.team_name} • ${results.team_leader}` : teamName ? `${teamName} • ${leaderName}` : '—'}
                    icon={Users}
                    chipBg="bg-purple-500/10"
                    chipColor="text-purple-600"
                />
                <Field
                    label="Source Branch"
                    value={branchName || results?.branch_name || 'main'}
                    icon={GitBranch}
                    chipBg="bg-emerald-500/10"
                    chipColor="text-emerald-600"
                />
                <Field
                    label="Issue Delta"
                    value={results ? `${results.total_failures_detected} detected / ${results.total_fixes_applied} fixed` : '—'}
                    icon={ShieldAlert}
                    chipBg="bg-rose-500/10"
                    chipColor="text-rose-600"
                />
                <Field
                    label="Lifecycle"
                    value={`${iterationsUsed} / ${retryLimit} cycles`}
                    icon={Cpu}
                    chipBg="bg-amber-500/10"
                    chipColor="text-amber-600"
                />
                <Field
                    label="Execution"
                    value={results ? `${results.duration_seconds}s total` : (status ? 'In progress...' : '—')}
                    icon={Timer}
                    chipBg="bg-[#e8602c]/10"
                    chipColor="text-[#e8602c]"
                />
            </div>

            {/* Session ID Pill with Quick Copy */}
            <div className="mt-6 pt-6 border-t border-black/[0.06]">
                <div className="flex items-center justify-between bg-black/[0.03] hover:bg-black/[0.05] p-3.5 rounded-2xl border border-black/[0.06] transition-colors">
                    <div className="flex flex-col min-w-0 pr-3">
                        <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Session Identifier</span>
                        <span className="text-xs font-mono font-medium text-neutral-800 truncate">
                            {runId || 'Await Run Dispatch'}
                        </span>
                    </div>
                    {runId && (
                        <motion.button
                            whileTap={{ scale: 0.92 }}
                            onClick={copySessionId}
                            className="shrink-0 p-2 rounded-xl bg-white text-neutral-700 shadow-sm border border-black/[0.06] hover:bg-neutral-50 transition-colors"
                            title="Copy Session ID"
                        >
                            {copiedSession ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </motion.button>
                    )}
                </div>
            </div>

            {/* Telemetry Snapshot Action Bar */}
            <div className="mt-5 pt-5 border-t border-black/[0.06]">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block">Telemetry Payload</span>
                        <span className="text-xs font-semibold text-neutral-700">JSON Diagnostics</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setShowJson(!showJson)}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 hover:text-neutral-900 px-2.5 py-1.5 rounded-lg bg-black/[0.04] hover:bg-black/[0.08] transition-colors"
                        >
                            <span>{showJson ? 'Hide' : 'Inspect'}</span>
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={copyJsonPayload}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-600 hover:text-neutral-900 px-2.5 py-1.5 rounded-lg bg-black/[0.04] hover:bg-black/[0.08] transition-colors"
                        >
                            {copiedJson ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedJson ? 'Copied' : 'Copy'}</span>
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={downloadResultsJson}
                            disabled={!results}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-600 hover:text-neutral-900 px-2.5 py-1.5 rounded-lg bg-black/[0.04] hover:bg-black/[0.08] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <Download className="w-3 h-3" />
                            <span>Export</span>
                        </motion.button>
                    </div>
                </div>

                {showJson && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="mt-3 apple-glass-dark rounded-xl p-3 font-mono text-[10px] leading-relaxed text-neutral-300 overflow-x-auto max-h-40 border border-white/10"
                    >
                        <pre className="text-neutral-300">
{`{
  "repo_url": "${results?.repo_url ?? repoUrl ?? ''}",
  "team_name": "${results?.team_name ?? teamName ?? ''}",
  "leader_name": "${results?.team_leader ?? leaderName ?? ''}",
  "branch_name": "${results?.branch_name ?? branchName ?? ''}",
  "total_failures": ${results?.total_failures_detected ?? 0},
  "total_fixes": ${results?.total_fixes_applied ?? 0},
  "final_status": "${results?.final_status ?? displayStatus}",
  "time_taken": "${timeTaken}",
  "score": ${scoreFinal}
}`}
                        </pre>
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
};

