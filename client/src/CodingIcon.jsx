const paths = {
  back: <><path d="m14 6-6 6 6 6"/><path d="M8 12h12"/></>,
  expand: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></>,
  shrink: <><path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/></>,
  play: <path d="m8 5 11 7-11 7z"/>,
  bookmark: <path d="M6 4h12v17l-6-4-6 4z"/>,
};
export default function CodingIcon({name}) {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
