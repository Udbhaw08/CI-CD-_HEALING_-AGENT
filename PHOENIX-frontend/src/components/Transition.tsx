import { motion } from 'framer-motion'
import React from 'react'

interface TransitionProps {
    children: React.ReactNode
}

const Transition: React.FC<TransitionProps> = ({ children }) => {
    return (
        <>
            <motion.div
                className="fixed inset-0 z-[100] origin-top"
                style={{ backgroundColor: 'var(--color-bg)' }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 0 }}
                exit={{ scaleY: 1 }}
                transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            />
            <motion.div
                className="fixed inset-0 z-[100] origin-bottom"
                style={{ backgroundColor: 'var(--color-bg)' }}
                initial={{ scaleY: 1 }}
                animate={{ scaleY: 0 }}
                exit={{ scaleY: 0 }}
                transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            />
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: "easeInOut" }}
            >
                {children}
            </motion.div>
        </>
    )
}

export default Transition
