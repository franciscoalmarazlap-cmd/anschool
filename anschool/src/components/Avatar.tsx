'use client';

import { useId } from 'react';
import { COLORES_LABIOS, FONDOS, COLORES_OJOS, COLORES_PELO, COLORES_PIEL, COLORES_ROPA, decodificar, esPersona, type PersonaAv } from '@/lib/avatarPersona';

function tono(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const f = (v: number) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  const r = c(f((n >> 16) & 255));
  const g = c(f((n >> 8) & 255));
  const b = c(f(n & 255));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const FRENTE = 'M50 92 C46 46 72 26 100 26 C128 26 154 46 150 92 C146 66 130 52 100 52 C70 52 54 66 50 92 Z';

function PeloAtras({ p, fill }: { p: PersonaAv; fill: string }) {
  switch (p.peinado) {
    case 'largo':
      return p.genero === 'mujer' ? (
        <path d="M44 92 C34 40 62 12 100 12 C138 12 166 40 156 92 L164 172 C132 186 68 186 36 172 Z" fill={fill} />
      ) : (
        <path d="M46 92 C38 38 66 14 100 14 C134 14 162 38 154 92 L158 150 C130 162 70 162 42 150 Z" fill={fill} />
      );
    case 'bob':
      return <path d="M44 96 C36 40 64 12 100 12 C136 12 164 40 156 96 L158 136 C132 146 68 146 42 136 Z" fill={fill} />;
    case 'fleco':
      return <path d="M44 96 C36 40 64 12 100 12 C136 12 164 40 156 96 L160 150 C132 160 68 160 40 150 Z" fill={fill} />;
    case 'ondas':
      return <path d="M44 92 C32 40 62 12 100 12 C138 12 168 40 156 92 C170 120 150 140 164 168 C140 160 150 140 142 124 L58 124 C50 140 60 160 36 168 C50 140 30 120 44 92 Z" fill={fill} />;
    case 'coleta':
      return <path d="M138 44 C184 50 196 112 164 170 C166 132 152 104 134 84 Z" fill={fill} />;
    case 'trenzas':
      return (
        <g fill={fill}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <ellipse cx={44 - i * 1.2} cy={108 + i * 14} rx="8" ry="9" />
              <ellipse cx={156 + i * 1.2} cy={108 + i * 14} rx="8" ry="9" />
            </g>
          ))}
        </g>
      );
    case 'chongo':
      return <circle cx="100" cy="20" r="21" fill={fill} />;
    case 'lob':
      return <path d="M42 96 C34 40 62 12 100 12 C138 12 166 40 158 96 L172 150 C140 164 60 164 28 150 Z" fill={fill} />;
    case 'cortina':
      return <path d="M44 96 C34 40 62 12 100 12 C138 12 166 40 156 96 L166 168 C134 182 66 182 34 168 Z" fill={fill} />;
    case 'shag':
      return <path d="M42 100 C32 40 62 12 100 12 C138 12 168 40 158 100 L168 142 L148 130 L142 154 L126 132 L100 152 L74 132 L58 154 L52 130 L32 142 Z" fill={fill} />;
    case 'media':
      return (
        <g fill={fill}>
          <path d="M44 92 C34 40 62 12 100 12 C138 12 166 40 156 92 L164 172 C132 186 68 186 36 172 Z" />
          <circle cx="100" cy="22" r="12" />
        </g>
      );
    case 'colaalta':
      return <path d="M98 18 C150 -8 200 40 178 128 C176 90 152 56 118 42 Z" fill={fill} />;
    case 'colitas':
      return (
        <g fill={fill}>
          <path d="M54 62 C16 62 4 116 26 156 C32 124 44 100 58 88 Z" />
          <path d="M146 62 C184 62 196 116 174 156 C168 124 156 100 142 88 Z" />
        </g>
      );
    case 'chongos':
      return (
        <g fill={fill}>
          <circle cx="56" cy="28" r="19" />
          <circle cx="144" cy="28" r="19" />
        </g>
      );
    case 'trenzalat':
      return (
        <g fill={fill}>
          <path d="M44 96 C34 40 62 12 100 12 C138 12 166 40 156 96 L152 128 C130 138 70 138 48 128 Z" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ellipse key={i} cx={138 + i * 3.4} cy={118 + i * 14} rx={10 - i * 0.6} ry="9" transform={`rotate(${i % 2 ? 18 : -18} ${138 + i * 3.4} ${118 + i * 14})`} />
          ))}
        </g>
      );
    case 'rizado':
      return (
        <g fill={fill}>
          <circle cx="100" cy="40" r="52" />
          <circle cx="52" cy="76" r="20" />
          <circle cx="148" cy="76" r="20" />
          <circle cx="46" cy="104" r="14" />
          <circle cx="154" cy="104" r="14" />
        </g>
      );
    case 'afro':
      return <circle cx="100" cy="58" r={p.genero === 'mujer' ? 70 : 64} fill={fill} />;
    default:
      return null;
  }
}

