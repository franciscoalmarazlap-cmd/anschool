import type { CarLook } from '../avatar/look';

function rp(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  rp(ctx, x, y, w, h, r);
  ctx.fill();
}

export function shade(hex: string, amt: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (v: number): number => {
    const t = amt >= 0 ? 255 : 0;
    return Math.round(v + (t - v) * Math.abs(amt));
  };
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

function drawBody(ctx: CanvasRenderingContext2D, look: CarLook, lights: boolean): void {
  ctx.fillStyle = '#05060a';
  rr(ctx, -17.5, -16, 7, 14, 2.5);
  rr(ctx, 10.5, -16, 7, 14, 2.5);
  rr(ctx, -17.5, 8, 7, 14, 2.5);
  rr(ctx, 10.5, 8, 7, 14, 2.5);
  ctx.fillStyle = look.wheels;
  rr(ctx, -16.5, -13.5, 5, 9, 1.5);
  rr(ctx, 11.5, -13.5, 5, 9, 1.5);
  rr(ctx, -16.5, 10.5, 5, 9, 1.5);
  rr(ctx, 11.5, 10.5, 5, 9, 1.5);

  if (look.spoiler !== 'none') {
    const big = look.spoiler === 'big';
    const w = big ? 32 : 23;
    ctx.fillStyle = '#0b1220';
    rr(ctx, -w / 2, 19.5, w, big ? 5.5 : 3.5, 1.5);
    ctx.fillStyle = shade(look.color, -0.25);
    rr(ctx, -w / 2, 19.5, 3, big ? 7 : 5, 1);
    rr(ctx, w / 2 - 3, 19.5, 3, big ? 7 : 5, 1);
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(-w / 2 + 4, 20, w - 8, 0.9);
  }

  const g = ctx.createLinearGradient(-13, 0, 13, 0);
  g.addColorStop(0, shade(look.color, -0.35));
  g.addColorStop(0.35, shade(look.color, 0.22));
  g.addColorStop(0.7, look.color);
  g.addColorStop(1, shade(look.color, -0.4));
  ctx.fillStyle = g;
  rp(ctx, -13, -22, 26, 44, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.fillStyle = look.decalColor;
  if (look.decal === 'stripes') {
    ctx.fillRect(-5, -22, 3, 44);
    ctx.fillRect(2, -22, 3, 44);
  } else if (look.decal === 'dots') {
    for (const [dx, dy] of [[-8, -14], [8, -14], [-8, 14], [8, 14], [0, 2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.decal === 'flame') {
    ctx.beginPath();
    ctx.moveTo(-11, 21);
    ctx.lineTo(-7, 8);
    ctx.lineTo(-3, 13);
    ctx.lineTo(0, 3);
    ctx.lineTo(3, 13);
    ctx.lineTo(7, 8);
    ctx.lineTo(11, 21);
    ctx.closePath();
    ctx.fill();
  } else if (look.decal === 'star') {
    for (const [dx, dy] of [[-6, -12], [6, 0], [-5, 12]]) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 ? 1.8 : 4;
        ctx.lineTo(dx + Math.cos(ang) * rad, dy + Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = 'rgba(255,255,255,.16)';
  rp(ctx, -9, -21, 8, 11, 4);
  ctx.fill();

  const gl = ctx.createLinearGradient(0, -11, 0, 2);
  gl.addColorStop(0, '#1e293b');
  gl.addColorStop(1, '#05070d');
  ctx.fillStyle = gl;
  rp(ctx, -9, -11, 18, 13, 3.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(147,197,253,.35)';
  ctx.beginPath();
  ctx.moveTo(-7, -9.5);
  ctx.lineTo(-2, -9.5);
  ctx.lineTo(-5.5, -1);
  ctx.lineTo(-7.5, -1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = shade(look.color, -0.3);
  rr(ctx, -15.5, -8, 3, 4, 1.2);
  rr(ctx, 12.5, -8, 3, 4, 1.2);

  ctx.fillStyle = '#fffbe6';
  rr(ctx, -10.5, -21.5, 6, 3, 1.4);
  rr(ctx, 4.5, -21.5, 6, 3, 1.4);
  if (lights) {
    ctx.fillStyle = '#ef4444';
    rr(ctx, -10.5, 19, 6, 2.2, 1);
    rr(ctx, 4.5, 19, 6, 2.2, 1);
  }
}

function drawBeams(ctx: CanvasRenderingContext2D): void {
  const b = ctx.createLinearGradient(0, -22, 0, -92);
  b.addColorStop(0, 'rgba(255,248,214,.26)');
  b.addColorStop(1, 'rgba(255,248,214,0)');
  ctx.fillStyle = b;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 7.5 - 3, -22);
    ctx.lineTo(sx * 7.5 + 3, -22);
    ctx.lineTo(sx * 7.5 + sx * 12 + 9, -92);
    ctx.lineTo(sx * 7.5 + sx * 12 - 9, -92);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGlowTail(ctx: CanvasRenderingContext2D): void {
  const r = ctx.createRadialGradient(0, 24, 1, 0, 24, 20);
  r.addColorStop(0, 'rgba(239,68,68,.32)');
  r.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.fillStyle = r;
  ctx.fillRect(-22, 8, 44, 34);
}

function softShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, a: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCar(ctx: CanvasRenderingContext2D, x: number, y: number, look: CarLook, scale = 1, lift = 0): void {
  ctx.save();
  if (lift > 0) softShadow(ctx, x + 2, y + 4, 24, 34, 0.45);
  ctx.translate(x, y - lift);
  const k = scale * (1 + lift / 90);
  ctx.scale(k, k);
  if (lift <= 0) softShadow(ctx, 2, 3, 24, 34, 0.5);
  drawBeams(ctx);
  drawGlowTail(ctx);
  drawBody(ctx, look, true);
  ctx.restore();
}

const BOT_LOOK: CarLook = { color: '#22d3ee', decal: 'stripes', decalColor: 'rgba(255,255,255,.55)', wheels: '#1f2937', spoiler: 'small' };

export function drawBot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, scale = 0.95): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  softShadow(ctx, 2, 3, 23, 32, 0.45);
  drawBeams(ctx);
  drawBody(ctx, { ...BOT_LOOK, color }, true);
  ctx.restore();
}
