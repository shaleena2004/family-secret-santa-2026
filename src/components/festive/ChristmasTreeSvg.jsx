export function ChristmasTreeSvg({ className = 'w-44 h-52' }) {
  return (
    <svg
      viewBox="0 0 220 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle ground glow */}
      <ellipse cx="110" cy="238" rx="68" ry="12" fill="#D4A341" fillOpacity="0.18" />

      {/* Trunk */}
      <rect x="96" y="200" width="28" height="34" rx="5" fill="#5F3720" />
      <rect x="100" y="200" width="8" height="34" rx="3" fill="#704120" />

      {/* Tree tiers */}
      <path d="M110 88L40 205H180L110 88Z" fill="#0B2B21" />
      <path d="M110 88L50 205H110V88Z" fill="#123E30" />

      <path d="M110 56L54 152H166L110 56Z" fill="#123E30" />
      <path d="M110 56L62 152H110V56Z" fill="#164F3C" />

      <path d="M110 30L68 102H152L110 30Z" fill="#164F3C" />
      <path d="M110 30L76 102H110V30Z" fill="#1C644C" />

      {/* Gold garland ribbons */}
      <path
        d="M84 85C100 94 122 94 136 84"
        stroke="#EAD69C"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="4 6"
      />
      <path
        d="M68 134C95 148 128 148 152 132"
        stroke="#EAD69C"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="5 7"
      />
      <path
        d="M54 185C90 201 135 201 168 183"
        stroke="#EAD69C"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="6 8"
      />

      {/* Ornaments */}
      <circle cx="95" cy="76" r="6" fill="#A31B2D" />
      <circle cx="126" cy="92" r="5.5" fill="#D4A341" />
      <circle cx="84" cy="126" r="6.5" fill="#D4A341" />
      <circle cx="132" cy="122" r="7" fill="#A31B2D" />
      <circle cx="108" cy="152" r="6" fill="#FAF6EE" />
      <circle cx="72" cy="176" r="7" fill="#A31B2D" />
      <circle cx="144" cy="174" r="7" fill="#D4A341" />
      <circle cx="112" cy="188" r="6" fill="#A31B2D" />

      {/* Star topper */}
      <path
        d="M110 6L115.6 18.6L129 20L118.8 29.2L121.8 42.6L110 35.6L98.2 42.6L101.2 29.2L91 20L104.4 18.6L110 6Z"
        fill="#E6C875"
        stroke="#A96D22"
        strokeWidth="1.5"
      />
    </svg>
  );
}