function PeloFrente({ p, fill, claro }: { p: PersonaAv; fill: string; claro: string }) {
  switch (p.peinado) {
    case 'calvo':
      return <path d="M54 80 C54 46 74 32 100 32 C126 32 146 46 146 80 C140 56 124 46 100 46 C76 46 60 56 54 80 Z" fill={fill} opacity="0.28" />;
    case 'fade':
      return (
        <g>
          <path d="M58 70 C58 40 78 24 100 24 C122 24 142 40 142 70 C134 54 120 46 100 46 C80 46 66 54 58 70 Z" fill={fill} />
          <path d="M51 96 C48 70 54 58 60 56 L60 92 Z M149 96 C152 70 146 58 140 56 L140 92 Z" fill={fill} opacity="0.4" />
          <path d="M70 40 C84 30 108 28 128 38" stroke={claro} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    case 'corto':
      return (
        <g>
          <path d="M50 88 C44 42 72 20 100 20 C128 20 156 42 150 88 C148 66 136 50 100 48 C64 50 52 66 50 88 Z" fill={fill} />
          <path d="M66 38 C82 26 114 24 134 36" stroke={claro} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    case 'copete':
      return (
        <g>
          <path d="M50 88 C42 36 70 8 112 12 C146 14 160 46 150 88 C148 66 136 50 106 48 C76 46 56 58 50 88 Z" fill={fill} />
          <path d="M58 52 C60 22 100 0 142 26 C116 22 84 30 70 56 Z" fill={claro} opacity="0.55" />
        </g>
      );
    case 'rizado':
      return (
        <g fill={fill}>
          <circle cx="66" cy="42" r="17" />
          <circle cx="90" cy="30" r="18" />
          <circle cx="116" cy="30" r="18" />
          <circle cx="138" cy="44" r="17" />
          <circle cx="56" cy="64" r="12" />
          <circle cx="146" cy="64" r="12" />
          <circle cx="100" cy="50" r="14" />
        </g>
      );
    case 'afro':
      return <path d="M44 84 C36 20 74 8 100 8 C126 8 164 20 156 84 C152 62 134 46 100 44 C66 46 48 62 44 84 Z" fill={fill} />;
    case 'largo':
      return (
        <g>
          <path d="M48 96 C42 40 70 20 100 20 C130 20 158 40 152 96 C150 70 136 50 108 46 C78 44 54 62 48 96 Z" fill={fill} />
          <path d="M68 36 C86 24 116 24 134 36" stroke={claro} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    case 'mohawk':
      return (
        <g>
          <path d="M84 50 C82 18 90 2 100 2 C110 2 118 18 116 50 C108 44 92 44 84 50 Z" fill={fill} />
          <path d="M54 86 C52 66 56 58 62 56 L62 88 Z M146 86 C148 66 144 58 138 56 L138 88 Z" fill={fill} opacity="0.35" />
        </g>
      );
    case 'raya':
      return (
        <g>
          <path d="M48 92 C42 40 70 18 106 18 C140 18 158 44 152 92 C150 70 142 52 118 48 C100 46 74 46 62 58 C54 66 50 78 48 92 Z" fill={fill} />
          <path d="M86 20 C80 34 70 44 58 52" stroke={tono(fill, -0.35)} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M96 24 C120 22 140 32 146 48" stroke={claro} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.45" />
        </g>
      );
    case 'chino':
      return (
        <g fill={fill}>
          <path d="M50 90 C42 42 68 16 100 16 C132 16 158 42 150 90 C148 70 140 58 124 52 L112 62 L100 50 L84 62 L72 52 C58 60 52 72 50 90 Z" />
          <path d="M70 30 L60 14 L82 24 L94 8 L104 24 L124 10 L128 28 Z" />
        </g>
      );
    case 'fleco':
      return (
        <g>
          <path d="M46 98 C40 42 68 20 100 20 C132 20 160 42 154 98 C152 78 146 66 136 60 C118 74 82 74 64 60 C54 66 48 78 46 98 Z" fill={fill} />
          <path d="M70 34 C88 24 116 24 132 34" stroke={claro} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    case 'pixie':
      return (
        <g>
          <path d="M48 92 C42 38 74 20 108 22 C140 24 158 48 152 92 C148 72 138 60 118 56 C96 52 66 58 56 78 C52 84 50 88 48 92 Z" fill={fill} />
          <path d="M72 34 C92 24 120 26 138 38" stroke={claro} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    case 'cortina':
    case 'shag':
      return (
        <g>
          <path d="M48 96 C42 42 70 20 100 20 C130 20 158 42 152 96 C146 86 132 80 120 66 C114 58 108 52 100 52 C92 52 86 58 80 66 C68 80 54 86 48 96 Z" fill={fill} />
          <path d="M70 34 C86 24 116 24 132 34" stroke={claro} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    case 'colaalta':
      return (
        <g>
          <path d="M50 92 C48 52 70 28 100 28 C130 28 152 52 150 92 C146 72 130 56 100 54 C70 56 54 72 50 92 Z" fill={fill} />
          <circle cx="104" cy="22" r="6" fill="#f43f5e" />
          <path d="M74 38 C90 30 114 30 128 38" stroke={claro} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    case 'colitas':
      return (
        <g>
          <path d={FRENTE} fill={fill} />
          <path d="M100 26 C76 30 58 52 52 86 C66 60 84 50 100 52 Z" fill={fill} />
          <circle cx="54" cy="66" r="6" fill="#f43f5e" />
          <circle cx="146" cy="66" r="6" fill="#f43f5e" />
        </g>
      );
    case 'ondas':
    case 'bob':
    case 'lob':
    case 'media':
    case 'trenzalat':
    case 'chongos':
    case 'coleta':
    case 'trenzas':
    case 'chongo':
      return (
        <g>
          <path d={FRENTE} fill={fill} />
          <path d="M100 26 C76 30 58 52 52 86 C66 60 84 50 100 52 Z" fill={fill} />
          <path d="M70 36 C86 26 116 26 132 36" stroke={claro} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
        </g>
      );
    default:
      return <path d={FRENTE} fill={fill} />;
  }
}

function Barba({ id, fill }: { id: string; fill: string }) {
  const oscura = tono(fill, -0.15);
  switch (id) {
    case 'sombra':
      return <path d="M52 104 C54 140 74 156 100 156 C126 156 146 140 148 104 C140 122 124 128 100 128 C76 128 60 122 52 104 Z" fill={fill} opacity="0.32" />;
    case 'bigote':
      return <path d="M72 114 C82 104 96 106 100 112 C104 106 118 104 128 114 C122 120 112 118 100 116 C88 118 78 120 72 114 Z" fill={fill} />;
    case 'perilla':
      return <path d="M94 138 C96 134 104 134 106 138 C106 144 94 144 94 138 Z" fill={fill} />;
    case 'candado':
      return (
        <g fill={fill}>
          <path d="M72 114 C82 104 96 106 100 112 C104 106 118 104 128 114 C122 120 112 118 100 116 C88 118 78 120 72 114 Z" />
          <path d="M82 128 C84 148 116 148 118 128 C112 134 88 134 82 128 Z" />
        </g>
      );
    case 'chivo':
      return (
        <g fill={fill}>
          <path d="M72 114 C82 104 96 106 100 112 C104 106 118 104 128 114 C122 120 112 118 100 116 C88 118 78 120 72 114 Z" />
          <path d="M84 130 C86 160 114 160 116 130 C110 138 90 138 84 130 Z" />
        </g>
      );
    case 'corta':
      return (
        <g>
          <path d="M50 100 C52 140 72 156 100 156 C128 156 148 140 150 100 C146 118 132 126 100 126 C68 126 54 118 50 100 Z" fill={fill} />
          <path d="M72 114 C82 104 96 106 100 112 C104 106 118 104 128 114 C122 120 112 118 100 116 C88 118 78 120 72 114 Z" fill={oscura} />
        </g>
      );
    case 'completa':
      return (
        <g>
          <path d="M48 96 C46 144 70 172 100 172 C130 172 154 144 152 96 C148 116 138 126 118 128 C108 132 92 132 82 128 C62 126 52 116 48 96 Z" fill={fill} />
          <path d="M72 114 C82 104 96 106 100 112 C104 106 118 104 128 114 C122 120 112 118 100 116 C88 118 78 120 72 114 Z" fill={oscura} />
        </g>
      );
    default:
      return null;
  }
}

function Cejas({ p, col }: { p: PersonaAv; col: string }) {
  const m = p.genero === 'hombre';
  return (
    <g stroke={col} strokeLinecap="round" fill="none" strokeWidth={m ? 4.6 : 3}>
      <path d={m ? 'M68 79 C74 75 86 75 93 79' : 'M68 80 C74 72 86 72 94 78'} />
      <path d={m ? 'M107 79 C114 75 126 75 132 79' : 'M106 78 C114 72 126 72 132 80'} />
    </g>
  );
}

function Ojos({ p, iris }: { p: PersonaAv; iris: string }) {
  const m = p.genero === 'mujer';
  const ojo = (cx: number) => (
    <g>
      <ellipse cx={cx} cy="92" rx="10.5" ry={m ? 6.6 : 6} fill="#fff" />
      <circle cx={cx} cy="92" r="5.2" fill={iris} />
      <circle cx={cx} cy="92" r="2.6" fill="#0b0b0f" />
      <circle cx={cx + 1.8} cy="90.2" r="1.5" fill="#fff" />
      <path d={`M${cx - 11} 92 C${cx - 6} ${m ? 84 : 85} ${cx + 6} ${m ? 84 : 85} ${cx + 11} 92`} stroke="#1a1210" strokeWidth={m ? 2.6 : 2.2} fill="none" strokeLinecap="round" />
      <path d={`M${cx - 9} 83.5 C${cx - 4} 79 ${cx + 4} 79 ${cx + 9} 83.5`} stroke="#000" strokeOpacity="0.18" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d={`M${cx - 8} 98 C${cx - 3} 100 ${cx + 3} 100 ${cx + 8} 98`} stroke="#000" strokeOpacity="0.1" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {ojo(80)}
      {ojo(120)}
      {m ? (
        <g stroke="#1a1210" strokeWidth="1.8" strokeLinecap="round">
          <path d="M69.5 91 L65.5 88.5" />
          <path d="M130.5 91 L134.5 88.5" />
          <path d="M71 87.5 L68.5 84.5" />
          <path d="M129 87.5 L131.5 84.5" />
        </g>
      ) : null}
    </g>
  );
}

function Boca({ p, labio }: { p: PersonaAv; labio: string }) {
  const m = p.genero === 'mujer';
  const l = m ? labio : tono('#c27a66', -0.2);
  const sombra = tono(l, -0.3);
  if (m) {
    if (p.boca === 'sonrisa')
      return (
        <g>
          <path d="M85 120 C92 116 97 118 100 119 C103 118 108 116 115 120 C110 136 90 136 85 120 Z" fill="#fff" />
          <path d="M85 120 C92 115 97 117 100 118.5 C103 117 108 115 115 120 C108 122 92 122 85 120 Z" fill={l} />
          <path d="M85 120 C90 138 110 138 115 120 C108 126 92 126 85 120 Z" fill={tono(l, 0.08)} />
          <path d="M92 130 C97 133 103 133 108 130" stroke={tono(l, 0.45)} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    if (p.boca === 'suave')
      return (
        <g>
          <path d="M86 123 C92 118 97 120 100 121 C103 120 108 118 114 123 C108 126 92 126 86 123 Z" fill={l} />
          <path d="M86 123 C94 134 106 134 114 123 C106 127 94 127 86 123 Z" fill={tono(l, 0.1)} />
          <path d="M94 129.5 C98 131.5 102 131.5 106 129.5" stroke={tono(l, 0.5)} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.6" />
          <path d="M86 123 C94 126 106 126 114 123" stroke={sombra} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      );
    return (
      <g>
        <path d="M88 124 C94 120 98 122 100 122 C102 122 106 120 112 124 C106 127 94 127 88 124 Z" fill={l} />
        <path d="M88 124 C94 130 106 130 112 124 C106 126 94 126 88 124 Z" fill={tono(l, 0.1)} />
        <path d="M88 124 L112 124" stroke={sombra} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    );
  }
  if (p.boca === 'sonrisa')
    return (
      <g>
        <path d="M84 120 C92 138 108 138 116 120 C108 124 92 124 84 120 Z" fill="#fff" />
        <path d="M84 120 C92 138 108 138 116 120" stroke={l} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M84 120 C92 124 108 124 116 120" stroke={sombra} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
    );
  if (p.boca === 'suave')
    return (
      <g>
        <path d="M86 123 C94 131 106 131 114 123" stroke={l} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M90 128 C96 132 104 132 110 128" stroke={sombra} strokeWidth="1" fill="none" opacity="0.4" />
      </g>
    );
  return <path d="M88 125 L112 125" stroke={l} strokeWidth="3.4" strokeLinecap="round" />;
}

function Lentes({ id }: { id: string }) {
  if (id === 'ninguno') return null;
  const lente = id === 'sol' ? 'rgba(10,10,14,.82)' : 'rgba(170,215,255,.16)';
  const marco = id === 'sol' ? '#0b0b0f' : '#1f2937';
  const redondo = id === 'redondos';
  return (
    <g stroke={marco} strokeWidth="3" fill={lente}>
      {redondo ? (
        <g>
          <circle cx="80" cy="92" r="14.5" />
          <circle cx="120" cy="92" r="14.5" />
        </g>
      ) : (
        <g>
          <rect x="63" y="80" width="33" height="24" rx="7" />
          <rect x="104" y="80" width="33" height="24" rx="7" />
        </g>
      )}
      <path d={redondo ? 'M94.5 90 C98 87 102 87 105.5 90' : 'M96 88 L104 88'} fill="none" />
      <path d="M50 88 L63 90 M150 88 L137 90" fill="none" />
    </g>
  );
}

function Ropa({ p, color, piel }: { p: PersonaAv; color: string; piel: string }) {
  const oscuro = tono(color, -0.28);
  const claro = tono(color, 0.22);
  const cuerpo = 'M14 200 C16 172 50 162 82 160 L118 160 C150 162 184 172 186 200 Z';
  switch (p.ropa) {
    case 'hoodie':
      return (
        <g>
          <path d="M14 200 C16 172 50 162 78 160 C86 180 114 180 122 160 C150 162 184 172 186 200 Z" fill={color} />
          <path d="M78 160 C86 182 114 182 122 160 C116 170 84 170 78 160 Z" fill={oscuro} />
          <path d="M90 174 L88 194 M110 174 L112 194" stroke={claro} strokeWidth="3" strokeLinecap="round" />
          <path d="M70 200 L78 184 L122 184 L130 200" stroke={oscuro} strokeWidth="2.4" fill="none" />
        </g>
      );
    case 'camisa':
      return (
        <g>
          <path d="M14 200 C16 172 50 162 82 160 L100 186 L118 160 C150 162 184 172 186 200 Z" fill={color} />
          <path d="M82 158 L100 184 L90 190 L72 164 Z M118 158 L100 184 L110 190 L128 164 Z" fill={claro} />
          <path d="M100 186 L100 200" stroke={oscuro} strokeWidth="2" />
          <circle cx="100" cy="193" r="1.8" fill={oscuro} />
        </g>
      );
    case 'saco':
      return (
        <g>
          <path d={cuerpo} fill={tono(color, -0.45)} />
          <path d="M84 160 L100 200 L116 160 L100 176 Z" fill="#f3f4f6" />
          <path d="M82 158 L100 196 L88 200 L64 170 Z M118 158 L100 196 L112 200 L136 170 Z" fill={tono(color, -0.2)} />
          {p.genero === 'hombre' ? <path d="M97 170 L103 170 L106 196 L100 200 L94 196 Z" fill={color} /> : null}
        </g>
      );
    case 'cuello':
      return (
        <g>
          <path d={cuerpo} fill={color} />
          <path d="M82 138 C82 160 118 160 118 138 L118 162 C110 168 90 168 82 162 Z" fill={claro} />
          <path d="M84 148 C96 154 104 154 116 148 M84 156 C96 162 104 162 116 156" stroke={oscuro} strokeWidth="1.4" fill="none" opacity="0.5" />
        </g>
      );
    case 'vneck':
      return (
        <g>
          <path d="M14 200 C16 172 50 162 82 160 L100 184 L118 160 C150 162 184 172 186 200 Z" fill={color} />
          <path d="M82 160 L100 184 L118 160" stroke={oscuro} strokeWidth="2.2" fill="none" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M14 200 C16 172 50 162 82 160 C90 176 110 176 118 160 C150 162 184 172 186 200 Z" fill={color} />
          <path d="M82 160 C90 177 110 177 118 160" stroke={oscuro} strokeWidth="3" fill="none" />
          <path d="M40 188 C60 180 70 178 80 178" stroke={claro} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.5" />
        </g>
      );
  }
}

export function PersonaSvg({ p, size = 48, redondo = false }: { p: PersonaAv; size?: number; redondo?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const piel = COLORES_PIEL[p.piel];
  const pelo = COLORES_PELO[p.pelo];
  const peloG = `url(#h${uid})`;
  const barbaC = COLORES_PELO[p.barbaColor];
  const claro = tono(pelo, 0.45);
  const ropa = COLORES_ROPA[p.ropaColor];
  const mujer = p.genero === 'mujer';
  const cara = mujer
    ? 'M52 90 C52 52 72 30 100 30 C128 30 148 52 148 90 C148 122 130 150 100 154 C70 150 52 122 52 90 Z'
    : 'M50 88 C50 50 72 30 100 30 C128 30 150 50 150 88 C150 126 134 156 100 158 C66 156 50 126 50 88 Z';
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={mujer ? 'Avatar de mujer' : 'Avatar de hombre'}>
      <defs>
        <clipPath id={`c${uid}`}>
          <circle cx="100" cy="100" r="100" />
        </clipPath>
        <clipPath id={`k${uid}`}>
          <path d={cara} />
        </clipPath>
        <radialGradient id={`b${uid}`} cx="0.5" cy="0.35" r="0.85">
          <stop offset="0" stopColor={FONDOS[p.fondo][0]} />
          <stop offset="1" stopColor={FONDOS[p.fondo][1]} />
        </radialGradient>
        <clipPath id={`f${uid}`}>
          <PeloFrente p={p} fill="#000" claro="none" />
        </clipPath>
        <radialGradient id={`s${uid}`} cx="0.5" cy="0.4" r="0.65">
          <stop offset="0" stopColor={tono(piel, 0.1)} />
          <stop offset="1" stopColor={tono(piel, -0.12)} />
        </radialGradient>
        <linearGradient id={`h${uid}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={tono(pelo, 0.12)} />
          <stop offset="1" stopColor={tono(pelo, -0.22)} />
        </linearGradient>
        <linearGradient id={`n${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tono(piel, -0.4)} />
          <stop offset="0.6" stopColor={tono(piel, -0.14)} />
          <stop offset="1" stopColor={tono(piel, -0.08)} />
        </linearGradient>
      </defs>
      <g clipPath={redondo ? undefined : `url(#c${uid})`}>
        <rect width="200" height="200" fill={`url(#b${uid})`} />
        <circle cx="100" cy="86" r="84" fill="#fff" opacity="0.07" />
        <circle cx="100" cy="86" r="62" fill="#fff" opacity="0.06" />
        <PeloAtras p={p} fill={peloG} />
        {p.ropa === 'hoodie' ? <path d="M60 150 C52 176 70 186 100 188 C130 186 148 176 140 150 C126 162 74 162 60 150 Z" fill={tono(ropa, -0.3)} /> : null}
        <rect x={mujer ? 84 : 80} y="128" width={mujer ? 32 : 40} height="56" rx="12" fill={`url(#n${uid})`} />
        <Ropa p={p} color={ropa} piel={piel} />
        <ellipse cx="49" cy="96" rx="7" ry="11" fill={tono(piel, -0.05)} />
        <ellipse cx="151" cy="96" rx="7" ry="11" fill={tono(piel, -0.05)} />
        <path d="M48 92 C46 96 48 100 50 102 M152 92 C154 96 152 100 150 102" stroke={tono(piel, -0.3)} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {p.aretes ? (
          <g fill="#f5c542" stroke="#b8860b" strokeWidth="1">
            <circle cx="48" cy="110" r="4.2" />
            <circle cx="152" cy="110" r="4.2" />
          </g>
        ) : null}
        <path d={cara} fill={`url(#s${uid})`} />
        <g clipPath={`url(#k${uid})`}>
          <path d="M40 40 L160 40 L160 70 C130 56 70 56 40 70 Z" fill="#000" opacity="0.1" />
          <ellipse cx="100" cy="168" rx="46" ry="22" fill={tono(piel, -0.4)} opacity="0.18" />
        </g>
        <ellipse cx="100" cy="64" rx="26" ry="11" fill="#fff" opacity="0.1" />
        <ellipse cx="68" cy="108" rx="14" ry="22" fill={tono(piel, -0.3)} opacity="0.1" />
        <ellipse cx="132" cy="108" rx="14" ry="22" fill={tono(piel, -0.3)} opacity="0.1" />
        <ellipse cx="100" cy="148" rx="18" ry="6" fill="#fff" opacity="0.1" />
        <Barba id={p.barba} fill={barbaC} />
        {mujer ? <ellipse cx="66" cy="112" rx="10" ry="6" fill="#ff6b9a" opacity="0.22" /> : null}
        {mujer ? <ellipse cx="134" cy="112" rx="10" ry="6" fill="#ff6b9a" opacity="0.22" /> : null}
        <path d="M96 104 C95 110 93 113 95 116 C98 119 102 119 105 116 C107 113 105 110 104 104" fill="none" stroke={tono(piel, -0.3)} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
        <ellipse cx="96" cy="117" rx="2.2" ry="1.4" fill={tono(piel, -0.4)} opacity="0.6" />
        <ellipse cx="104" cy="117" rx="2.2" ry="1.4" fill={tono(piel, -0.4)} opacity="0.6" />
        <Boca p={p} labio={COLORES_LABIOS[p.labios]} />
        <Ojos p={p} iris={COLORES_OJOS[p.ojos]} />
        <Cejas p={p} col={tono(pelo, -0.18)} />
        <PeloFrente p={p} fill={peloG} claro={claro} />
        {p.peinado !== 'calvo' && p.peinado !== 'rizado' ? (
          <g clipPath={`url(#f${uid})`} fill="none" strokeLinecap="round">
            <path d="M100 18 C88 40 70 62 54 98" stroke={tono(pelo, -0.4)} strokeWidth="1.6" opacity="0.28" />
            <path d="M100 18 C112 40 132 62 148 98" stroke={tono(pelo, -0.4)} strokeWidth="1.6" opacity="0.28" />
            <path d="M92 14 C78 38 64 58 58 92" stroke={tono(pelo, 0.5)} strokeWidth="1.2" opacity="0.28" />
            <path d="M110 14 C124 38 138 58 144 92" stroke={tono(pelo, 0.5)} strokeWidth="1.2" opacity="0.28" />
            <path d="M84 20 C74 44 62 66 56 100" stroke={tono(pelo, -0.4)} strokeWidth="1.2" opacity="0.22" />
            <path d="M118 20 C128 44 140 66 146 100" stroke={tono(pelo, -0.4)} strokeWidth="1.2" opacity="0.22" />
          </g>
        ) : null}
        <Lentes id={p.lentes} />
        {p.audifonos ? (
          <g>
            <path d="M44 96 C40 40 70 14 100 14 C130 14 160 40 156 96" stroke="#111827" strokeWidth="6" fill="none" strokeLinecap="round" />
            <rect x="36" y="86" width="16" height="32" rx="8" fill="#ef4444" stroke="#111827" strokeWidth="3" />
            <rect x="148" y="86" width="16" height="32" rx="8" fill="#ef4444" stroke="#111827" strokeWidth="3" />
          </g>
        ) : null}
      </g>
    </svg>
  );
}

export default function Avatar({ value, size = 32, className }: { value: string | null | undefined; size?: number; className?: string }) {
  const v = value ?? '';
  const p = esPersona(v) ? decodificar(v) : null;
  if (p) {
    return (
      <span className={`inline-flex shrink-0 overflow-hidden rounded-full ${className ?? ''}`} style={{ width: size, height: size }}>
        <PersonaSvg p={p} size={size} />
      </span>
    );
  }
  return (
    <span className={className} style={{ fontSize: size * 0.8, lineHeight: 1 }} aria-hidden="true">
      {v}
    </span>
  );
}
