// Crops: growth stages and the procedural pixel art for every crop at every
// stage. No images, no libraries — each plant is drawn from its own shape,
// so a crop is recognisable at a glance in every stage: mound, sprout, tall
// stalk, then an oversized fruit or flower that says "ripe, pick me".
// Ripe plants are drawn deliberately oversized: at contact-sheet size the
// fruit, not the leaf, is what the eye finds first.
import { CROPS } from './config.js';

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** Growth stage 0-3 from days of growth: seed, sprout, growing, ripe. */
export function stageOf(growth, crop) {
  if (growth >= crop.days) return 3;
  return Math.min(2, Math.floor((growth / crop.days) * 3));
}

export function stageName(stage) {
  return ['Seed', 'Sprout', 'Growing', 'Ripe'][stage] ?? 'Seed';
}

export function inSeason(crop, seasonId) {
  return crop.seasons.includes(seasonId);
}

/** The pill text on a shop card: "2d" plus "Regrow" when the crop fruits again. */
export function daysLabel(crop) {
  return crop.regrow > 0 ? `${crop.days}d · Regrow ${crop.regrow}d` : `${crop.days}d`;
}

/** Season badge text for a shop card, e.g. "Spring" or "All year". */
export function seasonLabel(crop) {
  if (crop.seasons.length >= 4) return 'All year';
  return crop.seasons.map((s) => s[0].toUpperCase() + s.slice(1)).join(' · ');
}

function leafPair(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x - s * 0.32, y - s * 0.12, s * 0.34, s * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + s * 0.32, y - s * 0.12, s * 0.34, s * 0.16, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw one crop at `stage` centred on (cx, cy) at size `s` (roughly the
 * plant's height in pixels). Stage 0 is a soil mound with seed dots; stage 1
 * a two-leaf sprout; stage 2 the full stalk or bush; stage 3 the same plant
 * carrying its oversized fruit, flower or head.
 */
export function drawCrop(ctx, crop, stage, cx, cy, s) {
  const { fruit, leaf } = crop;
  if (stage === 0) {
    ctx.fillStyle = '#6b4a2c';
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.28, s * 0.42, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    for (const dx of [-0.16, 0.05, 0.22]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + s * 0.2, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.3);
    ctx.lineTo(cx, cy - s * 0.05);
    ctx.stroke();
    leafPair(ctx, cx, cy - s * 0.08, s * 0.55, leaf);
    return;
  }
  // Stages 2 and 3 share the stalk; stage 3 adds the fruit.
  const tall = crop.shape === 'cob' || crop.shape === 'vine';
  const h = tall ? s * 0.95 : s * 0.62;
  ctx.strokeStyle = leaf;
  ctx.lineWidth = Math.max(3, s * 0.09);
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.3);
  ctx.lineTo(cx, cy + s * 0.3 - h);
  ctx.stroke();
  leafPair(ctx, cx, cy + s * 0.3 - h * 0.45, s * 0.6, leaf);
  leafPair(ctx, cx, cy + s * 0.3 - h * 0.75, s * 0.5, leaf);
  if (stage === 2) return;
  ctx.fillStyle = fruit;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  if (crop.shape === 'bulb') {
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.12, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath();
    ctx.arc(cx - s * 0.1, cy + s * 0.02, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'head') {
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.05, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a8d8a8';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.12, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'root') {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.2, cy - s * 0.28);
    ctx.lineTo(cx + s * 0.2, cy - s * 0.28);
    ctx.lineTo(cx, cy + s * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (crop.shape === 'cob') {
    for (const dx of [-0.2, 0.2]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy - s * 0.18, s * 0.13, s * 0.3, dx * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (crop.shape === 'berry') {
    for (const [dx, dy, r] of [[-0.2, -0.15, 0.13], [0.18, -0.28, 0.12], [0.02, -0.05, 0.14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (crop.shape === 'vine') {
    for (const [dx, dy] of [[-0.24, -0.35], [0.22, -0.55], [-0.05, -0.72]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, s * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // gourd: one big pumpkin, ribbed.
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.05, s * 0.42, s * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#b25a1a';
    ctx.lineWidth = 2;
    for (const dx of [-0.18, 0, 0.18]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + s * 0.05, s * 0.1, s * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = leaf;
    ctx.lineWidth = Math.max(3, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.26);
    ctx.lineTo(cx, cy - s * 0.42);
    ctx.stroke();
  }
}

/** The ripe mini-icon used in the hotbar, shop cards and harvest crate. */
export function drawCropIcon(ctx, crop, x, y, size) {
  drawCrop(ctx, crop, 3, x + size / 2, y + size * 0.62, size * 0.72);
}
