/** A stylised retinal fundus photo: orange disc, optic disc, blood vessels and macula. Decorative only. */
export default function FundusArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="fa-bg" cx="46%" cy="50%" r="58%">
          <stop offset="0" stopColor="#F3A04C" />
          <stop offset=".55" stopColor="#D8612E" />
          <stop offset="1" stopColor="#5E1A12" />
        </radialGradient>
        <radialGradient id="fa-disc" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFF0C2" />
          <stop offset="1" stopColor="#F2B35F" />
        </radialGradient>
        <clipPath id="fa-clip"><circle cx="200" cy="200" r="190" /></clipPath>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#fa-bg)" />
      <g clipPath="url(#fa-clip)" fill="none" stroke="#6E1A0E" strokeLinecap="round" opacity=".7">
        <path d="M290 185 C250 120 200 80 120 70" strokeWidth="5" />
        <path d="M290 185 C260 140 230 110 190 52" strokeWidth="4" />
        <path d="M290 185 C250 250 210 300 130 332" strokeWidth="5" />
        <path d="M290 185 C270 240 250 290 222 352" strokeWidth="4" />
        <path d="M290 185 C230 175 180 160 80 150" strokeWidth="3" />
        <path d="M290 185 C230 200 170 215 70 245" strokeWidth="3" />
      </g>
      <circle cx="160" cy="205" r="24" fill="#8F2F16" opacity=".55" />
      <ellipse cx="290" cy="185" rx="32" ry="38" fill="url(#fa-disc)" />
      <circle cx="200" cy="200" r="190" fill="none" stroke="#0B1119" strokeWidth="10" opacity=".55" />
    </svg>
  );
}
