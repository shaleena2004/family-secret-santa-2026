import { motion } from 'framer-motion';

export function GiftBoxSvg({ isOpen = false, className = 'w-36 h-36' }) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft shadow */}
      <ellipse cx="90" cy="162" rx="56" ry="10" fill="#0B2B21" fillOpacity="0.14" />

      {/* Box base */}
      <rect x="34" y="72" width="112" height="84" rx="12" fill="#A31B2D" />
      <rect x="34" y="72" width="56" height="84" rx="12" fill="#881929" />

      {/* Vertical gold ribbon on base */}
      <rect x="80" y="72" width="20" height="84" fill="#DEBC67" />
      <rect x="80" y="72" width="10" height="84" fill="#D4A341" />

      {/* Animated lid */}
      <motion.g
        animate={
          isOpen
            ? { y: -22, rotate: -10, originX: '90px', originY: '66px' }
            : { y: [0, -3, 0] }
        }
        transition={
          isOpen
            ? { type: 'spring', stiffness: 180, damping: 14 }
            : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <rect x="26" y="48" width="128" height="28" rx="8" fill="#C3263A" />
        <rect x="26" y="48" width="64" height="28" rx="8" fill="#A31B2D" />
        <rect x="80" y="48" width="20" height="28" fill="#EAD69C" />

        {/* Bow loops */}
        <path
          d="M90 48C74 48 56 38 60 24C64 12 84 22 90 42Z"
          fill="#DEBC67"
          stroke="#A96D22"
          strokeWidth="1.5"
        />
        <path
          d="M90 48C106 48 124 38 120 24C116 12 96 22 90 42Z"
          fill="#EAD69C"
          stroke="#A96D22"
          strokeWidth="1.5"
        />
        <circle cx="90" cy="45" r="7" fill="#D4A341" stroke="#87501F" strokeWidth="1.5" />
      </motion.g>
    </svg>
  );
}
