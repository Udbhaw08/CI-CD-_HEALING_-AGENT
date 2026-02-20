import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import OrbitImages from './OrbitImages'
import arrowIcon from '../assets/images/back-arrow.png'
import img1 from '../assets/cards/pngegg6.png'
import img2 from '../assets/cards/pngegg.png'
import img3 from '../assets/cards/pngegg2.png'
import img4 from '../assets/cards/pngegg3).png'
import img5 from '../assets/cards/pngegg4.png'
import img6 from '../assets/cards/pngegg5).png'
import img7 from '../assets/cards/computer-science-courses-illustration-svg-download-png-6324046.webp'
import archImg from '../assets/cards/science-lab-computer-displaying-molecule-structure-Sv5EvCvW_t.webp'

gsap.registerPlugin(ScrollTrigger)

/* Dark 3D cards — matching follow.art curator cards */
interface CardData {
    name: string;
    role: string;
    location: string;
    avatar: string;
}

const cardData: CardData[] = [
    { name: 'Repo\nAnalyst', role: 'Exploration', location: 'Project Analysis', avatar: img1 },
    { name: 'Test\nRunner', role: 'Execution', location: 'Docker Sandbox', avatar: img2 },
    { name: 'Failure\nParser', role: 'Diagnostics', location: 'Log Analysis', avatar: img3 },
    { name: 'Fix\nPlanner', role: 'Heuristics', location: 'Strategy Engine', avatar: img4 },
    { name: 'Code\nEditor', role: 'Repair', location: 'LLM Integration', avatar: img5 },
    { name: 'Git\nOperator', role: 'Push', location: 'GitHub API', avatar: img6 },
    { name: 'System\nVerifier', role: 'Validation', location: 'Orchestrator', avatar: img7 },
    { name: 'System\nArchitecture', role: 'Blueprints', location: 'Protocol Layer', avatar: archImg },
]

const CardItem: React.FC<{ data: CardData }> = ({ data }) => (
    <div className="orbit-card">
        <div className="orbit-card__header">
            <div className="orbit-card__name">{data.name}</div>
        </div>
        <div className="orbit-card__role">
            <span className="orbit-card__role-label">{data.role}</span>
            <p className="orbit-card__location">{data.location}</p>
        </div>
        <div className="orbit-card__avatar">
            <img
                src={data.avatar}
                alt={data.name}
                className="orbit-card__avatar-img"
                draggable={false}
                loading="lazy"
                decoding="async"
            />
        </div>
    </div>
)

