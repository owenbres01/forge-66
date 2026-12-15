import { useRef, useState, type ReactNode } from "react";
import { fileToDataUrl } from "./media";
import { formatWeight } from "./logic";
import type { MainTab } from "./view";

export function DayRing({ day }: { day: number }) {
  const radius = 46;
  const circ = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, day / 66));
  return (
    <svg className="ring" viewBox="0 0 120 120" aria-hidden="true">
      <circle className="ring-track" cx="60" cy="60" r={radius} />
      <circle className="ring-value" cx="60" cy="60" r={radius} strokeDasharray={`${circ * pct} ${circ}`} />
      <text className="ring-day" x="60" y="56" textAnchor="middle">
        {day}
      </text>
      <text className="ring-sub" x="60" y="76" textAnchor="middle">
        / 66
      </text>
    </svg>
  );
}

export function Aura({ tone, image, letter }: { tone: string; image?: string; letter: string }) {
  return (
    <div className={`aura tone-${tone}`}>
      <div className="aura-spin" />
      <div className="aura-spin aura-spin-2" />
      <div className="sparks" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="aura-core">{image ? <img src={image} alt="" /> : <span>{letter}</span>}</div>
    </div>
  );
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  return (
    <div className="modal-back" onClick={onClose} role="presentation">
      <div className="modal" role="dialog" aria-label={title} onClick={(event) => event.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function Sheet({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={onClose} role="presentation">
      <div className="sheet" role="dialog" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="btn small ghost" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function BackButton({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" className="back" onClick={onBack}>
      <span aria-hidden="true">‹</span> {label}
    </button>
  );
}

export function WeightChart({ points, unit }: { points: { date: string; value: number }[]; unit: string }) {
  if (points.length === 0) return <p className="muted">Log a weighed set to draw the chart.</p>;
  const width = 320;
  const height = 168;
  const pad = 26;
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const coords = points.map((point, index) => {
    const x = pad + (points.length === 1 ? (width - pad * 2) / 2 : (index / (points.length - 1)) * (width - pad * 2));
    const y = 18 + (1 - (point.value - min) / span) * (height - 46);
    return { ...point, x, y };
  });
  const path = coords.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Top weight over time in ${unit}`}>
      <path d={path} className="chart-line" />
      {coords.map((point) => (
        <circle key={`${point.date}-${point.x}`} cx={point.x} cy={point.y} r="3.5" className="chart-dot" />
      ))}
      <text x={pad} y="14" className="chart-label">
        {formatWeight(max)} {unit}
      </text>
      <text x={coords[0].x} y={height - 4} className="chart-label">
        {coords[0].date.slice(5)}
      </text>
      <text x={coords[coords.length - 1].x} y={height - 4} textAnchor="end" className="chart-label">
        {coords[coords.length - 1].date.slice(5)}
      </text>
    </svg>
  );
}

export function ImageButton({ label, onPick }: { label: string; onPick: (dataUrl: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="upload-actions">
      <button type="button" className="btn small ghost" onClick={() => ref.current?.click()}>
        {label}
      </button>
      <input
        ref={ref}
        hidden
        type="file"
        accept="image/*"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void fileToDataUrl(file).then(onPick).catch((reason: unknown) => {
            setError(reason instanceof Error ? reason.message : "Could not use that image.");
          });
        }}
      />
      {error && <p className="error">{error}</p>}
    </div>
  );
}

const TABS: { id: MainTab; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "stats", label: "Stats" },
  { id: "journal", label: "Journal" },
  { id: "tools", label: "Tools" },
  { id: "settings", label: "Settings" },
];

export function BottomNav({ current, onChange }: { current: MainTab; onChange: (tab: MainTab) => void }) {
  return (
    <nav className="nav" aria-label="Primary">
      {TABS.map((tab) => (
        <button key={tab.id} type="button" className={current === tab.id ? "on" : ""} data-testid={`nav-${tab.id}`} onClick={() => onChange(tab.id)}>
          <NavIcon name={tab.id} />
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}

function NavIcon({ name }: { name: MainTab }) {
  const paths: Record<MainTab, string> = {
    home: "M4 10.8 12 4l8 6.8V20a1 1 0 0 1-1 1h-5.2v-5.4H10.2V21H5a1 1 0 0 1-1-1z",
    stats: "M4 19V11h3.2v8zm6.2 0V5h3.2v14zm6.4 0v-6H20v6z",
    journal: "M6 3.5h9.2A2.8 2.8 0 0 1 18 6.3V20.5H8.2A2.2 2.2 0 0 1 6 18.3z M9 8h6M9 12h6",
    tools: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zm.8 4.2V12l3.2 2",
    settings: "M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z M4.8 12h2.1M17.1 12h2.1M12 4.8v2.1M12 17.1v2.1M6.8 6.8l1.5 1.5M15.7 15.7l1.5 1.5M17.2 6.8l-1.5 1.5M8.3 15.7l-1.5 1.5",
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
