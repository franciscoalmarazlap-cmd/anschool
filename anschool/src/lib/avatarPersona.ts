export type GeneroAv = 'mujer' | 'hombre';

export interface PersonaAv {
  genero: GeneroAv;
  peinado: string;
  pelo: number;
  barba: string;
  barbaColor: number;
  piel: number;
  ojos: number;
  boca: string;
  ropa: string;
  ropaColor: number;
  lentes: string;
  aretes: boolean;
  audifonos: boolean;
  labios: number;
  fondo: number;
}

interface Op {
  id: string;
  es: string;
  en: string;
}

export const PEINADOS: Record<GeneroAv, Op[]> = {
  mujer: [
    { id: 'largo', es: 'Largo', en: 'Long' },
    { id: 'bob', es: 'Corto', en: 'Bob' },
    { id: 'fleco', es: 'Con fleco', en: 'Bangs' },
    { id: 'coleta', es: 'Coleta', en: 'Ponytail' },
    { id: 'trenzas', es: 'Trenzas', en: 'Braids' },
    { id: 'chongo', es: 'Chongo', en: 'Bun' },
    { id: 'rizado', es: 'Rizado', en: 'Curly' },
    { id: 'pixie', es: 'Pixie', en: 'Pixie' },
    { id: 'ondas', es: 'Ondas', en: 'Waves' },
    { id: 'afro', es: 'Afro', en: 'Afro' },
    { id: 'lob', es: 'Media melena', en: 'Lob' },
    { id: 'cortina', es: 'Cortina', en: 'Curtain bangs' },
    { id: 'shag', es: 'Capas', en: 'Shag' },
    { id: 'media', es: 'Media coleta', en: 'Half-up' },
    { id: 'colaalta', es: 'Cola alta', en: 'High ponytail' },
    { id: 'colitas', es: 'Dos colitas', en: 'Pigtails' },
    { id: 'chongos', es: 'Dos chongos', en: 'Space buns' },
    { id: 'trenzalat', es: 'Trenza lateral', en: 'Side braid' }
  ],
  hombre: [
    { id: 'corto', es: 'Corto', en: 'Short' },
    { id: 'fade', es: 'Fade', en: 'Fade' },
    { id: 'copete', es: 'Copete', en: 'Quiff' },
    { id: 'rizado', es: 'Rizado', en: 'Curly' },
    { id: 'afro', es: 'Afro', en: 'Afro' },
    { id: 'largo', es: 'Largo', en: 'Long' },
    { id: 'mohawk', es: 'Mohawk', en: 'Mohawk' },
    { id: 'raya', es: 'Con raya', en: 'Side part' },
    { id: 'chino', es: 'Chino', en: 'Messy' },
    { id: 'calvo', es: 'Rapado', en: 'Shaved' }
  ]
};

export const BARBAS: Op[] = [
  { id: 'ninguna', es: 'Sin barba', en: 'None' },
  { id: 'sombra', es: 'Sombra', en: 'Stubble' },
  { id: 'bigote', es: 'Bigote', en: 'Mustache' },
  { id: 'perilla', es: 'Perilla', en: 'Soul patch' },
  { id: 'candado', es: 'Candado', en: 'Goatee' },
  { id: 'chivo', es: 'Chivo', en: 'Chin beard' },
  { id: 'corta', es: 'Barba corta', en: 'Short beard' },
  { id: 'completa', es: 'Barba larga', en: 'Full beard' }
];

export const BOCAS: Op[] = [
  { id: 'sonrisa', es: 'Sonrisa', en: 'Smile' },
  { id: 'suave', es: 'Suave', en: 'Soft' },
  { id: 'seria', es: 'Seria', en: 'Neutral' }
];

export const ROPAS: Op[] = [
  { id: 'playera', es: 'Playera', en: 'T-shirt' },
  { id: 'hoodie', es: 'Sudadera', en: 'Hoodie' },
  { id: 'camisa', es: 'Camisa', en: 'Shirt' },
  { id: 'saco', es: 'Saco', en: 'Blazer' },
  { id: 'cuello', es: 'Cuello alto', en: 'Turtleneck' },
  { id: 'vneck', es: 'Cuello V', en: 'V-neck' }
];

export const LENTES: Op[] = [
  { id: 'ninguno', es: 'Sin lentes', en: 'None' },
  { id: 'redondos', es: 'Redondos', en: 'Round' },
  { id: 'cuadrados', es: 'Cuadrados', en: 'Square' },
  { id: 'sol', es: 'De sol', en: 'Sunglasses' }
];

export const COLORES_PELO = ['#15100e', '#2e1c12', '#4a2c18', '#6b4226', '#8a5a32', '#b9814a', '#d9ad5e', '#ecd08a', '#a3361c', '#c9531f', '#8c8c94', '#e8e8ee', '#ec4899', '#3b82f6', '#8b5cf6', '#10b981'];
export const NOMBRES_PELO = ['Negro', 'Café oscuro', 'Castaño oscuro', 'Castaño', 'Castaño claro', 'Cobrizo', 'Rubio oscuro', 'Rubio', 'Rojo', 'Naranja', 'Gris', 'Canoso', 'Rosa', 'Azul', 'Morado', 'Verde'];
export const COLORES_PIEL = ['#ffe3cf', '#f8d0b0', '#eebb90', '#d9a073', '#bf8456', '#9a6340', '#744526', '#4f2e19'];
export const NOMBRES_PIEL = ['Muy clara', 'Clara', 'Media clara', 'Trigueña', 'Morena clara', 'Morena', 'Oscura', 'Muy oscura'];
export const COLORES_OJOS = ['#2b1a10', '#5a3418', '#8a6a2a', '#2f6b4a', '#3b7bbf', '#6b7280'];
export const NOMBRES_OJOS = ['Café oscuro', 'Café', 'Miel', 'Verde', 'Azul', 'Gris'];
export const COLORES_ROPA = ['#ff2d87', '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#e5e7eb', '#1f2937'];
export const COLORES_LABIOS = ['#c2410c', '#be185d', '#9f1239', '#7c2d12', '#e11d48', '#a855f7'];
export const NOMBRES_LABIOS = ['Durazno', 'Rosa', 'Vino', 'Café', 'Rojo', 'Violeta'];

