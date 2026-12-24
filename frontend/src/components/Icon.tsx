const P: Record<string, React.ReactNode> = {
  lib: (<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  pen: <path d="M4 20l1-4L16 5l3 3L8 19z" />,
  down: (<><path d="M12 3v12M7 10l5 5 5-5" /><path d="M5 21h14" /></>),
  info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>),
  logo: <path d="M3 6l4.5 12L12 6l4.5 12L21 6" />,
  search: (<><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></>),
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  alert: (<><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17v.5" /></>),
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  spark: <path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8z" />,
  regen: (<><path d="M20 12a8 8 0 11-2.3-5.7" /><path d="M20 4v5h-5" /></>),
  upload: (<><path d="M12 16V4M7 9l5-5 5 5" /><path d="M5 20h14" /></>),
  save: (<><path d="M5 4h11l3 3v13H5z" /><path d="M8 4v5h7V4M8 20v-6h8v6" /></>),
  gear: (<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>),
  plug: (<><path d="M9 7V3M15 7V3" /><path d="M6 7h12v4a6 6 0 01-12 0z" /><path d="M12 17v4" /></>),
  trash: (<><path d="M4 7h16M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></>),
  minus: <path d="M5 12h14" />,
  bucket: (<><path d="M5 12l7-7 7 7-7 7z" /><path d="M20 16c0 2-2 3-2 3s-2-1-2-3" /></>),
  pick: <path d="M14 4l6 6-3 1-7 7H6v-4l7-7z" />,
  hand: <path d="M8 12V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7a6 6 0 01-6 6H10a5 5 0 01-4-2l-2-3a1.5 1.5 0 012.3-1.8L8 14" />,
  undo: (<><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 010 12h-3" /></>),
  redo: (<><path d="M15 14l5-5-5-5" /><path d="M20 9H10a6 6 0 000 12h3" /></>),
  move: <path d="M5 3l13 8-6 1.5L9 19z" />,
  sel: <rect x="4" y="4" width="16" height="16" rx="1" strokeDasharray="3 3" />,
  shirt: <path d="M9 4c.8 1.6 5.2 1.6 6 0l5 3-2 4.5-2-.8V20H8v-9.3l-2 .8L4 7z" />,
  contrast: (<><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 010 16z" fill="currentColor" /></>),
  aup: <path d="M12 19V5M6 11l6-6 6 6" />,
  adown: <path d="M12 5v14M6 13l6 6 6-6" />,
  aleft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  aright: <path d="M5 12h14M13 6l6 6-6 6" />,
  motif: <path d="M12 3l4 4.5-4 4.5-4-4.5zM12 12l4 4.5-4 4.5-4-4.5zM3 12l2.5-2.8L8 12l-2.5 2.8zM16 12l2.5-2.8L21 12l-2.5 2.8z" />,
  knit: <path d="M4 4l4 5 4-5 4 5 4-5M4 10l4 5 4-5 4 5 4-5M4 16l4 5 4-5 4 5 4-5" />,
  person: (<><circle cx="12" cy="6" r="3" /><path d="M6 21v-5a6 6 0 0112 0v5" /></>),
  turntable: (<><ellipse cx="12" cy="12" rx="9" ry="4" /><path d="M15 18.5l-3-2.6 3-2.4" /></>),
  frame: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  inside: (<><path d="M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3" /><path d="M8 4c1 4 7 4 8 0M9.5 13h5M9.5 16h5" /></>),
  stretch: <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4M12 5v14" />,
  sun: (<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></>),
  moon: <path d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z" />,
  screen: (<><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M9 20h6M12 16v4" /></>),
  book: (<><path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z" /><path d="M9 8h6M9 12h6" /></>),
  panel: (<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M15 4v16" /></>),
};

export default function Icon({ n, size, sw }: { n: keyof typeof P | string; size?: number; sw?: number }) {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true" style={size ? { width: size, height: size, strokeWidth: sw } : sw ? { strokeWidth: sw } : undefined}>
      {P[n]}
    </svg>
  );
}
