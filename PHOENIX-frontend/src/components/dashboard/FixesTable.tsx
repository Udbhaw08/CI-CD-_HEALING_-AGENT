import React from 'react';
import { motion } from 'framer-motion';
import { FileCode, Bug, Sparkles, CheckCircle2 } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useRunStore } from '../../store/runStore';

export const FixesTable: React.FC = () => {
    const { results } = useRunStore();
    const fixes = results?.fixes || [];

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300, delay: 0.1 }}
            className="apple-glass rounded-[2rem] p-8 md:p-10 shadow-xl overflow-hidden"
        >
            {/* Header */}
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-black/[0.06]">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                        <Bug className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-neutral-900 tracking-tight sf-display">
                            Patch & Mutation Ledger
                        </h3>
                        <p className="text-[11px] text-neutral-500 font-medium">
                            Synthesized fixes applied to repository tree
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-neutral-500 bg-black/[0.04] px-3 py-1 rounded-full border border-black/[0.05]">
                        {fixes.length} {fixes.length === 1 ? 'patch' : 'patches'}
                    </span>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto -mx-8 md:-mx-10 px-8 md:px-10">
                <table className="w-full text-left min-w-[650px]">
                    <thead>
                        <tr className="border-b border-black/[0.06]">
                            <th className="pb-3 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider pl-2">Source File</th>
                            <th className="pb-3 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Classification</th>
                            <th className="pb-3 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Location</th>
                            <th className="pb-3 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Commit Detail</th>
                            <th className="pb-3 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider text-right pr-2">Verification</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04]">
                        {fixes.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="py-16 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-12 h-12 rounded-2xl bg-black/[0.03] border border-black/[0.05] flex items-center justify-center text-neutral-400">
                                            <FileCode className="w-6 h-6" />
                                        </div>
                                        <p className="text-sm font-semibold text-neutral-700">No Patches Recorded</p>
                                        <span className="text-xs text-neutral-400 max-w-sm">
                                            Dispatched agent will systematically locate errors and log synthetic patches here.
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            fixes.map((fix, i) => (
                                <motion.tr
                                    key={i}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    className="group hover:bg-black/[0.025] transition-colors rounded-xl"
                                >
                                    <td className="py-4 pl-2">
                                        <span className="text-xs font-semibold text-neutral-900 group-hover:text-[#e8602c] transition-colors sf-mono">
                                            {fix.file}
                                        </span>
                                    </td>
                                    <td className="py-4">
                                        <span className="px-2.5 py-1 bg-black/[0.04] text-neutral-700 rounded-lg text-[10px] font-semibold uppercase tracking-wider border border-black/[0.06]">
                                            {fix.bug_type}
                                        </span>
                                    </td>
                                    <td className="py-4">
                                        <span className="text-xs font-mono font-medium text-neutral-500 bg-black/[0.03] px-2 py-0.5 rounded">
                                            L:{fix.line_number}
                                        </span>
                                    </td>
                                    <td className="py-4 max-w-[260px]">
                                        <p className="text-xs text-neutral-600 truncate" title={fix.commit_message}>
                                            {fix.commit_message || 'Auto-generated patch'}
                                        </p>
                                    </td>
                                    <td className="py-4 text-right pr-2">
                                        <StatusBadge status={fix.status} className="scale-90 origin-right" />
                                    </td>
                                </motion.tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </motion.div>
    );
};

