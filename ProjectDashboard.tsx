import { motion } from 'motion/react';

export function Logo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="#ffffff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        {/* Main box body */}
        <path d="M 15 45 L 85 45 L 80 90 L 20 90 Z" fill="#3b82f6" />
        
        {/* Box Lid/Flaps */}
        <path d="M 10 45 L 90 45 L 85 30 L 15 30 Z" fill="#60a5fa" />
        
        {/* Center fold line on lid */}
        <line x1="50" y1="30" x2="50" y2="45" />

        {/* Cute Face */}
        <circle cx="35" cy="65" r="5" fill="#ffffff" stroke="none" />
        <circle cx="65" cy="65" r="5" fill="#ffffff" stroke="none" />
        <path d="M 45 75 Q 50 82 55 75" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
