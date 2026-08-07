import './StatBar.css';

export function StatBar({ label, value, colorVar }: { label: string; value: number; colorVar: string }) {
  return (
    <div className="stat-bar">
      <div className="stat-bar-header">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="stat-bar-track">
        <div
          className="stat-bar-fill"
          style={{ width: `${value}%`, backgroundColor: `var(${colorVar})` }}
        />
      </div>
    </div>
  );
}
