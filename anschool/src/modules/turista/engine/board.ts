import type { Casilla, Continente, Zona } from './types';

export const ZONA_INFO: Record<Zona, { es: string; en: string; color: string; multiplicador: number }> = {
  emergentes: { es: 'Emergentes', en: 'Emerging', color: '#34d399', multiplicador: 1 },
  expansion: { es: 'Expansión', en: 'Expansion', color: '#38bdf8', multiplicador: 1.2 },
  hubs: { es: 'Hubs Globales', en: 'Global Hubs', color: '#a78bfa', multiplicador: 1.5 },
  elite: { es: 'Élite Tech', en: 'Elite Tech', color: '#fbbf24', multiplicador: 2 }
};

export const CONTINENTE_INFO: Record<Continente, { es: string; en: string }> = {
  africa: { es: 'África', en: 'Africa' },
  asia: { es: 'Asia', en: 'Asia' },
  europa: { es: 'Europa', en: 'Europe' },
  america: { es: 'América', en: 'Americas' },
  oceania: { es: 'Oceanía', en: 'Oceania' }
};

type P = [string, string, string, string, Zona, Continente, number, string];

export interface GrupoInfo {
  es: string;
  en: string;
  color: string;
  continente: Continente;
}

export const GRUPO_INFO: Record<string, GrupoInfo> = {
  af1: { es: 'Sabana Digital', en: 'Digital Savanna', color: '#f59e0b', continente: 'africa' },
  af2: { es: 'Costa Atlántica', en: 'Atlantic Coast', color: '#ea580c', continente: 'africa' },
  af3: { es: 'Ruta del Nilo y el Cabo', en: 'Nile & Cape Route', color: '#b45309', continente: 'africa' },
  as1: { es: 'Sudeste en Auge', en: 'Rising Southeast', color: '#ef4444', continente: 'asia' },
  as2: { es: 'Eje del Pacífico', en: 'Pacific Axis', color: '#ec4899', continente: 'asia' },
  as3: { es: 'Mares del Sur', en: 'Southern Seas', color: '#14b8a6', continente: 'oceania' },
  eu1: { es: 'Puerta Mediterránea', en: 'Mediterranean Gate', color: '#3b82f6', continente: 'europa' },
  eu2: { es: 'Capitales Tech', en: 'Tech Capitals', color: '#6366f1', continente: 'europa' },
  eu3: { es: 'Élite Alpina y Báltica', en: 'Alpine & Baltic Elite', color: '#0ea5e9', continente: 'europa' },
  am1: { es: 'Andes y Pampa', en: 'Andes & Pampas', color: '#22c55e', continente: 'america' },
  am2: { es: 'Cono Sur y Norte', en: 'Southern Cone & North', color: '#16a34a', continente: 'america' },
  am3: { es: 'Norteamérica', en: 'North America', color: '#84cc16', continente: 'america' }
};

export interface LadoInfo {
  continente: Continente;
  es: string;
  en: string;
  color: string;
  desde: number;
  hasta: number;
}

export const LADOS: LadoInfo[] = [
  { continente: 'africa', es: 'ÁFRICA', en: 'AFRICA', color: '#f59e0b', desde: 1, hasta: 10 },
  { continente: 'asia', es: 'ASIA Y OCEANÍA', en: 'ASIA & OCEANIA', color: '#ef4444', desde: 12, hasta: 21 },
  { continente: 'europa', es: 'EUROPA', en: 'EUROPE', color: '#3b82f6', desde: 23, hasta: 32 },
  { continente: 'america', es: 'AMÉRICA', en: 'AMERICAS', color: '#22c55e', desde: 34, hasta: 43 }
];

export const CONTINENTE_COLOR: Record<Continente, string> = {
  africa: '#f59e0b',
  asia: '#ef4444',
  europa: '#3b82f6',
  america: '#22c55e',
  oceania: '#14b8a6'
};

