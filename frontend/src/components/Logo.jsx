export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--deep)" />
      <line
        x1="16"
        y1="44"
        x2="48"
        y2="20"
        stroke="var(--deep-3)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="16" cy="44" r="5" fill="var(--structure)" />
      <circle cx="32" cy="32" r="5" fill="var(--structure)" />
      <circle cx="48" cy="20" r="6.5" fill="var(--signal)" />
    </svg>
  );
}

export function Logo({ size = 28, tone = "dark", className = "" }) {
  return (
    <span
      className={`logo ${className}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        color: tone === "light" ? "white" : "var(--ink)",
      }}
    >
      <LogoMark size={size} />
      <span
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 600,
          fontSize: size * 0.64,
          letterSpacing: "-0.02em",
        }}
      >
        DataHub
      </span>
    </span>
  );
}
