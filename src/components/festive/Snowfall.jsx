import { useMemo } from 'react';
import { motion } from 'framer-motion';

export function Snowfall({ count = 22 }) {
  const flakes = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      left: `${(idx * 5.7 + 3) % 98}%`,
      size: 5 + (idx % 4) * 2.5,
      duration: 10 + (idx % 6) * 2.5,
      delay: (idx % 7) * 0.9,
      opacity: 0.25 + (idx % 4) * 0.14,
      isStar: idx % 4 === 0,
      isSnowflake: idx % 5 === 2,
    }));
  }, [count]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {flakes.map((flake) => (
        <motion.span
          key={flake.id}
          initial={{ y: -20, x: 0, opacity: 0, rotate: 0 }}
          animate={{
            y: ['0vh', '105vh'],
            x: [0, flake.id % 2 === 0 ? 22 : -22, 0],
            opacity: [0, flake.opacity, flake.opacity, 0],
            rotate: flake.isSnowflake || flake.isStar ? [0, 180, 360] : 0,
          }}
          transition={{
            duration: flake.duration,
            delay: flake.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{
            left: flake.left,
            width: flake.isSnowflake || flake.isStar ? 'auto' : flake.size,
            height: flake.isSnowflake || flake.isStar ? 'auto' : flake.size,
            fontSize: flake.isSnowflake || flake.isStar ? `${10 + (flake.id % 3) * 3}px` : undefined,
          }}
          className={
            flake.isSnowflake
              ? 'absolute top-0 text-champagne-300/80 drop-shadow-sm'
              : flake.isStar
                ? 'absolute top-0 text-champagne-400/80 drop-shadow-sm'
                : 'absolute top-0 rounded-full bg-champagne-200/90 shadow-sm'
          }
        >
          {flake.isSnowflake ? '❄' : flake.isStar ? '✦' : null}
        </motion.span>
      ))}
    </div>
  );
}
