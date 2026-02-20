import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'

const stages = [
    {
        id: '01',
        name: 'Repo Analyst',
        desc: 'Detects ecosystem and project root. Chooses docker image + lint/test commands.',
        tech: 'Python / Node Detection'
    },
    {
        id: '02',
        name: 'Test Runner',
        desc: 'Runs lint/tests in Docker. Uses profile-specific setup and verifier commands.',
        tech: 'Docker / CI Runners'
    },
    {
        id: '03',
        name: 'Failure Parser',
        desc: 'Converts raw logs to structured issues: LINTING, SYNTAX, LOGIC, etc.',
        tech: 'Regex / Log Parsing'
    },
    {
        id: '04',
        name: 'Fix Planner',
        desc: 'Prioritizes issues by severity: syntax first, then linting, then logic.',
        tech: 'Heuristic Engine'
    },
    {
        id: '05',
        name: 'Code Editor',
        desc: 'Applies fixes via LLM-first strategy. Uses two-pass generation for patches.',
        tech: 'LLM / Unified Diff'
    },
    {
        id: '06',
        name: 'Git Operator',
        desc: 'Commits with required message prefix and pushes to branch for review.',
        tech: 'Git / GitHub API'
    },
    {
        id: '07',
        name: 'Verifier',
        desc: 'Re-runs lint/tests after each fix iteration. Stops on pass or limit.',
        tech: 'Orchestrator Loop'
    }
]

const Architecture = () => {
    return (
        <div className="min-h-screen relative overflow-x-hidden theme-orange bg-[#0a0a0a]">
            <Navbar />
            <div className="noise-overlay" />

            <main className="relative z-10 pt-40 pb-24 px-8 md:px-12 max-w-[1400px] mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="mb-24"
                >
                    <span className="text-[10px] font-black text-[#e8602c] uppercase tracking-[0.4em] block mb-4">
                        Core System
                    </span>
                    <h1 className="text-6xl md:text-8xl font-black text-white tracking-tighter uppercase italic leading-[0.85]">
                        Multi-Agent <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e8602c] to-[#ff9068]">
                            Architecture
                        </span>
                    </h1>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {stages.map((stage, index) => (
                        <motion.div
                            key={stage.id}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: index * 0.1 }}
                            className="group relative p-8 rounded-2xl bg-[#111] border border-white/5 hover:border-[#e8602c]/30 transition-all duration-500"
                        >
                            <div className="absolute top-8 right-8 text-4xl font-black text-white/5 group-hover:text-[#e8602c]/10 transition-colors">
                                {stage.id}
                            </div>

                            <div className="mb-8">
                                <div className="h-1 w-8 bg-[#e8602c] mb-6 group-hover:w-16 transition-all duration-500" />
                                <h3 className="text-xl font-black text-white uppercase italic tracking-tight mb-2">
                                    {stage.name}
                                </h3>
                                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest leading-none">
                                    {stage.tech}
                                </span>
                            </div>

                            <p className="text-sm text-white/60 leading-relaxed font-bold uppercase tracking-tight">
                                {stage.desc}
                            </p>

                            <div className="mt-8 pt-6 border-t border-white/5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-[10px] font-black text-[#e8602c] uppercase tracking-widest">
                                    Active Stage
                                </span>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* System Flow Diagram */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1 }}
                    className="mt-24 p-8 md:p-16 rounded-[40px] bg-gradient-to-br from-white/5 via-transparent to-[#e8602c]/5 border border-white/5 relative overflow-hidden group"
                >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] from-[#e8602c]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />

                    <h2 className="text-sm font-black text-white/20 uppercase tracking-[0.5em] mb-12 relative z-10">
                        Agentic Pipeline Architecture
                    </h2>

                    <div className="relative z-10 rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-sm p-4 md:p-8">
                        <img
                            src="/ahishek.drawio.png"
                            alt="System Architecture Diagram"
                            className="w-full h-auto max-w-[1000px] mx-auto filter brightness-90 contrast-110 hover:brightness-100 transition-all duration-700"
                        />
                    </div>

                    <div className="mt-12 flex flex-wrap justify-center gap-6 text-[10px] font-black text-white/30 uppercase tracking-[0.4em] relative z-10">
                        <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#e8602c]" /> Input Detection</span>
                        <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#e8602c]" /> Orchestrated Loop</span>
                        <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#e8602c]" /> Verified Repair</span>
                    </div>
                </motion.div>
            </main>
        </div>
    )
}

export default Architecture
