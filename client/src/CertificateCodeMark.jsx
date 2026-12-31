export default function CertificateCodeMark() {
  return <svg className="certificate-code-mark" viewBox="0 0 180 74" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 37h28l12-13h15m-55 30h27l15-10h13m-55-34h27l13 10h13 M117 20h13l13-10h27m-53 14h15l12 13h26m-53 7h13l15 10h25" opacity=".65"/>
      <rect x="63" y="5" width="54" height="62" rx="11"/>
      <path d="m80 24-8 9 8 9m20-18 8 9-8 9m-8-23-5 28"/>
      {[8,170].map(x=><g key={x}><circle cx={x} cy="10" r="2.5"/><circle cx={x} cy="37" r="2.5"/><circle cx={x} cy="54" r="2.5"/></g>)}
    </g>
  </svg>;
}
