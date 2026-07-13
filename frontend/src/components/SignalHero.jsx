const NOISE_DOTS = [
  { x: 60, y: 70, r: 3, o: 0.5 },
  { x: 95, y: 140, r: 4, o: 0.65 },
  { x: 70, y: 220, r: 3.2, o: 0.4 },
  { x: 110, y: 280, r: 3.6, o: 0.55 },
  { x: 140, y: 60, r: 2.6, o: 0.45 },
  { x: 150, y: 190, r: 4.2, o: 0.7 },
  { x: 180, y: 110, r: 3, o: 0.5 },
  { x: 200, y: 260, r: 3.4, o: 0.6 },
  { x: 210, y: 50, r: 2.8, o: 0.4 },
  { x: 60, y: 310, r: 2.6, o: 0.45 },
  { x: 170, y: 300, r: 3, o: 0.5 },
  { x: 120, y: 40, r: 3.2, o: 0.55 },
];

const COLS = [380, 430, 480, 530, 580];
const ROWS = [70, 145, 220, 295];
const SWEEP_SPAN = 560; // 600 - 40
const SWEEP_DURATION = 5; // seconds

const GRID_DOTS = COLS.flatMap((x, colIndex) =>
  ROWS.map((y, rowIndex) => {
    const delay = ((x - 40) / SWEEP_SPAN) * SWEEP_DURATION;
    return { x, y, colIndex, rowIndex, delay };
  })
);

const ANOMALIES = [
  { x: 455, y: 35, delay: ((455 - 40) / SWEEP_SPAN) * SWEEP_DURATION },
  { x: 505, y: 330, delay: ((505 - 40) / SWEEP_SPAN) * SWEEP_DURATION },
];

const NOISE_VARIANTS = ["float-a", "float-b", "float-c"];

export function SignalHero({ className = "" }) {
  return (
    <svg
      className={`signal-hero ${className}`}
      viewBox="0 0 640 360"
      role="img"
      aria-label="Illustration : des données brutes désordonnées s'organisent en une structure claire, avec deux anomalies mises en évidence"
    >
      <defs>
        <linearGradient id="sweepGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--structure)" stopOpacity="0" />
          <stop offset="50%" stopColor="var(--structure)" stopOpacity="0.9" />
          <stop offset="100%" stopColor="var(--structure)" stopOpacity="0" />
        </linearGradient>
        <filter id="sweepBlur" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <g className="corr-lines">
        <line x1="380" y1="70" x2="530" y2="220" />
        <line x1="430" y1="295" x2="580" y2="145" />
      </g>

      <g className="noise-dots">
        {NOISE_DOTS.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={d.r}
            className={NOISE_VARIANTS[i % NOISE_VARIANTS.length]}
            style={{ "--o": d.o, animationDelay: `${-(i * 0.6)}s` }}
          />
        ))}
      </g>

      <g className="grid-dots">
        {GRID_DOTS.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={4}
            style={{ animationDelay: `${d.delay}s` }}
          />
        ))}
      </g>

      <g className="anomaly-dots">
        {ANOMALIES.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={6} style={{ animationDelay: `${d.delay * 0.4}s` }} />
        ))}
      </g>

      <g className="sweep">
        <rect x="38" y="15" width="16" height="330" fill="url(#sweepGradient)" filter="url(#sweepBlur)" opacity="0.6" />
        <rect x="43.5" y="15" width="2" height="330" fill="var(--structure)" opacity="0.9" />
      </g>
    </svg>
  );
}
