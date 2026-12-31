export default function CodingPreparationArt() {
  return <div className="prep-illustration" aria-hidden="true">
    <svg viewBox="0 0 260 155">
      <defs><radialGradient id="prep-light"><stop stopColor="#2dd4bf" stopOpacity=".22"/><stop offset="1" stopColor="#2dd4bf" stopOpacity="0"/></radialGradient></defs>
      <ellipse cx="135" cy="85" rx="118" ry="70" fill="url(#prep-light)" stroke="none"/>
      <g fill="#172b29" stroke="#54b9a8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M75 116c3-25 15-38 34-42l22 2c17 6 27 18 31 40z"/>
        <path d="M108 74l-2-10c-9-8-9-27 0-35 11-10 28-7 34 5 5 10 2 25-6 33l-4 10"/>
        <path d="M101 44c9 0 16-5 20-13 4 9 12 14 20 16M108 76l12 13 11-13"/>
        <path d="M91 106l18 8 24-3M145 101l-12 10"/>
        <path d="M151 72h61l-12 43h-61z" fill="#1a3934"/>
        <path d="M61 117h161M80 124h124M142 115h58"/>
        <path d="M169 87l-6 6 4 5m18-11 4 5-6 6" fill="none"/>
        <path className="prep-cursor" d="M176 86l-4 14"/>
        <g className="prep-snippet" fill="none" opacity=".8"><rect x="24" y="40" width="52" height="27" rx="5"/><path d="M33 49l5 5-5 5m12 0h12"/></g>
        <g className="prep-snippet second" fill="none" opacity=".65"><rect x="181" y="24" width="53" height="27" rx="5"/><path d="M190 33h22m-22 8h14"/></g>
      </g>
    </svg>
  </div>;
}
