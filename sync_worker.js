importScripts('sync_engine.js');

const featureCache = new Map();
const MAX_FEAT_CACHE = 16;

function cacheFeature(key, feat) {
  if (!key || !feat) return;
  if (featureCache.has(key)) featureCache.delete(key);
  else if (featureCache.size >= MAX_FEAT_CACHE) {
    const oldest = featureCache.keys().next().value;
    featureCache.delete(oldest);
  }
  featureCache.set(key, feat);
}

self.onmessage = (event) => {
  const { id, type, payload } = event.data || {};
  if (type !== 'ANALYZE_SYNC') return;

  try {
    const {
      rawLines,
      lyricsMeta,
      allCandidates,
      scTrack,
      signals = {},
      options = {}
    } = payload || {};

    const preparedSignals = {
      refDurationSec: signals.refDurationSec || 0,
      fallbackReason: signals.fallbackReason || null
    };

    if (signals.curPcmKey && featureCache.has(signals.curPcmKey)) {
      preparedSignals.curFeat = featureCache.get(signals.curPcmKey);
      preparedSignals.curPcmFeat = preparedSignals.curFeat;
    } else if (signals.curPcmBuffer) {
      const pcm = new Float32Array(signals.curPcmBuffer);
      const feat = self.SoundLyricsSyncEngine.extractPcmFeatures(pcm, signals.sampleRate || 8000, 50);
      cacheFeature(signals.curPcmKey, feat);
      preparedSignals.curFeat = feat;
      preparedSignals.curPcmFeat = feat;
    }

    if (signals.refPcmKey && featureCache.has(signals.refPcmKey)) {
      preparedSignals.refFeat = featureCache.get(signals.refPcmKey);
    } else if (signals.refPcmBuffer) {
      const pcm = new Float32Array(signals.refPcmBuffer);
      const feat = self.SoundLyricsSyncEngine.extractPcmFeatures(pcm, signals.sampleRate || 8000, 50);
      cacheFeature(signals.refPcmKey, feat);
      preparedSignals.refFeat = feat;
    }

    if (signals.curWaveformKey && featureCache.has(signals.curWaveformKey)) {
      if (!preparedSignals.curFeat) {
        preparedSignals.curFeat = featureCache.get(signals.curWaveformKey);
      }
      preparedSignals.curWaveform = signals.curWaveform;
    } else if (Array.isArray(signals.curWaveform) && scTrack?.duration > 5) {
      const wfFeat = self.SoundLyricsSyncEngine.extractWaveformFeatures(signals.curWaveform, scTrack.duration, 25);
      cacheFeature(signals.curWaveformKey, wfFeat);
      if (!preparedSignals.curFeat) preparedSignals.curFeat = wfFeat;
      preparedSignals.curWaveform = signals.curWaveform;
    }

    if (signals.refWaveformKey && featureCache.has(signals.refWaveformKey)) {
      if (!preparedSignals.refFeat) {
        preparedSignals.refFeat = featureCache.get(signals.refWaveformKey);
      }
      preparedSignals.refWaveform = signals.refWaveform;
    } else if (Array.isArray(signals.refWaveform) && (signals.refDurationSec || lyricsMeta?.duration) > 5) {
      const rDur = signals.refDurationSec || lyricsMeta.duration;
      const wfFeat = self.SoundLyricsSyncEngine.extractWaveformFeatures(signals.refWaveform, rDur, 25);
      cacheFeature(signals.refWaveformKey, wfFeat);
      if (!preparedSignals.refFeat) preparedSignals.refFeat = wfFeat;
      preparedSignals.refWaveform = signals.refWaveform;
    }

    const result = self.SoundLyricsSyncEngine.synchronizeLyrics({
      rawLines,
      lyricsMeta,
      allCandidates,
      scTrack,
      signals: preparedSignals,
      options
    });

    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({ id, ok: false, error: err?.message || 'Worker sync error' });
  }
};