export const FONDOS: Array<[string, string]> = [
  ['#3b4a68', '#0f172a'],
  ['#ff6fae', '#7a1245'],
  ['#38bdf8', '#0b3b66'],
  ['#34d399', '#065f46'],
  ['#fbbf24', '#92400e'],
  ['#a78bfa', '#3b1f7a'],
  ['#fb7185', '#7f1d1d'],
  ['#94a3b8', '#1e293b']
];

export function codificar(p: PersonaAv): string {
  return ['av2', p.genero === 'mujer' ? 'm' : 'h', p.peinado, p.pelo, p.barba, p.barbaColor, p.piel, p.ojos, p.boca, p.ropa, p.ropaColor, p.lentes, p.aretes ? 1 : 0, p.audifonos ? 1 : 0, p.labios, p.fondo].join(':');
}

export function esPersona(v: string): boolean {
  return v.startsWith('av2:') || v.startsWith('av1:');
}

function acotar(n: number, max: number, def = 0): number {
  return Number.isInteger(n) && n >= 0 && n < max ? n : def;
}

function dentro(v: string, lista: Op[], def: string): string {
  return lista.some((x) => x.id === v) ? v : def;
}

export function personaPorDefecto(genero: GeneroAv): PersonaAv {
  return {
    genero,
    peinado: PEINADOS[genero][0].id,
    pelo: 2,
    barba: 'ninguna',
    barbaColor: 2,
    piel: 2,
    ojos: 1,
    boca: 'sonrisa',
    ropa: 'playera',
    ropaColor: genero === 'mujer' ? 0 : 7,
    lentes: 'ninguno',
    aretes: false,
    audifonos: false,
    labios: 1,
    fondo: 0
  };
}

export function decodificar(v: string): PersonaAv | null {
  if (v.startsWith('av2:')) {
    const t = v.split(':');
    if (t.length < 15) return null;
    const genero: GeneroAv = t[1] === 'm' ? 'mujer' : 'hombre';
    const d = personaPorDefecto(genero);
    return {
      genero,
      peinado: dentro(t[2], PEINADOS[genero], d.peinado),
      pelo: acotar(Number(t[3]), COLORES_PELO.length, d.pelo),
      barba: genero === 'hombre' ? dentro(t[4], BARBAS, 'ninguna') : 'ninguna',
      barbaColor: acotar(Number(t[5]), COLORES_PELO.length, d.barbaColor),
      piel: acotar(Number(t[6]), COLORES_PIEL.length, d.piel),
      ojos: acotar(Number(t[7]), COLORES_OJOS.length, d.ojos),
      boca: dentro(t[8], BOCAS, 'sonrisa'),
      ropa: dentro(t[9], ROPAS, 'playera'),
      ropaColor: acotar(Number(t[10]), COLORES_ROPA.length, d.ropaColor),
      lentes: dentro(t[11], LENTES, 'ninguno'),
      aretes: genero === 'mujer' && t[12] === '1',
      audifonos: t[13] === '1',
      labios: acotar(Number(t[14]), COLORES_LABIOS.length, d.labios),
      fondo: acotar(Number(t[15]), FONDOS.length, 0)
    };
  }
  if (v.startsWith('av1:')) {
    const t = v.split(':');
    const genero: GeneroAv = t[1] === 'm' ? 'mujer' : 'hombre';
    const d = personaPorDefecto(genero);
    const viejo: Record<string, string> = { corto: genero === 'mujer' ? 'bob' : 'corto' };
    const ped = viejo[t[2]] ?? t[2];
    return {
      ...d,
      peinado: dentro(ped, PEINADOS[genero], d.peinado),
      pelo: acotar(Number(t[3]) * 2, COLORES_PELO.length, d.pelo),
      barbaColor: acotar(Number(t[3]) * 2, COLORES_PELO.length, d.barbaColor),
      piel: acotar(Number(t[4]), COLORES_PIEL.length, d.piel),
      ropaColor: acotar(Number(t[5]), COLORES_ROPA.length, d.ropaColor),
      barba: genero === 'hombre' && t[6] === '1' ? 'completa' : 'ninguna',
      lentes: t[7] === '1' ? 'redondos' : 'ninguno'
    };
  }
  return null;
}

export function personaAleatoria(genero: GeneroAv): PersonaAv {
  const r = (n: number) => Math.floor(Math.random() * n);
  const pick = (l: Op[]) => l[r(l.length)].id;
  const pelo = r(COLORES_PELO.length);
  return {
    genero,
    peinado: pick(PEINADOS[genero]),
    pelo,
    barba: genero === 'hombre' && r(3) === 0 ? pick(BARBAS) : 'ninguna',
    barbaColor: pelo,
    piel: r(COLORES_PIEL.length),
    ojos: r(COLORES_OJOS.length),
    boca: pick(BOCAS),
    ropa: pick(ROPAS),
    ropaColor: r(COLORES_ROPA.length),
    lentes: r(4) === 0 ? pick(LENTES) : 'ninguno',
    aretes: genero === 'mujer' && r(2) === 0,
    audifonos: r(6) === 0,
    labios: r(COLORES_LABIOS.length),
    fondo: r(FONDOS.length)
  };
}
