import React from 'react';
import { motion } from 'framer-motion';
import { History, Activity, Calendar, ArrowRight, ShieldCheck } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useRunStore } from '../../store/runStore';

export const CiTimeline: React.FC = () => {
    const { results } = useRunStore();
    const timeline = results?.ci_timeline || [];

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-[2.5rem] p-10 md:p-14 shadow-xl shadow-black/5 border border-white/20"
        >
            <div className="flex items-center justify-between mb-16">
                <div>
                    <h3 className="text-2xl font-black italic tracking-tight text-black mb-1 uppercase">Lifecycle</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-0.5">Sequential validation history</p>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-xs font-black text-black italic">{results?.iterations_used || 0} / {results?.retry_limit || 5}</span>
                    <span className="text-[9px] font-bold text-gray-300 uppercase tracking-widest">Retry Capacity</span>
                </div>
            </div>

            <div className="relative space-y-12 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-px before:bg-gradient-to-b before:from-transparent before:via-gray-100 before:to-transparent">
                {timeline.length === 0 ? (
                    <div className="py-24 text-center w-full bg-gray-50/50 rounded-3xl border border-dashed border-gray-100">
                        <span className="text-[10px] font-bold text-gray-300 uppercase tracking-[0.3em] italic">Timeline awaiting lifecycle start</span>
                    </div>
                ) : (
                    timeline.map((item, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.05 }}
                            className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group"
                        >
                            {/* Dot / Number Circle */}
                            <div className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-100 bg-white shadow-sm z-10 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 group-hover:border-[#e8602c] group-hover:shadow-[#e8602c]/20 transition-all duration-500">
                                <span className="text-[10px] font-black italic text-black group-hover:text-[#e8602c] transition-colors">0{item.iteration}</span>
                            </div>

                            {/* Card Content */}
                            <div className="w-[calc(100%-3.5rem)] md:w-[calc(50%-2.5rem)] p-6 md:p-8 rounded-[2rem] bg-gray-50/50 border border-transparent hover:border-gray-100 hover:bg-white transition-all duration-500 shadow-none hover:shadow-2xl hover:shadow-black/5 group-hover:translate-x-2 md:group-hover:translate-x-0 md:group-odd:group-hover:-translate-x-2 md:group-even:group-hover:translate-x-2 ml-4 md:ml-0 md:mr-0">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                                    <div className="flex items-center gap-2 font-bold text-[10px] uppercase tracking-widest text-[#e8602c]">
                                        <Calendar className="w-3.5 h-3.5" />
                                        Iter {item.iteration} — {item.timestamp}
                                    </div>
                                    <StatusBadge status={item.status} className="scale-75 origin-left sm:origin-right" />
                                </div>
                                <p className="text-sm font-bold text-black italic leading-relaxed">
                                    {item.summary}
                                </p>
                                <div className="mt-6 flex items-center gap-2 text-[9px] font-bold text-gray-300 uppercase tracking-[0.2em] group-hover:text-black transition-colors">
                                    <Activity className="w-3.5 h-3.5" />
                                    Validation Segment Complete
                                </div>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            {results?.final_status === 'PASSED' && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-16 p-10 rounded-[2.5rem] bg-black flex items-center justify-between overflow-hidden relative group cursor-pointer"
                >
                    <div className="absolute top-0 right-0 p-4 opacity-5 scale-[4] -rotate-12 translate-x-1/4 translate-y-1/4 group-hover:rotate-0 transition-transform duration-1000">
                        <ShieldCheck className="w-32 h-32 text-white" />
                    </div>
                    <div className="z-10">
                        <h4 className="text-white font-black italic text-3xl tracking-tighter mb-1 uppercase">Code Deflected</h4>
                        <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.4em]">Autonomous verification finalized</p>
                    </div>
                    <motion.div
                        whileHover={{ x: 10 }}
                        className="w-14 h-14 rounded-full border border-white/20 flex items-center justify-center text-white group-hover:bg-[#e8602c] group-hover:border-transparent transition-all z-10"
                    >
                        <ArrowRight className="w-7 h-7" />
                    </motion.div>
                </motion.div>
            )}
        </motion.div>
    );
};