const Hero: React.FC = () => {
    const sectionRef = useRef<HTMLElement>(null)
    const textRef = useRef<HTMLDivElement>(null)
    const [isMobile, setIsMobile] = React.useState(window.innerWidth < 768)

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768)
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    return (
        <section
            ref={sectionRef}
            className="relative h-screen w-full overflow-hidden"
            style={{ backgroundColor: 'var(--color-bg)' }}
        >
            {/* ========== HERO TEXT — shifted UP, stretches tall ========== */}
            <div
                ref={textRef}
                className="absolute top-0 left-0 right-0 select-none z-[15]"
                style={{ pointerEvents: 'none', paddingTop: isMobile ? '120px' : '80px' }}
            >
                <div className="w-full overflow-hidden">
                    {/* Line 1: PHOENIX */}
                    <div className="hero-title flex justify-center overflow-hidden">
                        {'PHOENIX'.split('').map((letter, i) => (
                            <motion.span
                                key={`p-${i}`}
                                className="inline-block pointer-events-auto cursor-default"
                                initial={{ y: '120%', opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{
                                    duration: 1.1,
                                    delay: 0.2 + i * 0.04,
                                    ease: [0.215, 0.61, 0.355, 1],
                                }}
                                whileHover={{
                                    y: -15,
                                    scale: 1.08,
                                    color: '#ffffff',
                                    textShadow: '0 0 40px rgba(255,255,255,0.3)',
                                    transition: { duration: 0.15, ease: 'easeOut' },
                                }}
                            >
                                {letter}
                            </motion.span>
                        ))}
                    </div>

                    {/* Line 2: CI */}
                    <div className="hero-title flex justify-center overflow-hidden">
                        {'CI'.split('').map((letter, i) => (
                            <motion.span
                                key={`c-${i}`}
                                className="inline-block pointer-events-auto cursor-default"
                                initial={{ y: '120%', opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{
                                    duration: 1.1,
                                    delay: 0.5 + i * 0.04,
                                    ease: [0.215, 0.61, 0.355, 1],
                                }}
                                whileHover={{
                                    y: -15,
                                    scale: 1.08,
                                    color: '#ffffff',
                                    textShadow: '0 0 40px rgba(255,255,255,0.3)',
                                    transition: { duration: 0.15, ease: 'easeOut' },
                                }}
                            >
                                {letter}
                            </motion.span>
                        ))}
                    </div>
                </div>
            </div>

            {/* ========== ORBIT CARDS — shifted slightly upward ========== */}
            <div className={`absolute inset-0 flex items-center justify-center z-[20] ${isMobile ? 'translate-y-8' : '-translate-y-12'}`}>
                <div className="w-full max-w-[1200px]">
                    <OrbitImages
                        shape="ellipse"
                        radiusX={isMobile ? 180 : 520}
                        radiusY={isMobile ? 80 : 120}
                        rotation={-10}
                        duration={isMobile ? 8 : 12}
                        itemWidth={isMobile ? 140 : 260}
                        itemHeight={isMobile ? 200 : 380}
                        responsive={true}
                        direction="normal"
                        fill
                        showPath={false}
                        paused={false}
                    >
                        {cardData.map((card, i) => (
                            <CardItem key={i} data={card} />
                        ))}
                    </OrbitImages>
                </div>
            </div>

            {/* ========== Bottom Bar — Tagline ========== */}
            <div className="absolute bottom-0 left-0 right-0 px-8 md:px-12 pb-12 flex items-end justify-between z-30">
                <div className="flex items-end gap-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1.8, duration: 0.8, ease: "easeOut" }}
                    >
                        <p
                            className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight tracking-tight"
                            style={{ color: 'var(--color-text)', fontFamily: 'var(--font-primary)' }}
                        >
                            Nexus of
                            <br />
                            DevOps and
                            <br />
                            Automation
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 20, scale: 0.8, rotate: 0 }}
                        animate={{ opacity: 1, x: -10, scale: 1, rotate: -45 }}
                        transition={{ delay: 2.1, duration: 0.8, ease: "easeOut" }}
                    >
                        <img
                            src={arrowIcon}
                            alt="Next page"
                            className="w-12 h-12 md:w-16 md:h-16 object-contain brightness-0 invert"
                        />
                    </motion.div>
                </div>
            </div>

            {/* ========== Right Join Button — Lower and MASSIVE container ========== */}
            <div className="absolute bottom-12 left-0 right-0 flex justify-end px-8 md:px-12 z-30 pointer-events-none">
                <motion.div
                    className="pointer-events-auto"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 2.0, duration: 0.8, ease: "easeOut" }}
                >
                    <motion.button
                        className="flex items-center gap-6 px-12 py-5 cursor-pointer shadow-xl rounded-full"
                        style={{
                            backgroundColor: 'var(--color-dark)',
                            color: '#ffffff',
                        }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                    >
                        <span className="text-xl font-semibold tracking-wide">Join</span>
                        <svg width="24" height="24" viewBox="0 0 26 26" fill="none">
                            <circle cx="13" cy="13" r="12" stroke="currentColor" strokeWidth="1.5" />
                            <path d="M10 8L16 13L10 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </motion.button>
                </motion.div>
            </div>
        </section>
    )
}

export default Hero
