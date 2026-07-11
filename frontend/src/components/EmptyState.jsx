export function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-mark" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="40" height="40">
          <circle cx="14" cy="30" r="3.5" fill="var(--muted-dark)" opacity="0.6" />
          <circle cx="24" cy="18" r="3.5" fill="var(--muted-dark)" opacity="0.6" />
          <circle cx="34" cy="30" r="3.5" fill="var(--structure)" />
          <line x1="14" y1="30" x2="24" y2="18" stroke="var(--line)" strokeWidth="1.5" />
          <line x1="24" y1="18" x2="34" y2="30" stroke="var(--line)" strokeWidth="1.5" />
        </svg>
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
