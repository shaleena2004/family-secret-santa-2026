export function SantaSleighSvg({ className = 'h-16 w-48' }) {
  return (
    <svg
      viewBox="0 0 260 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Magic stardust trail */}
      <path
        d="M12 52C38 56 64 46 86 48"
        stroke="#debc67"
        strokeWidth="1.8"
        strokeDasharray="3 4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="18" cy="44" r="1.5" fill="#f5eccf" opacity="0.85" />
      <circle cx="34" cy="39" r="1.2" fill="#debc67" opacity="0.75" />
      <circle cx="52" cy="43" r="1.8" fill="#f5eccf" opacity="0.8" />

      {/* Sleigh */}
      <path
        d="M54 54H98C105 54 111 49 113 42"
        stroke="#debc67"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M62 47H96L101 34H74L68 28H56L62 47Z"
        fill="#a31b2d"
        stroke="#debc67"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Gift sack & Santa */}
      <circle cx="72" cy="27" r="6" fill="#d4a341" />
      <circle cx="85" cy="24" r="5" fill="#fbe2e4" />
      <path d="M80 21C81 15 89 15 90 21H80Z" fill="#c3263a" />
      <circle cx="91" cy="18" r="2" fill="#fffefb" />
      <path d="M79 29C79 25 91 25 91 34H79V29Z" fill="#c3263a" />

      {/* Reins */}
      <path
        d="M98 34C118 32 146 33 176 34"
        stroke="#debc67"
        strokeWidth="1"
        opacity="0.75"
      />

      {/* Reindeer 1 */}
      <g transform="translate(132 18)">
        <ellipse cx="18" cy="22" rx="10" ry="5.5" fill="#b87c4c" />
        <path d="M25 19L30 11L35 12L31 20Z" fill="#b87c4c" />
        <circle cx="35" cy="12" r="1.6" fill="#d94153" />
        <path d="M29 10L27 4M29 10L32 5" stroke="#ead69c" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M12 26L8 34M16 27L15 35M23 26L27 34" stroke="#8f5b34" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Lead Reindeer (Rudolph) */}
      <g transform="translate(184 14)">
        <ellipse cx="18" cy="22" rx="10.5" ry="5.5" fill="#c68652" />
        <path d="M26 19L31 11L36 12L32 20Z" fill="#c68652" />
        <circle cx="37" cy="12" r="2.2" fill="#e11d48" />
        <circle cx="37" cy="12" r="4" fill="#e11d48" opacity="0.28" />
        <path d="M30 10L28 3M30 10L34 4" stroke="#f5eccf" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M12 26L7 34M16 27L15 35M23 26L28 34" stroke="#8f5b34" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
