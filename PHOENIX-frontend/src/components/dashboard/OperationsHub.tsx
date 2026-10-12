import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Terminal,
    Bug,
    History,
    Columns2,
    FileCode,
    Copy,
    Download,
    Check,
    ArrowDownToLine,
    ShieldCheck,
    Calendar,
    Activity,
    SlidersHorizontal,
    Search
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useRunStore } from '../../store/runStore';

type TabType = 'console' | 'fixes' | 'timeline' | 'split' | 'json';

export const OperationsHub: React.FC = () => {
    const { results, status, logs, isPending, repoUrl, teamName, leaderName, branchName } = useRunStore();
    const [activeTab, setActiveTab] = useState<TabType>('console');
    const [copiedLogs, setCopiedLogs] = useState(false);
    const [copiedJson, setCopiedJson] = useState(false);
    const [autoScroll, setAutoScroll] = useState(true);
    const [logSearch, setLogSearch] = useState('');
    const consoleScrollRef = useRef<HTMLDivElement>(null);

    const fixes = results?.fixes || [];
    const timeline = results?.ci_timeline || [];
    const lines = logs?.lines || [];
    const liveStatus = status?.status ?? 'IDLE';

    // Auto-focus Console when run begins
    useEffect(() => {
        if (isPending) {
            setActiveTab('console');
        }
    }, [isPending]);

    // Console auto-scroll
    useEffect(() => {
        if (autoScroll && consoleScrollRef.current && activeTab === 'console') {
            consoleScrollRef.current.scrollTop = consoleScrollRef.current.scrollHeight;
        }
    }, [lines, autoScroll, activeTab]);

    const copyLogs = () => {
        if (!lines.length) return;
        navigator.clipboard.writeText(lines.join('\n'));
        setCopiedLogs(true);
        setTimeout(() => setCopiedLogs(false), 1800);
    };

    const copyJsonPayload = () => {
        const payload = JSON.stringify(
            results ?? {
                repo_url: repoUrl,
                team_name: teamName,
                leader_name: leaderName,
                branch_name: branchName,
                final_status: liveStatus,
            },
            null,
            2
        );
        navigator.clipboard.writeText(payload);
        setCopiedJson(true);
        setTimeout(() => setCopiedJson(false), 1800);
    };

    const downloadResultsJson = () => {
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
    };

    const getLineStyle = (line: string) => {
        const upper = line.toUpperCase();
        if (upper.includes('ERROR') || upper.includes('FAIL') || upper.includes('EXCEPTION')) {
            return 'text-rose-400 font-medium';
        }
        if (upper.includes('SUCCESS') || upper.includes('PASS') || upper.includes('FIXED')) {
            return 'text-emerald-400 font-medium';
        }
        if (upper.includes('WARN')) {
            return 'text-amber-400 font-medium';
        }
        if (upper.includes('INFO') || upper.includes('START') || upper.includes('RUNNING')) {
            return 'text-sky-300';
        }
        return 'text-neutral-300';
    };

    const filteredLines = logSearch
        ? lines.filter(l => l.toLowerCase().includes(logSearch.toLowerCase()))
        : lines;

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="apple-glass rounded-[2rem] p-6 md:p-8 shadow-xl flex flex-col"
        >
            {/* Apple Segmented Control Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-black/[0.06]">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 sf-display">
                        Operations Canvas
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-neutral-300" />
                    <span className="text-[11px] font-semibold text-neutral-400">
                        Unified Diagnostics
                    </span>
                </div>

                {/* Segmented Tab Switcher */}
                <div className="flex items-center bg-black/[0.05] p-1 rounded-2xl border border-black/[0.05] overflow-x-auto">
                    {/* Console Tab */}
                    <button
                        onClick={() => setActiveTab('console')}
                        className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors select-none ${
                            activeTab === 'console' ? 'text-neutral-900 font-bold' : 'text-neutral-500 hover:text-neutral-800'
                        }`}
                    >
                        {activeTab === 'console' && (
                            <motion.div
                                layoutId="active-tab-indicator"
                                className="absolute inset-0 bg-white rounded-xl shadow-sm border border-black/[0.04]"
                                transition={{ type: 'spring', damping: 28, stiffness: 350 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5">
                            <Terminal className="w-3.5 h-3.5" />
                            <span>Console</span>
                            {isPending && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />}
                        </span>
                    </button>

                    {/* Patches Tab */}
                    <button
                        onClick={() => setActiveTab('fixes')}
                        className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors select-none ${
                            activeTab === 'fixes' ? 'text-neutral-900 font-bold' : 'text-neutral-500 hover:text-neutral-800'
                        }`}
                    >
                        {activeTab === 'fixes' && (
                            <motion.div
                                layoutId="active-tab-indicator"
                                className="absolute inset-0 bg-white rounded-xl shadow-sm border border-black/[0.04]"
                                transition={{ type: 'spring', damping: 28, stiffness: 350 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5">
                            <Bug className="w-3.5 h-3.5" />
                            <span>Patches</span>
                            {fixes.length > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-500/10 text-purple-700 font-bold">
                                    {fixes.length}
                                </span>
                            )}
                        </span>
                    </button>

                    {/* Lifecycle Tab */}
                    <button
                        onClick={() => setActiveTab('timeline')}
                        className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors select-none ${
                            activeTab === 'timeline' ? 'text-neutral-900 font-bold' : 'text-neutral-500 hover:text-neutral-800'
                        }`}
                    >
                        {activeTab === 'timeline' && (
                            <motion.div
                                layoutId="active-tab-indicator"
                                className="absolute inset-0 bg-white rounded-xl shadow-sm border border-black/[0.04]"
                                transition={{ type: 'spring', damping: 28, stiffness: 350 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5">
                            <History className="w-3.5 h-3.5" />
                            <span>Lifecycle</span>
                            {timeline.length > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-500/10 text-blue-700 font-bold">
                                    {timeline.length}
                                </span>
                            )}
                        </span>
                    </button>

                    {/* Split View Tab */}
                    <button
                        onClick={() => setActiveTab('split')}
                        className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors select-none ${
                            activeTab === 'split' ? 'text-neutral-900 font-bold' : 'text-neutral-500 hover:text-neutral-800'
                        }`}
                    >
                        {activeTab === 'split' && (
                            <motion.div
                                layoutId="active-tab-indicator"
                                className="absolute inset-0 bg-white rounded-xl shadow-sm border border-black/[0.04]"
                                transition={{ type: 'spring', damping: 28, stiffness: 350 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5">
                            <Columns2 className="w-3.5 h-3.5" />
                            <span>Split</span>
                        </span>
                    </button>

                    {/* JSON Tab */}
                    <button
                        onClick={() => setActiveTab('json')}
                        className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors select-none ${
                            activeTab === 'json' ? 'text-neutral-900 font-bold' : 'text-neutral-500 hover:text-neutral-800'
                        }`}
                    >
                        {activeTab === 'json' && (
                            <motion.div
                                layoutId="active-tab-indicator"
                                className="absolute inset-0 bg-white rounded-xl shadow-sm border border-black/[0.04]"
                                transition={{ type: 'spring', damping: 28, stiffness: 350 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5">
                            <FileCode className="w-3.5 h-3.5" />
                            <span>JSON</span>
                        </span>
                    </button>
                </div>
            </div>

            {/* Content Display Panels (Standardized Height, Internal Scrolling) */}
            <div className="relative min-h-[500px] flex-1">
                <AnimatePresence mode="wait">
                    {/* 1. LIVE CONSOLE TAB */}
                    {activeTab === 'console' && (
                        <motion.div
                            key="console"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="flex flex-col h-[500px]"
                        >
                            {/* macOS Terminal Window Frame */}
                            <div className="rounded-2xl overflow-hidden border border-white/10 shadow-xl flex-1 flex flex-col bg-[#1c1c1f]">
                                {/* macOS Title Bar */}
                                <div className="bg-[#242428] px-4 py-2.5 flex items-center justify-between border-b border-white/[0.08] select-none shrink-0">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]" />
                                        <div className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]" />
                                        <div className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]" />
                                        <span className="ml-2 text-[11px] font-semibold text-neutral-400 sf-mono">
                                            phoenix-agent@sandbox — zsh — {lines.length} lines
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {/* Filter input */}
                                        <div className="relative hidden sm:block">
                                            <input
                                                type="text"
                                                value={logSearch}
                                                onChange={(e) => setLogSearch(e.target.value)}
                                                placeholder="Filter logs..."
                                                className="bg-black/30 border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/30 sf-mono w-28 focus:w-44 transition-all"
                                            />
                                        </div>

                                        <button
                                            onClick={() => setAutoScroll(!autoScroll)}
                                            title={autoScroll ? 'Auto-scroll: ON' : 'Auto-scroll: OFF'}
                                            className={`p-1.5 rounded-lg text-xs transition-colors ${
                                                autoScroll ? 'text-emerald-400 bg-white/10' : 'text-neutral-500 hover:text-neutral-300'
                                            }`}
                                        >
                                            <ArrowDownToLine className="w-3.5 h-3.5" />
                                        </button>

                                        <button
                                            onClick={copyLogs}
                                            title="Copy Output"
                                            className="p-1.5 rounded-lg text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
                                        >
                                            {copiedLogs ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                        </button>
                                    </div>
                                </div>

                                {/* Terminal Body */}
                                <div
                                    ref={consoleScrollRef}
                                    className="p-4 overflow-y-auto flex-1 sf-mono text-xs leading-relaxed"
                                >
                                    {filteredLines.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-neutral-500 gap-2">
                                            <span className="text-xs">
                                                {lines.length === 0 ? 'Awaiting log stream from runner...' : 'No matching log entries'}
                                            </span>
                                            <span className="text-[10px] text-neutral-600">Events will stream here in real time</span>
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            {filteredLines.map((line, idx) => (
                                                <div key={idx} className={`whitespace-pre-wrap break-all ${getLineStyle(line)}`}>
                                                    <span className="text-neutral-600 select-none mr-3 text-[10px]">
                                                        {String(idx + 1).padStart(3, '0')}
                                                    </span>
                                                    {line}
                                                </div>
                                            ))}
                                            {isPending && (
                                                <div className="flex items-center gap-2 text-emerald-400 pt-1">
                                                    <span className="w-2 h-4 bg-emerald-400 inline-block animate-pulse" />
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* 2. PATCH LEDGER TAB */}
                    {activeTab === 'fixes' && (
                        <motion.div
                            key="fixes"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="h-[500px] flex flex-col"
                        >
                            <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/[0.05]">
                                <div>
                                    <h4 className="text-sm font-bold text-neutral-900 sf-display">
                                        Synthesized Patches & Bug Fixes
                                    </h4>
                                    <p className="text-[11px] text-neutral-500">
                                        Automatic code mutations applied to repository AST
                                    </p>
                                </div>
                                <span className="text-xs font-semibold text-neutral-600 bg-black/[0.04] px-2.5 py-1 rounded-full">
                                    {fixes.length} {fixes.length === 1 ? 'fix' : 'fixes'}
                                </span>
                            </div>

                            <div className="overflow-y-auto flex-1 pr-1">
                                <table className="w-full text-left min-w-[600px]">
                                    <thead className="sticky top-0 bg-white/95 backdrop-blur-md z-10">
                                        <tr className="border-b border-black/[0.06]">
                                            <th className="pb-2.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider pl-2">File</th>
                                            <th className="pb-2.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Classification</th>
                                            <th className="pb-2.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Location</th>
                                            <th className="pb-2.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Commit Detail</th>
                                            <th className="pb-2.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider text-right pr-2">State</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-black/[0.04]">
                                        {fixes.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="py-24 text-center">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <div className="w-12 h-12 rounded-2xl bg-black/[0.03] border border-black/[0.05] flex items-center justify-center text-neutral-400">
                                                            <Bug className="w-6 h-6" />
                                                        </div>
                                                        <p className="text-sm font-semibold text-neutral-700">No Patches Recorded</p>
                                                        <span className="text-xs text-neutral-400 max-w-sm">
                                                            Once the agent detects syntax or test failures, synthesized fixes will appear here.
                                                        </span>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            fixes.map((fix, i) => (
                                                <tr key={i} className="group hover:bg-black/[0.02] transition-colors">
                                                    <td className="py-3.5 pl-2">
                                                        <span className="text-xs font-semibold text-neutral-900 group-hover:text-[#e8602c] transition-colors sf-mono">
                                                            {fix.file}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5">
                                                        <span className="px-2.5 py-0.5 bg-black/[0.04] text-neutral-700 rounded-lg text-[10px] font-semibold uppercase tracking-wider border border-black/[0.06]">
                                                            {fix.bug_type}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5">
                                                        <span className="text-xs font-mono font-medium text-neutral-500 bg-black/[0.03] px-2 py-0.5 rounded">
                                                            L:{fix.line_number}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 max-w-[220px]">
                                                        <p className="text-xs text-neutral-600 truncate" title={fix.commit_message}>
                                                            {fix.commit_message || 'Auto-generated patch'}
                                                        </p>
                                                    </td>
                                                    <td className="py-3.5 text-right pr-2">
                                                        <StatusBadge status={fix.status} className="scale-90 origin-right" />
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </motion.div>
                    )}

                    {/* 3. VERIFICATION LIFECYCLE TAB */}
                    {activeTab === 'timeline' && (
                        <motion.div
                            key="timeline"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="h-[500px] flex flex-col"
                        >
                            <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/[0.05]">
                                <div>
                                    <h4 className="text-sm font-bold text-neutral-900 sf-display">
                                        Sequential Validation Progression
                                    </h4>
                                    <p className="text-[11px] text-neutral-500">
                                        Compiler cycles & verification checkpoints
                                    </p>
                                </div>
                                <span className="text-xs font-semibold text-neutral-600 bg-black/[0.04] px-2.5 py-1 rounded-full">
                                    {results?.iterations_used || 0} / {results?.retry_limit || 5} Cycles
                                </span>
                            </div>

                            {/* Scrollable Timeline */}
                            <div className="overflow-y-auto flex-1 pr-3">
                                <div className="relative space-y-4 before:absolute before:inset-0 before:left-4 before:h-full before:w-[2px] before:bg-gradient-to-b before:from-black/[0.08] before:via-black/[0.04] before:to-transparent">
                                    {timeline.length === 0 ? (
                                        <div className="py-24 text-center w-full bg-black/[0.02] rounded-2xl border border-dashed border-black/[0.08]">
                                            <span className="text-xs font-medium text-neutral-400">
                                                Awaiting lifecycle execution...
                                            </span>
                                        </div>
                                    ) : (
                                        timeline.map((item, i) => (
                                            <div key={i} className="relative flex items-start gap-4 pl-1">
                                                <div className="relative z-10 flex items-center justify-center w-7 h-7 rounded-full border border-black/[0.08] bg-white text-neutral-800 shadow-sm shrink-0 mt-0.5">
                                                    <span className="text-[10px] font-bold sf-mono">0{item.iteration}</span>
                                                </div>
                                                <div className="flex-1 p-4 rounded-xl bg-black/[0.025] hover:bg-black/[0.04] border border-black/[0.05] transition-all">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                                        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                                                            <Calendar className="w-3 h-3 text-[#e8602c]" />
                                                            <span>Iter {item.iteration} • {item.timestamp}</span>
                                                        </div>
                                                        <StatusBadge status={item.status} className="scale-75 origin-right" />
                                                    </div>
                                                    <p className="text-xs font-medium text-neutral-800 leading-relaxed">
                                                        {item.summary}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {results?.final_status === 'PASSED' && (
                                    <div className="mt-6 p-5 rounded-2xl apple-glass-dark text-white flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                                                <ShieldCheck className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h5 className="text-sm font-bold text-white sf-display">
                                                    Pipeline Deflected & Stabilized
                                                </h5>
                                                <p className="text-[11px] text-neutral-400">
                                                    Autonomous agent passed all deterministic gates
                                                </p>
                                            </div>
                                        </div>
                                        <Check className="w-5 h-5 text-emerald-400" />
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* 4. SPLIT VIEW TAB */}
                    {activeTab === 'split' && (
                        <motion.div
                            key="split"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="h-[500px] flex flex-col gap-4 overflow-y-auto pr-1"
                        >
                            {/* Split Pane 1: Mini Console */}
                            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#1c1c1f]">
                                <div className="bg-[#242428] px-3 py-1.5 flex items-center justify-between border-b border-white/[0.08]">
                                    <span className="text-[10px] font-semibold text-neutral-400 sf-mono">Live Console Stream</span>
                                    <span className="text-[9px] text-neutral-500 font-mono">{lines.length} lines</span>
                                </div>
                                <div className="p-3 h-40 overflow-y-auto sf-mono text-[11px] leading-relaxed">
                                    {lines.slice(-30).map((l, i) => (
                                        <div key={i} className={`whitespace-pre-wrap break-all ${getLineStyle(l)}`}>
                                            {l}
                                        </div>
                                    ))}
                                    {lines.length === 0 && <span className="text-neutral-500 text-xs">Awaiting logs...</span>}
                                </div>
                            </div>

                            {/* Split Pane 2: Mini Patches & Timeline Side-by-Side */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Mini Patches */}
                                <div className="p-4 rounded-xl bg-black/[0.025] border border-black/[0.05] h-52 overflow-y-auto">
                                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/[0.05]">
                                        <span className="text-xs font-bold text-neutral-800">Patches</span>
                                        <span className="text-[10px] font-bold text-neutral-500">{fixes.length}</span>
                                    </div>
                                    {fixes.length === 0 ? (
                                        <div className="text-xs text-neutral-400 py-8 text-center">No patches applied</div>
                                    ) : (
                                        <div className="space-y-2">
                                            {fixes.map((f, i) => (
                                                <div key={i} className="text-xs bg-white p-2 rounded-lg border border-black/[0.04]">
                                                    <div className="font-semibold text-neutral-900 sf-mono truncate">{f.file}</div>
                                                    <div className="text-[10px] text-neutral-500 mt-0.5">{f.bug_type} • L:{f.line_number}</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Mini Timeline */}
                                <div className="p-4 rounded-xl bg-black/[0.025] border border-black/[0.05] h-52 overflow-y-auto">
                                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/[0.05]">
                                        <span className="text-xs font-bold text-neutral-800">Lifecycle</span>
                                        <span className="text-[10px] font-bold text-neutral-500">{timeline.length} cycles</span>
                                    </div>
                                    {timeline.length === 0 ? (
                                        <div className="text-xs text-neutral-400 py-8 text-center">No iterations yet</div>
                                    ) : (
                                        <div className="space-y-2">
                                            {timeline.map((t, i) => (
                                                <div key={i} className="text-xs bg-white p-2 rounded-lg border border-black/[0.04]">
                                                    <div className="flex justify-between items-center text-[10px] text-neutral-500">
                                                        <span>Cycle 0{t.iteration}</span>
                                                        <StatusBadge status={t.status} className="scale-75 origin-right" />
                                                    </div>
                                                    <p className="text-[11px] text-neutral-800 font-medium truncate mt-1">{t.summary}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* 5. JSON PAYLOAD TAB */}
                    {activeTab === 'json' && (
                        <motion.div
                            key="json"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="h-[500px] flex flex-col"
                        >
                            <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/[0.05]">
                                <div>
                                    <h4 className="text-sm font-bold text-neutral-900 sf-display">
                                        Raw Telemetry Payload
                                    </h4>
                                    <p className="text-[11px] text-neutral-500">
                                        JSON serialization of active session state
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={copyJsonPayload}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 bg-black/[0.04] hover:bg-black/[0.08] px-3 py-1.5 rounded-lg transition-colors"
                                    >
                                        {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                        <span>{copiedJson ? 'Copied' : 'Copy'}</span>
                                    </button>
                                    <button
                                        onClick={downloadResultsJson}
                                        disabled={!results}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 bg-black/[0.04] hover:bg-black/[0.08] px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Download</span>
                                    </button>
                                </div>
                            </div>

                            <div className="apple-glass-dark rounded-2xl p-4 overflow-y-auto flex-1 sf-mono text-xs text-neutral-300">
                                <pre>
{JSON.stringify(
    results ?? {
        repo_url: repoUrl,
        team_name: teamName,
        leader_name: leaderName,
        branch_name: branchName,
        final_status: liveStatus,
        status: status,
    },
    null,
    2
)}
                                </pre>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
};
