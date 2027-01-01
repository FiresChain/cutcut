// Draw soft pieces back to front. Each top is a projected, rounded trapezoid.
// Contact points remain on the board when a released edge recoils upwards.
function createGel(tiles, edge, top, depth) {
  const finishes = new Map();
  const projectX = (x, y) => edge(y / 1000, x / 1000);
  const projectY = y => top + y * depth / 1000;

  // Cache the perspective correction for the specular layer only. The
  // dynamic surface, coloured side walls and lower shadow are independent.
  function finish(style, row) {
    const key = style.stepX + '/' + style.stepY + '/' + row;
    if (finishes.has(key)) return finishes.get(key);
    const src = style.topFinish;
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const ctx = c.getContext('2d');
    const start = row * style.stepY, end = start + style.stepY;
    const taper = (projectX(1000, start) - 720) / (projectX(1000, end) - 720);
    for (let i = 0; i < c.height; i++) {
      const w = c.width * (taper + (1 - taper) * i / c.height);
      ctx.drawImage(src, 0, i, c.width, 1, (c.width - w) / 2, i, w, 1);
    }
    finishes.set(key, c);
    return c;
  }

  function capPath(w, h, radius, inset, bow, dent) {
    const p = new Path2D();
    const r = Math.min(w / 3, h / 3, radius);
    p.moveTo(inset + r, 0);
    p.quadraticCurveTo(w / 2, dent - bow, w - inset - r, 0);
    p.quadraticCurveTo(w - inset, 0, w - inset + inset * r / h, r);
    p.quadraticCurveTo(w - inset / 2 + bow, h / 2, w - inset * r / h, h - r);
    p.quadraticCurveTo(w, h, w - r, h);
    p.quadraticCurveTo(w / 2, h + dent + bow, r, h);
    p.quadraticCurveTo(0, h, inset * r / h, h - r);
    p.quadraticCurveTo(inset / 2 - bow, h / 2, inset - inset * r / h, r);
    p.quadraticCurveTo(inset, 0, inset + r, 0);
    return p;
  }

  function piece(ctx, band, vertical, style, col, row, crossCount) {
    const { z0, z1, zMid, bulge, compression } = band;
    const volume = bulge * 1000;
    const across = (vertical ? row : col) / crossCount;
    // The compressed halves spread laterally, including their neighbours.
    const start = across * 1000 + (across - .5) * volume;
    const end = start + (1000 + volume) / crossCount;
    const x0 = (vertical ? band.from : start) + style.inset;
    const x1 = (vertical ? band.to : end) - style.inset;
    const y0 = (vertical ? start : band.from) + style.inset;
    const y1 = (vertical ? end : band.to) - style.inset;
    const back = projectY(y0), front = projectY(y1);
    const w = projectX(x1, y1) - projectX(x0, y1);
    const inset = (w - (projectX(x1, y0) - projectX(x0, y0))) * .5;
    const midX = (x1 + x0) / 2;
    const skew = (projectX(midX, y1) - projectX(midX, y0)) / (front - back);
    const lift = Math.min(8, compression * 48);
    const rearRise = (vertical ? (z0 + z1) / 2 : z0) + lift;
    const frontRise = (vertical ? (z0 + z1) / 2 : z1) + lift;
    const slope = vertical ? (z0 - z1) / w : 0;
    const h = front - back + rearRise - frontRise;
    const wall = Math.max(9, 28 + frontRise);
    const bow = Math.min(w, h, 180) * bulge * .58;
    const bend = vertical ? z0 + z1 - 2 * zMid : 0;
    const p = capPath(w, h, style.radius, inset, bow, bend);
    const color = style.colors[row * Math.round(1000 / style.stepX) + col];

    ctx.save();
    ctx.translate(projectX(midX, y0) - w / 2, back - rearRise - slope * w / 2);
    ctx.transform(1, slope, skew, 1, 0, 0);
    // A second rounded silhouette at the base closes the curved edges.
    ctx.save();
    ctx.translate(-wall * skew, wall);
    ctx.fillStyle = color;
    if (crossCount <= 4) {
      ctx.shadowColor = '#27170e78';
      ctx.shadowBlur = 10 * ctx.getTransform().a;
      ctx.shadowOffsetY = 6 * ctx.getTransform().a;
    }
    ctx.fill(p);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(34,15,13,.45)';
    ctx.fill(p);
    ctx.restore();

    // The front wall catches a bright line just under the wet lip.
    const r = Math.min(style.radius, w / 3, h / 3);
    ctx.beginPath();
    ctx.roundRect(0, h - r - 2, w, wall + r + 2, [0, 0, r, r]);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.drawImage(style.faceFinish, 0, h - r, w, wall + r);
    ctx.restore();

    ctx.fillStyle = color;
    ctx.fill(p);
    ctx.clip(p);
    const sheen = finish(style, row);
    ctx.drawImage(sheen, 0, 0, w, h);
    // Moving highlights follow the changing normal, not the camera.
    const strain = Math.min(1, Math.abs(compression) * 7 + Math.abs(z1 - z0) / 24);
    if (strain > .012) {
      const cx = w * (.25 + .2 * Math.sin(compression * 12));
      const shine = ctx.createLinearGradient(cx - w * .36, 0, cx + w * .25, h * .35);
      shine.addColorStop(0, '#ffffff00');
      shine.addColorStop(.53, 'rgba(255,255,255,' + strain * .2 + ')');
      shine.addColorStop(1, '#ffffff00');
      ctx.fillStyle = shine;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  return (ctx, state, elasticity) => {
    const { vertical, count } = state;
    const bands = jelly.bands(state, elasticity);
    const crossCount = vertical ? count : count * 2;
    const parent = tiles.style(vertical ? count : crossCount, count);
    const child = tiles.style(count * 2, vertical ? count : count * 2);
    const rows = vertical ? crossCount : bands.length;
    const cols = vertical ? bands.length : crossCount;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const band = bands[vertical ? col : row];
        piece(ctx, band, vertical, band.divided ? child : parent,
          vertical ? band.index : col, vertical ? row : band.index, crossCount);
      }
    }
  };
}