const PAISES: P[] = [
  ['KE', 'Kenia', 'Kenya', '🇰🇪', 'emergentes', 'africa', 100, 'af1'],
  ['RW', 'Ruanda', 'Rwanda', '🇷🇼', 'emergentes', 'africa', 135, 'af1'],
  ['NG', 'Nigeria', 'Nigeria', '🇳🇬', 'emergentes', 'africa', 110, 'af2'],
  ['GH', 'Ghana', 'Ghana', '🇬🇭', 'emergentes', 'africa', 115, 'af2'],
  ['SN', 'Senegal', 'Senegal', '🇸🇳', 'emergentes', 'africa', 105, 'af2'],
  ['EG', 'Egipto', 'Egypt', '🇪🇬', 'emergentes', 'africa', 120, 'af3'],
  ['MA', 'Marruecos', 'Morocco', '🇲🇦', 'emergentes', 'africa', 125, 'af3'],
  ['ZA', 'Sudáfrica', 'South Africa', '🇿🇦', 'expansion', 'africa', 180, 'af3'],
  ['VN', 'Vietnam', 'Vietnam', '🇻🇳', 'emergentes', 'asia', 140, 'as1'],
  ['IN', 'India', 'India', '🇮🇳', 'emergentes', 'asia', 150, 'as1'],
  ['TH', 'Tailandia', 'Thailand', '🇹🇭', 'expansion', 'asia', 190, 'as1'],
  ['AE', 'Emiratos Árabes', 'United Arab Emirates', '🇦🇪', 'hubs', 'asia', 340, 'as2'],
  ['SG', 'Singapur', 'Singapore', '🇸🇬', 'elite', 'asia', 540, 'as2'],
  ['JP', 'Japón', 'Japan', '🇯🇵', 'elite', 'asia', 570, 'as2'],
  ['AU', 'Australia', 'Australia', '🇦🇺', 'hubs', 'oceania', 320, 'as3'],
  ['NZ', 'Nueva Zelanda', 'New Zealand', '🇳🇿', 'expansion', 'oceania', 270, 'as3'],
  ['PL', 'Polonia', 'Poland', '🇵🇱', 'expansion', 'europa', 230, 'eu1'],
  ['ES', 'España', 'Spain', '🇪🇸', 'hubs', 'europa', 300, 'eu1'],
  ['IT', 'Italia', 'Italy', '🇮🇹', 'hubs', 'europa', 350, 'eu1'],
  ['FR', 'Francia', 'France', '🇫🇷', 'hubs', 'europa', 380, 'eu2'],
  ['GB', 'Reino Unido', 'United Kingdom', '🇬🇧', 'hubs', 'europa', 390, 'eu2'],
  ['DE', 'Alemania', 'Germany', '🇩🇪', 'hubs', 'europa', 420, 'eu2'],
  ['EE', 'Estonia', 'Estonia', '🇪🇪', 'elite', 'europa', 450, 'eu3'],
  ['CH', 'Suiza', 'Switzerland', '🇨🇭', 'elite', 'europa', 500, 'eu3'],
  ['CO', 'Colombia', 'Colombia', '🇨🇴', 'emergentes', 'america', 130, 'am1'],
  ['PE', 'Perú', 'Peru', '🇵🇪', 'emergentes', 'america', 145, 'am1'],
  ['AR', 'Argentina', 'Argentina', '🇦🇷', 'expansion', 'america', 240, 'am1'],
  ['BR', 'Brasil', 'Brazil', '🇧🇷', 'expansion', 'america', 200, 'am2'],
  ['CL', 'Chile', 'Chile', '🇨🇱', 'expansion', 'america', 250, 'am2'],
  ['MX', 'México', 'Mexico', '🇲🇽', 'expansion', 'america', 210, 'am2'],
  ['CA', 'Canadá', 'Canada', '🇨🇦', 'hubs', 'america', 360, 'am3'],
  ['US', 'Estados Unidos', 'United States', '🇺🇸', 'elite', 'america', 600, 'am3']
];

