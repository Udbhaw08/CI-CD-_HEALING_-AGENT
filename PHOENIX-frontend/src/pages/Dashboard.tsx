import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import { InputSection } from '../components/dashboard/InputSection';
import { RunSummaryCard } from '../components/dashboard/RunSummaryCard';
import { ScorePanel } from '../components/dashboard/ScorePanel';
import { FixesTable } from '../components/dashboard/FixesTable';
import { CiTimeline } from '../components/dashboard/CiTimeline';
import { LiveConsole } from '../components/dashboard/LiveConsole';
import { useRunStore } from '../store/runStore';

const Dashboard: React.FC = () => {
    const { clearRun } = useRunStore();

    useEffect(() => {
        // Optionally clear state on mount or preserve it
        // clearRun(); 
    }, [clearRun]);

    return (
        <div className="min-h-screen relative overflow-x-hidden theme-pink">
            <Navbar />

            <main className="relative z-10 pt-40 pb-24 px-8 md:px-12 max-w-[1500px] mx-auto">

                {/* Input Section - Refined Top Span (Early Alignment) */}
                <div className="mb-16">
                    <InputSection />
                </div>

                {/* Main Content Grid (Balanced 1:1.8 Ratio) */}
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.8fr] gap-12 items-start">
                    {/* LEFT COLUMN: Metadata & Performance */}
                    <div className="space-y-12 lg:sticky lg:top-32 self-start">
                        <RunSummaryCard />
                        <ScorePanel />
                    </div>

                    {/* RIGHT COLUMN: Operations & Timeline */}
                    <div className="space-y-12 min-w-0">
                        <FixesTable />
                        <CiTimeline />
                        <LiveConsole />

                        <div className="pt-24 border-t border-white/20 flex flex-wrap justify-between gap-12 opacity-30">
                            <div className="space-y-1">
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Engine</span>
                                <p className="text-white font-bold italic">PHOENIX Core v4.1.2</p>
                            </div>
                            <div className="space-y-1 text-right">
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">System</span>
                                <p className="text-white font-bold italic">Autonomous DevOps Protocol</p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
