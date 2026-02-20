import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

const About = () => {
    return (
        <div className="min-h-screen relative overflow-x-hidden theme-orange">
            <Navbar />

            {/* Noise overlay for cinematic texture */}
            <div className="noise-overlay" />

            <main className="relative z-10 pt-40 pb-24 px-8 md:px-12 max-w-[1200px] mx-auto">
                {/* Hero Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="mb-24 text-center"
                >
                    <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] block mb-4">
                        The Mission
                    </span>
                    <h1 className="text-6xl md:text-8xl font-black text-white tracking-tighter uppercase italic leading-[0.85]">
                        Autonomous <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e8602c] to-[#ff9068]">
                            Engineering
                        </span>
                    </h1>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-24">
                    {/* Problem Section */}
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="space-y-8"
                    >
                        <div className="space-y-4">
                            <h2 className="text-2xl font-black text-white uppercase tracking-tight italic">
                                The Problem
                            </h2>
                            <div className="h-1 w-12 bg-[#e8602c]" />
                        </div>
                        <p className="text-lg text-white/70 leading-relaxed font-medium">
                            Modern development cycles are plagued by a "DevOps Tax." Software engineers spend upwards of 30% of their time debugging CI/CD failures, fixating on linting errors, syntax bugs, and broken dependencies rather than building features.
                        </p>
                        <ul className="space-y-4">
                            {[
                                "Manual intervention slows down velocity",
                                "Context switching kills developer productivity",
                                "Trivial errors block critical deployments"
                            ].map((item, i) => (
                                <li key={i} className="flex items-center gap-3 text-sm text-white/50 font-bold uppercase tracking-wider">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#e8602c]" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </motion.div>

                    {/* Solution Section */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        className="space-y-8"
                    >
                        <div className="space-y-4">
                            <h2 className="text-2xl font-black text-white uppercase tracking-tight italic">
                                The Solution
                            </h2>
                            <div className="h-1 w-12 bg-white" />
                        </div>
                        <p className="text-lg text-white/70 leading-relaxed font-medium">
                            PhoenixCi is an autonomous healing agent that bridges the gap between failure and resolution. By leveraging LLMs and localized container verification, it detects, diagnoses, and repairs CI failures in real-time.
                        </p>
                        <div className="grid grid-cols-1 gap-4">
                            {[
                                { title: "Detect", desc: "Instantly identifies CI/CD pipeline bottlenecks." },
                                { title: "Heal", desc: "Generates precise patches for code failures." },
                                { title: "Verify", desc: "Validates fixes in Docker before committing." }
                            ].map((feat, i) => (
                                <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/10">
                                    <h3 className="text-sm font-black text-white uppercase mb-1">{feat.title}</h3>
                                    <p className="text-xs text-white/40 font-medium">{feat.desc}</p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>

                {/* Bottom Call to Action */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: 0.6 }}
                    className="mt-32 pt-16 border-t border-white/10 flex flex-col items-center gap-8"
                >
                    <Link
                        to="/dashboard"
                        className="group relative px-12 py-4 rounded-full overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-white transition-transform duration-500 group-hover:scale-110" />
                        <span className="relative z-10 text-black font-black uppercase tracking-widest text-sm">
                            Launch Dashboard
                        </span>
                    </Link>
                    <Link
                        to="/"
                        className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] hover:text-white transition-colors"
                    >
                        ← Return to Terminal
                    </Link>
                </motion.div>
            </main>
        </div>
    )
}

export default About
