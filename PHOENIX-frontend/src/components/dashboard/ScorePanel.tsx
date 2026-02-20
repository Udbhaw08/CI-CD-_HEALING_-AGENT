import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Award, Zap, ShieldCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useRunStore } from '../../store/runStore';

export const ScorePanel: React.FC = () => {
    const { results, status } = useRunStore();
    const score = results?.score;
    const liveStatus = status?.status ?? 'QUEUED';
    const isTerminal = liveStatus === 'COMPLETED' || liveStatus === 'FAILED';

    const data = useMemo(() => [
        { name: 'BASE', value: score?.base || 0, color: '#000' },
        { name: 'SPEED', value: score?.speed_bonus || 0, color: '#22c55e' },
        { name: 'EFFICIENCY', value: score?.efficiency_penalty || 0, color: '#ef4444' },
    ], [score]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-white/20"
        >
            <div className="flex items-center justify-between gap-6 mb-12">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <Award className="w-5 h-5 text-[#e8602c]" />
                        <h3 className="text-2xl font-black italic tracking-tight text-black uppercase">Efficiency</h3>
                    </div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Aggregated performance score</p>
                </div>

                <div className="flex items-baseline gap-1">
                    <motion.span
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="text-6xl font-black text-black tracking-tighter"
                    >
                        {isTerminal ? (score?.final_total || 0) : '...'}
                    </motion.span>
                    <span className="text-xs font-black text-gray-300 uppercase tracking-widest italic">pts</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
                <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100">
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Base Potential</span>
                    <div className="text-xl font-black text-black">{score?.base ?? 100}</div>
                </div>

                <div className="p-5 rounded-2xl bg-green-50/50 border border-green-100">
                    <span className="text-[9px] font-bold text-green-600/60 uppercase tracking-widest block mb-2">Speed Bonus</span>
                    <div className="text-xl font-black text-green-600">+{score?.speed_bonus || 0}</div>
                </div>

                <div className="p-5 rounded-2xl bg-red-50/50 border border-red-100">
                    <span className="text-[9px] font-bold text-red-600/60 uppercase tracking-widest block mb-2">Efficiency Penalty</span>
                    <div className="text-xl font-black text-red-600">-{score?.efficiency_penalty || 0}</div>
                </div>
            </div>

            <div className="h-48 mt-4 w-full opacity-80">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                        <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', fill: '#9CA3AF' }}
                        />
                        <Tooltip
                            cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                            contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', fontSize: '9px' }}
                        />
                        <Bar dataKey="value" radius={[10, 10, 10, 10]} barSize={40}>
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.7} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </motion.div>
    );
};