export const DATOS_PAIS: Record<string, { es: string; en: string }> = {
  KE: { es: 'Silicon Savannah: Nairobi lidera el dinero móvil con M-Pesa.', en: 'Silicon Savannah: Nairobi leads mobile money with M-Pesa.' },
  RW: { es: 'Kigali apuesta por drones médicos y una ciudad inteligente.', en: 'Kigali bets on medical drones and a smart city.' },
  NG: { es: 'Lagos concentra buena parte de las startups fintech africanas.', en: 'Lagos hosts a large share of Africa’s fintech startups.' },
  GH: { es: 'Accra atrae centros de inteligencia artificial y emprendedores.', en: 'Accra attracts AI labs and founders.' },
  SN: { es: 'Dakar es un punto clave de cables submarinos y emprendimiento.', en: 'Dakar is a key hub for subsea cables and startups.' },
  EG: { es: 'Puerta de los cables submarinos entre Europa y Asia.', en: 'Gateway of the subsea cables between Europe and Asia.' },
  MA: { es: 'Polo industrial y de energías renovables del Mediterráneo.', en: 'Industrial and renewable-energy hub of the Mediterranean.' },
  ZA: { es: 'Mayor ecosistema tecnológico del sur de África.', en: 'Largest tech ecosystem in southern Africa.' },
  VN: { es: 'Manufactura electrónica y software en rápido crecimiento.', en: 'Fast-growing electronics manufacturing and software.' },
  IN: { es: 'Bangalore y el sistema de pagos UPI: potencia del software.', en: 'Bangalore and the UPI payments system: a software powerhouse.' },
  TH: { es: 'Centro digital y de manufactura del sudeste asiático.', en: 'Digital and manufacturing center of Southeast Asia.' },
  AE: { es: 'Dubái y Abu Dabi invierten en IA y ciudades inteligentes.', en: 'Dubai and Abu Dhabi invest in AI and smart cities.' },
  SG: { es: 'Ciudad-estado fintech y puerto de datos del Pacífico.', en: 'Fintech city-state and data port of the Pacific.' },
  JP: { es: 'Robótica, semiconductores y electrónica de consumo.', en: 'Robotics, semiconductors and consumer electronics.' },
  AU: { es: 'Sídney y Melbourne destacan en fintech y ciberseguridad.', en: 'Sydney and Melbourne stand out in fintech and cybersecurity.' },
  NZ: { es: 'Cuna de software contable en la nube y efectos visuales.', en: 'Home of cloud accounting software and visual effects.' },
  PL: { es: 'Gran centro de servicios de software de Europa del Este.', en: 'Major software services hub of Eastern Europe.' },
  ES: { es: 'Barcelona recibe cada año el Mobile World Congress.', en: 'Barcelona hosts the Mobile World Congress every year.' },
  IT: { es: 'Robótica industrial y diseño de clase mundial.', en: 'Industrial robotics and world-class design.' },
  FR: { es: 'París alberga Station F, un campus gigante de startups.', en: 'Paris hosts Station F, a giant startup campus.' },
  GB: { es: 'Londres es la capital fintech de Europa.', en: 'London is Europe’s fintech capital.' },
  DE: { es: 'Industria 4.0 e ingeniería en Berlín y Múnich.', en: 'Industry 4.0 and engineering in Berlin and Munich.' },
  EE: { es: 'Gobierno digital y e-Residency para emprender desde cualquier lugar.', en: 'Digital government and e-Residency to start up from anywhere.' },
  CH: { es: 'Zúrich y el Crypto Valley de Zug atraen innovación financiera.', en: 'Zurich and Zug’s Crypto Valley attract financial innovation.' },
  CO: { es: 'Medellín, ciudad símbolo de innovación y transformación digital.', en: 'Medellín, a symbol of innovation and digital transformation.' },
  PE: { es: 'Lima impulsa un ecosistema fintech emergente.', en: 'Lima drives an emerging fintech ecosystem.' },
  AR: { es: 'Buenos Aires vio nacer a Mercado Libre, un unicornio regional.', en: 'Buenos Aires gave birth to Mercado Libre, a regional unicorn.' },
  BR: { es: 'São Paulo: el mayor ecosistema de startups de Latinoamérica.', en: 'São Paulo: Latin America’s largest startup ecosystem.' },
  CL: { es: 'Start-Up Chile, programa pionero de aceleración.', en: 'Start-Up Chile, a pioneering accelerator program.' },
  MX: { es: 'Guadalajara y Ciudad de México: manufactura y fintech.', en: 'Guadalajara and Mexico City: manufacturing and fintech.' },
  CA: { es: 'Toronto y Montreal lideran la investigación en IA.', en: 'Toronto and Montreal lead AI research.' },
  US: { es: 'Silicon Valley, cuna de gigantes tecnológicos.', en: 'Silicon Valley, birthplace of tech giants.' }
};

