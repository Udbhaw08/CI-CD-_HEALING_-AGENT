import React from 'react';
import { motion } from 'framer-motion';
import { TerminalSquare } from 'lucide-react';
import { useRunStore } from '../../store/runStore';

export const LiveConsole: React.FC = () => {
    const { logs, status } = useRunStore();
    const lines = logs?.lines ?? [];

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-[2.5rem] p-10 md:p-14 shadow-xl shadow-black/5 border border-white/20"
        >
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-black italic tracking-tight text-black mb-1 uppercase">Live Console</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-0.5">
                        Real-time backend execution stream
                    </p>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-400">
                    <TerminalSquare className="w-4 h-4" />
                    <span>{status?.status ?? 'IDLE'}</span>
                </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-black text-white p-5 h-[340px] overflow-auto font-mono text-xs leading-6">
                {lines.length === 0 ? (
                    <div className="opacity-50">Awaiting logs...</div>
                ) : (
                    lines.map((line, idx) => (
                        <div key={`${idx}-${line.slice(0, 24)}`} className="whitespace-pre-wrap break-words">
                            {line}
                        </div>
                    ))
                )}
            </div>
        </motion.div>
    );
};

