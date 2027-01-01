(() => {
  const width = 1440, height = 1080;
  const top = 98, depth = 842, backWidth = 982, frontWidth = 1076;
  const midY = top + depth / 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = t => Math.max(0, Math.min(1, t));
  const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const span = f => mix(backWidth, frontWidth, f);
  const edge = (f, x) => width / 2 + (x - .5) * span(f);

  function surface(w = width, h = height) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // The same world coordinates are used for every aspect ratio. Extend the
  // worktop beyond the original shot, keeping square pixels and the full slab.
  function worktop(w, h, finish) {
    const board = surface(w, h);
    const ctx = board.getContext('2d');
    let seed = 713526;
    const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
    const noise = Float32Array.from({length: 4096}, () => random() - .5);
    function at(v) {
      const a = Math.floor(v);
      return mix(noise[a & 4095], noise[(a + 1) & 4095], smooth(v - a));
    }
    const pixels = ctx.createImageData(w, h);
    const walnut = finish === 'walnut';
    const stone = finish === 'stone';
    let i = 0;
    for (let y = 0; y < h; y++) {
      const drift = at(y * .009) * 17;
      for (let x = 0; x < w; x++) {
        const light = 9 - 13 * y / h - 10 * (x / w - .33) ** 2;
        if (stone) {
          const v = .64 * x + y + 30 * at(x / 171 + y / 90) + 9 * at(y / 17 - x / 51) + 2 * random();
          const vein = Math.max(0, at(v / 42) - .29) * (52 + 65 * at(v / 6));
          const tone = 229 + light + 6 * (random() - .5) + 10 * at(v / 166) - vein;
          pixels.data[i++] = tone;
          pixels.data[i++] = tone + 3;
          pixels.data[i++] = tone + 4;
        } else {
          const v = y + 7 * Math.sin(x * .003 + y * .013) + drift * Math.sin(.002 * x) + 2 * at(x / 320 + y / 100);
          const grain = 11 * at(v * .055) + 7 * at(v * .31) + 5 * at(v * .94 + x / 90)
            + 5 * (random() - .5) - 8 * Math.max(0, Math.sin(v * .28 + at(v / 40) * 4)) ** 11;
          pixels.data[i++] = walnut ? 111 + light + grain * 1.65 : 238 + light + grain * .58;
          pixels.data[i++] = walnut ? 72 + light + grain * 1.28 : 208 + light + grain;
          pixels.data[i++] = walnut ? 51 + light + grain : 168 + light + grain * 1.3;
        }
        pixels.data[i++] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    ctx.translate((w - width) / 2, (h - height) / 2);
    ctx.shadowColor = stone ? '#25293070' : '#331b0d82';
    // Cast only the blurred shadow. The board must remain visible through
    // a newly opened seam instead of showing a solid backing plate.
    ctx.translate(-w, 0);
    ctx.shadowOffsetX = w + 21;
    ctx.shadowOffsetY = 29;
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.moveTo(edge(0, 0) + 8, top + 38);
    ctx.lineTo(edge(0, 1) - 8, top + 38);
    const base = top + depth + 22;
    ctx.lineTo(edge(1, 1) - 11, base - 62);
    ctx.quadraticCurveTo(edge(1, 1) - 8, base, edge(1, 1) - 74, base);
    ctx.lineTo(edge(1, 0) + 74, base);
    ctx.quadraticCurveTo(edge(1, 0) + 8, base, edge(1, 0) + 11, base - 62);
    ctx.closePath();
    ctx.fillStyle = stone ? '#454548' : '#563219';
    ctx.fill();
    return board;
  }

  function captions(ctx, viewWidth, viewHeight, settings, state, poster) {
    const {title, answer, counter} = settings;
    const {level, rounds, elapsed, cuts, pixels} = state;
    const ending = !poster && level === rounds;
    const text = (ending ? answer : title).trim();
    const space = (viewHeight - height) / 2;
    const family = '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (text) {
      const y = 51 - space * .46;
      const opacity = ending ? smooth(elapsed / .32) : level === rounds - 1 ? smooth((slicing.pass - elapsed) / .24) : 1;
      const preferred = Math.min(69, 53 + space / 12);
      ctx.font = '900 ' + preferred + 'px ' + family;
      const fontsize = Math.min(preferred, preferred * (viewWidth * .9) / ctx.measureText(text).width);
      ctx.font = '900 ' + fontsize + 'px ' + family;
      ctx.globalAlpha = opacity;
      ctx.lineJoin = 'round';
      ctx.lineWidth = fontsize * .145;
      ctx.strokeStyle = '#2b1b15';
      ctx.strokeText(text, 720, y);
      ctx.fillStyle = ending ? '#ffdf7a' : '#fffdf7';
      ctx.fillText(text, 720, y);
      ctx.globalAlpha = 1;
    }
    if (counter !== 'off') {
      const y = 1026 + space * .43;
      const factor = Math.min(1.34, 1 + space / 1250);
      ctx.translate(720, y);
      ctx.scale(factor, factor);
      const both = counter === 'both';
      const w = both ? 530 : 300;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -32, w, 64, 32);
      ctx.fillStyle = 'rgba(31,23,17,.80)';
      ctx.fill();
      function metric(x, value, unit) {
        ctx.font = '700 34px ' + family;
        const number = value.toLocaleString('en-US');
        const length = ctx.measureText(number).width;
        ctx.font = '600 25px ' + family;
        const label = ctx.measureText(unit).width;
        ctx.font = '700 34px ' + family;
        ctx.fillStyle = '#fff5df';
        ctx.fillText(number, x - (label + 11) / 2, 0);
        ctx.font = '600 25px ' + family;
        ctx.fillStyle = '#f4e7d6';
        ctx.fillText(unit, x + (length + 11) / 2, 1);
      }
      if (both) {
        ctx.fillStyle = '#ffffff4d';
        ctx.fillRect(-32, -14, 2, 28);
      }
      if (both || counter === 'cuts') metric(both ? -145 : 0, cuts, tr('刀'));
      if (both || counter === 'pixels') metric(both ? 116 : 0, pixels, tr('像素'));
    }
    ctx.restore();
  }

  // Keep the background independent of photo changes and output pixel density.
  let background, backgroundKey;
  window.createScene = (source, original = source) => {
    const drawTiles = createTiles(source);
    const paintGel = createGel(drawTiles, edge, top, depth);
    const tileMap = surface(1600, 1656);
    const tileCtx = tileMap.getContext('2d');
    tileCtx.scale(1.6, 1.6);
    const layers = new Map();

    function layer(level) {
      if (layers.has(level)) return layers.get(level);
      const c = surface(2160, 1620);
      const ctx = c.getContext('2d');
      tileCtx.clearRect(0, 0, 1000, 1035);
      drawTiles(tileCtx, 2 ** Math.ceil(level / 2), 2 ** Math.floor(level / 2));
      for (let y = 0; y < (depth + 28) * 1.5; y++) {
        const f = Math.min(1, y / (depth * 1.5));
        const strip = 1600 / (depth * 1.5);
        ctx.drawImage(tileMap, 0, y * strip, 1600, strip, edge(f, 0) * 1.5, top * 1.5 + y, span(f) * 1.5, 1);
      }
      if (layers.size >= 3) layers.delete(layers.keys().next().value);
      layers.set(level, c);
      return c;
    }

    // For fine grids an entire row or column recoils together. Reuse the
    // shaded layers and remap only the strips reached by the pressure wave.
    function paintFine(ctx, state, elasticity) {
      const {level, vertical, split, count} = state;
      if (state.elapsed < slicing.approach || state.elapsed > 1.94 || level === state.rounds) {
        ctx.drawImage(layer(level + Number(split === count)), 0, 0, width, height);
        return;
      }
      const bands = jelly.bands(state, elasticity);
      for (let i = 0; i < bands.length; i++) {
        const band = bands[i];
        let b = band.b;
        const active = s => Math.abs(s.from - s.a) + Math.abs(s.to - s.b) + Math.abs(s.zMid) > .30;
        if (!active(band)) {
          while (bands[i+1] && !active(bands[i+1]) && bands[i+1].divided === band.divided) b = bands[++i].b;
        }
        const a = band.a, start = band.from;
        const end = b === band.b ? band.to : b;
        const img = layer(level + Number(band.divided));
        const ratio = (end - start) / (b - a);
        if (!vertical) {
          const y = top + depth * a / 1000;
          const bottom = top + depth * b / 1000 + (b === 1000 ? 28 : 0);
          const target = top + depth * start / 1000 - band.zMid;
          ctx.drawImage(img, 0, y * 1.5, img.width, (bottom - y) * 1.5, 0, target,
            width, depth * (end - start) / 1000 + (b === 1000 ? 28 : .55));
        } else {
          const offset = (start - a * ratio) / 1000 + .5 * (ratio - 1);
          const shear = (frontWidth - backWidth) * offset / depth;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(edge(0, start / 1000) - .5, top - 1);
          ctx.lineTo(edge(0, end / 1000) + .5, top - 1);
          ctx.lineTo(edge(1, end / 1000) + .5, top + depth);
          ctx.lineTo(edge(1, end / 1000) + .5, height);
          ctx.lineTo(edge(1, start / 1000) - .5, height);
          ctx.lineTo(edge(1, start / 1000) - .5, top + depth);
          ctx.clip();
          ctx.transform(ratio, 0, shear, 1, 720 * (1 - ratio) + backWidth * offset - shear * top, -band.zMid);
          ctx.drawImage(img, 0, 0, width, height);
          ctx.restore();
        }
      }
    }

    let photo;
    function revealPhoto(ctx, elapsed) {
      const blend = smooth((elapsed - .06) / .72);
      if (!blend) return;
      if (!photo) {
        photo = surface(2160, 1620);
        const p = photo.getContext('2d');
        const lines = depth * 1.5;
        for (let y = 0; y < lines; y++) {
          const f = y / lines;
          p.drawImage(original, 0, f * original.height, original.width, original.height / lines,
            edge(f, 0) * 1.5, top * 1.5 + y, span(f) * 1.5, 1);
        }
        // Continue the last photo row over the lip as the tile seams close.
        const front = (top + depth) * 1.5;
        const left = edge(1, 0) * 1.5;
        p.drawImage(original, 0, original.height - 1, original.width, 1, left, front, frontWidth * 1.5, 42);
        const lip = p.createLinearGradient(0, front, 0, front + 42);
        lip.addColorStop(0, '#ffffff45');
        lip.addColorStop(.13, '#301d1a40');
        lip.addColorStop(1, '#2418139c');
        p.fillStyle = lip;
        p.fillRect(left, front, frontWidth * 1.5, 42);
      }
      ctx.save();
      ctx.globalAlpha = blend;
      ctx.drawImage(photo, 0, 0, width, height);
      ctx.restore();
    }

    function pose(level, time, speed) {
      const vertical = level % 2 === 0;
      const {f, lift, roll, slide, sway} = jelly.stroke(slicing.cuts(level), time, speed);
      const seam = Math.atan((f - .5) * (frontWidth - backWidth) / depth);
      // Tilt the handle up around the tip; the edge squares to the cut on impact.
      return {
        x: vertical ? edge(.5, f) : 720,
        y: vertical ? midY : top + depth * (1 - f),
        angle: vertical ? Math.PI / 2 - seam - sway : -sway,
        slide, lift, roll,
      };
    }

    function transition(cut, level, elapsed, rounds, viewHeight, speed) {
      const end = slicing.approach + slicing.travel;
      const t = smooth((elapsed - end) / (slicing.pass - end));
      const arc = Math.sin(t * Math.PI);
      const next = pose(level + 1, 0, speed);
      if (level === rounds - 1) {
        cut.x += 340 * t;
        cut.y -= (380 + (viewHeight - height) / 2) * t;
        cut.angle += .18 * t;
      } else {
        // Keep the hand near the lower-right corner on the first turn.
        const pivot = level % 2 === 0;
        cut.x = mix(cut.x, next.x, t) - (pivot ? 106 : 10) * arc;
        cut.y = mix(cut.y, next.y, t) - (pivot ? 85 : -95) * arc;
        cut.angle = mix(cut.angle, next.angle, t);
      }
      cut.lift = mix(cut.lift, next.lift, t) + .52 * arc;
      cut.roll = mix(cut.roll, next.roll, t) + .49 * arc;
      cut.slide = mix(cut.slide, next.slide, t);
    }

    return (canvas, progress, size, poster, settings) => {
      const {knife, tilt, board, bounce} = settings;
      const ctx = canvas.getContext('2d', {alpha: false});
      const ratio = canvas.width / canvas.height;
      const viewWidth = Math.max(1224, height * ratio);
      const viewHeight = viewWidth / ratio;
      const key = board + ':' + ratio;
      if (key !== backgroundKey) {
        background = worktop(Math.ceil(viewWidth), Math.ceil(viewHeight), board);
        backgroundKey = key;
      }
      ctx.resetTransform();
      ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
      const scale = canvas.width / viewWidth;
      ctx.setTransform(scale, 0, 0, scale, (canvas.width - width * scale) / 2, (canvas.height - height * scale) / 2);
      const seconds = progress * slicing.duration(size, 1);
      const state = jelly.frame(seconds, size);
      const {level, elapsed, rounds} = state;
      if (poster) {
        ctx.drawImage(layer(10), 0, 0, width, height);
        if (knife !== 'none') {
          const wide = knife === 'cleaver';
          const x = Math.min(1060, 720 + viewWidth * (wide ? .215 : .23));
          // Keep the resting blade clear of the title on landscape covers.
          const clearance = settings.title.trim() ? clamp(1 - (viewHeight - height) / 340) : 0;
          const y = wide ? 592 + 94 * clearance : 527 + 80 * clearance;
          drawKnife(ctx, {x, y, angle: 1.13, lift: .65, roll: 1}, wide ? .88 : .98, knife, tilt);
        }
      } else {
        if (level < 8) paintGel(ctx, state, bounce / 100);
        else paintFine(ctx, state, bounce / 100);
        if (level === rounds) {
          if (settings.reveal) revealPhoto(ctx, elapsed);
        } else if (knife !== 'none') {
          const cut = pose(level, state.time, settings.speed);
          if (level === 0 && elapsed < slicing.approach) cut.x -= (viewWidth / 2 - 300) * (1 - smooth(elapsed / slicing.approach));
          if (elapsed > slicing.approach + slicing.travel) transition(cut, level, elapsed, rounds, viewHeight, settings.speed);
          drawKnife(ctx, cut, 1, knife, tilt);
        }
      }
      captions(ctx, viewWidth, viewHeight, settings, poster ? jelly.frame(20, size) : state, poster);
    };
  };
})();
