const BULBS = [
  { color: '#d94153', glow: 'rgba(217, 65, 83, 0.75)', delay: '0s' },
  { color: '#debc67', glow: 'rgba(222, 188, 103, 0.85)', delay: '0.4s' },
  { color: '#499c7d', glow: 'rgba(73, 156, 125, 0.75)', delay: '0.8s' },
  { color: '#fff4d2', glow: 'rgba(255, 244, 210, 0.9)', delay: '1.2s' },
  { color: '#d94153', glow: 'rgba(217, 65, 83, 0.75)', delay: '1.6s' },
  { color: '#debc67', glow: 'rgba(222, 188, 103, 0.85)', delay: '0.2s' },
  { color: '#499c7d', glow: 'rgba(73, 156, 125, 0.75)', delay: '1.0s' },
  { color: '#fff4d2', glow: 'rgba(255, 244, 210, 0.9)', delay: '0.6s' },
  { color: '#d94153', glow: 'rgba(217, 65, 83, 0.75)', delay: '1.4s' },
  { color: '#debc67', glow: 'rgba(222, 188, 103, 0.85)', delay: '0.3s' },
  { color: '#499c7d', glow: 'rgba(73, 156, 125, 0.75)', delay: '0.9s' },
  { color: '#fff4d2', glow: 'rgba(255, 244, 210, 0.9)', delay: '1.5s' },
  { color: '#d94153', glow: 'rgba(217, 65, 83, 0.75)', delay: '0.5s' },
  { color: '#debc67', glow: 'rgba(222, 188, 103, 0.85)', delay: '1.1s' },
  { color: '#499c7d', glow: 'rgba(73, 156, 125, 0.75)', delay: '1.7s' },
  { color: '#fff4d2', glow: 'rgba(255, 244, 210, 0.9)', delay: '0.7s' },
];

export function ChristmasLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-20 w-full overflow-hidden select-none"
    >
      <div className="mx-auto flex max-w-6xl items-start justify-between px-3">
        {BULBS.map((bulb, index) => (
          <div
            key={index}
            className={`flex flex-col items-center ${index % 2 === 1 ? 'mt-0.5' : ''}`}
          >
            <span className="h-1.5 w-0.5 bg-forest-800/70" />
            <span
              className="h-2.5 w-2 rounded-full christmas-twinkle"
              style={{
                backgroundColor: bulb.color,
                boxShadow: `0 0 10px 2px ${bulb.glow}`,
                animationDelay: bulb.delay,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
