import React from 'react';
import { motion } from 'framer-motion';
import { History, Calendar, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useRunStore } from '../../store/runStore';

export const CiTimeline: React.FC = () => {
    const { results } = useRunStore();
    const timeline = results?.ci_timeline || [];

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300, delay: 0.15 }}
            className="apple-glass rounded-[2rem] p-8 md:p-10 shadow-xl"
        >
            {/* Header */}
            <div className="flex items-center justify-between pb-6 mb-8 border-b border-black/[0.06]">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                        <History className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-neutral-900 tracking-tight sf-display">
                            Verification Lifecycle
                        </h3>
                        <p className="text-[11px] text-neutral-500 font-medium">
                            Step-by-step test gate and compile progression
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-neutral-600 bg-black/[0.04] px-3 py-1 rounded-full border border-black/[0.05]">
                        {results?.iterations_used || 0} / {results?.retry_limit || 5} Cycles
                    </span>
                </div>
            </div>

            {/* Timeline Stream */}
            <div className="relative space-y-6 before:absolute before:inset-0 before:left-4 md:before:left-5 before:h-full before:w-[2px] before:bg-gradient-to-b before:from-black/[0.08] before:via-black/[0.04] before:to-transparent">
                {timeline.length === 0 ? (
                    <div className="py-14 text-center w-full bg-black/[0.02] rounded-2xl border border-dashed border-black/[0.08]">
                        <span className="text-xs font-medium text-neutral-400">
                            Awaiting lifecycle execution...
                        </span>
                    </div>
                ) : (
                    timeline.map((item, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="relative flex items-start gap-4 md:gap-5 pl-1"
                        >
                            {/* Circle Node */}
                            <div className="relative z-10 flex items-center justify-center w-8 h-8 rounded-full border border-black/[0.08] bg-white text-neutral-800 shadow-sm shrink-0 mt-0.5">
                                <span className="text-[10px] font-bold sf-mono">0{item.iteration}</span>
                            </div>

                            {/* Card Content */}
                            <div className="flex-1 p-5 rounded-2xl bg-black/[0.025] hover:bg-black/[0.04] border border-black/[0.05] transition-all">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                                        <Calendar className="w-3.5 h-3.5 text-[#e8602c]" />
                                        <span>Iteration {item.iteration} • {item.timestamp}</span>
                                    </div>
                                    <StatusBadge status={item.status} className="scale-90 origin-right" />
                                </div>
                                <p className="text-xs font-medium text-neutral-800 leading-relaxed">
                                    {item.summary}
                                </p>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            {/* Passed Achievement Card */}
            {results?.final_status === 'PASSED' && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                    className="mt-8 p-6 md:p-7 rounded-2xl apple-glass-dark text-white flex items-center justify-between overflow-hidden relative"
                >
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="text-base font-bold text-white tracking-tight sf-display">
                                Pipeline Deflected & Stabilized
                            </h4>
                            <p className="text-xs text-neutral-400 mt-0.5">
                                Autonomous agent resolved all test suite regressions
                            </p>
                        </div>
                    </div>

                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/90">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    </div>
                </motion.div>
            )}
        </motion.div>
    );
};

