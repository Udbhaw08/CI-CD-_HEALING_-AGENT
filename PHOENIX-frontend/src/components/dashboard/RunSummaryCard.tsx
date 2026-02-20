import React from 'react';
import { motion } from 'framer-motion';
import { Download, Info, GitBranch, ShieldAlert, Cpu, Timer, Users } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useRunStore } from '../../store/runStore';

const Field = ({ label, value, icon: Icon, color = "text-gray-400" }: { label: string, value: string | number, icon: any, color?: string }) => (
    <div className="flex items-center justify-between py-5 border-b border-gray-100 last:border-0 group/field">
        <div className="flex items-center gap-4">
            <div className={`p-2.5 rounded-xl bg-gray-50 ${color} group-hover/field:bg-white group-hover/field:shadow-sm transition-all duration-300`}>
                <Icon className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">{label}</span>
        </div>
        <span className="text-sm font-bold text-black truncate max-w-[200px]">{value || '—'}</span>
    </div>
);

export const RunSummaryCard: React.FC = () => {
    const { results, status, runId, branchName, teamName, leaderName, repoUrl } = useRunStore();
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
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-white/20"
        >
            <div className="flex items-center justify-between mb-10">
                <div>
                    <h3 className="text-2xl font-black tracking-tight text-black mb-1 italic uppercase">Live Metadata</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Active session statistics</p>
                </div>
                <StatusBadge status={displayStatus || 'IDLE'} />
            </div>

            <div className="space-y-1">
                <Field label="Repository" value={results?.repo_url || repoUrl || 'N/A'} icon={Info} />
                <Field label="Identity" value={results ? `${results.team_name} — ${results.team_leader}` : teamName ? `${teamName} — ${leaderName}` : '—'} icon={Users} color="text-purple-500" />
                <Field label="Source Branch" value={branchName || results?.branch_name || '—'} icon={GitBranch} color="text-blue-500" />
                <Field label="Issue Delta" value={results ? `${results.total_failures_detected} / ${results.total_fixes_applied}` : '—'} icon={ShieldAlert} color="text-red-500" />
                <Field label="Lifecycle" value={`${iterationsUsed} / ${retryLimit}`} icon={Cpu} color="text-green-500" />
                <Field label="Execution" value={results ? `${results.duration_seconds}s` : (status ? 'running' : '—')} icon={Timer} color="text-[#e8602c]" />
            </div>

            <div className="mt-10 pt-10 border-t border-gray-100">
                <div className="flex items-center justify-between bg-gray-50 p-6 rounded-2xl border border-gray-100">
                    <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-1">Session ID Hash</span>
                        <span className="text-xs font-mono font-bold text-black/60">{runId || 'Await Input'}</span>
                    </div>
                    <div className="flex -space-x-3">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="w-8 h-8 rounded-full bg-white border-2 border-gray-50 flex items-center justify-center overflow-hidden shadow-sm">
                                <img src={`https://picsum.photos/60/60?random=${i + 15}`} alt="avatar" className="w-full h-full object-cover" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-8 pt-8 border-t border-gray-100">
                <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Result Snapshot</span>
                    <button
                        onClick={downloadResultsJson}
                        disabled={!results}
                        className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-lg border border-gray-200 text-gray-500 hover:text-black hover:border-black disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Download JSON
                    </button>
                </div>
                <div className="bg-black text-white rounded-2xl p-4 font-mono text-xs leading-6 overflow-auto">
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
                </div>
            </div>
        </motion.div>
    );
};
