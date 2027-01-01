// Evaluate cuts in animation time. No simulation state is carried across frames,
// so scrubbing, slow playback and offline rendering produce the same deformation.
const jelly = (() => {
  function frame(seconds, size) {
    const rounds = Math.log2(size) * 2;
    const level = Math.min(rounds, Math.floor(seconds / slicing.pass));
    const elapsed = seconds - level * slicing.pass;
    const vertical = level % 2 === 0;
    const count = slicing.cuts(level);
    const interval = slicing.travel / count;
    const time = (elapsed - slicing.approach) / slicing.travel;
    const split = level === rounds ? 0 : Math.min(count, Math.max(0, Math.floor(time * count + .5 + 1e-8)));
    // Each vertical cut adds one column over all rows. Each horizontal cut
    // adds a row across the already doubled number of columns.
    const cuts = 2 * (count - 1) + (vertical ? 0 : count) + split;
    const pixels = (count + split) * (vertical ? count : count * 2);
    return { level, elapsed, rounds, vertical, count, interval, split, cuts, pixels, time };
  }

  // A pass has one degree of freedom along the cutting axis. Each shared
  // boundary gets the same transmitted impulse, but the two freshly severed
  // faces have independent, opposite velocities and a non-penetration limit.
  function bands(state, elasticity) {
    const { count, split, interval, elapsed, vertical } = state;
    const start = elapsed - slicing.approach;
    const step = 1000 / count;
    const frequency = slicing.responseRate(count);
    const amplitude = Math.min(39, step * .15) * elasticity;
    const response = [];
    for (let j = 0; j < count; j++) {
      const age = (start - (j + .5) * interval) * frequency;
      if (age < -.14 || age > .85) continue;
      const seam = (vertical ? j + .5 : count - j - .5) * step;
      response.push({ age, seam });
    }
    function sample(x, direction) {
      let shift = 0, height = 0;
      for (const {age, seam} of response) {
        const offset = x - seam;
        const distance = Math.abs(offset) / step;
        const t = age - distance * .042;
        if (t < -.12 || distance > 2.6) continue;
        const weight = Math.exp(-distance * 2.22);
        // The leading edge sinks before separation. A damped spring gives
        // the sharp recoil and the smaller, delayed second bounce.
        if (t < 0) {
          height -= weight * .35 * Math.cos(t * Math.PI / .24) ** 2;
          continue;
        }
        const decay = Math.exp(-8.2 * t);
        const spring = 1.81 * decay * Math.sin(18.5 * t);
        const sign = Math.sign(offset) || direction;
        const expansion = distance === 0 ? Math.max(-.045, spring) : spring;
        shift += sign * weight * expansion;
        height += weight * decay * (.66 * Math.sin(28 * t) - .35 * Math.cos(28 * t));
      }
      return { shift: shift * amplitude, height: height * amplitude };
    }
    const result = [];
    for (let n = 0; n < count; n++) {
      const divided = (vertical ? n : count - 1 - n) < split;
      const length = divided ? step / 2 : step;
      for (let half = 0; half <= Number(divided); half++) {
        const a = n * step + half * length, b = a + length;
        const left = sample(a, 1), right = sample(b, -1);
        const compression = (left.shift - right.shift) / length;
        const middle = sample((a + b) / 2, 0);
        const bulge = Math.min(.12, Math.max(-.08, compression * .42));
        result.push({
          divided, index: divided ? 2 * n + half : n,
          a, b, from: a + left.shift, to: b + right.shift,
          z0: left.height, z1: right.height, zMid: middle.height,
          bulge, compression,
        });
      }
    }
    return result;
  }
  // The blade keeps moving across every seam, rocking from tip to heel on
  // the same cuts used for the audible accents. Its height is never frozen.
  function stroke(count, time, speed) {
    const step = Math.max(0, Math.min(1, time)) * count;
    const {stride, first} = slicing.strokes(count, speed);
    const fast = count >= 8 || stride > 1;
    const phase = (step - first - .5) / stride;
    if (!fast) {
      function smooth(t) {
        t = Math.min(1, Math.max(0, t));
        return t * t * (3 - 2 * t);
      }
      const part = step % 1;
      const down = smooth((part - .28) / .22);
      const up = smooth((part - .51) / .27);
      const lift = 1 - down + up;
      const across = .5 * smooth(part / .36) + .5 * smooth((part - .62) / .38);
      return {
        f: (Math.floor(step) + across) / count,
        lift: lift * .75, roll: .14 + lift * .74,
        slide: 40 * smooth((part - .26) / .34) - 20 - 40 * up,
        sway: Math.sin(2 * Math.PI * part) * lift * .065 / Math.sqrt(count),
      };
    }

    const cycle = 2 * Math.PI * phase;
    const lift = .5 - .5 * Math.cos(cycle);
    const pull = Math.sin(cycle);
    return {
      f: step / count,
      lift: .74 * lift,
      roll: .12 + .84 * lift,
      slide: 16 - 48 * lift - 16 * pull,
      sway: lift * (.082 + .024 * pull),
    };
  }
  return { frame, bands, stroke };
})();
