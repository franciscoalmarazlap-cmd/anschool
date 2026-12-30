import { H, ROAD_L, ROAD_R, SCALE, W } from './raceEngine';

interface Pal {
  top: string;
  mid: string;
  bottom: string;
  accent: string;
  far: string;
  near: string;
  lit: string;
  asphalt: string;
  asphalt2: string;
}

const PALS: Pal[] = [
  { top: '#050b1a', mid: '#08182e', bottom: '#0b2540', accent: '#22d3ee', far: '#0c2238', near: '#0a1a2e', lit: '#67e8f9', asphalt: '#121a26', asphalt2: '#1b2636' },
  { top: '#050b1a', mid: '#08182e', bottom: '#0b2540', accent: '#22d3ee', far: '#0c2238', near: '#0a1a2e', lit: '#67e8f9', asphalt: '#121a26', asphalt2: '#1b2636' },
  { top: '#12061f', mid: '#1d0b33', bottom: '#2a0d45', accent: '#e879f9', far: '#2a0f44', near: '#1c0a30', lit: '#f0abfc', asphalt: '#1a1026', asphalt2: '#251838' },
  { top: '#1c0a08', mid: '#2e1209', bottom: '#4a1d0c', accent: '#fb923c', far: '#4a1c0d', near: '#2b1209', lit: '#fdba74', asphalt: '#1f1612', asphalt2: '#2c201a' },
];

const skyCache: Array<HTMLCanvasElement | null> = [];

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function buildSky(zone: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  if (!c) return null;
  const p = PALS[zone];
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.top);
  g.addColorStop(0.5, p.mid);
  g.addColorStop(1, p.bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = hash(i * 3 + zone) * W;
    const y = hash(i * 5 + zone * 7) * H;
    c.globalAlpha = 0.2 + hash(i * 11 + zone) * 0.6;
    c.fillStyle = i % 5 === 0 ? p.lit : '#ffffff';
    const r = 0.5 + hash(i * 13 + zone) * 1.1;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  const glow = c.createRadialGradient(W / 2, H * 0.08, 10, W / 2, H * 0.08, H * 0.7);
  glow.addColorStop(0, `${p.accent}33`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);
  return cv;
}

function layer(ctx: CanvasRenderingContext2D, scroll: number, gap: number, seed: number, draw: (side: number, y: number, r1: number, r2: number, r3: number) => void): void {
  const n0 = Math.floor((scroll - H) / gap) - 1;
  const n1 = Math.ceil((scroll + gap) / gap);
  for (let n = n0; n <= n1; n++) {
    const y = scroll - n * gap;
    for (let side = 0; side < 2; side++) {
      const k = n * 2 + side + seed;
      draw(side, y, hash(k), hash(k + 0.37), hash(k + 0.71));
    }
  }
}

function strip(side: number, w: number): number {
  return side === 0 ? 0 : W - w;
}

