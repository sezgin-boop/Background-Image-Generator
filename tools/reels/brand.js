// The Hueloop wordmark, drawn on a 2D canvas, for the reels (tools/reels/reel.js) and the Pinterest
// pins (tools/pins/pin.js): "huelo" + the rainbow "o" with its spark + "p", as on the site.

/** The Hueloop wordmark ("huelo" + a rainbow "o" with a spark + "p"), centered at cx, cy. */
export function drawWordmark(ctx, cx, cy, size, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${size}px Outfit`;
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${-0.04 * size}px`;
  const a = 'huelo';
  const o = 'o';
  const p = 'p';
  const wa = ctx.measureText(a).width;
  const wo = ctx.measureText(o).width;
  const wp = ctx.measureText(p).width;
  let x = cx - (wa + wo + wp) / 2;
  const base = cy + size * 0.34;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f5f3ef';
  ctx.fillText(a, x, base);
  x += wa;
  const g = ctx.createConicGradient((200 * Math.PI) / 180 - Math.PI / 2, x + wo * 0.492, base - size * 0.26);
  ['#ff3d77', '#ffb300', '#2ee6a6', '#3d7dff', '#a45cff', '#ff3d77'].forEach((c, i) => g.addColorStop(i / 5, c));
  ctx.fillStyle = g;
  ctx.fillText(o, x, base);
  // The spark in the middle of the o.
  const sx = x + wo * 0.492;
  const sy = base - size * 0.245;
  const r = size * 0.085;
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f5f3ef';
  ctx.beginPath();
  ctx.moveTo(sx, sy - r);
  ctx.quadraticCurveTo(sx + r * 0.12, sy - r * 0.12, sx + r, sy);
  ctx.quadraticCurveTo(sx + r * 0.12, sy + r * 0.12, sx, sy + r);
  ctx.quadraticCurveTo(sx - r * 0.12, sy + r * 0.12, sx - r, sy);
  ctx.quadraticCurveTo(sx - r * 0.12, sy - r * 0.12, sx, sy - r);
  ctx.fill();
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f5f3ef';
  ctx.fillText(p, x + wo, base);
  ctx.restore();
}
