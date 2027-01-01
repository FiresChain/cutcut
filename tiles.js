(() => {
  const mosaicSize = 1000;
  const faceDepth = 33;
  const clamp = (value) => Math.max(0, Math.min(1, value));

  function integralColors(source) {
    const { width, height } = source;
    const stride = (width + 1) * 3;
    const totals = new Uint32Array(stride * (height + 1));
    const { data } = source.getContext('2d').getImageData(0, 0, width, height);
    let pixel = 0;

    for (let y = 1; y <= height; y++) {
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let x = 1; x <= width; x++) {
        red += data[pixel];
        green += data[pixel + 1];
        blue += data[pixel + 2];
        pixel += 4;

        const above = (y - 1) * stride + x * 3;
        totals[above + stride] = totals[above] + red;
        totals[above + stride + 1] = totals[above + 1] + green;
        totals[above + stride + 2] = totals[above + 2] + blue;
      }
    }

    return (x, y, right, bottom) => {
      const upper = y * stride + x * 3;
      const lower = bottom * stride + x * 3;
      const offset = (right - x) * 3;
      const area = (right - x) * (bottom - y);
      const mean = (channel) => Math.round((
        totals[lower + offset + channel] - totals[lower + channel]
        - totals[upper + offset + channel] + totals[upper + channel]
      ) / area);
      return [mean(0), mean(1), mean(2)];
    };
  }

  function canvas(width, height) {
    const bitmap = document.createElement('canvas');
    bitmap.width = width;
    bitmap.height = height;
    return bitmap;
  }

  function roundedPath(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function finishTexture(width, height, radius, gloss, paint) {
    const scale = Math.min(2, 768 / Math.max(width, height));
    const bitmap = canvas(Math.ceil(width * scale), Math.ceil(height * scale));
    const ctx = bitmap.getContext('2d');
    ctx.scale(bitmap.width / width, bitmap.height / height);
    paint(ctx, width, height, radius, gloss);
    return bitmap;
  }

  function paintLighting(ctx, width, height, measureLight) {
    const { width: pixelWidth, height: pixelHeight } = ctx.canvas;
    const pixels = ctx.createImageData(pixelWidth, pixelHeight);
    const dx = width / pixelWidth;
    const dy = height / pixelHeight;
    const antialias = Math.max(dx, dy);
    let offset = 0;

    for (let row = 0; row < pixelHeight; row++) {
      const y = (row + .5) * dy;
      for (let col = 0; col < pixelWidth; col++) {
        measureLight(pixels.data, offset, (col + .5) * dx, y, antialias);
        offset += 4;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }

  function shadePixel(data, offset, shadow, light, coverage) {
    const shade = shadow * (1 - light);
    const alpha = shade + light;
    if (alpha <= 0 || coverage <= 0) return;

    data[offset] = (34 * shade + 255 * light) / alpha;
    data[offset + 1] = (23 * shade + 252 * light) / alpha;
    data[offset + 2] = (28 * shade + 248 * light) / alpha;
    data[offset + 3] = 255 * alpha * coverage;
  }

  function white(alpha) {
    return `rgba(255, 252, 248, ${alpha})`;
  }

  function gaussian(value, center, spread) {
    const distance = (value - center) / spread;
    return Math.exp(-distance * distance);
  }

  function reflection(ctx, x, y, width, height, strength) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const bloom = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    bloom.addColorStop(0, white(strength));
    bloom.addColorStop(.4, white(strength * .54));
    bloom.addColorStop(1, white(0));
    ctx.fillStyle = bloom;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function paintTop(ctx, width, height, radius, gloss) {
    const edge = Math.min(width, height);
    const bevel = radius * .9;
    const halfWidth = width / 2;
    const halfHeight = height / 2;

    paintLighting(ctx, width, height, (data, offset, x, y, antialias) => {
      // Find the nearest point on the rounded perimeter and its outward normal.
      const edgeX = Math.abs(x - halfWidth) - (halfWidth - radius);
      const edgeY = Math.abs(y - halfHeight) - (halfHeight - radius);
      const cornerX = Math.max(edgeX, 0);
      const cornerY = Math.max(edgeY, 0);
      const arc = Math.sqrt(cornerX * cornerX + cornerY * cornerY);
      const distance = radius - arc - Math.min(Math.max(edgeX, edgeY), 0);
      const coverage = clamp(.5 + distance / antialias);
      if (coverage === 0) return;

      const curve = clamp(1 - distance / bevel);
      const normalX = arc ? cornerX / arc : Number(edgeX >= edgeY);
      const normalY = arc ? cornerY / arc : Number(edgeY > edgeX);
      const lit = normalX * (x < halfWidth ? .72 : -.72) + normalY * (y < halfHeight ? .9 : -.9);
      const roll = Math.sin(curve * Math.PI / 2);
      const dome = .066 - .068 * x / width - .094 * y / height;
      const shade = gloss * (dome + .32 * lit * roll - .11 * curve ** 5 + .077 * curve ** 12);
      shadePixel(data, offset, Math.max(-shade, 0), Math.max(shade, 0), coverage);
    });

    ctx.save();
    roundedPath(ctx, 0, 0, width, height, radius);
    ctx.clip();

    reflection(ctx, width * .14, height * .11, width * .4, height * .21, gloss * .13);
    reflection(ctx, width * .88, height * .90, width * .26, height * .18, gloss * .12);

    // The bright rim and the shorter inner glint are two softbox reflections.
    const inset = bevel * .46;
    const elbow = Math.max(radius, edge * .105);
    const line = Math.min(13, edge * .073);
    const softbox = ctx.createLinearGradient(0, elbow * 1.62, width * .48, 0);
    softbox.addColorStop(0, white(.04 * gloss));
    softbox.addColorStop(.24, white(.9 * gloss));
    softbox.addColorStop(.47, white(.78 * gloss));
    softbox.addColorStop(.76, white(.31 * gloss));
    softbox.addColorStop(1, white(0));

    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(inset, elbow * 1.62);
    ctx.bezierCurveTo(inset * .82, elbow * .64, elbow * .47, inset * 1.03, elbow, inset);
    ctx.bezierCurveTo(elbow * 1.38, inset * .93, width * .32, inset * .87, width * .48, inset * 1.1);
    ctx.strokeStyle = softbox;
    ctx.globalAlpha = .28;
    ctx.lineWidth = line * 2.25;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = line;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(elbow * .84 + inset, inset + line * 1.48);
    ctx.quadraticCurveTo(elbow * 1.10 + inset, inset + line * 1.16, elbow * 1.65 + inset, inset + line * 1.27);
    ctx.lineWidth = line * .41;
    ctx.stroke();

    const bounce = ctx.createLinearGradient(width * .62, height, width, height * .71);
    bounce.addColorStop(0, white(0));
    bounce.addColorStop(.54, white(.38 * gloss));
    bounce.addColorStop(1, white(0));
    ctx.beginPath();
    ctx.moveTo(width * .64, height - inset * .79);
    ctx.bezierCurveTo(width - elbow * .71, height - inset * .62, width - inset * .69,
      height - elbow * .53, width - inset * .7, height - elbow * 1.43);
    ctx.strokeStyle = bounce;
    ctx.lineWidth = line * .48;
    ctx.stroke();
    ctx.restore();
  }

  function paintFace(ctx, width, height, radius, gloss) {
    const depth = height - radius;
    paintLighting(ctx, width, height, (data, offset, x, y, antialias) => {
      // The front shading follows the curved upper and lower edges of the cap.
      const corner = Math.max(radius - Math.min(x, width - x), 0);
      const curve = radius - Math.sqrt(radius * radius - corner * corner);
      const coverage = clamp(.5 + (height - y - curve) / antialias);
      const z = clamp((y - radius + curve) / depth);
      const lightX = gaussian(x / width, .28, .33);
      const rim = gaussian(z, .14, .1);
      const bounce = gaussian(z, .65, .19);
      const shadow = .36 + .24 * z ** 3 + .24 * (corner / radius) ** 2;
      const light = (.07 + .19 * gloss * lightX) * rim + .13 * gloss * lightX * bounce;
      shadePixel(data, offset, shadow, light, coverage);
    });
  }

  function swatches(source, colorAt, cols, rows) {
    const bitmap = canvas(cols, rows);
    const ctx = bitmap.getContext('2d');
    const pixels = ctx.createImageData(cols, rows);
    const colors = new Array(cols * rows);

    for (let row = 0; row < rows; row++) {
      const top = Math.floor(row * source.height / rows);
      const bottom = Math.max(top + 1, Math.floor((row + 1) * source.height / rows));
      for (let col = 0; col < cols; col++) {
        const left = Math.floor(col * source.width / cols);
        const right = Math.max(left + 1, Math.floor((col + 1) * source.width / cols));
        const [r, g, b] = colorAt(left, top, right, bottom);
        const index = row * cols + col;
        colors[index] = `rgb(${r} ${g} ${b})`;
        const offset = index * 4;
        pixels.data[offset] = r;
        pixels.data[offset + 1] = g;
        pixels.data[offset + 2] = b;
        pixels.data[offset + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);

    return { bitmap, colors };
  }

  window.createTiles = (source) => {
    const colorAt = integralColors(source);
    const tileCache = new Map();

    function tileStyle(cols, rows) {
      const key = `${cols}x${rows}`;
      if (tileCache.has(key)) return tileCache.get(key);

      const stepX = mosaicSize / cols;
      const stepY = mosaicSize / rows;
      const edge = Math.min(stepX, stepY);
      const gloss = .18 + .82 * clamp((edge - 13) / 37);
      const gap = Math.min(8, edge * (.023 + .06 * gloss));
      const width = stepX - gap;
      const height = stepY - gap;
      const radius = Math.min(64, edge * (.055 + .114 * gloss));
      const faceY = mosaicSize - gap / 2 - radius;
      const faceHeight = mosaicSize + faceDepth - faceY;

      const style = {
        width, height, stepX, stepY, radius, faceY, faceHeight,
        inset: gap / 2,
        groutShade: `rgba(29, 19, 18, ${.55 * gloss})`,
        ...swatches(source, colorAt, cols, rows),
        topFinish: finishTexture(width, height, radius, gloss, paintTop),
        faceFinish: finishTexture(width, faceHeight, radius, gloss, paintFace),
      };
      tileCache.set(key, style);
      return style;
    }

    function draw(ctx, cols, rows) {
      const style = tileStyle(cols, rows);
      const {
        width, height, stepX, stepY, inset, radius, faceY, faceHeight, colors,
      } = style;

      // Image-colored seams retain contrast without muddying fine detail.
      ctx.save();
      const extent = mosaicSize - 2 * inset;
      roundedPath(ctx, inset, inset, extent, extent, radius);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(style.bitmap, 0, 0, mosaicSize, mosaicSize);
      ctx.fillStyle = style.groutShade;
      ctx.fillRect(0, 0, mosaicSize, mosaicSize);
      ctx.restore();

      const faceRadius = [0, 0, radius, radius];
      for (let col = 0; col < cols; col++) {
        const x = col * stepX + inset;
        roundedPath(ctx, x, faceY, width, faceHeight, faceRadius);
        ctx.fillStyle = colors[(rows - 1) * cols + col];
        ctx.fill();
        ctx.drawImage(style.faceFinish, x, faceY, width, faceHeight);
      }

      for (let row = 0; row < rows; row++) {
        const y = row * stepY + inset;
        for (let col = 0; col < cols; col++) {
          const x = col * stepX + inset;
          roundedPath(ctx, x, y, width, height, radius);
          ctx.fillStyle = colors[row * cols + col];
          ctx.fill();
          ctx.drawImage(style.topFinish, x, y, width, height);
        }
      }
    }
    draw.style = tileStyle;
    return draw;
  };
})();