function farLayer(ctx: CanvasRenderingContext2D, zone: number, scroll: number, p: Pal): void {
  ctx.fillStyle = p.far;
  if (zone === 2) {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.16;
    const off = scroll % 28;
    ctx.beginPath();
    for (let y = off - 28; y < H; y += 28) {
      ctx.moveTo(0, y);
      ctx.lineTo(ROAD_L - 14, y);
      ctx.moveTo(ROAD_R + 14, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    return;
  }
  layer(ctx, scroll, 90, 100, (side, y, a, b) => {
    const w = 20 + a * 12;
    const h = 40 + b * 34;
    const x = strip(side, w) + (side === 0 ? -4 : 4);
    ctx.fillRect(x, y - h, w, h);
    if (zone === 3) {
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.lineTo(x + w / 2, y - h - 14);
      ctx.lineTo(x + w, y - h);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function nearLayer(ctx: CanvasRenderingContext2D, zone: number, scroll: number, p: Pal): void {
  layer(ctx, scroll, 64, 500, (side, y, a, b, c) => {
    if (zone === 1) {
      const w = 14 + a * 12;
      const h = 22 + b * 26;
      const x = side === 0 ? 30 - w : W - 30;
      ctx.fillStyle = p.near;
      ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x, y - h, w, 1.5);
      ctx.fillStyle = p.lit;
      for (let wy = y - h + 5; wy < y - 4; wy += 6) {
        for (let wx = x + 3; wx < x + w - 3; wx += 5) {
          if (hash(wx * 3.1 + wy * 1.7 + a * 40) > 0.45) {
            ctx.globalAlpha = 0.35 + hash(wx + wy) * 0.5;
            ctx.fillRect(wx, wy, 2.2, 2.6);
          }
        }
      }
      ctx.globalAlpha = 1;
    } else if (zone === 2) {
      const h = 18 + b * 16;
      const cx = side === 0 ? 16 + c * 8 : W - 16 - c * 8;
      ctx.fillStyle = p.near;
      ctx.beginPath();
      ctx.moveTo(cx, y - h);
      ctx.lineTo(cx + 9, y);
      ctx.lineTo(cx - 9, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(cx, y - h, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(cx, y - h, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      const w = 12 + a * 14;
      const h = 12 + b * 16;
      const x = side === 0 ? 30 - w + c * 4 : W - 30 - c * 4;
      ctx.fillStyle = p.near;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.2, y - h);
      ctx.lineTo(x + w * 0.7, y - h * 0.8);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y - h);
      ctx.lineTo(x + w * 0.7, y - h * 0.8);
      ctx.lineTo(x + w * 0.45, y - h * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  });
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, dist: number, zone: number, reduced: boolean): void {
  const z = Math.min(3, Math.max(1, zone));
  const p = PALS[z];
  if (skyCache[z] === undefined) skyCache[z] = buildSky(z);
  const sky = skyCache[z];
  if (sky) ctx.drawImage(sky, 0, 0);
  else {
    ctx.fillStyle = p.mid;
    ctx.fillRect(0, 0, W, H);
  }
  const scroll = dist * SCALE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, ROAD_L - 12, H);
  ctx.rect(ROAD_R + 12, 0, W - ROAD_R - 12, H);
  ctx.clip();
  farLayer(ctx, z, reduced ? 0 : scroll * 0.45, p);
  nearLayer(ctx, z, reduced ? 0 : scroll * 0.85, p);
  ctx.restore();
}

export function drawRoad(ctx: CanvasRenderingContext2D, dist: number, zone: number, trailColor: string): void {
  const z = Math.min(3, Math.max(1, zone));
  const p = PALS[z];
  const rw = ROAD_R - ROAD_L;
  const scroll = dist * SCALE;

  const sh = ctx.createLinearGradient(ROAD_L - 14, 0, ROAD_L, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = sh;
  ctx.fillRect(ROAD_L - 14, 0, 14, H);
  const sh2 = ctx.createLinearGradient(ROAD_R, 0, ROAD_R + 14, 0);
  sh2.addColorStop(0, 'rgba(0,0,0,.45)');
  sh2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh2;
  ctx.fillRect(ROAD_R, 0, 14, H);

  const g = ctx.createLinearGradient(ROAD_L, 0, ROAD_R, 0);
  g.addColorStop(0, p.asphalt);
  g.addColorStop(0.5, p.asphalt2);
  g.addColorStop(1, p.asphalt);
  ctx.fillStyle = g;
  ctx.fillRect(ROAD_L, 0, rw, H);

  ctx.fillStyle = 'rgba(255,255,255,.035)';
  const gr = (scroll % 60) - 60;
  for (let y = gr; y < H; y += 60) ctx.fillRect(ROAD_L, y, rw, 18);

  const curb = scroll % 32;
  for (let y = -32 + curb; y < H; y += 32) {
    ctx.fillStyle = trailColor;
    ctx.globalAlpha = 0.95;
    ctx.fillRect(ROAD_L - 6, y, 3, 16);
    ctx.fillRect(ROAD_R + 3, y, 3, 16);
    ctx.fillStyle = '#f8fafc';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(ROAD_L - 6, y + 16, 3, 16);
    ctx.fillRect(ROAD_R + 3, y + 16, 3, 16);
  }
  ctx.globalAlpha = 1;

  const eg1 = ctx.createLinearGradient(ROAD_L - 12, 0, ROAD_L + 8, 0);
  eg1.addColorStop(0, 'rgba(0,0,0,0)');
  eg1.addColorStop(0.55, trailColor);
  eg1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = eg1;
  ctx.fillRect(ROAD_L - 12, 0, 20, H);
  const eg2 = ctx.createLinearGradient(ROAD_R - 8, 0, ROAD_R + 12, 0);
  eg2.addColorStop(0, 'rgba(0,0,0,0)');
  eg2.addColorStop(0.45, trailColor);
  eg2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eg2;
  ctx.fillRect(ROAD_R - 8, 0, 20, H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(ROAD_L - 1, 0, 2, H);
  ctx.fillRect(ROAD_R - 1, 0, 2, H);

  const w = rw / 3;
  const off = scroll % 44;
  ctx.fillStyle = 'rgba(255,255,255,.34)';
  for (let y = -44 + off; y < H; y += 44) {
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(ROAD_L + w * i - 1.5, y + 2);
      ctx.arcTo(ROAD_L + w * i - 1.5, y, ROAD_L + w * i + 1.5, y, 1.5);
      ctx.lineTo(ROAD_L + w * i + 1.5, y + 20);
      ctx.lineTo(ROAD_L + w * i - 1.5, y + 20);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawObstacle(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, reduced: boolean): void {
  const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 6 + x);
  ctx.save();
  ctx.translate(x, y);
  const sh = ctx.createRadialGradient(2, 12, 1, 2, 12, 15);
  sh.addColorStop(0, 'rgba(0,0,0,.5)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(-14, 0, 32, 26);
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  halo.addColorStop(0, `rgba(251,146,60,${0.22 + pulse * 0.18})`);
  halo.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-22, -22, 44, 44);
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(-11, 8, 22, 4);
  const g = ctx.createLinearGradient(-10, 0, 10, 0);
  g.addColorStop(0, '#c2410c');
  g.addColorStop(0.4, '#fdba74');
  g.addColorStop(1, '#ea580c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 9);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff7ed';
  ctx.beginPath();
  ctx.moveTo(-3.6, -3);
  ctx.lineTo(3.6, -3);
  ctx.lineTo(5, 1.5);
  ctx.lineTo(-5, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6.4, 4.5);
  ctx.lineTo(6.4, 4.5);
  ctx.lineTo(7.4, 8);
  ctx.lineTo(-7.4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(254,240,138,${0.6 + pulse * 0.4})`;
  ctx.beginPath();
  ctx.arc(0, -14, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGateLine(ctx: CanvasRenderingContext2D, y: number, label: string, trailColor: string): void {
  const g = ctx.createLinearGradient(0, y - 14, 0, y + 6);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `${trailColor}55`);
  ctx.fillStyle = g;
  ctx.fillRect(ROAD_L, y - 14, ROAD_R - ROAD_L, 20);
  ctx.fillStyle = trailColor;
  ctx.fillRect(ROAD_L, y - 1.5, ROAD_R - ROAD_L, 3);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(ROAD_L - 6, y - 12, 6, 14);
  ctx.fillRect(ROAD_R, y - 12, 6, 14);
  ctx.fillStyle = 'rgba(5,8,16,.72)';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 30, y - 24);
  ctx.lineTo(W / 2 + 30, y - 24);
  ctx.lineTo(W / 2 + 24, y - 8);
  ctx.lineTo(W / 2 - 24, y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(label, W / 2, y - 12);
}
