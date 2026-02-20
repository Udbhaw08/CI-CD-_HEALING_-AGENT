import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'

const Home = () => {
    return (
        <div
            className="relative theme-orange min-h-screen"
            style={{ backgroundColor: 'var(--color-bg)' }}
        >
            <Navbar />
            <Hero />
        </div>
    )
}

export default Home
