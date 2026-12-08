export function HollyCorner({ className = 'h-12 w-12', flip = false }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${flip ? '-scale-x-100' : ''}`}
      aria-hidden="true"
    >
      {/* Holly leaves */}
      <path
        d="M12 18C18 10 28 12 32 20C24 26 15 25 12 18Z"
        fill="#1c644c"
        stroke="#0b2b21"
        strokeWidth="1.2"
      />
      <path
        d="M22 36C14 30 15 20 24 18C30 26 29 33 22 36Z"
        fill="#164f3c"
        stroke="#0b2b21"
        strokeWidth="1.2"
      />
      {/* Gold accent leaf vein */}
      <path d="M15 19L29 20" stroke="#debc67" strokeWidth="0.9" opacity="0.65" />
      <path d="M23 33L24 21" stroke="#debc67" strokeWidth="0.9" opacity="0.65" />

      {/* Crimson berries */}
      <circle cx="24" cy="19" r="3.6" fill="#c3263a" />
      <circle cx="30" cy="23" r="3.4" fill="#a31b2d" />
      <circle cx="23" cy="25" r="3.2" fill="#d94153" />
      <circle cx="23" cy="18" r="1" fill="#fbe2e4" opacity="0.8" />
      <circle cx="29" cy="22" r="0.9" fill="#fbe2e4" opacity="0.8" />
    </svg>
  );
}
