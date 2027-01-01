const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const code = ['foley.js', 'sound.js', 'motion.js'].map(file => readFileSync(join(__dirname, '..', file), 'utf8'));
const { slicing, jelly } = vm.runInNewContext(code.join('\n') + '\n({slicing, jelly})', { atob });

test('late passes have visible upstrokes and land at audible seams even at 24 fps', () => {
  for (const speed of [.5, 1, 1.5, 2]) {
    for (const count of [8, 16, 32, 64]) {
      const {stride, first} = slicing.strokes(count, speed);
      const frames = slicing.travel * 24 / speed;
      assert.ok(frames * stride / count >= 4);
      for (let i = first; i < count; i += stride) {
        const contact = (i + .5) / count;
        const impact = jelly.stroke(count, contact, speed);
        assert.ok(impact.lift < .001 && Math.abs(impact.sway) < .001);
        assert.equal(impact.f, contact);
        if (i + stride >= count) continue;
        const up = Math.round((contact + stride / (2 * count)) * frames) / frames;
        const raised = jelly.stroke(count, up, speed);
        assert.ok(raised.lift > .6 && raised.roll > .8);
        assert.ok(impact.slide - raised.slide > 25);
      }
    }
  }
});

test('every cut increases one axis, the other axis determines new pixels', () => {
  for (const size of [32, 64, 128]) {
    let cols = 1, rows = 1;
    for (let level = 0; level < 2 * Math.log2(size); level++) {
      const count = level % 2 ? rows : cols;
      for (let i = 0; i < count; i++) {
        const hit = level * slicing.pass + slicing.approach + slicing.travel * (i + .5) / count;
        const before = jelly.frame(hit - .00001, size);
        assert.equal(before.pixels, rows * cols);
        if (level % 2) rows++; else cols++;
        const after = jelly.frame(hit, size);
        assert.equal(after.cuts, before.cuts + 1);
        assert.equal(after.pixels, rows * cols);
      }
    }
    const last = jelly.frame(slicing.duration(size, 1), size);
    assert.equal(last.cuts, 2 * (size - 1));
    assert.equal(last.pixels, size ** 2);
  }
});

test('new seam opens, compresses, rebounds and settles, with no scrub history', () => {
  const gap = t => {
    const [left, right] = jelly.bands(jelly.frame(.88 + t, 128), 1);
    return right.from - left.to;
  };
  const peak = gap(.07);
  assert.ok(peak > 60);
  assert.ok(gap(.18) < 0);
  assert.ok(gap(.41) > 0 && gap(.41) < peak / 5);
  assert.equal(gap(.95), 0);
  assert.equal(gap(.07), peak);
});

test('full bounce never inverts a strip, zero bounce leaves the grid stationary', () => {
  for (let frame = 0; frame < 28 * 60; frame++) {
    const state = jelly.frame(frame / 60, 128);
    for (const b of jelly.bands(state, 1.5)) {
      assert.ok(b.to - b.from > .4 * (b.b - b.a));
      assert.ok(Number.isFinite(b.zMid));
    }
    for (const b of jelly.bands(state, 0)) {
      assert.equal(b.from, b.a);
      assert.equal(b.to, b.b);
    }
  }
});
