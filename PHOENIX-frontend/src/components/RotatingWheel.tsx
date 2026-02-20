import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'

interface RotatingWheelProps {
    className?: string;
}

const RotatingWheel: React.FC<RotatingWheelProps> = ({ className = '' }) => {
    const wheelRef = useRef<HTMLDivElement>(null)
    const outerRingRef = useRef<SVGGElement>(null)
    const innerRingRef = useRef<SVGGElement>(null)
    const tickGroupRef = useRef<SVGGElement>(null)

    useEffect(() => {
        const ctx = gsap.context(() => {
            gsap.to(outerRingRef.current, {
                rotation: 360,
                duration: 30,
                repeat: -1,
                ease: 'none',
                transformOrigin: '50% 50%',
            })

            gsap.to(innerRingRef.current, {
                rotation: -360,
                duration: 20,
                repeat: -1,
                ease: 'none',
                transformOrigin: '50% 50%',
            })

            gsap.to(tickGroupRef.current, {
                rotation: 360,
                duration: 45,
                repeat: -1,
                ease: 'none',
                transformOrigin: '50% 50%',
            })
        }, wheelRef)

        return () => ctx.revert()
    }, [])

    const outerTicks = Array.from({ length: 72 }, (_, i) => i * 5)
    const innerTicks = Array.from({ length: 36 }, (_, i) => i * 10)

    return (
        <div ref={wheelRef} className={`absolute ${className}`}>
            <svg
                viewBox="0 0 800 800"
                fill="none"
                className="w-full h-full"
                style={{ opacity: 0.12 }}
            >
                {/* Outer Ring */}
                <g ref={outerRingRef}>
                    <circle cx="400" cy="400" r="380" stroke="white" strokeWidth="0.5" />
                    <circle cx="400" cy="400" r="370" stroke="white" strokeWidth="0.3" strokeDasharray="2 4" />

                    {outerTicks.map((angle) => (
                        <line
                            key={`outer-${angle}`}
                            x1="400" y1="20"
                            x2="400" y2={angle % 15 === 0 ? '40' : '30'}
                            stroke="white"
                            strokeWidth={angle % 15 === 0 ? '0.8' : '0.3'}
                            transform={`rotate(${angle} 400 400)`}
                        />
                    ))}

                    {[0, 90, 180, 270].map((angle, i) => (
                        <text
                            key={`label-${angle}`}
                            x="400" y="55"
                            fill="white"
                            fontSize="8"
                            fontFamily="var(--font-primary)"
                            textAnchor="middle"
                            transform={`rotate(${angle} 400 400)`}
                            style={{ letterSpacing: '0.1em' }}
                        >
                            {['N', 'E', 'S', 'W'][i]}
                        </text>
                    ))}
                </g>

                {/* Middle Ring */}
                <circle cx="400" cy="400" r="300" stroke="white" strokeWidth="0.3" />

                {/* Inner Ring Group */}
                <g ref={innerRingRef}>
                    <circle cx="400" cy="400" r="250" stroke="white" strokeWidth="0.5" opacity="0.6" />
                    <circle cx="400" cy="400" r="240" stroke="white" strokeWidth="0.3" strokeDasharray="4 8" opacity="0.4" />

                    {innerTicks.map((angle) => (
                        <line
                            key={`inner-${angle}`}
                            x1="400" y1="150"
                            x2="400" y2={angle % 30 === 0 ? '170' : '160'}
                            stroke="white"
                            strokeWidth={angle % 30 === 0 ? '0.6' : '0.3'}
                            opacity="0.5"
                            transform={`rotate(${angle} 400 400)`}
                        />
                    ))}
                </g>

                {/* Innermost Circle */}
                <circle cx="400" cy="400" r="180" stroke="white" strokeWidth="0.3" strokeDasharray="1 6" />

                {/* Crosshairs */}
                <g ref={tickGroupRef}>
                    <line x1="400" y1="200" x2="400" y2="320" stroke="white" strokeWidth="0.3" />
                    <line x1="400" y1="480" x2="400" y2="600" stroke="white" strokeWidth="0.3" />
                    <line x1="200" y1="400" x2="320" y2="400" stroke="white" strokeWidth="0.3" />
                    <line x1="480" y1="400" x2="600" y2="400" stroke="white" strokeWidth="0.3" />

                    {[45, 135, 225, 315].map((angle) => (
                        <line
                            key={`diag-${angle}`}
                            x1="400" y1="220" x2="400" y2="300"
                            stroke="white" strokeWidth="0.2"
                            transform={`rotate(${angle} 400 400)`}
                        />
                    ))}

                    {[0, 60, 120, 180, 240, 300].map((angle) => (
                        <circle
                            key={`dot-${angle}`}
                            cx="400" cy="175" r="2"
                            fill="white" opacity="0.4"
                            transform={`rotate(${angle} 400 400)`}
                        />
                    ))}
                </g>

                {/* Center dot */}
                <circle cx="400" cy="400" r="3" fill="white" opacity="0.6" />
                <circle cx="400" cy="400" r="6" stroke="white" strokeWidth="0.5" opacity="0.3" />

                {/* Arc text */}
                <defs>
                    <path id="textArc" d="M 400 400 m -270 0 a 270 270 0 1 1 540 0 a 270 270 0 1 1 -540 0" />
                </defs>
                <text fill="white" fontSize="7" fontFamily="var(--font-primary)" letterSpacing="0.4em">
                    <textPath href="#textArc" startOffset="0%">
                        AUTONOMOUS · DEVOPS · AGENT · PIPELINE · DEPLOY · MONITOR · INTEGRATE · OPTIMIZE ·{' '}
                    </textPath>
                </text>
            </svg>
        </div>
    )
}

export default RotatingWheel
