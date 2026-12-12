import { useId } from 'react';

/** A live, animated retina: blood flowing through the vessels, a pulsing optic disc and a scan sweep that flags suspected lesions. Decorative only. */
export default function RetinaLive({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const vessels = [
    'M290 185 C250 120 200 80 120 70',
    'M290 185 C260 140 230 110 190 52',
    'M290 185 C250 250 210 300 130 332',
    'M290 185 C270 240 250 290 222 352',
    'M290 185 C230 175 180 160 80 150',
    'M290 185 C230 200 170 215 70 245',
    'M200 100 C170 95 150 85 130 60',
    'M170 290 C150 300 140 315 120 330',
  ];
  const lesions: [number, number, number][] = [[150, 130, 0], [235, 290, 1.6], [110, 235, 3.1], [205, 215, 4.4]];
  return (
    <svg className={`retina ${className ?? ''}`} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-bg`} cx="46%" cy="50%" r="58%">
          <stop offset="0" stopColor="#6b2a17" />
          <stop offset=".6" stopColor="#2c120b" />
          <stop offset="1" stopColor="#0a0403" />
        </radialGradient>
        <radialGradient id={`${id}-disc`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe9c4" />
          <stop offset="1" stopColor="#e9dcbc" stopOpacity=".15" />
        </radialGradient>
        <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f5f4ed" stopOpacity="0" />
          <stop offset="1" stopColor="#f5f4ed" stopOpacity=".28" />
        </linearGradient>
        <clipPath id={`${id}-clip`}><circle cx="200" cy="200" r="190" /></clipPath>
      </defs>
      <circle cx="200" cy="200" r="190" fill={`url(#${id}-bg)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <ellipse className="retina-macula" cx="160" cy="205" rx="26" ry="26" />
        <g className="retina-vessels" fill="none" strokeLinecap="round">
          {vessels.map((d, i) => <path key={`b${i}`} className="retina-vessel" d={d} />)}
          {vessels.map((d, i) => <path key={`f${i}`} className="retina-flow" d={d} style={{ animationDelay: `${(i % 4) * -0.7}s` }} />)}
        </g>
        <ellipse className="retina-disc" cx="290" cy="185" rx="32" ry="38" fill={`url(#${id}-disc)`} />
        <g className="retina-sweep">
          <path d="M200 200 L390 200 A190 190 0 0 0 355 90 Z" fill={`url(#${id}-sweep)`} />
          <line x1="200" y1="200" x2="390" y2="200" stroke="#f5f4ed" strokeOpacity=".55" strokeWidth="1.5" />
        </g>
        {lesions.map(([x, y, delay], i) => (
          <g key={i} className="retina-lesion" style={{ animationDelay: `${delay}s` }}>
            <circle className="retina-ping" cx={x} cy={y} r="7" style={{ animationDelay: `${delay}s` }} />
            <circle cx={x} cy={y} r="3" />
          </g>
        ))}
      </g>
      <circle cx="200" cy="200" r="190" fill="none" stroke="#e9dcbc" strokeOpacity=".4" strokeWidth="2" />
    </svg>
  );
}
