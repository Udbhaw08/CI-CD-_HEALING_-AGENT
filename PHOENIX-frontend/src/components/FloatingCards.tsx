import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { gsap } from 'gsap'

// Import assets from cards folder
import card1 from '../assets/cards/pngegg.png'
import card2 from '../assets/cards/pngegg2.png'
import card3 from '../assets/cards/pngegg3).png'
import card4 from '../assets/cards/pngegg4.png'
import card5 from '../assets/cards/pngegg5).png'

interface CardData {
    id: number;
    title: string;
    role: string;
    location: string;
    avatar: string;
    initialPos: { x: string; y: string; rotate: number };
}

const cardData: CardData[] = [
    {
        id: 1,
        title: 'Repo Analyst\nDiscovery',
        role: 'Agent',
        location: 'Project Analysis',
        avatar: card1,
        initialPos: { x: '15%', y: '20%', rotate: -12 },
    },
    {
        id: 2,
        title: 'Test Runner\nExecution',
        role: 'Agent',
        location: 'Docker Environment',
        avatar: card2,
        initialPos: { x: '50%', y: '10%', rotate: 5 },
    },
    {
        id: 3,
        title: 'Failure Parser\nDiagnostics',
        role: 'Agent',
        location: 'Log Analysis',
        avatar: card3,
        initialPos: { x: '70%', y: '25%', rotate: -8 },
    },
    {
        id: 4,
        title: 'Fix Planner\nStrategy',
        role: 'Agent',
        location: 'Heuristic Engine',
        avatar: card4,
        initialPos: { x: '30%', y: '55%', rotate: 15 },
    },
    {
        id: 5,
        title: 'Code Editor\nRepair',
        role: 'Agent',
        location: 'LLM Integration',
        avatar: card5,
        initialPos: { x: '60%', y: '50%', rotate: -6 },
    },
]

interface FloatingCardProps {
    card: CardData;
    mousePos: { x: number; y: number };
}

const FloatingCard: React.FC<FloatingCardProps> = ({ card, mousePos }) => {
    const cardRef = useRef<HTMLDivElement>(null)
    const [isHovered, setIsHovered] = useState(false)

    // Mouse parallax — each card has unique depth multiplier
    const depth = card.id * 0.4 + 0.5
    const offsetX = mousePos.x * depth * 30
    const offsetY = mousePos.y * depth * 20

    useEffect(() => {
        if (!cardRef.current) return
        // Gentle floating animation
        gsap.to(cardRef.current, {
            y: `+=${8 + card.id * 3}`,
            duration: 2 + card.id * 0.3,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
        })
    }, [card.id])

    return (
        <motion.div
            ref={cardRef}
            className="absolute cursor-pointer"
            style={{
                left: card.initialPos.x,
                top: card.initialPos.y,
                zIndex: isHovered ? 50 : 10 + card.id,
            }}
            initial={{
                opacity: 0,
                scale: 0.6,
                rotate: card.initialPos.rotate,
                y: 80,
            }}
            animate={{
                opacity: 1,
                scale: 1,
                rotate: card.initialPos.rotate,
                x: offsetX,
                y: offsetY,
            }}
            transition={{
                opacity: { duration: 0.8, delay: 0.8 + card.id * 0.15 },
                scale: { duration: 0.8, delay: 0.8 + card.id * 0.15 },
                x: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
                y: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
            }}
            whileHover={{
                scale: 1.08,
                rotate: 0,
                zIndex: 50,
                transition: { duration: 0.3 },
            }}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
        >
            <div
                className="w-[160px] md:w-[200px] rounded-xl overflow-hidden"
                style={{
                    backgroundColor: '#111',
                    border: '1px solid rgba(255,255,255,0.06)',
                    boxShadow: isHovered
                        ? '0 25px 60px rgba(0,0,0,0.6), 0 0 30px var(--color-accent-glow)'
                        : '0 15px 40px rgba(0,0,0,0.4)',
                    transition: 'box-shadow 0.4s ease',
                }}
            >
                {/* Card Header */}
                <div className="p-4 pb-3">
                    <h3
                        className="text-base md:text-lg font-bold leading-tight whitespace-pre-line"
                        style={{ color: 'var(--color-text)' }}
                    >
                        {card.title}
                    </h3>
                </div>

                {/* Card Avatar Section */}
                <div className="px-4 pb-2">
                    <div className="flex items-center gap-2">
                        <span
                            className="text-xs font-medium uppercase tracking-wider"
                            style={{ color: 'var(--color-accent)' }}
                        >
                            {card.role}
                        </span>
                    </div>
                    <p
                        className="text-[10px] tracking-wider mt-1"
                        style={{ color: 'var(--color-text-muted)' }}
                    >
                        {card.location}
                    </p>
                </div>

                {/* Card Footer with Avatar */}
                <div className="px-4 pb-4 pt-2 flex items-center gap-3">
                    <div
                        className="w-10 h-10 rounded-md flex items-center justify-center overflow-hidden"
                        style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                    >
                        <img
                            src={card.avatar}
                            alt={card.title}
                            className="w-full h-full object-contain p-1"
                        />
                    </div>
                    <div className="flex-1">
                        <div
                            className="h-[2px] rounded-full"
                            style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                        >
                            <motion.div
                                className="h-full rounded-full"
                                style={{ backgroundColor: 'var(--color-accent)' }}
                                initial={{ width: '0%' }}
                                animate={{ width: isHovered ? '100%' : '60%' }}
                                transition={{ duration: 0.5 }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    )
}

interface FloatingCardsProps {
    mousePos: { x: number; y: number };
}

const FloatingCards: React.FC<FloatingCardsProps> = ({ mousePos }) => {
    return (
        <div className="absolute inset-0 z-20 pointer-events-auto">
            {cardData.map((card) => (
                <FloatingCard
                    key={card.id}
                    card={card}
                    mousePos={mousePos}
                />
            ))}
        </div>
    )
}

export default FloatingCards
