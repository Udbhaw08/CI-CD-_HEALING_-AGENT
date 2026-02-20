import React from 'react';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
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
    const s = status.toUpperCase();

    const isPassed = s === 'PASSED' || s === 'FIXED';
    const isFailed = s === 'FAILED';
    const isPending = s === 'RUNNING' || s === 'QUEUED' || s === 'PENDING';
    const isIdle = s === 'IDLE';

    return (
        <div className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-tight border transition-all duration-300",
            isPassed && "bg-green-50 text-green-600 border-green-200 shadow-sm shadow-green-100",
            isFailed && "bg-red-50 text-red-600 border-red-200 shadow-sm shadow-red-100",
            isPending && "bg-gray-50 text-gray-500 border-gray-200 animate-pulse",
            isIdle && "bg-white text-gray-400 border-gray-200",
            className
        )}>
            {isPassed && <CheckCircle2 className="w-3.5 h-3.5" />}
            {isFailed && <XCircle className="w-3.5 h-3.5" />}
            {isPending && <Clock className="w-3.5 h-3.5" />}
            <span className="uppercase">{s}</span>
        </div>
    );
};
