import React from 'react';
import { motion } from 'framer-motion';
import { Activity, ShieldCheck, Cpu } from 'lucide-react';
import Navbar from '../components/Navbar';
import { InputSection } from '../components/dashboard/InputSection';
import { RunSummaryCard } from '../components/dashboard/RunSummaryCard';
import { ScorePanel } from '../components/dashboard/ScorePanel';
import { FixesTable } from '../components/dashboard/FixesTable';
import { CiTimeline } from '../components/dashboard/CiTimeline';
import { LiveConsole } from '../components/dashboard/LiveConsole';

const Dashboard: React.FC = () => {
    return (
        <div className="min-h-screen relative overflow-x-hidden theme-pink">
            {/* Ambient Apple Depth Gradients */}
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                <div className="absolute -top-32 left-1/4 w-[600px] h-[600px] rounded-full bg-white/20 blur-[120px] opacity-70" />
                <div className="absolute top-1/3 -right-32 w-[500px] h-[500px] rounded-full bg-[#dca6ac]/30 blur-[130px] opacity-60" />
                <div className="absolute -bottom-32 left-1/3 w-[650px] h-[650px] rounded-full bg-white/15 blur-[140px] opacity-60" />
            </div>

            <Navbar />

            <main className="relative z-10 pt-28 pb-20 px-6 md:px-12 max-w-[1520px] mx-auto">
                {/* Dashboard Page Header */}
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                    className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
                >
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/40 text-neutral-800 border border-white/60 backdrop-blur-md">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Autonomous Healing Protocol
                            </span>
                            <span className="text-[11px] font-medium text-white/70">
                                PHOENIX Core v4.1.2
                            </span>
                        </div>
                        <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight sf-display drop-shadow-sm">
                            Pipeline Control Center
                        </h1>
                        <p className="text-sm text-white/80 mt-1 max-w-xl font-normal leading-relaxed">
                            Continuous diagnostics, synthetic test regression remediation, and self-healing deployment telemetry.
                        </p>
                    </div>

                    {/* Quick Metric Badges */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="apple-glass px-4 py-2 rounded-2xl flex items-center gap-2 shadow-sm">
                            <Cpu className="w-3.5 h-3.5 text-[#e8602c]" />
                            <span className="text-xs font-semibold text-neutral-800">
                                Mode: <span className="text-neutral-500 font-normal">Active Self-Healing</span>
                            </span>
                        </div>
                        <div className="apple-glass px-4 py-2 rounded-2xl flex items-center gap-2 shadow-sm">
                            <Activity className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-xs font-semibold text-neutral-800">
                                Gate: <span className="text-neutral-500 font-normal">Deterministic Sandbox</span>
                            </span>
                        </div>
                    </div>
                </motion.div>

                {/* Input Configuration Card */}
                <div className="mb-8">
                    <InputSection />
                </div>

                {/* Main Content Grid (1:1.7 Balanced Layout) */}
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.7fr] gap-8 items-start">
                    {/* LEFT COLUMN: Metadata & Performance */}
                    <div className="space-y-8 lg:sticky lg:top-24 self-start">
                        <RunSummaryCard />
                        <ScorePanel />
                    </div>

                    {/* RIGHT COLUMN: Operations & Timeline */}
                    <div className="space-y-8 min-w-0">
                        <FixesTable />
                        <CiTimeline />
                        <LiveConsole />

                        {/* System Footer Bar */}
                        <div className="pt-16 pb-8 border-t border-white/20 flex flex-wrap items-center justify-between gap-6 opacity-70 text-white">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                                    <ShieldCheck className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">Engine</span>
                                    <p className="text-xs font-semibold">PHOENIX Core v4.1.2</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">Architecture</span>
                                <p className="text-xs font-semibold">Zero-Latency Autonomous DevOps</p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;

