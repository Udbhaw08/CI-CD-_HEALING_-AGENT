import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Terminal, Copy, Check, ArrowDownToLine } from 'lucide-react';
import { useRunStore } from '../../store/runStore';

export const LiveConsole: React.FC = () => {
    const { logs, status } = useRunStore();
    const lines = logs?.lines ?? [];
    const [copied, setCopied] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [autoScroll, setAutoScroll] = useState(true);

    const liveStatus = status?.status ?? 'IDLE';

    useEffect(() => {
        if (autoScroll && scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [lines, autoScroll]);

    const copyLogs = () => {
        if (!lines.length) return;
        navigator.clipboard.writeText(lines.join('\n'));
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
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

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300, delay: 0.2 }}
            className="apple-glass rounded-[2rem] p-8 md:p-10 shadow-xl"
        >
            {/* Header */}
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-black/[0.06]">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center">
                        <Terminal className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-neutral-900 tracking-tight sf-display">
                            Live Runtime Console
                        </h3>
                        <p className="text-[11px] text-neutral-500 font-medium">
                            Real-time stdout stream from sandbox execution
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/[0.04] text-neutral-700 border border-black/[0.05]">
                        <span className={`w-2 h-2 rounded-full ${liveStatus === 'RUNNING' ? 'bg-amber-500 animate-pulse' : liveStatus === 'COMPLETED' ? 'bg-emerald-500' : 'bg-neutral-400'}`} />
                        <span className="uppercase tracking-wider">{liveStatus}</span>
                    </span>
                </div>
            </div>

            {/* Authentic macOS Terminal Window */}
            <div className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-black/20">
                {/* macOS Title Bar */}
                <div className="bg-[#242428] px-4 py-3 flex items-center justify-between border-b border-white/[0.08] select-none">
                    {/* Traffic lights */}
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e] shadow-sm" />
                        <div className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123] shadow-sm" />
                        <div className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29] shadow-sm" />
                    </div>

                    {/* Window Title */}
                    <span className="text-[11px] font-semibold text-neutral-400 sf-mono opacity-80">
                        phoenix-agent@sandbox — zsh — {lines.length} lines
                    </span>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setAutoScroll(!autoScroll)}
                            title={autoScroll ? 'Auto-scroll: ON' : 'Auto-scroll: OFF'}
                            className={`p-1.5 rounded-lg text-xs transition-colors ${autoScroll ? 'text-emerald-400 bg-white/10' : 'text-neutral-500 hover:text-neutral-300'}`}
                        >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={copyLogs}
                            title="Copy Console Output"
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
                        >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                    </div>
                </div>

                {/* macOS Terminal Content */}
                <div
                    ref={scrollRef}
                    className="apple-glass-dark p-5 h-[340px] overflow-auto sf-mono text-xs leading-relaxed"
                >
                    {lines.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-neutral-500 gap-2">
                            <span className="text-xs">Awaiting log stream from runner...</span>
                            <span className="text-[10px] text-neutral-600">Events will stream here in real time</span>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {lines.map((line, idx) => (
                                <div key={idx} className={`whitespace-pre-wrap break-all ${getLineStyle(line)}`}>
                                    <span className="text-neutral-600 select-none mr-3 text-[10px]">
                                        {String(idx + 1).padStart(3, '0')}
                                    </span>
                                    {line}
                                </div>
                            ))}
                            {liveStatus === 'RUNNING' && (
                                <div className="flex items-center gap-2 text-emerald-400 pt-1">
                                    <span className="w-2 h-4 bg-emerald-400 inline-block animate-pulse" />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
};


