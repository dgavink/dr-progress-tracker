interface Props {
  percent: number; // actual progress 0-100
  expected: number; // where the plan says you should be today, 0-100
  target: number; // percent due by the interim presentation
}

const R = 84;
const C = 2 * Math.PI * R;
const pt = (pct: number, r: number) => {
  const a = (pct / 100) * 2 * Math.PI - Math.PI / 2;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)] as const;
};

export default function Ring({ percent, expected, target }: Props) {
  const [x1, y1] = pt(expected, R - 11);
  const [x2, y2] = pt(expected, R + 11);
  const [tx1, ty1] = pt(target, R - 6);
  const [tx2, ty2] = pt(target, R + 6);

  return (
    <svg className="ring" viewBox="0 0 200 200" role="img" aria-label={`${percent.toFixed(0)}% done. The plan expects ${expected.toFixed(0)}% by today and ${target}% by the interim presentation.`}>
      <defs>
        <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6eedb" />
          <stop offset="1" stopColor="#d8c79f" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r={R} className="ring-track" />
      <circle
        cx="100" cy="100" r={R}
        className="ring-arc"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - Math.min(100, percent) / 100)}
        style={{ ['--ring-full' as string]: C }}
        transform="rotate(-90 100 100)"
      />
      <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} className="ring-target" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} className="ring-expected" />
      <text x="100" y="104" textAnchor="middle" className="ring-num">{percent.toFixed(0)}%</text>
      <text x="100" y="128" textAnchor="middle" className="ring-sub">done</text>
    </svg>
  );
}
