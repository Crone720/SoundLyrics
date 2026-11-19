(() => {
  'use strict';

  const TARGET_SR = 8000;
  let worker = null;
  let msgSeq = 0;
  const pendingWorkerCalls = new Map();
  const decodedPcmCache = new Map();
  const MAX_PCM_CACHE = 8;

  function getWorker() {
    if (!worker) {
      worker = new Worker(chrome.runtime.getURL('sync_worker.js'));
      worker.onmessage = (event) => {
        const { id, ok, result, error } = event.data || {};
        const resolver = pendingWorkerCalls.get(id);
        if (!resolver) return;
        pendingWorkerCalls.delete(id);
        if (ok) resolver.resolve(result);
        else resolver.reject(new Error(error || 'Worker failed'));
      };
      worker.onerror = (err) => {
        for (const [, r] of pendingWorkerCalls) {
          r.reject(new Error(err?.message || 'Worker runtime error'));
        }
        pendingWorkerCalls.clear();
        worker = null;
      };
    }
    return worker;
  }

  function cachePcm(key, val) {
    if (!key || !val) return;
    if (decodedPcmCache.has(key)) decodedPcmCache.delete(key);
    else if (decodedPcmCache.size >= MAX_PCM_CACHE) {
      const oldest = decodedPcmCache.keys().next().value;
      decodedPcmCache.delete(oldest);
    }
    decodedPcmCache.set(key, val);
  }

  async function fetchConcatenatedBuffers(urls) {
    if (!Array.isArray(urls) || urls.length === 0) return null;

    const chunks = new Array(urls.length);
    const BATCH = 6;
    for (let i = 0; i < urls.length; i += BATCH) {
      const batch = urls.slice(i, i + BATCH).map(async (url, idx) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Audio segment HTTP ${res.status}`);
        chunks[i + idx] = await res.arrayBuffer();
      });
      await Promise.all(batch);
    }

    const totalLen = chunks.reduce((acc, buf) => acc + buf.byteLength, 0);
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const buf of chunks) {
      merged.set(new Uint8Array(buf), offset);
      offset += buf.byteLength;
    }
    return merged.buffer;
  }

  async function decodeTo8kMonoPcm(arrayBuffer) {
    const probeCtx = new OfflineAudioContext(1, 1, 44100);
    const decoded = await probeCtx.decodeAudioData(arrayBuffer);
    const outLen = Math.max(1, Math.ceil(decoded.duration * TARGET_SR));
    const offline = new OfflineAudioContext(1, outLen, TARGET_SR);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start(0);
    const rendered = await offline.startRendering();
    const pcm = new Float32Array(rendered.getChannelData(0));
    return { pcm, durationSec: decoded.duration };
  }

  async function resolveStreamPcm(streamSpec) {
    if (!streamSpec || !streamSpec.key) return null;
    if (decodedPcmCache.has(streamSpec.key)) {
      return decodedPcmCache.get(streamSpec.key);
    }
    if (!Array.isArray(streamSpec.urls) || streamSpec.urls.length === 0) return null;
    const rawBuf = await fetchConcatenatedBuffers(streamSpec.urls);
    if (!rawBuf || rawBuf.byteLength < 1024) return null;
    const decoded = await decodeTo8kMonoPcm(rawBuf);
    cachePcm(streamSpec.key, decoded);
    return decoded;
  }

  function runWorkerSync(payload, transferables = []) {
    return new Promise((resolve, reject) => {
      const id = ++msgSeq;
      pendingWorkerCalls.set(id, { resolve, reject });
      getWorker().postMessage({ id, type: 'ANALYZE_SYNC', payload }, transferables);
    });
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.target !== 'offscreen') return false;

    if (message.type === 'OFFSCREEN_PING') {
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'OFFSCREEN_ANALYZE_SYNC') {
      (async () => {
        const { rawLines, lyricsMeta, allCandidates, scTrack, signals = {}, options = {} } = message.payload || {};
        const workerSignals = {
          sampleRate: TARGET_SR,
          refDurationSec: signals.refDurationSec || 0,
          fallbackReason: signals.fallbackReason || null,
          curWaveformKey: signals.curWaveformKey || null,
          curWaveform: signals.curWaveform || null,
          refWaveformKey: signals.refWaveformKey || null,
          refWaveform: signals.refWaveform || null,
          curPcmKey: signals.curStream?.key || signals.curPcmKey || null,
          refPcmKey: signals.refStream?.key || signals.refPcmKey || null
        };

        const transferables = [];
        let streamError = null;

        if (signals.curStream || signals.refStream) {
          const [curRes, refRes] = await Promise.allSettled([
            resolveStreamPcm(signals.curStream),
            resolveStreamPcm(signals.refStream)
          ]);

          if (curRes.status === 'fulfilled' && curRes.value) {
            const copy = new Float32Array(curRes.value.pcm);
            workerSignals.curPcmBuffer = copy.buffer;
            transferables.push(copy.buffer);
          } else if (curRes.status === 'rejected') {
            streamError = curRes.reason?.message || 'Target audio decode failed';
          }

          if (refRes.status === 'fulfilled' && refRes.value) {
            const copy = new Float32Array(refRes.value.pcm);
            workerSignals.refPcmBuffer = copy.buffer;
            workerSignals.refDurationSec = refRes.value.durationSec || workerSignals.refDurationSec;
            transferables.push(copy.buffer);
          } else if (refRes.status === 'rejected' && !streamError) {
            streamError = refRes.reason?.message || 'Reference audio decode failed';
          }
        }

        if (streamError && !workerSignals.fallbackReason && !workerSignals.curWaveform && !workerSignals.curPcmBuffer) {
          workerSignals.fallbackReason = streamError;
        }

        const result = await runWorkerSync(
          {
            rawLines,
            lyricsMeta,
            allCandidates,
            scTrack,
            signals: workerSignals,
            options
          },
          transferables
        );

        sendResponse({ ok: true, result });
      })().catch((err) => {
        sendResponse({ ok: false, error: err?.message || 'Offscreen sync failed' });
      });
      return true;
    }

    return false;
  });
})();
