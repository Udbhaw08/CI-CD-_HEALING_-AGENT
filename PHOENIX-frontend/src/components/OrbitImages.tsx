// Component created by Dominik Koch
// https://x.com/dominikkoch
// Modified: dynamic z-index for behind/front text depth effect

import React, { useMemo, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate, MotionValue } from 'framer-motion';
import './OrbitImages.css';

function generateEllipsePath(cx: number, cy: number, rx: number, ry: number): string {
    return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy}`;
}

function generateCirclePath(cx: number, cy: number, r: number): string {
    return generateEllipsePath(cx, cy, r, r);
}

interface OrbitItemProps {
    item: React.ReactNode;
    index: number;
    totalItems: number;
    path: string;
    itemWidth: number | string;
    itemHeight: number | string;
    rotation: number;
    progress: MotionValue<number>;
    fill: boolean;
}

function OrbitItem({ item, index, totalItems, path, itemWidth, itemHeight, rotation, progress, fill }: OrbitItemProps) {
    const itemOffset = fill ? (index / totalItems) * 100 : 0;

    const offsetDistance = useTransform(progress, (p: number) => {
        const offset = (((p + itemOffset) % 100) + 100) % 100;
        return `${offset}%`;
    });

    // All cards stay IN FRONT of text (z=25).
    // "Back" cards become nearly transparent so text shows through.
    const zIndex = 25;

    const cardScale = useTransform(progress, (p: number) => {
        const offset = (((p + itemOffset) % 100) + 100) % 100;
        const angle = (offset / 100) * Math.PI * 2;
        const depthVal = Math.sin(angle);
        return 0.8 + 0.25 * ((depthVal + 1) / 2);
    });

    const cardOpacity = useTransform(progress, (p: number) => {
        const offset = (((p + itemOffset) % 100) + 100) % 100;
        const angle = (offset / 100) * Math.PI * 2;
        const depthVal = Math.sin(angle);
        // Front = fully visible (1.0), Back = nearly transparent (0.12)
        return depthVal > 0 ? 1 : 0.12;
    });

    // Flip/twist at the sides: cards rotate on Y axis as they
    // move from front → side → back. cos gives us the side position.
    const cardRotateY = useTransform(progress, (p: number) => {
        const offset = (((p + itemOffset) % 100) + 100) % 100;
        const angle = (offset / 100) * Math.PI * 2;
        // cos: 1 at left side, -1 at right side, 0 at front/back
        const sideVal = Math.cos(angle);
        // Twist up to 70deg at the sides
        return sideVal * 70;
    });

    return (
        <motion.div
            className="orbit-item"
            initial={{ scale: 0.1, opacity: 0, y: 100 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            style={{
                width: itemWidth,
                height: itemHeight,
                offsetPath: `path("${path}")`,
                offsetRotate: '0deg',
                offsetAnchor: 'center center',
                offsetDistance,
                zIndex,
                scale: cardScale,
                opacity: cardOpacity,
            }}
            transition={{
                duration: 1.4,
                delay: 1.0 + index * 0.12,
                ease: [0.215, 0.61, 0.355, 1],
            }}
        >
            <motion.div
                style={{
                    transform: `rotate(${-rotation}deg)`,
                    rotateY: cardRotateY,
                    width: '100%',
                    height: '100%',
                    transformStyle: 'preserve-3d',
                }}
            >
                {item}
            </motion.div>
        </motion.div>
    );
}

interface OrbitImagesProps {
    images?: string[];
    children?: React.ReactNode;
    altPrefix?: string;
    shape?: 'circle' | 'ellipse';
    baseWidth?: number;
    radiusX?: number;
    radiusY?: number;
    radius?: number;
    rotation?: number;
    duration?: number;
    itemSize?: number;
    itemWidth?: number | string;
    itemHeight?: number | string;
    direction?: 'normal' | 'reverse';
    fill?: boolean;
    width?: number | string;
    height?: number | string;
    className?: string;
    showPath?: boolean;
    pathColor?: string;
    pathWidth?: number;
    easing?: string;
    paused?: boolean;
    centerContent?: React.ReactNode;
    responsive?: boolean;
}

export default function OrbitImages({
    images = [],
    children,
    altPrefix = 'Orbiting image',
    shape = 'ellipse',
    baseWidth = 1400,
    radiusX = 700,
    radiusY = 170,
    radius = 300,
    rotation = -8,
    duration = 40,
    itemSize = 64,
    itemWidth: itemWidthProp,
    itemHeight: itemHeightProp,
    direction = 'normal',
    fill = true,
    width = 100,
    height = 100,
    className = '',
    showPath = false,
    pathColor = 'rgba(0,0,0,0.1)',
    pathWidth = 2,
    easing = 'linear',
    paused = false,
    centerContent,
    responsive = false,
}: OrbitImagesProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);

    const itemWidth = itemWidthProp || itemSize;
    const itemHeight = itemHeightProp || itemSize;

    const designCenterX = baseWidth / 2;
    const designCenterY = baseWidth / 2;

    const path = useMemo(() => {
        switch (shape) {
            case 'circle':
                return generateCirclePath(designCenterX, designCenterY, radius);
            case 'ellipse':
            default:
                return generateEllipsePath(designCenterX, designCenterY, radiusX, radiusY);
        }
    }, [shape, designCenterX, designCenterY, radiusX, radiusY, radius]);

    useEffect(() => {
        if (!responsive || !containerRef.current) return;
        const updateScale = () => {
            if (containerRef.current) {
                setScale(containerRef.current.clientWidth / baseWidth);
            }
        };
        updateScale();
        const observer = new ResizeObserver(updateScale);
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [responsive, baseWidth]);

    const progress = useMotionValue<number>(0);

    useEffect(() => {
        if (paused) return;
        // @ts-ignore
        const controls = animate(progress as any, (direction === 'reverse' ? -100 : 100) as any, {
            duration,
            ease: easing as any,
            repeat: Infinity,
            repeatType: 'loop',
        } as any);
        return () => controls.stop();
    }, [progress, duration, easing, direction, paused]);

    const containerWidthVal = responsive ? '100%' : (typeof width === 'number' ? width : '100%');
    const containerHeightVal = responsive ? 'auto' : (typeof height === 'number' ? height : (typeof width === 'number' ? width : 'auto'));

    let items: React.ReactNode[];
    if (children) {
        items = Array.isArray(children) ? children : [children];
    } else {
        items = images.map((src, index) => (
            <img
                key={src}
                src={src}
                alt={`${altPrefix} ${index + 1}`}
                draggable={false}
                className="orbit-image"
            />
        ));
    }

    return (
        <div
            ref={containerRef}
            className={`orbit-container ${className}`}
            style={{
                width: containerWidthVal,
                height: containerHeightVal,
                aspectRatio: responsive ? '1 / 1' : undefined,
            }}
            aria-hidden="true"
        >
            <div
                className={responsive ? 'orbit-scaling-container orbit-scaling-container--responsive' : 'orbit-scaling-container'}
                style={{
                    width: responsive ? baseWidth : '100%',
                    height: responsive ? baseWidth : '100%',
                    transform: responsive ? `translate(-50%, -50%) scale(${scale})` : undefined,
                }}
            >
                <div
                    className="orbit-rotation-wrapper"
                    style={{ transform: `rotate(${rotation}deg)` }}
                >
                    {showPath && (
                        <svg
                            width="100%"
                            height="100%"
                            viewBox={`0 0 ${baseWidth} ${baseWidth}`}
                            className="orbit-path-svg"
                        >
                            <path d={path} fill="none" stroke={pathColor} strokeWidth={pathWidth / scale} />
                        </svg>
                    )}

                    {items.map((item, index) => (
                        <OrbitItem
                            key={index}
                            item={item}
                            index={index}
                            totalItems={items.length}
                            path={path}
                            itemWidth={itemWidth}
                            itemHeight={itemHeight}
                            rotation={rotation}
                            progress={progress}
                            fill={fill}
                        />
                    ))}
                </div>
            </div>

            {centerContent && (
                <div className="orbit-center-content">
                    {centerContent}
                </div>
            )}
        </div>
    );
}
