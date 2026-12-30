let audio: AudioContext | null = null;
const CLAVE = 'tt_sonido';

export function sonidoActivo(): boolean {
  try {
    return localStorage.getItem(CLAVE) !== 'off';
  } catch {
    return true;
  }
}

export function guardarSonido(v: boolean): void {
  try {
    localStorage.setItem(CLAVE, v ? 'on' : 'off');
  } catch {
    return;
  }
}

function ctx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (document.documentElement.dataset.motion === 'reduce') return null;
  try {
    if (!audio) {
      const A = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!A) return null;
      audio = new A();
    }
    if (audio.state === 'suspended') void audio.resume();
    return audio;
  } catch {
    return null;
  }
}

function tono(freq: number, dur: number, tipo: OscillatorType, vol: number, inicio: number, hasta?: number): void {
  const a = ctx();
  if (!a) return;
  const t0 = a.currentTime + inicio;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t0);
  if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function si(fn: () => void): void {
  if (sonidoActivo()) fn();
}

export const sfx = {
  dado: () =>
    si(() => {
      for (let i = 0; i < 5; i++) tono(220 + Math.random() * 260, 0.05, 'square', 0.035, i * 0.055);
      tono(140, 0.12, 'triangle', 0.06, 0.3);
    }),
  moneda: () =>
    si(() => {
      tono(988, 0.09, 'square', 0.04, 0);
      tono(1319, 0.2, 'square', 0.04, 0.08);
    }),
  perder: () =>
    si(() => {
      tono(330, 0.22, 'sawtooth', 0.04, 0, 160);
    }),
  compra: () =>
    si(() => {
      [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.14, 'triangle', 0.06, i * 0.07));
    }),
  logro: () =>
    si(() => {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, 0.18, 'sine', 0.07, i * 0.09));
    }),
  aviso: () =>
    si(() => {
      tono(880, 0.12, 'sine', 0.05, 0);
      tono(660, 0.16, 'sine', 0.05, 0.12);
    })
};

export function notificar(titulo: string, cuerpo: string): void {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !document.hidden) return;
    new Notification(titulo, { body: cuerpo, tag: 'tt-aviso' });
  } catch {
    return;
  }
}

export async function pedirPermisoAvisos(): Promise<boolean> {
  try {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    return (await Notification.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}
