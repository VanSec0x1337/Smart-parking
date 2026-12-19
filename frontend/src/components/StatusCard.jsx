export default function StatusCard({ title, value, suffix, icon, subtitle, accent = 'blue', className = '' }) {
  return (
    <div className={`card status-card accent-${accent} ${className}`}>
      <div className="status-card-top">
        <div className="card-title">{title}</div>
        <div className="icon-badge">{icon}</div>
      </div>
      <div className="status-value">
        {value}
        {suffix && <span className="status-suffix">{suffix}</span>}
      </div>
      <div className="status-subtitle">{subtitle}</div>
    </div>
  );
}
