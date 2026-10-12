import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Award, Zap, ShieldCheck, Flame } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useRunStore } from '../../store/runStore';

export const ScorePanel: React.FC = () => {
    const { results, status } = useRunStore();
    const score = results?.score;
    const liveStatus = status?.status ?? 'QUEUED';
    const isTerminal = liveStatus === 'COMPLETED' || liveStatus === 'FAILED';

    const data = useMemo(() => [
        { name: 'Base', value: score?.base || 100, color: '#18181b' },
        { name: 'Speed', value: score?.speed_bonus || 0, color: '#10b981' },
        { name: 'Penalty', value: score?.efficiency_penalty || 0, color: '#f43f5e' },
    ], [score]);

    const finalTotal = isTerminal ? (score?.final_total ?? 100) : 100;

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300, delay: 0.05 }}
            className="apple-glass rounded-[2rem] p-8 shadow-xl"
        >
            {/* Header */}
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-black/[0.06]">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#e8602c]/10 flex items-center justify-center text-[#e8602c]">
                        <Award className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-neutral-900 tracking-tight sf-display">
                            Efficiency Index
                        </h3>
                        <p className="text-[11px] text-neutral-500 font-medium">Aggregated execution performance</p>
                    </div>
                </div>

                <div className="flex items-baseline gap-1">
                    <motion.span
                        key={finalTotal}
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', damping: 20, stiffness: 350 }}
                        className="text-4xl font-extrabold text-neutral-900 tracking-tight sf-display"
                    >
                        {isTerminal ? (score?.final_total || 0) : '—'}
                    </motion.span>
                    <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">pts</span>
                </div>
            </div>

            {/* Metric Pills */}
            <div className="grid grid-cols-3 gap-3 mb-6">
                <div className="p-3.5 rounded-2xl bg-black/[0.03] border border-black/[0.05]">
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">Base</span>
                    <div className="text-lg font-bold text-neutral-900 sf-mono">{score?.base ?? 100}</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-500/[0.08] border border-emerald-500/20">
                    <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider block mb-1">Speed</span>
                    <div className="text-lg font-bold text-emerald-600 sf-mono">+{score?.speed_bonus || 0}</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-rose-500/[0.08] border border-rose-500/20">
                    <span className="text-[10px] font-semibold text-rose-700 uppercase tracking-wider block mb-1">Penalty</span>
                    <div className="text-lg font-bold text-rose-600 sf-mono">-{score?.efficiency_penalty || 0}</div>
                </div>
            </div>

            {/* Apple Clean Bar Visualization */}
            <div className="h-40 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 11, fontWeight: 600, fill: '#737373' }}
                        />
                        <Tooltip
                            cursor={{ fill: 'rgba(0,0,0,0.03)', radius: 8 }}
                            contentStyle={{
                                background: 'rgba(255, 255, 255, 0.88)',
                                backdropFilter: 'blur(16px)',
                                border: '1px solid rgba(255, 255, 255, 0.6)',
                                borderRadius: '14px',
                                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                                fontSize: '11px',
                                fontWeight: 600,
                                padding: '8px 12px'
                            }}
                        />
                        <Bar dataKey="value" radius={[8, 8, 8, 8]} barSize={32}>
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.85} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </motion.div>
    );
};

