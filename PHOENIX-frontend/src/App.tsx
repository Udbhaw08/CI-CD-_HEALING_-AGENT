import React from 'react'
import * as Router from 'react-router-dom'
import * as Motion from 'framer-motion'

import Home from './pages/Home'
import About from './pages/About'
import Architecture from './pages/Architecture'
import Dashboard from './pages/Dashboard'

import Preloader from './components/Preloader'

function App() {
    const location = Router.useLocation()
    const [isLoading, setIsLoading] = React.useState(true)

    const handleLoadingComplete = React.useCallback(() => {
        setIsLoading(false)
    }, [])

    // Centralized Theme Management
    React.useEffect(() => {
        const themeClass = location.pathname === '/dashboard' ? 'theme-pink' : 'theme-orange';
        document.body.classList.remove('theme-pink', 'theme-orange');
        document.body.classList.add(themeClass);
    }, [location.pathname]);

    return (
        <>
            {/* Preloader is at the top level to avoid transition interference */}
            <Preloader onComplete={handleLoadingComplete} />

            {/* Noise texture overlay for cinematic effect */}
            <div className="noise-overlay" />

            {!isLoading && (
                <Router.Routes location={location} key={location.pathname}>
                    <Router.Route path="/" element={<Home />} />
                    <Router.Route path="/about" element={<About />} />
                    <Router.Route path="/architecture" element={<Architecture />} />
                    <Router.Route path="/dashboard" element={<Dashboard />} />
                </Router.Routes>
            )}
        </>
    )
}

export default App
