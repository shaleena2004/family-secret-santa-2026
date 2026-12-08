export function WaxSealBadge({ className = 'h-14 w-14' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="27" fill="#881929" stroke="#debc67" strokeWidth="2" />
      <circle
        cx="32"
        cy="32"
        r="21"
        fill="#a31b2d"
        stroke="#f5eccf"
        strokeWidth="1.2"
        strokeDasharray="2.5 2.5"
      />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill="#f5eccf"
        fontSize="16"
        fontWeight="700"
        fontFamily="Playfair Display, Georgia, serif"
        letterSpacing="1"
      >
        SS
      </text>
    </svg>
  );
}
