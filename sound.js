// One clock for each pass, including approach and turn.
const slicing = {
  pass: 2, approach: .16, travel: 1.44, hold: 2,
  cuts: level => 2 ** Math.floor(level / 2),
  // Keep at least four frames per visible stroke even at 24 fps. Group
  // the fine seams in powers of two, centring each accent on a real cut.
  strokes(count, speed) {
    let stride = 1;
    while (stride * this.travel / (speed * count) < 1 / 6) stride *= 2;
    return {stride, first: Math.floor((stride - 1) / 2)};
  },
  responseRate: count => Math.min(2.5, 1 + .20 * Math.log2(count)),
  duration(size, speed) { return (this.pass * 2 * Math.log2(size) + this.hold) / speed; },
};

const cuttingSound = (() => {
  const rate = 48000;
  const fadeTime = .012;
  const defaultProfile = 'jelly';
  const filterAmount = frequency => 1 - Math.exp(-2 * Math.PI * frequency / rate);
  const profiles = new Map([
    ['jelly', { tap: 1.08, tapLength: .115, tapAttack: .005, tapRelease: .061 }],
    ['natural', { tap: 1, tapLength: .14, tapAttack: .008, tapRelease: .06 }],
    ['crisp', { tap: 1.38, tapLength: .10, tapAttack: .004, tapRelease: .035 }],
    ['soft', { tap: .48, tapLength: .16, tapAttack: .02, tapRelease: .09 }],
  ]);
  const clips = foley.map(data => {
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    return Float32Array.from(new Int16Array(bytes.buffer), n => n / 32768);
  });
  const roundedTaps = clips.map(source => {
    const dcAmount = filterAmount(46), edgeAmount = filterAmount(4200), bodyAmount = filterAmount(1450);
    let dc = 0, edge = 0, body = 0;
    return source.map(sample => {
      dc += dcAmount * (sample - dc);
      const clean = sample - dc;
      edge += edgeAmount * (clean - edge);
      body += bodyAmount * (edge - body);
      return clean * .08 + edge * .28 + body * .64;
    });
  });
  let context, voice, cached, cacheKey;
  const clampVolume = volume => Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 1;

  function mix(duration, speed, profile, firstLevel, lastLevel, bounce) {
    const { tap, tapLength, tapAttack, tapRelease } = profiles.get(profile);
    const track = context.createBuffer(1, Math.round(rate * duration), rate);
    const output = track.getChannelData(0);
    const jelly = profile === 'jelly';
    const sources = jelly || profile === 'soft' ? roundedTaps : clips;
    // Change the spacing of hits with the playback speed, keeping natural pitch.
    function place(index, time, pitch, volume) {
      const source = sources[index], start = Math.round(time * rate);
      const count = Math.floor(tapLength * rate);
      for (let i = 0; i < count; i++) {
        const p = i * pitch;
        const k = Math.floor(p);
        if (k + 1 >= source.length || i + start >= output.length) break;
        if (i + start < 0) continue;
        const envelope = Math.min(1, i / (rate * tapAttack), (count - i) / (rate * tapRelease));
        const sample = source[k] + (source[k + 1] - source[k]) * (p - k);
        output[i + start] += sample * volume * envelope;
      }
    }
    function flex(time, length, frequency, bend, volume) {
      const start = Math.round(time * rate);
      const count = Math.round(length * rate);
      const attack = Math.min(.009, length * .21);
      const phaseStep = 2 * Math.PI * frequency / rate;
      let phase = 0;
      for (let i = 0; i < count && i + start < output.length; i++) {
        const remaining = 1 - i / count;
        phase += phaseStep * (1 + bend * remaining ** 2);
        const body = Math.sin(phase) * .65 + Math.sin(phase * 1.69) * .18;
        const envelope = Math.min(1, i / (rate * attack)) * remaining ** 2.5;
        output[i + start] += body * volume * envelope;
      }
    }

    for (let level = firstLevel; level < lastLevel; level++) {
      const count = slicing.cuts(level);
      const start = ((level - firstLevel) * slicing.pass + slicing.approach) / speed;
      const interval = slicing.travel / speed / count;
      const {stride, first} = slicing.strokes(count, speed);
      const weight = Math.max(.64, Math.min(1, Math.sqrt(interval / .12)));
      const dense = Math.max(0, Math.min(1, (.23 - interval) / .18));
      for (let j = first; j < count; j += stride) {
        const hit = start + (j + .5) * interval;
        const beat = (j - first) / stride;
        const variation = Math.sin(level * 13 + beat * 2.4);
        const pitch = jelly ? .85 + .10 * variation + level * .012 : .88 + .08 * variation + level * .02;
        const index = (beat + level) % 2;
        const tapTime = hit - (index ? .029 : .025) / pitch;
        if (jelly) {
          const amount = weight * (1 - dense * .28);
          place(index, tapTime, pitch, (tap + .12 * variation) * amount);
          const base = 112 + 14 * variation + 3 * level;
          flex(hit - .001, .054, base, .54, .24 * amount);
          if (dense < 1) {
            // The cut opens, rebounds, then settles. Smaller pieces release sooner.
            const elasticity = 1 / (speed * slicing.responseRate(count));
            const decay = Math.sqrt(elasticity);
            const release = amount * (1 - dense) * Math.min(1, interval / .22) * bounce;
            flex(hit + .064 * elasticity, .083 * decay, base * 2.65, -.58,
              .16 * release);
            flex(hit + .15 * elasticity, .089 * decay, base * 1.4, .54,
              .10 * release);
            flex(hit + .283 * elasticity, .072 * decay, base * .86, .23,
              .027 * release);
          }
          continue;
        }
        place(index, tapTime, pitch, (1.6 + .23 * variation) * weight * tap);
      }
    }
    for (let i = 0; i < output.length; i++) output[i] = Math.tanh(output[i] * 1.45);
    return track;
  }

  function wakeContext() {
    context ??= new AudioContext();
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume().catch(() => {});
    }
  }

  function trackFor(size, speed, profile, bounce) {
    if (!profiles.has(profile)) profile = defaultProfile;
    const key = size + ':' + speed + ':' + profile + ':' + bounce;
    if (key !== cacheKey) {
      cached = mix(slicing.duration(size, speed), speed, profile, 0, 2 * Math.log2(size), bounce);
      cacheKey = key;
    }
    return cached;
  }

  function prepare(size, speed, profile = defaultProfile, volume = 1, bounce = 1) {
    wakeContext();
    const track = trackFor(size, speed, profile, bounce);
    const level = clampVolume(volume);
    if (level === 1) return { audioBuffer: track, audioContext: context };
    const audioBuffer = context.createBuffer(1, track.length, rate);
    const input = track.getChannelData(0), output = audioBuffer.getChannelData(0);
    for (let i = 0; i < output.length; i++) output[i] = input[i] * level;
    return { audioBuffer, audioContext: context };
  }

  function rampGain(current, volume, now) {
    const param = current.gain.gain;
    const progress = Math.min(1, (now - current.rampStart) / fadeTime);
    // Anchor new ramps at the interpolated gain, including on rapid slider changes.
    const value = current.from + (current.volume - current.from) * progress;
    param.cancelScheduledValues(now);
    param.setValueAtTime(value, now);
    param.linearRampToValueAtTime(volume, now + fadeTime);
    current.from = value;
    current.volume = volume;
    current.rampStart = now;
  }

  function startVoice(buffer, offset, volume) {
    const source = context.createBufferSource(), gain = context.createGain();
    const now = context.currentTime;
    const current = { source, gain, volume: 0, from: 0, rampStart: now };
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(context.destination);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (voice === current) voice = null;
    };
    rampGain(current, volume, now);
    source.start(now, offset);
    voice = current;
    return current;
  }

  function setVolume(volume) {
    if (voice) rampGain(voice, clampVolume(volume), context.currentTime);
  }

  function stop() {
    if (!voice) return;
    const current = voice;
    voice = null;
    if (context.state === 'running') {
      const now = context.currentTime;
      rampGain(current, 0, now);
      current.source.stop(now + fadeTime);
    } else {
      current.source.stop();
      current.source.disconnect();
      current.gain.disconnect();
      current.source.onended = null;
    }
  }

  function play(size, speed, fraction, profile = defaultProfile, volume = 1, bounce = 1) {
    stop();
    wakeContext();
    const track = trackFor(size, speed, profile, bounce);
    const duration = track.duration;
    let position = fraction * duration;
    let current = startVoice(track, position, clampVolume(volume));
    let audioTime = current.rampStart;
    let wallTime = performance.now(), lastAdvance = wallTime;
    let clockStalled = false;
    return () => {
      const now = performance.now(), audioNow = context.currentTime;
      if (context.state === 'running' && audioNow > audioTime) {
        if (clockStalled && voice === current && position < duration) {
          const level = current.volume;
          stop();
          current = startVoice(track, position, level);
        }
        if (!clockStalled) position += audioNow - audioTime;
        audioTime = audioNow;
        lastAdvance = now;
        clockStalled = false;
      } else if (context.state !== 'running' || now - lastAdvance > 80) {
        position += (now - wallTime) / 1000;
        clockStalled = true;
      }
      wallTime = now;
      return Math.min(1, position / duration);
    };
  }

  function audition(profile = defaultProfile, volume = 1, bounce = 1) {
    stop();
    wakeContext();
    if (!profiles.has(profile)) profile = defaultProfile;
    // A short pass with four cuts, independent of the video settings.
    const track = mix(1.29, 1.5, profile, 4, 5, bounce);
    startVoice(track, 0, clampVolume(volume));
  }
  return { prepare, play, audition, setVolume, stop };
})();
