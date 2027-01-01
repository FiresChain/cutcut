(() => {
  const bladeLeft = -624;
  const bladeTop = -207;
  const bladeWidth = 1190;
  const bladeHeight = 211;
  const silver = [[0, '#697680'], [.14, '#c6d4db'], [.28, '#fcffff'], [.48, '#d7e2e8'],
    [.75, '#8799a6'], [.91, '#54616b'], [1, '#c3d0d5']];
  const steelShine = [[0, '#152b4445'], [.15, '#f8ffff78'], [.32, '#20304338'], [.39, '#57758920'],
    [.51, '#ffffffd0'], [.56, '#fbffff93'], [.71, '#19365140'], [.92, '#f4fbff8a'], [1, '#bacdd368']];

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function gradient(ctx, x1, y1, x2, y2, stops) {
    const fill = ctx.createLinearGradient(x1, y1, x2, y2);
    for (const [at, color] of stops) fill.addColorStop(at, color);
    return fill;
  }

  function seededRandom(initial) {
    let value = initial;
    return () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function roundedPart(ctx, x, y, width, height, radius, colors) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = gradient(ctx, 0, y, 0, y + height, colors);
    ctx.fill();
  }

  function rivets(ctx, positions, radius, rim, metal) {
    for (const [x, y] of positions) {
      roundedPart(ctx, x - radius - 2, y - radius - 2, radius * 2 + 4, radius * 2 + 4, radius + 2, rim);
      roundedPart(ctx, x - radius, y - radius, radius * 2, radius * 2, radius, metal);
    }
  }

  function chefGrip() {
    const canvas = surface(484, 112);
    const ctx = canvas.getContext('2d');
    roundedPart(ctx, 0, 19, 105, 74, 12, silver);
    roundedPart(ctx, 69, 8, 412, 96, 34, [[0, '#10504c'], [.09, '#258e83'], [.22, '#6bccbf'],
      [.35, '#35af9f'], [.55, '#188679'], [.79, '#0e5b53'], [.92, '#073d39'], [1, '#196b61']]);
    roundedPart(ctx, 56, 6, 34, 100, 8, silver);
    roundedPart(ctx, 96, 10, 4, 92, 2, [[0, '#54817d'], [.27, '#e0f3f3'], [1, '#537776']]);
    rivets(ctx, [[146, 56], [296, 56], [430, 56]], 11, [[0, '#082825'], [1, '#48b3ac']], silver);
    return canvas;
  }

  function walnutGrip() {
    const canvas = surface(465, 120);
    const ctx = canvas.getContext('2d');
    const wood = new Path2D('M55 20 C123 17 226 19 318 11 Q383 4 430 10 Q460 15 462 41 L462 73 Q461 103 432 111 Q408 116 382 107 C281 77 162 95 76 99 Q62 98 55 89Z');
    const random = seededRandom(76473);

    roundedPart(ctx, 0, 24, 110, 72, 13, silver);
    ctx.save();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#53372a';
    ctx.stroke(wood);
    ctx.clip(wood);
    ctx.fillStyle = gradient(ctx, 0, 9, 0, 115, [[0, '#573125'], [.1, '#986145'], [.28, '#b37c53'],
      [.51, '#794628'], [.76, '#6c402b'], [.9, '#45241a'], [1, '#713f2d']]);
    ctx.fillRect(53, 5, 414, 113);
    for (let i = 0; i < 60; i++) {
      const y = random() * 114;
      const curl = (random() - .5) * 21;
      ctx.beginPath();
      ctx.moveTo(52, y);
      ctx.bezierCurveTo(202, y + curl, 291, y - 1.3 * curl, 459, y + curl);
      ctx.strokeStyle = i % 4 ? '#351b1480' : '#ffe1b980';
      ctx.lineWidth = .28 + random() * 1.1;
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f5c39c55';
    ctx.stroke(wood);
    ctx.restore();

    roundedPart(ctx, 50, 18, 36, 82, 8, [[0, '#5b422e'], [.22, '#d7b78c'], [.45, '#a9845e'], [1, '#483329']]);
    rivets(ctx, [[135, 58], [269, 53], [407, 60]], 10, [[0, '#492617'], [1, '#c99060']],
      [[0, '#896441'], [.29, '#f9e3b5'], [.54, '#d3ad7e'], [1, '#7e573b']]);
    return canvas;
  }

  function roseGrip() {
    const canvas = surface(450, 100);
    const ctx = canvas.getContext('2d');
    const grip = new Path2D('M37 29 Q87 10 130 12 C202 18 271 17 356 8 Q407 3 431 16 Q448 26 448 46 Q448 68 421 82 Q390 98 352 89 C260 73 195 76 131 88 Q88 96 44 74Z');

    roundedPart(ctx, 0, 25, 110, 50, 17, [[0, '#9b7181'], [.24, '#fcf1f1'], [.5, '#eccbd0'], [1, '#8a646f']]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ac687b';
    ctx.stroke(grip);
    ctx.fillStyle = gradient(ctx, 0, 5, 0, 96, [[0, '#bd8291'], [.15, '#f8d4dc'], [.32, '#fff0ed'],
      [.56, '#f0bfc6'], [.78, '#d298a8'], [.94, '#a76d80'], [1, '#c18897']]);
    ctx.fill(grip);
    ctx.beginPath();
    ctx.moveTo(101, 31);
    ctx.bezierCurveTo(220, 40, 328, 14, 410, 29);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#fff2ecad';
    ctx.stroke();
    return canvas;
  }

  function brushSteel(ctx, top) {
    for (let y = top + 4; y < -3; y += 1.5) {
      ctx.fillStyle = Number.isInteger(y) ? '#24394b1c' : '#f4ffff21';
      ctx.fillRect(bladeLeft, y, bladeWidth, .55);
    }
  }

  function hammerSteel(ctx, top) {
    const random = seededRandom(45179);
    for (let y = top + 5; y < -70; y += 16) {
      for (let x = -605; x < 556; x += 19) {
        const centerX = x + random() * 18;
        const centerY = y + random() * 13;
        const radius = 4 + random() * 9;
        const tilt = (random() - .5) * 2;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, radius, radius * .56, tilt, 0, 2 * Math.PI);
        ctx.fillStyle = gradient(ctx, centerX - radius / 2, centerY - radius, centerX + radius / 2, centerY + radius,
          [[0, '#ffffff2c'], [.47, '#ffffff06'], [.68, '#344c693c'], [.88, '#f4ffff85'], [1, '#f4ffff05']]);
        ctx.fill();
      }
    }
  }

  function bladeFinish(top, colors, texture) {
    const canvas = surface(bladeWidth, bladeHeight);
    const ctx = canvas.getContext('2d');
    ctx.translate(-bladeLeft, -bladeTop);
    ctx.fillStyle = gradient(ctx, 0, top, 0, 1, colors);
    ctx.fillRect(bladeLeft, bladeTop, bladeWidth, bladeHeight);
    if (texture) texture(ctx, top);
    return canvas;
  }

  const profiles = {
    chef: {
      blade: new Path2D('M-596 -4 Q-521 -109 -360 -122 C-130 -131 309 -125 521 -123 L546 -109 L546 -42 L533 -39 L530 -4 Q530 0 524 0 L-390 0 Q-540 0 -596 -4Z'),
      edge: [[-594, -4], [-540, 0], [-390, 0], [526, 0]],
      edgeBase: '#687784',
      edgeLight: '#faffff',
      faceFinish: bladeFinish(-132, [[0, '#495563'], [.073, '#f9ffff'], [.1, '#c7d4dd'], [.24, '#a7b7c5'],
        [.54, '#d8e2e7'], [.81, '#c3cfd5'], [.84, '#8495a0'], [.86, '#eef6fb'], [1, '#fff']], brushSteel),
      shine: steelShine,
      grip: chefGrip(),
      tang: [505, 84],
    },
    cleaver: {
      blade: new Path2D('M-601 -30 L-617 -177 Q-619 -192 -600 -193 C-249 -199 133 -194 510 -189 Q533 -189 536 -170 L548 -110 L548 -48 L533 -42 L526 -4 Q525 0 516 0 L-544 0 Q-590 0 -601 -30Z M-517 -148 A23 23 0 1 0 -563 -148 A23 23 0 1 0 -517 -148Z'),
      edge: [[-601, -30], [-590, 0], [-544, 0], [520, 0]],
      edgeBase: '#59656e',
      edgeLight: '#f5fdff',
      faceFinish: bladeFinish(-199, [[0, '#65717a'], [.06, '#f5fdff'], [.09, '#abb8bd'], [.44, '#d5dbdc'],
        [.68, '#a0adb2'], [.75, '#3e5664'], [.76, '#b3c0c6'], [.92, '#e9f0f1'], [1, '#fdfbfa']], hammerSteel),
      shine: steelShine,
      grip: walnutGrip(),
      tang: [510, 89],
    },
    ceramic: {
      blade: new Path2D('M-589 -5 Q-549 -44 -462 -65 Q-393 -80 -241 -84 C9 -94 281 -90 518 -88 Q543 -86 547 -67 L542 -39 L526 -32 L521 -5 Q520 0 513 0 L-378 0 Q-535 0 -589 -5Z'),
      edge: [[-589, -5], [-535, 0], [-378, 0], [515, 0]],
      edgeBase: '#a0a3b3',
      edgeLight: '#fffdfa',
      faceFinish: bladeFinish(-94, [[0, '#b9bbc9'], [.12, '#fffdf9'], [.24, '#f5f1f2'], [.66, '#e6e6ed'],
        [.77, '#d2d4df'], [.82, '#f7f6f7'], [1, '#fffefa']]),
      shine: [[0, '#aaa9c715'], [.26, '#ffffff00'], [.5, '#fffaf9a8'], [.56, '#fffdf860'], [1, '#dad6e230']],
      grip: roseGrip(),
      tang: [504, 59],
    },
  };

  function knifeShadow(ctx, pixels, lift, grip = false) {
    const height = 76 * lift;
    ctx.shadowColor = grip ? '#1b130d5e' : '#24150752';
    ctx.shadowOffsetX = (grip ? 17 + 25 * lift : (18 + height * .59) * .76) * pixels;
    ctx.shadowOffsetY = ((grip ? 20 : 13) + height * 1.08) * pixels;
    ctx.shadowBlur = (grip ? 22 + 13 * lift : 8 + 29 * lift) * pixels;
  }

  function drawKnife(ctx, { x, y, angle, lift, roll, slide = 0 }, scale = 1, kind = 'chef', tilt = 0) {
    const profile = Object.hasOwn(profiles, kind) ? profiles[kind] : profiles.chef;
    const transform = ctx.getTransform();
    const pixels = Math.hypot(transform.a, transform.b) * scale;
    const vertical = Math.sin(angle);
    const length = (1 - .176 * vertical ** 2) * scale;
    const bias = .86 * Math.sin(Math.max(-20, Math.min(20, tilt)) * Math.PI / 180);
    const faceRatio = Math.max(.075, Math.min(1.17, .57 * Math.abs(Math.cos(angle)) + .12 + .26 * roll + bias));
    const face = faceRatio * scale;
    const lean = .46 * vertical * scale;
    const height = 76 * lift;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(slide - height * vertical, -height * Math.cos(angle));

    // Local y=0 stays anchored to the cutting edge as the blade face rolls.
    ctx.save();
    ctx.transform(length, 0, lean, face, 0, 0);
    knifeShadow(ctx, pixels, lift);
    ctx.fillStyle = profile.edgeBase;
    ctx.fill(profile.blade, 'evenodd');
    ctx.shadowColor = 'transparent';
    ctx.clip(profile.blade, 'evenodd');
    ctx.drawImage(profile.faceFinish, bladeLeft, bladeTop);
    const shine = -380 + 550 * roll + 210 * Math.cos(2 * angle) + .26 * (x - 720) + 380 * bias;
    ctx.fillStyle = gradient(ctx, shine - 610, -40, shine + 610, -255, profile.shine);
    ctx.fillRect(bladeLeft, bladeTop, bladeWidth, bladeHeight);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffffca';
    ctx.stroke(profile.blade);
    ctx.restore();

    const [tip, belly, straight, heel] = profile.edge.map(([along, across]) => [along * length + across * lean, across * face]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...tip);
    ctx.quadraticCurveTo(...belly, ...straight);
    ctx.lineTo(...heel);
    ctx.strokeStyle = profile.edgeBase;
    ctx.lineWidth = 4 * scale;
    ctx.stroke();
    ctx.strokeStyle = profile.edgeLight;
    ctx.lineWidth = 2.1 * scale;
    ctx.stroke();

    const [tangX, tangY] = profile.tang;
    const gripHeight = profile.grip.height * scale * (1 + .12 * (faceRatio - .6));
    knifeShadow(ctx, pixels, lift, true);
    ctx.drawImage(profile.grip, tangX * length - tangY * lean, -tangY * face - gripHeight / 2,
      profile.grip.width * length, gripHeight);
    ctx.restore();
  }

  function drawKnifeThumbnail(canvas, kind) {
    if (canvas.width !== 240) canvas.width = 240;
    if (canvas.height !== 94) canvas.height = 94;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawKnife(ctx, {x: 94, y: 58, angle: -.19, lift: 0, roll: .91}, .136, kind, 12);
  }

  window.drawKnife = drawKnife;
  window.drawKnifeThumbnail = drawKnifeThumbnail;
})();
