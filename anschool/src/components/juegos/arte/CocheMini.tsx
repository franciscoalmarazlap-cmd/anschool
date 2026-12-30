export function CocheMini({ color, tam = 34 }: { color: string; tam?: number }) {
  return (
    <svg width={tam} height={tam * 0.56} viewBox="0 0 50 28" aria-hidden="true">
      <defs>
        <linearGradient id="cmBrillo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <ellipse cx="25" cy="25.5" rx="20" ry="2.4" fill="#000" opacity="0.35" />
      <rect x="9" y="19" width="9" height="6" rx="2.5" fill="#0b0f1a" />
      <rect x="33" y="19" width="9" height="6" rx="2.5" fill="#0b0f1a" />
      <path d="M 2 19 Q 2 12 8 11 L 17 10 Q 21 3 27 3 L 33 3 Q 38 4 41 10 L 46 12 Q 49 14 48 19 Z" fill={color} stroke="#fff" strokeOpacity="0.5" strokeWidth="0.8" />
      <path d="M 2 19 Q 2 12 8 11 L 17 10 Q 21 3 27 3 L 33 3 Q 38 4 41 10 L 46 12 Q 49 14 48 19 Z" fill="url(#cmBrillo)" />
      <path d="M 20 10 Q 23 5 27 5 L 31 5 L 31 10 Z M 34 5 Q 37 6 38.5 10 L 34 10 Z" fill="#0f172a" opacity="0.88" />
      <path d="M 22 9 Q 24 6.4 26 6 L 25 9 Z" fill="#93c5fd" opacity="0.6" />
      <rect x="45" y="13" width="3.5" height="3" rx="1" fill="#fffbe6" />
      <rect x="1.5" y="13" width="2.5" height="3" rx="1" fill="#ef4444" />
      <circle cx="13.5" cy="21" r="4.6" fill="#111827" stroke="#9ca3af" strokeWidth="0.8" />
      <circle cx="13.5" cy="21" r="1.6" fill="#d1d5db" />
      <circle cx="37.5" cy="21" r="4.6" fill="#111827" stroke="#9ca3af" strokeWidth="0.8" />
      <circle cx="37.5" cy="21" r="1.6" fill="#d1d5db" />
    </svg>
  );
}

export function LlamaMini() {
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
      <path d="M 18 7 Q 10 0 0 7 Q 10 14 18 7 Z" fill="#f97316" />
      <path d="M 18 7 Q 11 3 4 7 Q 11 11 18 7 Z" fill="#fde047" />
    </svg>
  );
}
