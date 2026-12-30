import type { Lang } from '@/types/anschool';

const RULES: Array<{ test: RegExp; es: string; en: string }> = [
  { test: /invalid login credentials/i, es: 'Correo o contraseña incorrectos.', en: 'Wrong email or password.' },
  { test: /email not confirmed/i, es: 'Confirma tu correo antes de entrar (revisa tu bandeja).', en: 'Confirm your email before signing in (check your inbox).' },
  { test: /already registered|already been registered/i, es: 'Ese correo ya tiene una cuenta. Inicia sesión.', en: 'That email already has an account. Sign in instead.' },
  { test: /password should be at least|weak password|password is too short/i, es: 'La contraseña es muy corta o débil.', en: 'The password is too short or weak.' },
  { test: /rate limit|too many requests|security purposes/i, es: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.', en: 'Too many attempts. Wait a moment and try again.' },
  { test: /invalid.*email|unable to validate email/i, es: 'El correo no es válido.', en: 'The email is not valid.' },
  { test: /token.*(expired|invalid)|otp.*(expired|invalid)|expired/i, es: 'El código o enlace venció o no es válido.', en: 'The code or link expired or is not valid.' },
  { test: /same password|different from the old/i, es: 'La nueva contraseña debe ser distinta a la anterior.', en: 'The new password must differ from the old one.' },
  { test: /sin conexi[oó]n/i, es: 'Sin conexión con el servidor de cuentas.', en: 'Cannot reach the account server.' }
];

export function authErrorText(lang: Lang, raw: string | undefined): string {
  const message = (raw ?? '').trim();
  for (const rule of RULES) {
    if (rule.test.test(message)) return lang === 'en' ? rule.en : rule.es;
  }
  if (!message) return lang === 'en' ? 'Something went wrong. Try again.' : 'Algo salió mal. Inténtalo de nuevo.';
  return message;
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function passwordProblem(lang: Lang, password: string, confirm: string): string | null {
  if (password.length < 8) return lang === 'en' ? 'Use at least 8 characters.' : 'Usa al menos 8 caracteres.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return lang === 'en' ? 'Mix letters and numbers.' : 'Combina letras y números.';
  }
  if (password !== confirm) return lang === 'en' ? 'Passwords do not match.' : 'Las contraseñas no coinciden.';
  return null;
}