export function datoPais(codigo: string): { es: string; en: string } {
  return DATOS_PAIS[codigo] ?? { es: '', en: '' };
}

const ORDEN: string[] = [
  'S',
  'KE', 'RW', 'MSG', 'NG', 'GH', 'SN', 'COR', 'EG', 'MA', 'ZA',
  'SAT',
  'VN', 'IN', 'TH', 'MSG', 'AE', 'SG', 'JP', 'COR', 'AU', 'NZ',
  'MER',
  'PL', 'ES', 'IT', 'MSG', 'FR', 'GB', 'DE', 'COR', 'EE', 'CH',
  'IMP',
  'CO', 'PE', 'AR', 'MSG', 'BR', 'CL', 'MX', 'COR', 'CA', 'US'
];

const ESPECIALES: Record<string, { tipo: Casilla['tipo']; es: string; en: string; bandera: string }> = {
  S: { tipo: 'salida', es: 'Salida', en: 'Start', bandera: '🏁' },
  SAT: { tipo: 'sat', es: 'Auditoría SAT', en: 'SAT Audit', bandera: '🏛️' },
  IMP: { tipo: 'impuesto', es: 'Declaración anual', en: 'Annual tax return', bandera: '🧾' },
  MSG: { tipo: 'mensaje', es: 'Mensaje de texto', en: 'Text message', bandera: '💬' },
  COR: { tipo: 'correo', es: 'Correo', en: 'Email', bandera: '✉️' },
  MER: { tipo: 'mercado', es: 'Evento de mercado', en: 'Market event', bandera: '📈' }
};

function buildBoard(): Casilla[] {
  const board: Casilla[] = [];
  ORDEN.forEach((code, idx) => {
    const pais = PAISES.find((p) => p[0] === code);
    if (pais) {
      board.push({
        idx,
        tipo: 'pais',
        codigo: pais[0],
        nombre: { es: pais[1], en: pais[2] },
        bandera: pais[3],
        zona: pais[4],
        continente: pais[5],
        grupo: pais[7],
        valor: pais[6]
      });
      return;
    }
    const e = ESPECIALES[code];
    board.push({ idx, tipo: e.tipo, codigo: code, nombre: { es: e.es, en: e.en }, bandera: e.bandera, valor: 0 });
  });
  return board;
}

export const TABLERO: Casilla[] = buildBoard();
export const N_CASILLAS = TABLERO.length;
export const COSTO_EVOLUCION = [0.6, 1.2, 2.0];
export const RENTA_PCT = [0.15, 0.25, 0.35, 0.5];
export const NOMBRE_NIVEL: Array<{ es: string; en: string }> = [
  { es: 'Sin dueño', en: 'Unowned' },
  { es: 'N1 Startup', en: 'L1 Startup' },
  { es: 'N2 Sucursal', en: 'L2 Branch' },
  { es: 'N3 Sede Regional', en: 'L3 Regional HQ' },
  { es: 'N4 Corporativo Global', en: 'L4 Global Corporate' }
];
export const SAT_CASILLA = TABLERO.find((c) => c.tipo === 'sat')?.idx ?? 6;
export const CASILLAS_PAIS = TABLERO.filter((c) => c.tipo === 'pais').map((c) => c.idx);

export function paisesDeContinente(c: Continente): Casilla[] {
  return TABLERO.filter((x) => x.tipo === 'pais' && x.continente === c);
}

export function paisesDeGrupo(g: string): Casilla[] {
  return TABLERO.filter((x) => x.tipo === 'pais' && x.grupo === g);
}

export const GRUPOS_ORDEN = Object.keys(GRUPO_INFO);
