"use client";
/* Cuộn len của một màu sợi. Vòng sợi vẽ bằng nét sáng tối chồng lên màu, nên màu nào cũng ra khối. */
import { useId } from "react";

const RINGS = [4, 8.5, 13, 17];

export default function YarnBall({ color, size = 44 }: { color: string; size?: number }) {
  const id = useId().replace(/[^\w-]/g, "");
  return (
    <svg className="yball" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <defs>
        <clipPath id={id + "c"}><circle cx="23" cy="22" r="18.5" /></clipPath>
        <clipPath id={id + "b"}><ellipse cx="23" cy="22" rx="20" ry="10.5" transform="rotate(38 23 22)" /></clipPath>
        <radialGradient id={id + "g"} cx=".34" cy=".26" r=".85"><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></radialGradient>
      </defs>
      <path d="M31 38c5 4 9.5 3.5 14.5 .5" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M31 39.2c5 4 9.5 3.5 14.5 .5" fill="none" stroke="#000" strokeOpacity=".28" strokeWidth=".7" strokeLinecap="round" />
      <g clipPath={`url(#${id}c)`}>
        <rect width="48" height="48" fill={color} />
        <g fill="none" transform="rotate(-42 23 22)">
          {RINGS.map((r) => <g key={r}><ellipse cx="23" cy="22" rx="19.5" ry={r} stroke="#000" strokeOpacity=".3" strokeWidth="1.1" /><ellipse cx="23" cy="22" rx="19.5" ry={r - 1.7} stroke="#fff" strokeOpacity=".26" strokeWidth="1" /></g>)}
        </g>
        <g clipPath={`url(#${id}b)`}>
          <rect width="48" height="48" fill={color} />
          <g fill="none" transform="rotate(38 23 22)">
            {[-9, -5.4, -1.8, 1.8, 5.4, 9].map((y) => <g key={y}><path d={`M2 ${22 + y} Q23 ${22 + y * 1.5} 44 ${22 + y}`} stroke="#000" strokeOpacity=".32" strokeWidth="1.1" /><path d={`M2 ${23.5 + y} Q23 ${23.5 + y * 1.5} 44 ${23.5 + y}`} stroke="#fff" strokeOpacity=".28" strokeWidth="1" /></g>)}
          </g>
        </g>
        <circle cx="23" cy="22" r="18.5" fill={`url(#${id}g)`} />
      </g>
      <circle cx="23" cy="22" r="18.5" fill="none" stroke="#000" strokeOpacity=".22" strokeWidth=".8" />
    </svg>
  );
}
