import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, Loader2, Link2, Users, User, KeyRound, Sparkles, AlertCircle, ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { useRunStore } from '../../store/runStore';

export const InputSection: React.FC = () => {
    const {
        repoUrl, setRepoUrl,
        teamName, setTeamName,
        leaderName, setLeaderName,
        githubToken, setGithubToken,
        executeRun, clearRun,
        isPending, error, runId
    } = useRunStore();

    const [isExpanded, setIsExpanded] = useState(!runId);

    const isDisabled = !repoUrl.trim() || !teamName.trim() || !leaderName.trim() || isPending;

    const fillDemoValues = () => {
        setRepoUrl('https://github.com/phoenix-devops/sample-ci-target');
        setTeamName('Phoenix Vanguard');
        setLeaderName('DevOps Lead');
    };

    return (
        <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="w-full apple-glass rounded-[2rem] p-6 md:p-7 shadow-lg"
        >
            {/* Header bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#e8602c]/10 flex items-center justify-center text-[#e8602c]">
                        <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold tracking-tight text-neutral-900 sf-display">
                                Autonomous Healing Runbook
                            </h2>
                            {runId && (
                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                    Active Target Set
                                </span>
                            )}
                        </div>
                        <p className="text-[11px] text-neutral-500 font-medium">
                            Target repository parameters & dispatch credentials
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                    {!repoUrl && (
                        <button
                            type="button"
                            onClick={fillDemoValues}
                            className="text-[11px] font-semibold text-neutral-600 hover:text-neutral-900 bg-black/[0.04] hover:bg-black/[0.07] px-3 py-1.5 rounded-full border border-black/[0.06] transition-colors"
                        >
                            Fill Demo Parameters
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-600 hover:text-neutral-900 bg-black/[0.04] hover:bg-black/[0.07] px-3 py-1.5 rounded-full border border-black/[0.06] transition-colors"
                    >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>{isExpanded ? 'Compact View' : 'Edit Parameters'}</span>
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                </div>
            </div>

            {/* Inputs Grid (Collapsible) */}
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        key="inputs-grid"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 350 }}
                        className="overflow-hidden"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 mt-5 border-t border-black/[0.06]">
                            {/* Repo URL */}
                            <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                                    <Link2 className="w-3 h-3 text-[#e8602c]" />
                                    Repository URL
                                </label>
                                <input
                                    type="text"
                                    value={repoUrl}
                                    onChange={(e) => setRepoUrl(e.target.value)}
                                    placeholder="https://github.com/org/repo"
                                    className="w-full bg-black/[0.03] hover:bg-black/[0.04] focus:bg-white border border-black/[0.07] focus:border-[#e8602c]/50 rounded-xl px-3.5 py-2.5 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-3 focus:ring-[#e8602c]/10 transition-all"
                                />
                            </div>

                            {/* Team Name */}
                            <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                                    <Users className="w-3 h-3 text-[#e8602c]" />
                                    Squad Identity
                                </label>
                                <input
                                    type="text"
                                    value={teamName}
                                    onChange={(e) => setTeamName(e.target.value)}
                                    placeholder="Team Alpha"
                                    className="w-full bg-black/[0.03] hover:bg-black/[0.04] focus:bg-white border border-black/[0.07] focus:border-[#e8602c]/50 rounded-xl px-3.5 py-2.5 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-3 focus:ring-[#e8602c]/10 transition-all"
                                />
                            </div>

                            {/* Leader Name */}
                            <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                                    <User className="w-3 h-3 text-[#e8602c]" />
                                    Project Lead
                                </label>
                                <input
                                    type="text"
                                    value={leaderName}
                                    onChange={(e) => setLeaderName(e.target.value)}
                                    placeholder="Name of Lead"
                                    className="w-full bg-black/[0.03] hover:bg-black/[0.04] focus:bg-white border border-black/[0.07] focus:border-[#e8602c]/50 rounded-xl px-3.5 py-2.5 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-3 focus:ring-[#e8602c]/10 transition-all"
                                />
                            </div>

                            {/* GitHub Token */}
                            <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                                    <KeyRound className="w-3 h-3 text-[#e8602c]" />
                                    Agent Token (Optional)
                                </label>
                                <input
                                    type="password"
                                    value={githubToken}
                                    onChange={(e) => setGithubToken(e.target.value)}
                                    placeholder="ghp_••••••••••••"
                                    className="w-full bg-black/[0.03] hover:bg-black/[0.04] focus:bg-white border border-black/[0.07] focus:border-[#e8602c]/50 rounded-xl px-3.5 py-2.5 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-3 focus:ring-[#e8602c]/10 transition-all"
                                />
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Actions Bar */}
            <div className="mt-5 pt-4 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    <motion.button
                        whileHover={!isDisabled ? { scale: 1.02 } : {}}
                        whileTap={!isDisabled ? { scale: 0.97 } : {}}
                        transition={{ type: 'spring', damping: 24, stiffness: 450 }}
                        onClick={executeRun}
                        disabled={isDisabled}
                        className="group relative flex items-center gap-2 bg-neutral-900 hover:bg-black text-white px-6 py-2.5 rounded-xl font-semibold text-xs uppercase tracking-wider shadow-md shadow-black/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all select-none border border-white/10"
                    >
                        {isPending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-white/80" />
                        ) : (
                            <Play className="w-3.5 h-3.5 fill-white text-white" />
                        )}
                        <span>{isPending ? 'Agent Healing Active...' : 'Launch Deployment Run'}</span>
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 450 }}
                        onClick={clearRun}
                        className="flex items-center gap-1.5 text-neutral-600 hover:text-neutral-900 bg-black/[0.04] hover:bg-black/[0.07] border border-black/[0.06] px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors select-none"
                    >
                        <RotateCcw className="w-3 h-3 text-neutral-500" />
                        Reset
                    </motion.button>
                </div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex items-center gap-1.5 text-rose-700 text-xs font-medium bg-rose-500/10 px-3 py-1.5 rounded-xl border border-rose-500/20"
                    >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                        <span>Trace: {error}</span>
                    </motion.div>
                )}
            </div>
        </motion.section>
    );
};
