(() => {
  "use strict";

  const audioBitrate = 128_000;
  const abortError = () => new DOMException("已取消视频导出。", "AbortError");
  const hiddenError = () => new Error("录制视频时请保持此页面可见，然后重试。");

  function checkAbort(signal) {
    if (signal?.aborted) throw abortError();
  }

  async function waitFor(promise, signal, timeout, message) {
    let timer;
    let abort;
    const interrupted = new Promise((_, reject) => {
      abort = () => reject(abortError());
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      if (timeout) timer = setTimeout(() => reject(new Error(message)), timeout);
    });

    try {
      return await Promise.race([promise, interrupted]);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  }

  function frameProgress(index, frameCount) {
    return index === frameCount - 1 ? 1 : index / frameCount;
  }

  async function encodeMp4Audio(audioBuffer, videoCodec, signal) {
    if (!window.AudioEncoder || !window.AudioData) {
      throw new Error("当前浏览器无法使用 MP4 音频编码器。");
    }

    const { sampleRate, numberOfChannels } = audioBuffer;
    const pcm = audioBuffer.getChannelData(0);
    const batchSize = 4096;
    const codecs = [
      { track: "aac", codec: "mp4a.40.2", aac: { format: "aac" } },
      { track: "opus", codec: "opus", opus: { format: "opus" } },
    ];
    let lastError;

    for (const { track, ...codecOptions } of codecs) {
      const isOpus = track === "opus";
      if (isOpus && !document.createElement("video").canPlayType(`video/mp4;codecs="${videoCodec},opus"`)) continue;

      let encoder;
      try {
        const config = { ...codecOptions, sampleRate, numberOfChannels, bitrate: audioBitrate };
        const support = await waitFor(
          AudioEncoder.isConfigSupported(config), signal, 5_000, "检查 MP4 音频编码支持时超时。",
        );
        if (!support.supported) continue;

        const packets = [];
        let encoderError;
        encoder = new AudioEncoder({
          output(chunk, metadata) {
            packets.push({ chunk, metadata });
          },
          error(error) {
            encoderError = error;
          },
        });
        encoder.configure(config);

        for (let offset = 0; offset < pcm.length;) {
          const deadline = performance.now() + 15_000;
          while (!encoderError && encoder.encodeQueueSize >= 6) {
            checkAbort(signal);
            if (performance.now() >= deadline) throw new Error("MP4 编码器未能继续处理音频帧。");
            await waitFor(new Promise((resolve) => setTimeout(resolve, 8)), signal);
          }
          checkAbort(signal);
          if (encoderError) throw encoderError;

          // The Windows AAC encoder can require two full frames per PCM input.
          const minimumFrames = isOpus ? 1 : 2048;
          const remaining = pcm.length - offset;
          const count = remaining < batchSize + minimumFrames ? remaining : batchSize;
          let data = pcm.subarray(offset, offset + count);
          if (count < minimumFrames) {
            data = new Float32Array(minimumFrames);
            data.set(pcm.subarray(offset, offset + count));
          }
          const audio = new AudioData({
            format: "f32-planar",
            sampleRate,
            numberOfFrames: data.length,
            numberOfChannels,
            timestamp: Math.round(offset * 1_000_000 / sampleRate),
            data,
          });
          try {
            encoder.encode(audio);
          } finally {
            audio.close();
          }
          offset += count;
        }

        await waitFor(encoder.flush(), signal, 20_000, "完成 MP4 音频编码时超时。");
        checkAbort(signal);
        if (encoderError) throw encoderError;
        if (!packets.length) throw new Error("MP4 编码器未能输出音频。");

        if (isOpus) {
          // mp4-muxer reads the encoder's pre-skip from the OpusHead description.
          const description = packets.find(({ metadata }) => metadata?.decoderConfig?.description)
            ?.metadata.decoderConfig.description;
          if (!(description?.byteLength >= 19) || !new TextDecoder().decode(description).startsWith("OpusHead")) {
            throw new Error("Opus 编码器未提供 MP4 音频所需的信息。");
          }
        }
        return { packets, track: { codec: track, sampleRate, numberOfChannels } };
      } catch (error) {
        checkAbort(signal);
        lastError = error;
      } finally {
        if (encoder && encoder.state !== "closed") encoder.close();
      }
    }

    throw new Error("当前浏览器无法编码 MP4 音频。", { cause: lastError });
  }

  async function encodeMp4({ canvas, render, frameCount, onProgress, signal, audioBuffer, fps, bitrate, codec }) {
    if (!window.VideoEncoder || !window.VideoFrame || !window.Mp4Muxer) {
      throw new Error("当前浏览器无法使用 MP4 编码器。");
    }

    const { width, height } = canvas;
    const config = {
      codec,
      width,
      height,
      framerate: fps,
      bitrate,
      latencyMode: "quality",
      avc: { format: "avc" },
    };
    const support = await waitFor(
      VideoEncoder.isConfigSupported(config), signal, 5_000, "检查 MP4 编码支持时超时。",
    );
    if (!support.supported) throw new Error("当前浏览器不支持 H.264 编码。");

    const soundtrack = audioBuffer && await encodeMp4Audio(audioBuffer, config.codec, signal);
    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({
      target,
      video: { codec: "avc", width, height, frameRate: fps },
      audio: soundtrack?.track,
      fastStart: "in-memory",
    });
    if (soundtrack) {
      // Keep priming packets and rebase the encoder's timestamps for the MP4 track.
      const firstTimestamp = soundtrack.packets[0].chunk.timestamp;
      for (const { chunk, metadata } of soundtrack.packets) {
        muxer.addAudioChunk(chunk, metadata, chunk.timestamp - firstTimestamp);
      }
    }
    let encoderError;
    let encodedCount = 0;
    const encoder = new VideoEncoder({
      output(chunk, metadata) {
        if (encoderError) return;
        try {
          muxer.addVideoChunk(chunk, metadata);
          encodedCount++;
        } catch (error) {
          encoderError = error;
        }
      },
      error(error) {
        encoderError = error;
      },
    });

    try {
      encoder.configure(config);
      for (let index = 0; index < frameCount; index++) {
        const deadline = performance.now() + 15_000;
        while (!encoderError && encoder.encodeQueueSize >= 6) {
          checkAbort(signal);
          if (performance.now() >= deadline) throw new Error("MP4 编码器未能继续处理视频帧。");
          await waitFor(new Promise((resolve) => setTimeout(resolve, 8)), signal);
        }
        checkAbort(signal);
        if (encoderError) throw encoderError;

        render(frameProgress(index, frameCount));
        const timestamp = Math.round(index * 1_000_000 / fps);
        const nextTimestamp = Math.round((index + 1) * 1_000_000 / fps);
        const frame = new VideoFrame(canvas, { timestamp, duration: nextTimestamp - timestamp });
        try {
          encoder.encode(frame, { keyFrame: index % (2 * fps) === 0 });
        } finally {
          frame.close();
        }

        if (index % 4 === 3) {
          onProgress?.(0.95 * (index + 1) / frameCount);
          await waitFor(new Promise((resolve) => setTimeout(resolve, 0)), signal);
        }
      }

      onProgress?.(0.95);
      await waitFor(encoder.flush(), signal, 20_000, "完成 MP4 编码时超时。");
      checkAbort(signal);
      if (encoderError) throw encoderError;
      if (encodedCount !== frameCount) throw new Error("MP4 编码器未能输出全部视频帧。");
      muxer.finalize();
      return new Blob([target.buffer], { type: "video/mp4" });
    } finally {
      if (encoder.state !== "closed") encoder.close();
    }
  }

  async function recordType({ canvas, render, frameCount, onProgress, signal, audioBuffer, audioContext, fps, bitrate }, mimeType) {
    render(frameProgress(0, frameCount));
    const stream = canvas.captureStream(fps);
    const tracks = stream.getTracks();
    let source;
    let sourceStarted = false;
    let recorder;
    let cleanup;

    try {
      const options = { mimeType, videoBitsPerSecond: bitrate };
      if (audioBuffer) {
        const destination = audioContext.createMediaStreamDestination();
        tracks.push(...destination.stream.getAudioTracks());
        source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(destination);
        options.audioBitsPerSecond = audioBitrate;
      }
      recorder = new MediaRecorder(audioBuffer ? new MediaStream(tracks) : stream, options);
      return await new Promise((resolve, reject) => {
        const chunks = [];
        const frameTime = 1_000 / fps;
        const totalTime = frameCount * frameTime;
        let animationFrame;
        let lastIndex = -1;
        let lastDrawTime;
        const abort = () => reject(abortError());
        const checkVisibility = () => {
          if (document.hidden) reject(hiddenError());
        };
        const timer = setTimeout(() => reject(new Error("录制视频超时，请重试。")), totalTime + 8_000);

        cleanup = () => {
          clearTimeout(timer);
          cancelAnimationFrame(animationFrame);
          signal?.removeEventListener("abort", abort);
          document.removeEventListener("visibilitychange", checkVisibility);
          recorder.ondataavailable = null;
          recorder.onerror = null;
          recorder.onstop = null;
        };

        recorder.ondataavailable = ({ data }) => {
          if (data.size) chunks.push(data);
        };
        recorder.onerror = ({ error }) => reject(error || new Error("浏览器录制视频失败。"));
        recorder.onstop = () => {
          if (!chunks.length) {
            reject(new Error("浏览器未录制到视频帧。"));
            return;
          }
          const type = (chunks[0].type || recorder.mimeType || mimeType).split(";")[0];
          resolve(new Blob(chunks, { type }));
        };
        signal?.addEventListener("abort", abort, { once: true });
        document.addEventListener("visibilitychange", checkVisibility);
        checkAbort(signal);
        if (document.hidden) throw hiddenError();

        recorder.start();
        if (source) {
          source.start();
          sourceStarted = true;
        }
        const started = performance.now();

        function draw(now) {
          try {
            const elapsed = Math.max(0, now - started);
            const index = Math.min(Math.floor(elapsed / frameTime), frameCount - 1);
            if (index !== lastIndex) {
              render(frameProgress(index, frameCount));
              onProgress?.(0.95 * (index + 1) / frameCount);
              lastIndex = index;
              lastDrawTime = now;
            }

            if (elapsed >= totalTime && now - lastDrawTime >= frameTime) {
              recorder.stop();
            } else {
              animationFrame = requestAnimationFrame(draw);
            }
          } catch (error) {
            reject(error);
          }
        }

        draw(started);
      });
    } finally {
      cleanup?.();
      try {
        if (recorder && recorder.state !== "inactive") recorder.stop();
      } finally {
        for (const track of tracks) track.stop();
        source?.disconnect();
        if (sourceStarted) source.stop();
      }
    }
  }

  async function recordMovie(options, encoderError) {
    const { canvas, onProgress, signal, audioBuffer, audioContext, codec } = options;
    if (!window.MediaRecorder || typeof canvas.captureStream !== "function") {
      throw new Error("当前浏览器无法导出视频，请在新版浏览器中重试。", { cause: encoderError });
    }
    if (audioBuffer && audioContext?.state !== "running") {
      throw new Error("浏览器无法录制声音，请重试。", { cause: encoderError });
    }
    const mimeTypes = audioBuffer
      ? ['video/mp4;codecs="' + codec + ',mp4a.40.2"', "video/mp4", 'video/webm;codecs="vp8,opus"', "video/webm"]
      : ["video/mp4;codecs=" + codec, "video/mp4", "video/webm;codecs=vp8", "video/webm"];
    let lastError = encoderError;

    for (const mimeType of mimeTypes) {
      checkAbort(signal);
      if (document.hidden) throw hiddenError();
      if (!MediaRecorder.isTypeSupported(mimeType)) continue;
      onProgress?.(0);
      try {
        return await recordType(options, mimeType);
      } catch (error) {
        checkAbort(signal);
        if (document.hidden) throw hiddenError();
        lastError = error;
      }
    }

    throw new Error("当前浏览器未能录制视频，请重试或更换浏览器。", { cause: lastError });
  }

  window.exportMovie = async ({ canvas, render, duration, onProgress, signal, audioBuffer = null, audioContext, fps = 30 }) => {
    checkAbort(signal);
    if (!Number.isFinite(duration) || duration <= 0) throw new Error("视频时长必须大于零。");
    const frameCount = Math.max(1, Math.round(duration * fps));
    // AVC level limits depend on coded macroblocks, including padded edges.
    const blocks = Math.ceil(canvas.width / 16) * Math.ceil(canvas.height / 16);
    const codec = blocks > 8704 ? "avc1.420033" : blocks * fps > 245760 ? "avc1.42002a" : "avc1.420028";
    const bitrate = Math.round(Math.max(3_000_000, canvas.width * canvas.height * 5.8 * Math.sqrt(fps / 30)));
    const options = { canvas, render, frameCount, onProgress, signal, audioBuffer, audioContext, fps, bitrate, codec };
    let blob;
    onProgress?.(0);

    try {
      blob = await encodeMp4(options);
    } catch (error) {
      checkAbort(signal);
      blob = await recordMovie(options, error);
    }

    checkAbort(signal);
    onProgress?.(1);
    return blob;
  };
})();
