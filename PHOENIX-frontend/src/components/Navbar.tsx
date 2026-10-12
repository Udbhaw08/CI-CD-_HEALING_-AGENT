import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'

interface NavLink {
    name: string;
    path: string;
}

const navLinks: NavLink[] = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'About', path: '/about' },
    { name: 'Architecture', path: '/architecture' },
]

interface Theme {
    text: string;
    muted: string;
    joinBg: string;
    joinText: string;
    underline: string;
    hoverBg: string;
    hoverText: string;
}

const pageThemes: Record<string, Theme> = {
    '/': {
        text: '#ffffff',
        muted: 'rgba(255,255,255,0.65)',
        joinBg: '#0a0a0a',
        joinText: '#ffffff',
        underline: 'rgba(255,255,255,0.15)',
        hoverBg: '#ffffff',
        hoverText: '#e8602c' // Orange for Home
    },
    '/about': {
        text: '#ffffff',
        muted: 'rgba(255,255,255,0.65)',
        joinBg: '#0a0a0a',
        joinText: '#ffffff',
        underline: 'rgba(255,255,255,0.15)',
        hoverBg: '#ffffff',
        hoverText: '#e8602c'
    },
    '/architecture': {
        text: '#ffffff',
        muted: 'rgba(255,255,255,0.65)',
        joinBg: '#0a0a0a',
        joinText: '#ffffff',
        underline: 'rgba(255,255,255,0.15)',
        hoverBg: '#ffffff',
        hoverText: '#e8602c'
    },
    '/dashboard': {
        text: '#ffffff',
        muted: 'rgba(255,255,255,0.65)',
        joinBg: '#0a0a0a',
        joinText: '#ffffff',
        underline: 'rgba(255,255,255,0.15)',
        hoverBg: '#ffffff',
        hoverText: '#bc9398' // Pink for Dashboard
    },
}

