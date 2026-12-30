import type { Lang } from '@/types/anschool';

export const LANGS: Lang[] = ['es', 'en'];

const ES = {
  'nav.home': 'Inicio',
  'nav.scanner': 'Escáner',
  'nav.notebooks': 'Cuadernos',
  'nav.board': 'Pizarra',
  'nav.call': 'Llamada',
  'nav.challenges': 'Desafíos',
  'nav.lab': 'Laboratorio',
  'nav.main': 'Principal',
  'brand.home': 'Anschool, inicio',
  'settings.title': 'Configuración',
  'settings.open': 'Abrir configuración',
  'settings.close': 'Cerrar',
  'settings.demo': 'Modo Demo',
  'settings.demoDesc': 'Carga una racha y ejemplos para presentar la app.',
  'settings.demoOn': 'Abrir Modo Demo',
  'settings.appearance': 'Apariencia y tema',
  'settings.theme': 'Tema visual',
  'settings.reduceMotion': 'Reducir animaciones',
  'settings.largeText': 'Texto grande',
  'settings.highContrast': 'Alto contraste',
  'settings.ai': 'Mi proveedor y API de IA',
  'settings.aiDesc': 'Usa tu propia llave o el modo gratuito de Anschool.',
  'settings.aiOpen': 'Configurar IA',
  'settings.language': 'Idioma',
  'settings.install': 'Instalar app',
  'settings.installDesc': 'Instala Anschool en tu dispositivo y úsala sin conexión.',
  'settings.installBtn': 'Instalar Anschool',
  'settings.installNA': 'Tu navegador no ofrece la instalación ahora. Usa el menú del navegador: "Instalar" o "Añadir a pantalla de inicio".',
  'settings.profile': 'Perfil y vinculación',
  'settings.profileDesc': 'Edita tu perfil y, próximamente, vincula Almaraz Academy.',
  'settings.profileOpen': 'Ir a mi perfil',
  'theme.pro-tech': 'Pro Tech',
  'theme.pastel-study': 'Pastel Study',
  'theme.libreta-clasica': 'Libreta Clásica',
  'install.done': 'Anschool instalada',
  'api.title': 'Motores de IA gratuitos o propios',
  'api.save': 'Guardar',
  'api.clear': 'Borrar llaves',
  'api.show': 'Mostrar llave',
  'api.hide': 'Ocultar llave',
  'api.test': 'Probar',
  'api.paste': 'Pega tu API key (opcional)',
  'home.level': 'Tu nivel',
  'home.streak': 'Racha diaria',
  'home.books': 'Libros y micro-lecciones'
} as const;

export type TKey = keyof typeof ES;

const EN: Record<TKey, string> = {
  'nav.home': 'Home',
  'nav.scanner': 'Scanner',
  'nav.notebooks': 'Notebooks',
  'nav.board': 'Whiteboard',
  'nav.call': 'Call',
  'nav.challenges': 'Challenges',
  'nav.lab': 'Lab',
  'nav.main': 'Main',
  'brand.home': 'Anschool, home',
  'settings.title': 'Settings',
  'settings.open': 'Open settings',
  'settings.close': 'Close',
  'settings.demo': 'Demo mode',
  'settings.demoDesc': 'Loads a streak and examples to present the app.',
  'settings.demoOn': 'Open Demo mode',
  'settings.appearance': 'Appearance and theme',
  'settings.theme': 'Visual theme',
  'settings.reduceMotion': 'Reduce animations',
  'settings.largeText': 'Large text',
  'settings.highContrast': 'High contrast',
  'settings.ai': 'My AI provider and API',
  'settings.aiDesc': 'Use your own key or Anschool free mode.',
  'settings.aiOpen': 'Set up AI',
  'settings.language': 'Language',
  'settings.install': 'Install app',
  'settings.installDesc': 'Install Anschool on your device and use it offline.',
  'settings.installBtn': 'Install Anschool',
  'settings.installNA': 'Your browser is not offering installation right now. Use the browser menu: "Install" or "Add to Home Screen".',
  'settings.profile': 'Profile and linking',
  'settings.profileDesc': 'Edit your profile and, soon, link Almaraz Academy.',
  'settings.profileOpen': 'Go to my profile',
  'theme.pro-tech': 'Pro Tech',
  'theme.pastel-study': 'Pastel Study',
  'theme.libreta-clasica': 'Classic Notebook',
  'install.done': 'Anschool installed',
  'api.title': 'Free or custom AI engines',
  'api.save': 'Save',
  'api.clear': 'Delete keys',
  'api.show': 'Show key',
  'api.hide': 'Hide key',
  'api.test': 'Test',
  'api.paste': 'Paste your API key (optional)',
  'home.level': 'Your level',
  'home.streak': 'Daily streak',
  'home.books': 'Books and micro-lessons'
};

const DICT: Record<Lang, Record<TKey, string>> = { es: ES, en: EN };

export function pick<T>(lang: Lang, value: { es: T; en: T }): T {
  return lang === 'en' ? value.en : value.es;
}

export function translate(lang: Lang, key: TKey): string {
  return DICT[lang]?.[key] ?? ES[key];
}
