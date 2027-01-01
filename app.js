(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const screen = $('screen');
  const player = $('player');
  let scene, raf, lastTime, soundClock;
  let audible = true;
  const defaults = {
    knife: 'chef', tilt: 0, bounce: 100, board: 'maple', profile: 'jelly', volume: 100,
    title: '', answer: '', counter: 'off', reveal: true,
    ratio: '4:3', quality: 1080, fps: 30,
  };
  const settings = { ...defaults };
  const appearance = () => ({ ...settings, speed, knife: $('showBlade').checked ? settings.knife : 'none' });
  let poster = true, progress = 0, speed = 1, size = 128;
  const duration = () => slicing.duration(size, speed);
  const time = n => [Math.floor(n / 60), Math.floor(n % 60)].map(x => String(x).padStart(2, '0')).join(':');
  const paintRange = input => input.style.setProperty('--pos', (input.value - input.min) / (input.max - input.min) * 100 + '%');
  function icon(button, name, label) {
    button.querySelector('use').setAttribute('href', '#' + name);
    button.setAttribute('aria-label', tr(label));
    button.title = tr(label);
  }

  function update() {
    scene?.(screen, progress, size, poster, appearance());
    const current = time(progress * duration()), total = time(duration());
    if ($('current').textContent !== current || $('total').textContent !== total) {
      $('current').textContent = current;
      $('total').textContent = total;
      $('seek').setAttribute('aria-valuetext', current + ' / ' + total);
    }
    $('seek').value = Math.round(progress * 1000);
    paintRange($('seek'));
  }

  function pause() {
    cuttingSound.stop();
    soundClock = null;
    cancelAnimationFrame(raf);
    raf = 0;
    icon($('playBtn'), 'play', progress >= 1 ? '重播' : '播放');
  }

  function tick(now) {
    progress = soundClock?.() ?? Math.min(1, progress + Math.max(0, now - lastTime) / 1000 / duration());
    lastTime = now;
    update();
    if (progress === 1) pause();
    else raf = requestAnimationFrame(tick);
  }

  function syncSound() {
    cuttingSound.stop();
    soundClock = null;
    if (audible) {
      try { soundClock = cuttingSound.play(size, speed, progress, settings.profile, settings.volume / 100, settings.bounce / 100); }
      catch {
        setSound(false);
        notice('当前浏览器无法播放音效，已切换为静音');
      }
    }
    lastTime = performance.now();
  }

  function setSound(on) {
    if (on && !settings.volume) {
      settings.volume = 50;
      updateSliders();
    }
    audible = on;
    $('enableAudio').checked = on;
    $('audition').disabled = !on;
    if (!audible) cuttingSound.stop();
    const btn = $('soundBtn');
    btn.querySelector('use').setAttribute('href', on ? '#volume' : '#muted');
    btn.setAttribute('aria-pressed', on);
    btn.title = tr(on ? '关闭音效（含导出）' : '开启音效（含导出）');
  }
  $('soundBtn').onclick = $('enableAudio').onchange = () => {
    setSound(!audible);
    if (raf) syncSound();
  };

  function play(fromStart = false) {
    if (!scene) return;
    pause();
    if (fromStart || progress >= 1) progress = 0;
    poster = false;
    syncSound();
    icon($('playBtn'), 'pause', '暂停');
    raf = requestAnimationFrame(tick);
  }

  const toggle = () => raf ? pause() : play();
  $('playBtn').onclick = screen.onclick = toggle;
  $('restartBtn').onclick = () => play(true);
  $('seek').oninput = e => {
    poster = false;
    progress = e.target.value / 1000;
    if (raf) syncSound();
    else pause();
    update();
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && player.classList.contains('full')) fullscreen(false);
    if (e.code !== 'Space' || e.repeat || document.querySelector('dialog[open]') || e.target.closest('button,a,video,select,input:not([type=range])')) return;
    e.preventDefault();
    toggle();
  });
  function fullscreen(active) {
    player.classList.toggle('full', active);
    icon($('expandBtn'), active ? 'collapse' : 'expand', active ? '退出全屏' : '全屏');
  }
  document.onfullscreenchange = () => fullscreen(document.fullscreenElement === player);
  $('expandBtn').onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (player.classList.contains('full')) return fullscreen(false);
    try { await player.requestFullscreen(); }
    catch { fullscreen(true); }
  };

  function select(group, active) {
    for (const btn of group.children) btn.setAttribute('aria-pressed', btn === active);
  }
  const tabs = Array.from($('tabs').children);
  function showTab(active) {
    for (const tab of tabs) {
      const selected = tab === active;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
      $(tab.getAttribute('aria-controls')).inert = !selected;
    }
  }
  for (const tab of tabs) tab.onclick = () => showTab(tab);
  $('tabs').onkeydown = e => {
    const i = tabs.indexOf(e.target);
    const next = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1}[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const active = tabs[(next + tabs.length) % tabs.length];
    showTab(active);
    active.focus();
  };
  $('summary').onclick = () => { showTab($('videoTab')); $('videoTab').focus(); };

  function resolution() {
    const [x, y] = settings.ratio.split(':').map(Number);
    const factor = settings.quality / Math.min(x, y);
    return [x * factor, y * factor];
  }
  function setOutput() {
    const [w, h] = resolution();
    if (screen.width !== w || screen.height !== h) {
      screen.width = w;
      screen.height = h;
    }
    $('dimensions').textContent = w + ' × ' + h;
    $('spec').textContent = w + ' × ' + h + ' · ' + settings.fps + ' fps';
    $('summary').setAttribute('aria-label', tr('调整视频规格，当前 {spec}').replace('{spec}', $('spec').textContent));
    screen.classList.toggle('framed', settings.ratio !== '4:3');
  }
  function updateSliders() {
    $('tilt').value = settings.tilt;
    $('degrees').value = (settings.tilt > 0 ? '+' : '') + settings.tilt + '°';
    $('volumeLevel').value = settings.volume;
    $('percent').value = settings.volume + '%';
    $('bounce').value = settings.bounce;
    $('strength').value = settings.bounce + '%';
    paintRange($('bounce'));
    paintRange($('volumeLevel'));
    paintRange($('tilt'));
  }
  function jump(fraction) {
    progress = fraction;
    poster = false;
    pause();
    update();
  }
  function resetCopy() {
    $('title').value = settings.title;
    $('answer').value = settings.answer;
    $('reveal').checked = settings.reveal;
  }
  $('introBtn').onclick = () => jump(0);
  $('endingBtn').onclick = () => jump(1);
  for (const id of ['title', 'answer']) {
    $(id).oninput = e => {
      settings[id] = e.target.value;
      if (id === 'answer') jump(1);
      else if (progress * slicing.duration(size, 1) >= slicing.duration(size, 1) - slicing.hold) jump(0);
      else update();
    };
  }
  $('reveal').onchange = e => {
    settings.reveal = e.target.checked;
    jump(1);
  };
  $('bounce').oninput = e => {
    settings.bounce = Number(e.target.value);
    updateSliders();
    // Show a released seam when the resting poster would hide the effect.
    if (!raf) jump((slicing.approach + slicing.travel / 2 + .077) / slicing.duration(size, 1));
    else update();
  };
  $('bounce').onchange = () => {
    if (raf && settings.profile === 'jelly') syncSound();
  };
  for (const btn of $('knife').children) drawKnifeThumbnail(btn.querySelector('canvas'), btn.value);
  $('tilt').oninput = e => {
    settings.tilt = Number(e.target.value);
    updateSliders();
    update();
  };
  $('showBlade').onchange = () => {
    $('tilt').disabled = !$('showBlade').checked;
    update();
  };
  $('volumeLevel').oninput = e => {
    settings.volume = Number(e.target.value);
    updateSliders();
    if (audible !== (settings.volume > 0)) {
      setSound(settings.volume > 0);
      if (raf) syncSound();
    } else cuttingSound.setVolume(settings.volume / 100);
  };
  $('audition').onclick = () => {
    pause();
    try { cuttingSound.audition(settings.profile, settings.volume / 100, settings.bounce / 100); }
    catch { notice('当前浏览器无法试听音效'); }
  };

  const groups = ['speed', 'size', 'knife', 'board', 'profile', 'ratio', 'quality', 'fps', 'counter'];
  for (const id of groups) {
    $(id).onclick = e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      select($(id), btn);
      if (id === 'speed') speed = Number(btn.value);
      else if (id === 'size') size = Number(btn.value);
      else settings[id] = typeof defaults[id] === 'number' ? Number(btn.value) : btn.value;
      if (id === 'knife') {
        $('showBlade').checked = true;
        $('tilt').disabled = false;
      }
      if (id === 'profile') {
        setSound(true);
        if (!raf) $('audition').click();
      }
      if (raf && ['speed','size','profile'].includes(id)) syncSound();
      if (['ratio','quality','fps'].includes(id)) setOutput();
      update();
    };
  }
  $('resetBtn').onclick = () => {
    Object.assign(settings, defaults);
    size = 128;
    speed = 1;
    progress = 0;
    poster = true;
    pause();
    $('showBlade').checked = true;
    $('tilt').disabled = false;
    setSound(true);
    for (const id of groups) {
      const value = id === 'size' ? size : id === 'speed' ? speed : settings[id];
      select($(id), Array.from($(id).children).find(b => b.value === String(value)));
    }
    setOutput();
    resetCopy();
    updateSliders();
    update();
  };
  updateSliders();
  resetCopy();
  setOutput();

  const source = document.createElement('canvas');
  source.width = source.height = 512;
  const ctx = source.getContext('2d', {willReadFrequently: true});
  let photos = [], activePhoto = null, editFile, editId, loading = 0;
  function applyImage(image, selected, autoplay = false) {
    loading++;
    progress = 0;
    pause();
    ctx.drawImage(image, 0, 0, 512, 512);
    scene = createScene(source, image);
    select($('samples'), selected);
    if (selected) activePhoto = null;
    renderHistory();
    poster = true;
    update();
    if (autoplay) play(true);
  }

  const sheet = new Image();
  sheet.onload = () => {
    const half = Math.floor(sheet.width / 2);
    $('samples').style.setProperty('--sheet', 'url(' + sheet.src + ')');
    ['橘猫', '雪山', '草莓', '向日葵'].forEach((name, i) => {
      const btn = document.createElement('button');
      const x = i % 2, y = Math.floor(i / 2);
      btn.style.backgroundPosition = (x * 100) + '% ' + (y * 100) + '%';
      btn.dataset.name = name;
      btn.setAttribute('aria-label', tr(name));
      btn.onclick = () => {
        const sample = document.createElement('canvas');
        sample.width = sample.height = half - 4;
        sample.getContext('2d').drawImage(sheet, -x * half - 2, -y * half - 2);
        applyImage(sample, btn);
      };
      $('samples').append(btn);
    });
    if (!scene) {
      $('samples').firstChild.click();
      if (photos.length) shelf(true);
    }
  };
  sheet.src = presetSheet;

  const crop = $('crop'), cropper = $('cropper');
  const cropCtx = crop.getContext('2d');
  let original, scale, offsetX, offsetY, drag, noticeTimer;
  function notice(message) {
    clearTimeout(noticeTimer);
    $('notice').hidden = false;
    $('notice').textContent = tr(message);
    noticeTimer = setTimeout(() => $('notice').hidden = true, 4500);
  }
  function drawCrop() {
    const w = original.naturalWidth * scale;
    const h = original.naturalHeight * scale;
    offsetX = Math.max((512 - w) / 2, Math.min((w - 512) / 2, offsetX));
    offsetY = Math.max((512 - h) / 2, Math.min((h - 512) / 2, offsetY));
    cropCtx.fillStyle = '#fff';
    cropCtx.fillRect(0, 0, 512, 512);
    cropCtx.imageSmoothingQuality = 'high';
    cropCtx.drawImage(original, (512 - w) / 2 + offsetX, (512 - h) / 2 + offsetY, w, h);
    $('zoomValue').value = Math.round($('zoom').value * 100) + '%';
    paintRange($('zoom'));
  }
  function openCrop(img, file, previous) {
    editFile = file;
    editId = previous?.id;
    pause();
    showTab($('imageTab'));
    original = img;
    $('zoom').value = previous?.zoom ?? 1;
    scale = $('zoom').value * 512 / Math.min(img.naturalWidth, img.naturalHeight);
    offsetX = previous?.offsetX ?? 0;
    offsetY = previous?.offsetY ?? 0;
    drawCrop();
    cropper.showModal();
  }
  async function decode(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    }
    finally { URL.revokeObjectURL(url); }
  }

  const queue = [];
  async function nextCrop() {
    while (queue.length) {
      const file = queue.shift();
      if (!/^image\/(png|jpeg|webp|bmp|avif)$/i.test(file.type)) {
        notice('请选择 JPG、PNG、WebP、BMP 或 AVIF 图片');
        continue;
      }
      const request = ++loading;
      try {
        const img = await decode(file);
        if (request !== loading || document.querySelector('dialog[open]')) {
          queue.length = 0;
          return;
        }
        $('skip').hidden = !queue.length;
        openCrop(img, file);
        return;
      } catch { notice('图片读取失败，请换一张图片再试'); }
    }
  }
  function upload(files) {
    if (document.querySelector('dialog[open]')) return;
    queue.push(...files);
    nextCrop();
  }
  $('uploadBtn').onclick = () => $('file').click();
  $('file').onchange = e => { upload(e.target.files); e.target.value = ''; };
  document.ondragover = e => { e.preventDefault(); document.body.classList.add('dropping'); };
  document.ondragleave = e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); };
  document.ondrop = e => {
    e.preventDefault();
    document.body.classList.remove('dropping');
    upload(e.dataTransfer.files);
  };
  crop.onpointerdown = e => {
    crop.setPointerCapture(e.pointerId);
    drag = {x: e.clientX, y: e.clientY, left: offsetX, top: offsetY};
  };
  crop.onpointermove = e => {
    if (!drag || !crop.hasPointerCapture(e.pointerId)) return;
    offsetX = drag.left + (e.clientX - drag.x) * 512 / crop.clientWidth;
    offsetY = drag.top + (e.clientY - drag.y) * 512 / crop.clientHeight;
    drawCrop();
  };
  crop.onlostpointercapture = () => drag = null;
  crop.onkeydown = e => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    offsetX += (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')) * 8;
    offsetY += (Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')) * 8;
    drawCrop();
  };
  $('zoom').oninput = e => {
    const newScale = +e.target.value * 512 / Math.min(original.naturalWidth, original.naturalHeight);
    offsetX *= newScale / scale;
    offsetY *= newScale / scale;
    scale = newScale;
    drawCrop();
  };
  function cropPhoto(image, item) {
    const ratio = item.zoom * 512 / Math.min(image.naturalWidth, image.naturalHeight);
    const full = document.createElement('canvas');
    const side = 512 / ratio;
    full.width = full.height = Math.min(1800, Math.max(1, Math.round(side)));
    const out = full.getContext('2d');
    out.fillStyle = '#fff';
    out.fillRect(0, 0, full.width, full.height);
    out.imageSmoothingQuality = 'high';
    out.drawImage(image, (image.naturalWidth - side) / 2 - item.offsetX / ratio,
      (image.naturalHeight - side) / 2 - item.offsetY / ratio, side, side, 0, 0, full.width, full.height);
    return full;
  }

  const gallery = $('gallery');
  let recentOpen = false;
  function shelf(recent) {
    recentOpen = recent && photos.length > 0;
    $('samples').hidden = recentOpen;
    $('recent').hidden = !recentOpen;
    $('recentBtn').hidden = !photos.length;
    $('manageBtn').hidden = !recentOpen;
    $('sampleLabel').setAttribute('aria-pressed', !recentOpen);
    $('recentBtn').setAttribute('aria-pressed', recentOpen);
    $('recropBtn').hidden = !activePhoto || !recentOpen;
  }
  $('sampleLabel').onclick = () => shelf(false);
  $('recentBtn').onclick = () => shelf(true);
  $('manageBtn').onclick = () => { pause(); gallery.showModal(); };

  async function restore(item, edit = false) {
    const request = ++loading;
    if (gallery.open) gallery.close();
    try {
      const img = await decode(item.file);
      if (request !== loading || document.querySelector('dialog[open]')) return;
      if (edit) {
        $('skip').hidden = true;
        openCrop(img, item.file, item);
      } else {
        activePhoto = item;
        applyImage(cropPhoto(img, item), null);
      }
    } catch { notice('无法读取这张图片'); }
  }
  $('recropBtn').onclick = () => restore(activePhoto, true);

  async function removePhoto(item) {
    if (!confirm(tr(item ? '删除这张图片？' : '清空图片历史？'))) return;
    try {
      if (item) await photoHistory.remove(item.id);
      else await photoHistory.clear();
    } catch {
      if (photos.some(p => !p.temporary && (!item || p.id === item.id))) {
        gallery.close();
        notice('删除失败，请重试。');
        return;
      }
    }
    photos = item ? photos.filter(p => p.id !== item.id) : [];
    if (!photos.length) gallery.close();
    if (activePhoto && (!item || item.id === activePhoto.id)) {
      activePhoto = null;
      $('samples').firstElementChild?.click();
    }
    renderHistory();
  }
  $('clearHistory').onclick = () => removePhoto();

  function renderHistory() {
    const tray = $('recent'), grid = $('galleryGrid');
    tray.replaceChildren();
    grid.replaceChildren();
    photos.forEach((item, i) => {
      const name = item.file.name || tr('图片 {n}').replace('{n}', i + 1);
      function thumb() {
        const btn = document.createElement('button');
        btn.className = 'thumb';
        btn.style.backgroundImage = 'url(' + item.thumbnail + ')';
        btn.title = name;
        btn.setAttribute('aria-label', name);
        btn.setAttribute('aria-pressed', item.id === activePhoto?.id);
        btn.onclick = () => restore(item);
        return btn;
      }
      if (i < 4 || item.id === activePhoto?.id) {
        if (i >= 4) tray.lastChild.remove();
        tray.append(thumb());
      }
      const cell = document.createElement('div');
      const remove = document.createElement('button');
      remove.className = 'remove';
      remove.textContent = '×';
      remove.title = tr('删除');
      remove.setAttribute('aria-label', tr('删除') + ' ' + name);
      remove.onclick = () => removePhoto(item);
      cell.append(thumb(), remove);
      grid.append(cell);
    });
    shelf(!!activePhoto || (gallery.open && recentOpen));
  }

  const loaded = photoHistory.list().then(items => {
    photos = [...photos, ...items].slice(0, photoHistory.limit);
    renderHistory();
    if (items.length) shelf(true);
  }).catch(() => {});
  $('confirm').onclick = () => {
    const updated = Date.now();
    const item = {
      id: editId ?? crypto.randomUUID?.() ?? String(updated) + Math.random(),
      file: editFile, updated, offsetX, offsetY, zoom: Number($('zoom').value),
      thumbnail: crop.toDataURL('image/jpeg', .85),
    };
    const full = cropPhoto(original, item);
    cropper.close('next');
    activePhoto = item;
    photos = [item, ...photos.filter(p => p.id !== item.id)].slice(0, photoHistory.limit);
    applyImage(full, null, !queue.length);
    loaded.then(() => photoHistory.save(item)).catch(() => {
      item.temporary = true;
      notice('浏览器无法保存历史，本次仍可使用。');
    });
  };
  $('skip').onclick = () => cropper.close('next');
  cropper.onclose = () => {
    original = editFile = null;
    if (cropper.returnValue !== 'next') queue.length = 0;
    cropper.returnValue = '';
    nextCrop();
  };
  $('language').onchange = e => {
    setLanguage(e.target.value);
    icon($('playBtn'), raf ? 'pause' : 'play', raf ? '暂停' : progress === 1 ? '重播' : '播放');
    setSound(audible);
    fullscreen(player.classList.contains('full'));
    setOutput();
    for (const btn of $('samples').children) btn.setAttribute('aria-label', tr(btn.dataset.name));
    const wasRecent = recentOpen;
    renderHistory();
    shelf(wasRecent);
    update();
  };
  $('helpBtn').onclick = () => { pause(); $('guide').showModal(); };
  for (const close of document.querySelectorAll('.close')) close.onclick = () => close.closest('dialog').close();

  const dialog = $('exporting'), video = dialog.querySelector('video');
  const bar = dialog.querySelector('progress'), link = $('downloadLink');
  let job, result;
  dialog.onclose = () => {
    job?.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    link.removeAttribute('href');
    if (result) URL.revokeObjectURL(result);
    result = null;
  };
  $('saveBtn').onclick = async () => {
    if (!scene) return;
    pause();
    const current = new AbortController();
    job = current;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = resolution();
    const look = appearance();
    const details = canvas.width + ' × ' + canvas.height + ' · ' + settings.fps + ' fps';
    bar.hidden = false;
    video.hidden = link.hidden = true;
    $('exportTitle').textContent = tr('正在导出视频');
    $('cancelExport').textContent = tr('取消导出');
    dialog.showModal();
    try {
      const blob = await exportMovie({
        canvas, duration: duration(), fps: settings.fps, signal: current.signal,
        ...(audible ? cuttingSound.prepare(size, speed, settings.profile, settings.volume / 100, settings.bounce / 100) : {}),
        render: value => scene(canvas, value, size, false, look),
        onProgress(value) {
          bar.value = value;
          $('exportStatus').textContent = Math.floor(value * 100) + '% · ' + tr('请保持页面打开');
        },
      });
      if (current.signal.aborted) return;
      const format = blob.type.includes('mp4') ? 'mp4' : 'webm';
      result = URL.createObjectURL(blob);
      video.src = link.href = result;
      link.download = 'CutCut-' + canvas.width + 'x' + canvas.height + '-' + Date.now() + '.' + format;
      link.textContent = tr('保存 {format} 视频').replace('{format}', format.toUpperCase());
      $('exportTitle').textContent = tr('视频已生成');
      $('exportStatus').textContent = details + ' · ' + tr(audible ? '含音效' : '静音') + ' · ' + (blob.size / 1048576).toFixed(1) + ' MB';
      video.hidden = link.hidden = false;
    } catch (err) {
      if (current.signal.aborted) return;
      $('exportTitle').textContent = tr('导出失败');
      $('exportStatus').textContent = tr(err.message) || tr('导出失败，请重试。');
    } finally {
      if (current === job) {
        job = null;
        bar.hidden = true;
        $('cancelExport').textContent = tr('关闭');
      }
    }
  };
})();
