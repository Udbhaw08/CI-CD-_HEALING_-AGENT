import React from 'react';
import { motion } from 'framer-motion';
import { Play, RotateCcw, Loader2, Link2, Users, User, Github } from 'lucide-react';
import { useRunStore } from '../../store/runStore';

export const InputSection: React.FC = () => {
    const {
        repoUrl, setRepoUrl,
        teamName, setTeamName,
        leaderName, setLeaderName,
        githubToken, setGithubToken,
        executeRun, clearRun,
        isPending, error
    } = useRunStore();

    const isDisabled = !repoUrl.trim() || !teamName.trim() || !leaderName.trim() || isPending;

    return (
        <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="w-full bg-white rounded-[2.5rem] p-10 md:p-14 shadow-2xl shadow-black/5 border border-white/20 backdrop-blur-sm"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Repo URL */}
                <div className="space-y-4">
                    <label className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-[#e8602c]">
                        <Link2 className="w-4 h-4" />
                        Repository Source
                    </label>
                    <input
                        type="text"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        placeholder="https://github.com/org/repo"
                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-5 text-base font-bold text-black placeholder:text-gray-300 focus:ring-2 focus:ring-[#e8602c]/20 transition-all outline-none"
                    />
                </div>

                {/* Team Name */}
                <div className="space-y-4">
                    <label className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-[#e8602c]">
                        <Users className="w-4 h-4" />
                        Squad Identity
                    </label>
                    <input
                        type="text"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        placeholder="Team Alpha"
                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-5 text-base font-bold text-black placeholder:text-gray-300 focus:ring-2 focus:ring-[#e8602c]/20 transition-all outline-none"
                    />
                </div>

                {/* Leader Name */}
                <div className="space-y-4">
                    <label className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-[#e8602c]">
                        <User className="w-4 h-4" />
                        Project Lead
                    </label>
                    <input
                        type="text"
                        value={leaderName}
                        onChange={(e) => setLeaderName(e.target.value)}
                        placeholder="Name of Lead"
                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-5 text-base font-bold text-black placeholder:text-gray-300 focus:ring-2 focus:ring-[#e8602c]/20 transition-all outline-none"
                    />
                </div>

                {/* GitHub Token */}
                <div className="space-y-4">
                    <label className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-[#e8602c]">
                        <Github className="w-4 h-4" />
                        GitHub Agent Token
                    </label>
                    <input
                        type="password"
                        value={githubToken}
                        onChange={(e) => setGithubToken(e.target.value)}
                        placeholder="ghp_xxxxxxxxxxxx"
                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-5 text-base font-bold text-black placeholder:text-gray-300 focus:ring-2 focus:ring-[#e8602c]/20 transition-all outline-none"
                    />
                </div>
            </div>

            <div className="mt-12 pt-10 border-t border-gray-100 flex flex-wrap items-center justify-between gap-8">
                <div className="flex flex-wrap items-center gap-6">
                    <motion.button
                        whileHover={!isDisabled ? { scale: 1.02, y: -2 } : {}}
                        whileTap={!isDisabled ? { scale: 0.98 } : {}}
                        onClick={executeRun}
                        disabled={isDisabled}
                        className="group relative flex items-center gap-4 bg-[#e8602c] hover:bg-black text-white px-12 py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-xs shadow-xl shadow-[#e8602c]/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-500 overflow-hidden"
                    >
                        {isPending ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Play className="w-5 h-5 fill-white" />
                        )}
                        <span>{isPending ? 'Agent Working...' : 'Run Deployment'}</span>
                    </motion.button>

                    <button
                        onClick={clearRun}
                        className="flex items-center gap-3 text-gray-400 hover:text-black transition-all px-4 py-2 text-xs font-black uppercase tracking-widest"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Wipe Session
                    </button>
                </div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-red-500 text-[10px] font-black uppercase tracking-widest bg-red-50 px-6 py-3 rounded-xl border border-red-100"
                    >
                        Terminal Error Trace: {error}
                    </motion.div>
                )}
            </div>
        </motion.section>
    );
};
