import * as THREE from 'three';

/**
 * CardFactory — renders each curriculum module to an HTML5 canvas and
 * converts it into a THREE.CanvasTexture. No external image assets.
 */

const TEX_W = 1024;
const TEX_H = 634; // matches the 4.2 : 2.6 card plane aspect

/** Deterministic PRNG so each card's generative art is stable across reloads. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const probe = line ? `${line} ${word}` : word;
    if (ctx.measureText(probe).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = probe;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Abstract constellation / circuit motif drawn in the tier accent color. */
function drawGenerativeMotif(ctx, rand, accent) {
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 1.2;

  const nodes = [];
  const count = 7 + Math.floor(rand() * 5);
  for (let i = 0; i < count; i++) {
    nodes.push({
      x: TEX_W * 0.52 + rand() * TEX_W * 0.44,
      y: TEX_H * 0.08 + rand() * TEX_H * 0.5,
      r: 2 + rand() * 5,
    });
  }
  // Edges between nearby nodes
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      if (Math.hypot(dx, dy) < 220) {
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[j].x, nodes[j].y);
        ctx.stroke();
      }
    }
  }
  for (const n of nodes) {
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric arc accent
  ctx.globalAlpha = 0.1;
  const cx = TEX_W * (0.7 + rand() * 0.22);
  const cy = TEX_H * (0.2 + rand() * 0.35);
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, i * (26 + rand() * 14), rand() * Math.PI, rand() * Math.PI + 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Build the card texture for one curriculum item.
 * Returns { texture, canvas } so callers can dispose both.
 */
export function createCardTexture(item, tierMeta) {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(item.id * 7919 + 17);
  const accent = tierMeta.accent;

  // ── Background: deep pitch-black with a faint vertical lift
  const bg = ctx.createLinearGradient(0, 0, 0, TEX_H);
  bg.addColorStop(0, '#0c0f14');
  bg.addColorStop(0.55, '#070a0e');
  bg.addColorStop(1, '#04060a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Subtle grid texture
  ctx.strokeStyle = 'rgba(110, 130, 160, 0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= TEX_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TEX_H);
    ctx.stroke();
  }
  for (let y = 0; y <= TEX_H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(TEX_W, y);
    ctx.stroke();
  }

  drawGenerativeMotif(ctx, rand, accent);

  // ── Neon border with corner glow
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 26;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, TEX_W - 16, TEX_H - 16);
  ctx.restore();

  // Inner hairline
  ctx.strokeStyle = 'rgba(140, 160, 190, 0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(22, 22, TEX_W - 44, TEX_H - 44);

  // ── Giant ghost index number
  ctx.save();
  ctx.font = `300 300px 'JetBrains Mono', monospace`;
  ctx.fillStyle = 'rgba(140, 165, 200, 0.05)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(item.id).padStart(2, '0'), TEX_W - 36, TEX_H - 40);
  ctx.restore();

  // ── Header row: module index + tier chip
  ctx.font = `500 26px 'JetBrains Mono', monospace`;
  ctx.fillStyle = 'rgba(139, 148, 163, 0.9)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`MODULE ${String(item.id).padStart(2, '0')}`, 56, 56);

  const chipLabel = `TIER 0${tierMeta.index} · ${tierMeta.level}`;
  ctx.font = `700 22px 'JetBrains Mono', monospace`;
  const chipW = ctx.measureText(chipLabel).width + 36;
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.strokeRect(TEX_W - 56 - chipW, 50, chipW, 42);
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent;
  ctx.fillText(chipLabel, TEX_W - 56 - chipW + 18, 60);
  ctx.restore();

  // ── Title (wrapped, bold geometric sans)
  ctx.font = `700 64px 'Inter', sans-serif`;
  ctx.fillStyle = '#eef2f8';
  const titleLines = wrapText(ctx, item.title, TEX_W - 130);
  let ty = TEX_H * 0.36;
  for (const line of titleLines) {
    ctx.fillText(line, 56, ty);
    ty += 74;
  }

  // Accent underline beneath the title
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;
  ctx.fillStyle = accent;
  ctx.fillRect(56, ty + 8, 120, 4);
  ctx.restore();

  // ── Short abstract (muted)
  ctx.font = `300 30px 'Inter', sans-serif`;
  ctx.fillStyle = 'rgba(139, 148, 163, 0.95)';
  const absLines = wrapText(ctx, item.shortAbstract, TEX_W - 150);
  let ay = ty + 44;
  for (const line of absLines.slice(0, 3)) {
    ctx.fillText(line, 56, ay);
    ay += 42;
  }

  // ── Footer marker
  ctx.font = `300 20px 'JetBrains Mono', monospace`;
  ctx.fillStyle = 'rgba(74, 82, 96, 0.9)';
  ctx.fillText('GEN·AI ARCHIVE', 56, TEX_H - 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;

  return { texture, canvas };
}
