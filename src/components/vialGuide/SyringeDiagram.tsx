import { formatMeasurementNumber } from '@/lib/measurementMath';

export const fmt = (value: number, decimals = 2) => formatMeasurementNumber(value, decimals);

export function SyringeDiagram({ units, unitsPerMl }: { units: number | null; unitsPerMl: 40 | 100 }) {
  const top = 24;
  const height = 300;
  const fill = units == null ? 0 : Math.min(units / unitsPerMl, 1) * height;
  const step = unitsPerMl === 100 ? 10 : 4;
  const marks = Array.from({ length: unitsPerMl / step + 1 }, (_, i) => i * step);
  return (
    <svg viewBox="0 0 150 360" role="img" aria-label={units == null ? `${unitsPerMl}-unit syringe` : `Syringe filled to ${fmt(units, 1)} units`} className="h-72 w-auto">
      <rect x="44" y="4" width="36" height="20" rx="4" fill="#f97316" />
      <rect x="40" y={top} width="44" height={height} rx="6" fill="#f8fafc" stroke="#0f2f4a" strokeWidth="2" />
      {fill > 0 && <rect x="42" y={top + 1} width="40" height={fill} rx="4" fill="#14b8a6" opacity="0.35" />}
      {fill > 0 && <line x1="36" x2="88" y1={top + fill} y2={top + fill} stroke="#0f766e" strokeWidth="4" />}
      {marks.map((mark) => {
        const y = top + (mark / unitsPerMl) * height;
        return (
          <g key={mark}>
            <line x1="40" x2="56" y1={y} y2={y} stroke="#0f2f4a" strokeWidth="1.5" />
            {mark > 0 && <text x="94" y={y + 4} fontSize="13" fontWeight="700" fill="#0f2f4a">{mark}</text>}
          </g>
        );
      })}
      <rect x="54" y={top + height} width="16" height="16" fill="#cbd5e1" />
      <rect x="34" y={top + height + 16} width="56" height="8" rx="3" fill="#94a3b8" />
      <text x="62" y="356" textAnchor="middle" fontSize="11" fill="#475569">U-{unitsPerMl}</text>
    </svg>
  );
}
