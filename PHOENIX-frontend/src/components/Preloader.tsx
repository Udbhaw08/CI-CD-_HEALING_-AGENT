import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import paperLogo from '../assets/preloader/paper.png'
import bulbLogo from '../assets/preloader/light-bulb-outlined-hand-drawn-tool.png'
import flowerLogo from '../assets/preloader/flower-hand-drawn-symbol.png'

interface PreloaderProps {
    onComplete?: () => void;
}

const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
    const [progress, setProgress] = useState<number>(0)
    const [isVisible, setIsVisible] = useState<boolean>(true)
    const hasCompleted = useRef(false)

    const logos = [bulbLogo, flowerLogo, paperLogo]
    const currentIndex = Math.min(Math.floor((progress / 100) * logos.length), logos.length - 1)

    useEffect(() => {
        const interval = setInterval(() => {
            setProgress((prev: number) => {
                if (prev >= 100) {
                    clearInterval(interval)
                    if (!hasCompleted.current) {
                        hasCompleted.current = true
                        setTimeout(() => {
                            setIsVisible(false)
                            setTimeout(() => onComplete?.(), 600)
                        }, 600)
                    }
                    return 100
                }
                return prev + 1.8
            })
        }, 20) // Slightly faster interval
        return () => clearInterval(interval)
    }, [onComplete])

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    className="fixed inset-0 z-[200] flex flex-col items-center justify-center"
                    style={{ backgroundColor: '#e8602c' }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
                >
                    {/* Cinematic Logo Sequence */}
                    <div className="relative w-48 h-48 md:w-64 md:h-64 flex items-center justify-center">
                        <AnimatePresence>
                            <motion.img
                                key={currentIndex}
                                src={logos[currentIndex]}
                                alt="Loading icon"
                                className="absolute max-w-full max-h-full object-contain brightness-0 invert"
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{
                                    scale: 1,
                                    opacity: 1
                                }}
                                exit={{ scale: 1.5, opacity: 0 }}
                                transition={{
                                    type: 'spring',
                                    stiffness: 800,
                                    damping: 35,
                                }}
                            />
                        </AnimatePresence>
                    </div>

                    {/* Minimal Progress Bar */}
                    <div className="absolute bottom-24 w-64 h-[2px] overflow-hidden bg-black/10 rounded-full">
                        <motion.div
                            className="absolute left-0 top-0 h-full bg-black/40"
                            initial={{ width: '0%' }}
                            animate={{ width: `${Math.min(progress, 100)}%` }}
                            transition={{ duration: 0.1 }}
                        />
                    </div>

                    <div className="absolute top-6 left-6">
                        <motion.div
                            className="w-6 h-6 border-l border-t"
                            style={{ borderColor: 'rgba(255,255,255,0.4)' }}
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.3 }}
                        />
                    </div>
                    <div className="absolute bottom-6 right-6">
                        <motion.div
                            className="w-6 h-6 border-r border-b"
                            style={{ borderColor: 'rgba(255,255,255,0.4)' }}
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.3 }}
                        />
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default Preloader
