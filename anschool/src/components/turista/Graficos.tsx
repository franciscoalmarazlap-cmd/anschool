export interface Dato {
  etiqueta: string;
  valor: number;
  color: string;
}

export function Dona({ datos, centro, tam = 130 }: { datos: Dato[]; centro?: string; tam?: number }) {
  const total = datos.reduce((a, d) => a + d.valor, 0);
  const r = 46;
  const c = 2 * Math.PI * r;
  let acum = 0;
  return (
    <svg width={tam} height={tam} viewBox="0 0 120 120" role="img" aria-label="Chart">
      <defs>
        <linearGradient id="gfBrillo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <circle cx={60} cy={60} r={r} fill="none" stroke="#161616" strokeWidth={16} />
      <circle cx={60} cy={60} r={r + 9} fill="none" stroke="#C0C0C0" strokeOpacity={0.25} strokeWidth={0.8} />
      <circle cx={60} cy={60} r={r - 9} fill="none" stroke="#C0C0C0" strokeOpacity={0.2} strokeWidth={0.8} />
      {total > 0
        ? datos
            .filter((d) => d.valor > 0)
            .map((d) => {
              const largo = Math.max(0, (d.valor / total) * c - (datos.filter((x) => x.valor > 0).length > 1 ? 2 : 0));
              const el = <circle key={d.etiqueta} cx={60} cy={60} r={r} fill="none" stroke={d.color} strokeWidth={16} strokeDasharray={`${largo} ${c - largo}`} strokeDashoffset={-acum} transform="rotate(-90 60 60)" />;
              acum += (d.valor / total) * c;
              return el;
            })
        : null}
      {centro ? (
        <text x={60} y={65} textAnchor="middle" fontSize={14} fontWeight={800} fill="#e5e7eb">
          {centro}
        </text>
      ) : null}
    </svg>
  );
}

export function Barras({ datos, ancho = 260, alto = 110 }: { datos: Dato[]; ancho?: number; alto?: number }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  const n = Math.max(1, datos.length);
  const w = Math.min(34, (ancho - 10) / n - 6);
  return (
    <svg width="100%" viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label="Chart">
      <defs>
        <linearGradient id="gfBrillo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <line key={k} x1={4} x2={ancho - 4} y1={alto - 16 - k * (alto - 28)} y2={alto - 16 - k * (alto - 28)} stroke="#C0C0C0" strokeOpacity={0.1} strokeDasharray="2 4" />
      ))}
      <line x1={4} x2={ancho - 4} y1={alto - 16} y2={alto - 16} stroke="#C0C0C0" strokeOpacity={0.3} />
      {datos.map((d, i) => {
        const h = (d.valor / max) * (alto - 28);
        const x = 6 + i * ((ancho - 12) / n) + ((ancho - 12) / n - w) / 2;
        return (
          <g key={d.etiqueta + i}>
            <rect x={x} y={alto - 16 - h} width={w} height={h} rx={3} fill={d.color} fillOpacity={0.92} />
            <rect x={x} y={alto - 16 - h} width={w} height={h} rx={3} fill="url(#gfBrillo)" />
            <text x={x + w / 2} y={alto - 4} textAnchor="middle" fontSize={9} fill="#94a3b8">
              {d.etiqueta}
            </text>
            <text x={x + w / 2} y={alto - 19 - h} textAnchor="middle" fontSize={9} fill="#e5e7eb">
              {d.valor}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
