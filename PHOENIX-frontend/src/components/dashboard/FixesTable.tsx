import React from 'react';
import { motion } from 'framer-motion';
import { FileText, Bug, Hash, MessageSquare, ShieldCheck, ShieldAlert } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useRunStore } from '../../store/runStore';

export const FixesTable: React.FC = () => {
    const { results } = useRunStore();
    const fixes = results?.fixes || [];

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="bg-white rounded-[2.5rem] p-10 md:p-14 shadow-xl shadow-black/5 border border-white/20 overflow-hidden"
        >
            <div className="mb-12">
                <h3 className="text-2xl font-black italic tracking-tight text-black mb-1 uppercase">Patch History</h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-0.5">Iterative bug rectification log</p>
            </div>

            <div className="overflow-x-auto -mx-10 md:-mx-14 px-10 md:px-14">
                <table className="w-full text-left min-w-[700px]">
                    <thead>
                        <tr className="border-b border-gray-100 italic">
                            <th className="pb-6 text-[10px] font-black text-black uppercase tracking-widest pl-2">File</th>
                            <th className="pb-6 text-[10px] font-black text-black uppercase tracking-widest">Bug Type</th>
                            <th className="pb-6 text-[10px] font-black text-black uppercase tracking-widest">Line Number</th>
                            <th className="pb-6 text-[10px] font-black text-black uppercase tracking-widest">Commit Message</th>
                            <th className="pb-6 text-[10px] font-black text-black uppercase tracking-widest text-right pr-2">State</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {fixes.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="py-24 text-center">
                                    <div className="flex flex-col items-center gap-4 opacity-20">
                                        <Bug className="w-10 h-10 text-black" />
                                        <span className="text-[10px] font-black text-black uppercase tracking-[0.3em] italic">No active patches recorded</span>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            fixes.map((fix, i) => (
                                <motion.tr
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="group hover:bg-gray-50/50 transition-all duration-300"
                                >
                                    <td className="py-8 pl-2">
                                        <span className="text-sm font-bold text-black break-all group-hover:text-[#e8602c] transition-colors">{fix.file}</span>
                                    </td>
                                    <td className="py-8">
                                        <span className="px-3 py-1 bg-gray-100 rounded-lg text-[9px] font-black text-gray-400 uppercase tracking-widest border border-gray-200">
                                            {fix.bug_type}
                                        </span>
                                    </td>
                                    <td className="py-8">
                                        <span className="text-xs font-bold text-gray-400 font-mono tracking-tighter">LINE {fix.line_number}</span>
                                    </td>
                                    <td className="py-8 max-w-[280px]">
                                        <p className="text-xs font-medium text-gray-500 truncate italic" title={fix.commit_message}>
                                            {fix.commit_message || 'N/A'}
                                        </p>
                                    </td>
                                    <td className="py-8 text-right pr-2">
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
