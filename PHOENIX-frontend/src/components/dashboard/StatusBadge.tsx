import React from 'react';
import { CheckCircle2, XCircle, Loader2, MinusCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

type StatusKind = 'PASSED' | 'FAILED' | 'RUNNING' | 'QUEUED' | 'PENDING' | 'FIXED' | 'IDLE';

interface StatusBadgeProps {
    status: StatusKind | string;
    className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
    const s = (status || 'IDLE').toUpperCase();

    const isPassed = s === 'PASSED' || s === 'FIXED';
    const isFailed = s === 'FAILED';
    const isPending = s === 'RUNNING' || s === 'QUEUED' || s === 'PENDING';
    const isIdle = s === 'IDLE';

    return (
        <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 25, stiffness: 400 }}
            className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide backdrop-blur-md border transition-all duration-200 select-none",
                isPassed && "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 shadow-[0_2px_10px_rgba(16,185,129,0.15)]",
                isFailed && "bg-rose-500/10 text-rose-700 border-rose-500/30 shadow-[0_2px_10px_rgba(244,63,94,0.15)]",
                isPending && "bg-amber-500/10 text-amber-700 border-amber-500/30 shadow-[0_2px_10px_rgba(245,158,11,0.15)]",
                isIdle && "bg-black/[0.04] text-neutral-600 border-black/[0.08]",
                className
            )}
        >
            {isPassed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
            {isFailed && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
            {isPending && <Loader2 className="w-3.5 h-3.5 text-amber-600 animate-spin" />}
            {isIdle && <MinusCircle className="w-3.5 h-3.5 text-neutral-400" />}
            <span className="tracking-wider uppercase">{s}</span>
        </motion.div>
    );
};