const Navbar: React.FC = () => {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
    const location = useLocation()
    const theme = pageThemes[location.pathname] || pageThemes['/']

    // Unified background and accent logic using CSS variables
    const navBg = 'var(--navbar-bg)';
    const hoverAccent = 'var(--theme-accent)';

    return (
        <>
            <motion.nav
                className="fixed top-0 left-0 w-full z-[100] px-8 md:px-12 py-3 backdrop-blur-xl"
                style={{
                    backgroundColor: location.pathname === '/dashboard' ? 'rgba(188, 147, 152, 0.82)' : navBg,
                    backdropFilter: 'blur(24px) saturate(190%)',
                    WebkitBackdropFilter: 'blur(24px) saturate(190%)',
                }}
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: [0.215, 0.61, 0.355, 1] }}
            >
                {/* Full-width underline */}
                <div
                    className="absolute bottom-0 left-0 right-0 h-[1px]"
                    style={{ backgroundColor: theme.underline }}
                />

                <div className="flex items-center justify-between">
                    {/* Logo + Tagline — Left */}
                    <Link to="/" className="group flex-shrink-0" onClick={() => setIsMobileMenuOpen(false)}>
                        <motion.div
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: 'spring', stiffness: 400 }}
                        >
                            <span
                                className="text-sm font-bold tracking-tight uppercase block"
                                style={{ color: theme.text }}
                            >
                                PHOENIX.CI
                            </span>
                            <span
                                className="text-[10px] tracking-[0.12em] uppercase block mt-0"
                                style={{ color: theme.muted }}
                            >
                                Autonomous DevOps Agent
                            </span>
                        </motion.div>
                    </Link>

                    {/* Navigation Links — Center */}
                    <div className="hidden md:flex items-center gap-10 mx-auto">
                        {navLinks.map((link, index) => {
                            const isActive = location.pathname === link.path
                            return (
                                <motion.div
                                    key={link.name}
                                    initial={{ opacity: 0, y: -20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                        duration: 0.8,
                                        delay: 1.2 + index * 0.1,
                                        ease: [0.215, 0.61, 0.355, 1]
                                    }}
                                >
                                    <Link
                                        to={link.path}
                                        className="relative px-6 py-2.5 flex items-center justify-center transition-all duration-300"
                                        onMouseEnter={() => setHoveredIndex(index)}
                                        onMouseLeave={() => setHoveredIndex(null)}
                                    >
                                        {hoveredIndex === index && (
                                            <motion.div
                                                className="absolute inset-0"
                                                style={{ backgroundColor: theme.hoverBg }}
                                                layoutId="nav-hover-bg"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                transition={{
                                                    type: 'spring',
                                                    stiffness: 400,
                                                    damping: 30,
                                                }}
                                            />
                                        )}

                                        <motion.span
                                            className="text-base font-medium tracking-wide relative z-10"
                                            animate={{
                                                color: hoveredIndex === index
                                                    ? hoverAccent
                                                    : (isActive ? theme.text : theme.muted)
                                            }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {link.name}
                                        </motion.span>
                                    </Link>
                                </motion.div>
                            )
                        })}
                    </div>

                    {/* Login + Join — Right */}
                    <div className="hidden md:flex items-center gap-8 flex-shrink-0">
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 1.8, duration: 0.8 }}
                        >
                            <Link
                                to="#"
                                className="text-base font-medium tracking-wide"
                                style={{ color: theme.muted }}
                            >
                                Login
                            </Link>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 1.9, duration: 0.8 }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            <Link
                                to="#"
                                className="text-base font-semibold tracking-wide px-7 py-3 rounded-full"
                                style={{
                                    color: theme.joinText,
                                    backgroundColor: theme.joinBg,
                                }}
                            >
                                Join
                            </Link>
                        </motion.div>
                    </div>

                    {/* Mobile Menu Button */}
                    <motion.button
                        className="md:hidden flex flex-col gap-2 p-2 relative z-[110]"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        whileTap={{ scale: 0.9 }}
                    >
                        <motion.span
                            animate={{ rotate: isMobileMenuOpen ? 45 : 0, y: isMobileMenuOpen ? 10 : 0 }}
                            className="w-6 h-[1.5px] block origin-center"
                            style={{ backgroundColor: isMobileMenuOpen ? '#ffffff' : theme.text }}
                        />
                        <motion.span
                            animate={{ opacity: isMobileMenuOpen ? 0 : 1 }}
                            className="w-4 h-[1.5px] block ml-auto"
                            style={{ backgroundColor: theme.text }}
                        />
                        <motion.span
                            animate={{ rotate: isMobileMenuOpen ? -45 : 0, y: isMobileMenuOpen ? -9 : 0 }}
                            className="w-6 h-[1.5px] block origin-center"
                            style={{ backgroundColor: isMobileMenuOpen ? '#ffffff' : theme.text }}
                        />
                    </motion.button>
                </div>
            </motion.nav>

            {/* Mobile Menu Overlay */}
            <motion.div
                initial={{ opacity: 0, x: '100%' }}
                animate={{ opacity: isMobileMenuOpen ? 1 : 0, x: isMobileMenuOpen ? 0 : '100%' }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-0 z-[105] bg-black md:hidden flex flex-col items-center justify-center gap-10 shadow-2xl"
            >
                {navLinks.map((link, index) => (
                    <motion.div
                        key={`mobile-${link.name}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: isMobileMenuOpen ? 1 : 0, y: isMobileMenuOpen ? 0 : 20 }}
                        transition={{ delay: isMobileMenuOpen ? 0.3 + index * 0.1 : 0 }}
                    >
                        <Link
                            to={link.path}
                            className="text-4xl font-bold tracking-tight text-white hover:text-gray-400 transition-colors"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            {link.name}
                        </Link>
                    </motion.div>
                ))}

                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: isMobileMenuOpen ? 1 : 0, scale: isMobileMenuOpen ? 1 : 0.8 }}
                    transition={{ delay: 0.7 }}
                    className="mt-12 flex flex-col items-center gap-8"
                >
                    <Link to="#" className="text-xl text-gray-400" onClick={() => setIsMobileMenuOpen(false)}>Login</Link>
                    <Link
                        to="#"
                        className="text-2xl font-bold bg-white text-black px-12 py-4 rounded-full"
                        onClick={() => setIsMobileMenuOpen(false)}
                    >
                        Join Now
                    </Link>
                </motion.div>
            </motion.div>
        </>
    )
}

export default Navbar
