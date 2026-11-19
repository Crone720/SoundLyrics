
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SoundLyricsSyncEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

function parseLRC(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') return [];
    const rawEntries = [];
    const regex = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
    let sourceOrder = 0;

    for (const rawLine of lrcText.split(/\r?\n/)) {
      const timestamps = [];
      let match;
      regex.lastIndex = 0;
      while ((match = regex.exec(rawLine)) !== null) {
        const mins = parseInt(match[1], 10);
        const secs = parseInt(match[2], 10);
        const msRaw = match[3] || '0';
        const ms = parseInt(msRaw.padEnd(3, '0').slice(0, 3), 10);
        const time = mins * 60 + secs + ms / 1000;
        if (Number.isFinite(time) && time >= 0) {
          timestamps.push(time);
        }
      }
      if (timestamps.length === 0) continue;
      const text = rawLine.replace(regex, '').trim();
      for (const rawTime of timestamps) {
        rawEntries.push({
          rawTime,
          time: rawTime,
          text,
          order: sourceOrder++
        });
      }
    }

    rawEntries.sort((a, b) => {
      if (Math.abs(a.rawTime - b.rawTime) > 1e-4) return a.rawTime - b.rawTime;
      return a.order - b.order;
    });

    const cleaned = [];
    for (let i = 0; i < rawEntries.length; i++) {
      const cur = rawEntries[i];
      if (cleaned.length > 0 && Math.abs(cur.rawTime - cleaned[cleaned.length - 1].rawTime) < 0.01) {
        if (!cur.text) continue;
        cur.rawTime = cleaned[cleaned.length - 1].rawTime + 0.015;
        cur.time = cur.rawTime;
      }
      if (!cur.text && cleaned.length > 0 && !cleaned[cleaned.length - 1].text) {
        continue;
      }
      cleaned.push(cur);
    }

    const firstVocalIdx = cleaned.findIndex((l) => l.text && l.text.length > 0);
    if (firstVocalIdx !== -1 && cleaned[firstVocalIdx].rawTime >= 3.5) {
      if (firstVocalIdx === 0) {
        cleaned.unshift({ rawTime: 0, time: 0, text: '', order: -1, isIntroGap: true });
      } else {
        cleaned[0].rawTime = 0;
        cleaned[0].time = 0;
        cleaned[0].isIntroGap = true;
      }
    }

    const withGaps = [];
    for (let i = 0; i < cleaned.length; i++) {
      const cur = cleaned[i];
      withGaps.push(cur);
      const next = cleaned[i + 1];
      if (cur.text && next && next.text) {
        const gap = next.rawTime - cur.rawTime;
        if (gap >= 7.5) {
          const gapStart = Number((cur.rawTime + Math.min(4.2, gap * 0.4)).toFixed(3));
          withGaps.push({
            rawTime: gapStart,
            time: gapStart,
            text: '',
            order: cur.order + 0.5,
            isGap: true
          });
        }
      }
    }

    return withGaps;
  }

  function getLrcFingerprint(lrcTextOrLines) {
    const lines = Array.isArray(lrcTextOrLines) ? lrcTextOrLines : parseLRC(lrcTextOrLines);
    const vocal = lines.filter((l) => l.text && l.text.length > 0);
    if (vocal.length === 0) return null;
    return {
      firstVocalTime: vocal[0].rawTime,
      medianVocalTime: vocal[Math.floor(vocal.length / 2)].rawTime,
      lastVocalTime: vocal[vocal.length - 1].rawTime,
      lineCount: vocal.length
    };
  }

  function resolveCanonicalDuration(record, allCandidates = [], referenceTrackDuration = 0) {
    if (referenceTrackDuration > 15) {
      return {
        canonicalDuration: referenceTrackDuration,
        source: 'reference-audio-track',
        wasPolluted: record?.duration ? Math.abs(record.duration - referenceTrackDuration) > 2.5 : false,
        rawRecordDuration: Number(record?.duration) || 0
      };
    }

    const fp = getLrcFingerprint(record?.syncedLyrics || '');
    const rawDur = Number(record?.duration) || 0;
    if (!fp) {
      return {
        canonicalDuration: rawDur,
        source: 'record-metadata',
        wasPolluted: false,
        rawRecordDuration: rawDur
      };
    }

    const clusterDurations = [];
    for (const cand of allCandidates) {
      if (!cand?.syncedLyrics || !cand?.duration || cand.duration <= fp.lastVocalTime) continue;
      const cFp = getLrcFingerprint(cand.syncedLyrics);
      if (!cFp) continue;
      if (
        Math.abs(cFp.firstVocalTime - fp.firstVocalTime) <= 0.85 &&
        Math.abs(cFp.lastVocalTime - fp.lastVocalTime) <= 1.2
      ) {
        clusterDurations.push(Number(cand.duration));
      }
    }

    if (clusterDurations.length >= 2) {
      let bestBinCenter = rawDur;
      let bestCount = 0;
      for (const d of clusterDurations) {
        const inBin = clusterDurations.filter((x) => Math.abs(x - d) <= 1.2);
        if (inBin.length > bestCount) {
          bestCount = inBin.length;
          bestBinCenter = inBin.reduce((a, b) => a + b, 0) / inBin.length;
        }
      }
      if (bestCount >= 2 && bestBinCenter > fp.lastVocalTime) {
        return {
          canonicalDuration: Number(bestBinCenter.toFixed(2)),
          source: `lrclib-cluster-consensus (${bestCount}/${clusterDurations.length})`,
          wasPolluted: rawDur > 0 && Math.abs(rawDur - bestBinCenter) > 2.5,
          rawRecordDuration: rawDur
        };
      }
    }

    return {
      canonicalDuration: rawDur > fp.lastVocalTime ? rawDur : fp.lastVocalTime + 12,
      source: 'record-metadata',
      wasPolluted: false,
      rawRecordDuration: rawDur
    };
  }

function filterVocalBand8k(pcm, sampleRate = 8000) {
    const out = new Float32Array(pcm.length);
    const dt = 1 / sampleRate;
    const rcHp = 1 / (2 * Math.PI * 220);
    const alphaHp = rcHp / (rcHp + dt);
    const rcLp = 1 / (2 * Math.PI * 3500);
    const alphaLp = dt / (rcLp + dt);

    let prevIn = 0;
    let prevHp = 0;
    let prevLp = 0;

    for (let i = 0; i < pcm.length; i++) {
      const x = pcm[i];
      const hp = alphaHp * (prevHp + x - prevIn);
      prevIn = x;
      prevHp = hp;
      const lp = prevLp + alphaLp * (hp - prevLp);
      prevLp = lp;
      out[i] = lp;
    }
    return out;
  }

  function buildCoarseFeatures(feat, targetFps = 10) {
    const stride = Math.max(1, Math.round(feat.fps / targetFps));
    if (stride <= 1) return feat;
    const nOut = Math.max(1, Math.floor(feat.env.length / stride));
    const downsample = (arr) => {
      const out = new Float32Array(nOut);
      for (let i = 0; i < nOut; i++) {
        let sum = 0;
        const base = i * stride;
        for (let j = 0; j < stride; j++) sum += arr[base + j];
        out[i] = sum / stride;
      }
      return out;
    };
    const env = downsample(feat.env);
    const onset = downsample(feat.onset);
    return {
      type: feat.type,
      fps: feat.fps / stride,
      durationSec: feat.durationSec,
      env,
      vocalEnv: downsample(feat.vocalEnv),
      hfEnv: downsample(feat.hfEnv),
      onset,
      vad: downsample(feat.vad)
    };
  }

  function extractPcmFeatures(pcm, sampleRate = 8000, fps = 50) {
    const hop = Math.max(1, Math.round(sampleRate / fps));
    const win = hop * 2;
    const nFrames = Math.max(1, Math.floor((pcm.length - win) / hop));
    const vocalPcm = filterVocalBand8k(pcm, sampleRate);

    const rawEnv = new Float32Array(nFrames);
    const vocalEnv = new Float32Array(nFrames);
    const hfEnv = new Float32Array(nFrames);
    const onset = new Float32Array(nFrames);
    const vad = new Float32Array(nFrames);

    let maxVocal = 1e-6;
    for (let i = 0; i < nFrames; i++) {
      const start = i * hop;
      let sumAll = 0;
      let sumVoc = 0;
      let sumDiff = 0;
      for (let j = 0; j < win; j++) {
        const s = pcm[start + j];
        const v = vocalPcm[start + j];
        const d = j > 0 ? v - vocalPcm[start + j - 1] : 0;
        sumAll += s * s;
        sumVoc += v * v;
        sumDiff += d * d;
      }
      rawEnv[i] = Math.sqrt(sumAll / win);
      vocalEnv[i] = Math.sqrt(sumVoc / win);
      hfEnv[i] = Math.sqrt(sumDiff / win);
      if (vocalEnv[i] > maxVocal) maxVocal = vocalEnv[i];
    }

    const floorWin = Math.round(0.8 * fps);
    const env = new Float32Array(nFrames);
    for (let i = 0; i < nFrames; i++) {
      let localMin = rawEnv[i];
      const j0 = Math.max(0, i - floorWin);
      for (let j = j0; j <= i; j += 2) {
        if (rawEnv[j] < localMin) localMin = rawEnv[j];
      }
      env[i] = Math.log1p(Math.max(0, rawEnv[i] - 0.25 * localMin) * 20);
      const normVoc = vocalEnv[i] / maxVocal;
      vad[i] = Math.min(1, Math.max(0, (normVoc - 0.08) / 0.35));
    }

    for (let i = 1; i < nFrames; i++) {
      const dEnv = env[i] - env[i - 1];
      const dVoc = vocalEnv[i] - vocalEnv[i - 1];
      const dHf = hfEnv[i] - hfEnv[i - 1];
      onset[i] = Math.max(0, dEnv) + 2.5 * Math.max(0, dVoc) + 1.5 * Math.max(0, dHf);
    }

    const full = {
      type: 'pcm-multiband',
      fps,
      durationSec: pcm.length / sampleRate,
      env,
      vocalEnv,
      hfEnv,
      onset,
      vad
    };
    full.coarse = buildCoarseFeatures(full, 10);
    return full;
  }

  function extractWaveformFeatures(samples, durationSec, fps = 25) {
    if (!Array.isArray(samples) || samples.length < 20 || !(durationSec > 5)) {
      return null;
    }
    const nFrames = Math.max(10, Math.floor(durationSec * fps));
    const raw = new Float32Array(nFrames);
    const env = new Float32Array(nFrames);
    const onset = new Float32Array(nFrames);
    const vad = new Float32Array(nFrames);
    const N = samples.length;

    let maxVal = 1e-6;
    for (let i = 0; i < nFrames; i++) {
      const t = i / fps;
      const pos = (t / durationSec) * (N - 1);
      const i0 = Math.floor(pos);
      const frac = pos - i0;
      const v = samples[i0] * (1 - frac) + (samples[Math.min(N - 1, i0 + 1)] || 0) * frac;
      raw[i] = v;
      if (v > maxVal) maxVal = v;
    }

    const floorWin = Math.round(1.0 * fps);
    for (let i = 0; i < nFrames; i++) {
      let localMin = raw[i];
      const j0 = Math.max(0, i - floorWin);
      for (let j = j0; j <= i; j++) {
        if (raw[j] < localMin) localMin = raw[j];
      }
      env[i] = raw[i] - 0.30 * localMin;
      vad[i] = Math.min(1, Math.max(0, (raw[i] / maxVal - 0.22) / 0.55));
    }

    for (let i = 1; i < nFrames; i++) {
      onset[i] = env[i] - env[i - 1];
    }

    const full = {
      type: 'waveform-1800',
      fps,
      durationSec,
      env,
      vocalEnv: env,
      hfEnv: onset,
      onset,
      vad
    };
    full.coarse = buildCoarseFeatures(full, 8.333);
    return full;
  }

function normalizedCrossCorrelation(sigA, startA, lenA, sigB, startB, scaleFactor) {
    if (startA < 0 || startB < 0 || lenA < 4) return -1;
    const endA = startA + lenA;
    const endB = startB + lenA * scaleFactor;
    if (endA > sigA.length || endB >= sigB.length - 1) return -1;

    let sumA = 0;
    let sumB = 0;
    for (let i = 0; i < lenA; i++) {
      const a = sigA[startA + i];
      const idxB = startB + i * scaleFactor;
      const i0 = idxB | 0;
      const frac = idxB - i0;
      const b = sigB[i0] * (1 - frac) + sigB[i0 + 1] * frac;
      sumA += a;
      sumB += b;
    }

    const meanA = sumA / lenA;
    const meanB = sumB / lenA;
    let num = 0;
    let denA = 0;
    let denB = 0;

    for (let i = 0; i < lenA; i++) {
      const a = sigA[startA + i] - meanA;
      const idxB = startB + i * scaleFactor;
      const i0 = idxB | 0;
      const frac = idxB - i0;
      const b = (sigB[i0] * (1 - frac) + sigB[i0 + 1] * frac) - meanB;
      num += a * b;
      denA += a * a;
      denB += b * b;
    }

    const den = Math.sqrt(denA * denB);
    return den > 1e-7 ? num / den : 0;
  }

  function combinedFeatureSimilarity(featRef, startRef, lenRef, featCur, startCur, scaleFactor) {
    const cEnv = normalizedCrossCorrelation(featRef.env, startRef, lenRef, featCur.env, startCur, scaleFactor);
    if (cEnv < -0.5) return -1;
    const cOnset = normalizedCrossCorrelation(featRef.onset, startRef, lenRef, featCur.onset, startCur, scaleFactor);
    if (featRef.type === 'pcm-multiband' && featCur.type === 'pcm-multiband') {
      const cHf = normalizedCrossCorrelation(featRef.hfEnv, startRef, lenRef, featCur.hfEnv, startCur, scaleFactor);
      return 0.45 * cEnv + 0.35 * cOnset + 0.20 * cHf;
    }
    return 0.55 * cEnv + 0.45 * cOnset;
  }

function estimateGlobalAlignment(featRef, featCur) {
    const cRef = featRef.coarse || featRef;
    const cCur = featCur.coarse || featCur;
    const cFps = cRef.fps;
    const fFps = featRef.fps;

    const durRef = featRef.durationSec;
    const durCur = featCur.durationSec;
    const rawRatio = durCur / durRef;

    if (rawRatio < 0.58) {
      const winLenSec = Math.min(durCur - 2, Math.max(10, durCur * 0.80));
      const cWinFrames = Math.round(winLenSec * cFps);
      const cCurStart = Math.round(1.0 * cFps);

      const topCoarse = [];
      const kCandidates = [0.82, 0.88, 0.94, 1.0, 1.06, 1.12, 1.18];

      for (const k of kCandidates) {
        const maxRefSec = durRef - winLenSec / k - 1;
        for (let rSec = 0; rSec <= maxRefSec; rSec += 0.35) {
          const rFrame = Math.round(rSec * cFps);
          const c = combinedFeatureSimilarity(cRef, rFrame, Math.round(cWinFrames / k), cCur, cCurStart, k);
          if (c > 0.25) {
            topCoarse.push({ corr: c, k, rSec });
          }
        }
      }
      topCoarse.sort((a, b) => b.corr - a.corr);

      let bestSub = { corr: -1, k: 1.0, refStartSec: 0, offsetSec: 0 };
      const fWinFrames = Math.round(winLenSec * fFps);
      const fCurStart = Math.round(1.0 * fFps);

      for (const cand of topCoarse.slice(0, 4)) {
        for (let dk = -0.04; dk <= 0.04; dk += 0.005) {
          const k = cand.k + dk;
          for (let dr = -0.6; dr <= 0.6; dr += 0.04) {
            const rSec = Math.max(0, cand.rSec + dr);
            const rFrame = Math.round(rSec * fFps);
            const c = combinedFeatureSimilarity(featRef, rFrame, Math.round(fWinFrames / k), featCur, fCurStart, k);
            if (c > bestSub.corr) {
              bestSub = { corr: c, k, refStartSec: rSec, offsetSec: 1.0 - rSec * k };
            }
          }
        }
      }

      return {
        isCutExcerpt: true,
        k: bestSub.k,
        offsetSec: bestSub.offsetSec,
        corr: bestSub.corr
      };
    }

    const marginRefSec = Math.min(6, durRef * 0.05);
    const spanRefSec = Math.max(20, durRef - 2 * marginRefSec - 4);
    const cStartRef = Math.round(marginRefSec * cFps);
    const cLenRef = Math.round(spanRefSec * cFps);

    const kCenters = [rawRatio];
    if (Math.abs(rawRatio - 1.0) > 0.05) kCenters.push(1.0);

    const coarsePeaks = [];
    for (const kCenter of kCenters) {
      const kMin = Math.max(0.55, kCenter * 0.89);
      const kMax = Math.min(1.85, kCenter * 1.11);
      for (let k = kMin; k <= kMax; k += 0.006) {
        for (let offSec = -14.0; offSec <= 14.0; offSec += 0.25) {
          const cStartCur = Math.round((marginRefSec * k + offSec) * cFps);
          const c = combinedFeatureSimilarity(cRef, cStartRef, cLenRef, cCur, cStartCur, k);
          if (c > 0.15) {
            coarsePeaks.push({ corr: c, k, offSec });
          }
        }
      }
    }

    coarsePeaks.sort((a, b) => b.corr - a.corr);

    const distinctCoarse = [];
    for (const p of coarsePeaks) {
      const dup = distinctCoarse.some(
        (d) => Math.abs(d.k - p.k) < 0.025 && Math.abs(d.offSec - p.offSec) < 1.0
      );
      if (!dup) {
        distinctCoarse.push(p);
        if (distinctCoarse.length >= 3) break;
      }
    }
    if (distinctCoarse.length === 0) {
      distinctCoarse.push({ corr: 0, k: rawRatio, offSec: 0 });
    }

    const fStartRef = Math.round(marginRefSec * fFps);
    const fLenRef = Math.round(spanRefSec * fFps);
    let best = { corr: -1, k: rawRatio, offsetSec: 0 };

    for (const seed of distinctCoarse) {
      for (let dk = -0.010; dk <= 0.010; dk += 0.0005) {
        const k = seed.k + dk;
        for (let dOff = -0.45; dOff <= 0.45; dOff += 0.025) {
          const offSec = seed.offSec + dOff;
          const fStartCur = Math.round((marginRefSec * k + offSec) * fFps);
          const c = combinedFeatureSimilarity(featRef, fStartRef, fLenRef, featCur, fStartCur, k);
          if (c > best.corr) {
            best = { corr: c, k, offsetSec: offSec };
          }
        }
      }
    }

    let baseK = best.k;
    if (best.corr < 0.60 && durRef > 40 && durCur > 25) {
      const probeStartSec = Math.min(8, durRef * 0.08);
      const probeLenSec = Math.min(32, durRef * 0.30);
      const cProbeStart = Math.round(probeStartSec * cFps);
      const cProbeLen = Math.round(probeLenSec * cFps);
      let bestProbe = { corr: best.corr, k: best.k, offSec: best.offsetSec };

      const probeKs = [1.0, rawRatio, 0.85, 0.90, 0.95, 1.05, 1.10, 1.15, 1.25];
      for (const kp of probeKs) {
        for (let off = -10; off <= 15; off += 0.3) {
          const cCurStart = Math.round((probeStartSec * kp + off) * cFps);
          const c = combinedFeatureSimilarity(cRef, cProbeStart, cProbeLen, cCur, cCurStart, kp);
          if (c > bestProbe.corr) {
            bestProbe = { corr: c, k: kp, offSec: off };
          }
        }
      }
      if (bestProbe.corr > best.corr + 0.12) {
        baseK = bestProbe.k;
        best = { isCutExcerpt: false, k: bestProbe.k, offsetSec: bestProbe.offSec, corr: Math.min(best.corr, 0.58), hasStructuralEdits: true };
        return best;
      }
    }

    return {
      isCutExcerpt: false,
      k: baseK,
      offsetSec: best.offsetSec,
      corr: best.corr,
      hasStructuralEdits: best.corr < 0.60
    };
  }

function buildCheckpoints(lyricLines, durRef) {
    const rawPts = [];
    for (const l of lyricLines) {
      if (l.text && l.rawTime >= 1.5 && l.rawTime <= durRef - 5) {
        rawPts.push(l.rawTime);
      }
    }
    for (let t = 5; t < durRef - 6; t += 7.5) {
      rawPts.push(t);
    }
    rawPts.sort((a, b) => a - b);

    const checkpoints = [];
    for (const t of rawPts) {
      if (checkpoints.length === 0 || t - checkpoints[checkpoints.length - 1] >= 3.5) {
        checkpoints.push(Number(t.toFixed(2)));
      }
    }
    if (rawPts.length > 0) {
      const lastVocal = rawPts[rawPts.length - 1];
      if (checkpoints[checkpoints.length - 1] < lastVocal - 1.0) {
        checkpoints.push(Number(lastVocal.toFixed(2)));
      }
    }
    return checkpoints;
  }

  function extractTopPeaksInWindow(featRef, featCur, startRefSec, anchorOffSec, winSec, expectedCurStartSec, dtRadius, k0, dkRadius) {
    const fFps = featRef.fps;
    const cRef = featRef.coarse || featRef;
    const cCur = featCur.coarse || featCur;
    const cFps = cRef.fps;

    const cStartRef = Math.round(startRefSec * cFps);
    const cWinFrames = Math.round(winSec * cFps);
    const fStartRef = Math.round(startRefSec * fFps);
    const fWinFrames = Math.round(winSec * fFps);

    if (fStartRef + fWinFrames >= featRef.env.length || cStartRef + cWinFrames >= cRef.env.length) {
      return [];
    }

    const coarseList = [];
    const cDtStep = dtRadius > 5 ? 0.15 : 0.10;
    const cDkStep = dkRadius > 0.04 ? 0.015 : 0.008;

    for (let dk = -dkRadius; dk <= dkRadius; dk += cDkStep) {
      const lk = k0 + dk;
      if (lk < 0.5 || lk > 2.0) continue;
      for (let dt = -dtRadius; dt <= dtRadius; dt += cDtStep) {
        const candStartSec = expectedCurStartSec + dt;
        const cStartCur = Math.round(candStartSec * cFps);
        if (cStartCur < 0 || cStartCur + cWinFrames * lk >= cCur.env.length) continue;
        const c = combinedFeatureSimilarity(cRef, cStartRef, cWinFrames, cCur, cStartCur, lk);
        coarseList.push({
          corr: c,
          startSec: cStartCur / cFps,
          tCur: (cStartCur / cFps) + anchorOffSec * lk,
          localK: lk
        });
      }
    }

    if (coarseList.length === 0) return [];
    coarseList.sort((a, b) => b.corr - a.corr);

    const distinctSeeds = [];
    for (const item of coarseList) {
      if (!distinctSeeds.some((s) => Math.abs(s.tCur - item.tCur) < 1.2)) {
        distinctSeeds.push(item);
        if (distinctSeeds.length >= 3) break;
      }
    }

    const refined = [];
    let bestOverall = -1;
    let secondOverall = -1;

    for (const seed of distinctSeeds) {
      let bestSeed = { corr: -1, tCur: seed.tCur, localK: seed.localK };
      for (let dk = -0.008; dk <= 0.008; dk += 0.002) {
        const lk = seed.localK + dk;
        if (lk < 0.5 || lk > 2.0) continue;
        for (let dt = -0.24; dt <= 0.24; dt += 0.025) {
          const candStartSec = seed.startSec + dt;
          const fStartCur = Math.round(candStartSec * fFps);
          if (fStartCur < 0 || fStartCur + fWinFrames * lk >= featCur.env.length) continue;
          const c = combinedFeatureSimilarity(featRef, fStartRef, fWinFrames, featCur, fStartCur, lk);
          if (c > bestSeed.corr) {
            bestSeed = {
              corr: c,
              tCur: (fStartCur / fFps) + anchorOffSec * lk,
              localK: lk
            };
          }
        }
      }
      if (bestSeed.corr > bestOverall) {
        secondOverall = Math.max(secondOverall, bestOverall);
        bestOverall = bestSeed.corr;
      } else {
        secondOverall = Math.max(secondOverall, bestSeed.corr);
      }
      refined.push(bestSeed);
    }

    refined.sort((a, b) => b.corr - a.corr);

    return refined.map((pk, idx) => {
      const rawScore = Math.max(0, Math.min(1, (pk.corr - 0.15) / 0.75));
      const runnerUp = idx === 0 ? secondOverall : bestOverall;
      const margin = Math.max(0, pk.corr - Math.max(0, runnerUp));
      const distinctiveness = idx === 0
        ? Math.min(1, margin / 0.18 + 0.35)
        : Math.max(0.25, 0.75 - Math.abs(bestOverall - pk.corr));
      const confidence = Number((0.72 * rawScore + 0.28 * distinctiveness).toFixed(3));
      return {
        tCur: Number(pk.tCur.toFixed(3)),
        localK: Number(pk.localK.toFixed(4)),
        corr: Number(pk.corr.toFixed(3)),
        confidence
      };
    });
  }

  function discoverLocalAnchors(featRef, featCur, globalAlign, lyricLines) {
    const checkpoints = buildCheckpoints(lyricLines, featRef.durationSec);
    const winSec = 6.0;
    const halfWinSec = 1.2;
    const k0 = globalAlign.k;
    const off0 = globalAlign.offsetSec;

    const hasEdits = Boolean(globalAlign.hasStructuralEdits || globalAlign.corr < 0.62);
    const localDtRadius = hasEdits ? 10.0 : 3.2;
    const localDkRadius = hasEdits ? 0.14 : 0.03;

    const checkpointResults = [];

    for (const tRef of checkpoints) {
      const startRefSec = Math.max(0, tRef - halfWinSec);
      const anchorOff = tRef - startRefSec;
      const expectedCurStartSec = startRefSec * k0 + off0;

      let candidates = extractTopPeaksInWindow(
        featRef, featCur, startRefSec, anchorOff, winSec,
        expectedCurStartSec, localDtRadius, k0, localDkRadius
      );

      const topCorr = candidates[0]?.corr ?? -1;

      if (topCorr < 0.60 || hasEdits) {
        const midCurSec = (featCur.durationSec - winSec) * 0.5;
        const fullRadius = Math.max(10, midCurSec + 1);
        const wideDk = Math.max(0.12, Math.abs(1.0 - k0) + 0.08);
        const fullCandidates = extractTopPeaksInWindow(
          featRef, featCur, startRefSec, anchorOff, winSec,
          midCurSec, fullRadius, k0, wideDk
        );
        const merged = [...candidates];
        for (const fc of fullCandidates) {
          if (!merged.some((m) => Math.abs(m.tCur - fc.tCur) < 1.2)) {
            merged.push(fc);
          }
        }
        merged.sort((a, b) => b.corr - a.corr);
        candidates = merged.slice(0, 3);
      }

      if (candidates.length > 0) {
        checkpointResults.push({
          tRef,
          candidates: candidates.map((c) => ({ tRef, ...c }))
        });
      }
    }

    return checkpointResults;
  }

function filterAnchorsMonotonicDP(checkpointGroups, globalAlign) {
    let groups = [];
    if (Array.isArray(checkpointGroups) && checkpointGroups.length > 0) {
      if (checkpointGroups[0].candidates) {
        groups = checkpointGroups;
      } else {
        groups = checkpointGroups.map((a) => ({ tRef: a.tRef, candidates: [a] }));
      }
    }
    if (groups.length === 0) return { accepted: [], rejected: [], allEvaluated: [] };

    const minConf = 0.40;
    const flatAll = [];
    const rejected = [];
    const validNodes = [];

    for (const g of groups) {
      for (const c of g.candidates) {
        const node = {
          tRef: g.tRef,
          tCur: c.tCur,
          localK: c.localK || globalAlign.k,
          corr: c.corr ?? c.confidence,
          confidence: c.confidence,
          accepted: false,
          rejectReason: null
        };
        flatAll.push(node);
        if (node.confidence < minConf || (node.corr ?? 1) < 0.28) {
          node.rejectReason = `low-confidence (${node.confidence.toFixed(2)})`;
          rejected.push(node);
        } else {
          validNodes.push(node);
        }
      }
    }

    if (validNodes.length === 0) return { accepted: [], rejected, allEvaluated: flatAll };

    validNodes.sort((a, b) => a.tRef - b.tRef || b.confidence - a.confidence);

    const M = validNodes.length;
    const dpScore = new Float64Array(M);
    const dpParent = new Int32Array(M).fill(-1);
    const trustGlobalOffset = !globalAlign.hasStructuralEdits && globalAlign.corr > 0.65;

    for (let i = 0; i < M; i++) {
      const predGlobal = validNodes[i].tRef * globalAlign.k + globalAlign.offsetSec;
      const globalProximityBonus = trustGlobalOffset && Math.abs(validNodes[i].tCur - predGlobal) < 2.5 ? 0.12 : 0;
      dpScore[i] = validNodes[i].confidence + globalProximityBonus;

      for (let j = 0; j < i; j++) {
        const dtRef = validNodes[i].tRef - validNodes[j].tRef;
        const dtCur = validNodes[i].tCur - validNodes[j].tCur;
        if (dtRef <= 0.25 || dtCur <= 0.15) continue;

        const impliedSlope = dtCur / dtRef;
        const expectedSlope = validNodes[j].localK || globalAlign.k;
        const offsetJump = Math.abs(dtCur - dtRef * expectedSlope);

        let transitionPenalty = 0;
        if (impliedSlope >= 0.50 && impliedSlope <= 1.85 && Math.abs(impliedSlope - expectedSlope) <= 0.25) {
          transitionPenalty = 0.24 * Math.abs(impliedSlope - expectedSlope);
        } else if (offsetJump >= 3.0 && dtRef >= 3.0 && validNodes[i].corr >= 0.62 && validNodes[j].corr >= 0.62) {
          transitionPenalty = 0.65;
        } else {
          continue;
        }

        const candScore = dpScore[j] + validNodes[i].confidence + globalProximityBonus - transitionPenalty;
        if (candScore > dpScore[i]) {
          dpScore[i] = candScore;
          dpParent[i] = j;
        }
      }
    }

    let bestEnd = 0;
    for (let i = 1; i < M; i++) {
      if (dpScore[i] > dpScore[bestEnd]) bestEnd = i;
    }

    const onPath = new Set();
    let cur = bestEnd;
    while (cur !== -1) {
      onPath.add(cur);
      cur = dpParent[cur];
    }

    const rawChain = [];
    for (let i = 0; i < M; i++) {
      if (onPath.has(i)) {
        rawChain.push(validNodes[i]);
      } else {
        validNodes[i].rejectReason = 'dp-pruned';
        rejected.push(validNodes[i]);
      }
    }

    const accepted = [];
    for (let i = 0; i < rawChain.length; i++) {
      const node = rawChain[i];
      if (i > 0 && i < rawChain.length - 1) {
        const prev = rawChain[i - 1];
        const next = rawChain[i + 1];
        const frac = (node.tRef - prev.tRef) / Math.max(0.1, next.tRef - prev.tRef);
        const interp = prev.tCur + frac * (next.tCur - prev.tCur);
        const spike = Math.abs(node.tCur - interp);
        const neighborSlope = (next.tCur - prev.tCur) / Math.max(0.1, next.tRef - prev.tRef);
        if (spike > 1.8 && Math.abs(neighborSlope - globalAlign.k) < 0.14) {
          node.accepted = false;
          node.rejectReason = `isolated-spike (dev=${spike.toFixed(2)}s)`;
          rejected.push(node);
          continue;
        }
      }
      node.accepted = true;
      accepted.push(node);
    }

    return { accepted, rejected, allEvaluated: flatAll };
  }

  function createPiecewiseTimeMap(acceptedAnchors, globalAlign, durRef, durCur) {
    if (!acceptedAnchors || acceptedAnchors.length < 2) {
      const k = globalAlign?.k || (durCur > 0 && durRef > 0 ? durCur / durRef : 1);
      const off = globalAlign?.offsetSec || 0;
      return {
        mapTime: (tRef) => Math.max(0, tRef * k + off),
        hasSplices: false,
        wlsK: k,
        wlsOff: off,
        rmsResidual: 0,
        maxResidual: 0,
        segments: [
          {
            startRef: 0,
            endRef: Number(durRef.toFixed(1)),
            startCur: Number(Math.max(0, off).toFixed(1)),
            endCur: Number(Math.min(durCur, durRef * k + off).toFixed(1)),
            localK: Number(k.toFixed(4)),
            localSpeed: Number((1 / k).toFixed(4)),
            confidence: Number((globalAlign?.corr || 0.5).toFixed(3))
          }
        ]
      };
    }

    const partitions = [[acceptedAnchors[0]]];
    for (let i = 1; i < acceptedAnchors.length; i++) {
      const prev = acceptedAnchors[i - 1];
      const cur = acceptedAnchors[i];
      const dtRef = Math.max(0.1, cur.tRef - prev.tRef);
      const dtCur = cur.tCur - prev.tCur;
      const impliedSlope = dtCur / dtRef;
      const expectedLocalK = 0.5 * ((prev.localK || globalAlign.k) + (cur.localK || globalAlign.k));
      const slopeJump = Math.abs(impliedSlope - expectedLocalK);
      const offsetJump = Math.abs(dtCur - dtRef * expectedLocalK);

      if (slopeJump > 0.28 || offsetJump > 3.5) {
        partitions.push([cur]);
      } else {
        partitions[partitions.length - 1].push(cur);
      }
    }
    const hasSplices = partitions.length > 1;

    let sumW = 0, sumWT = 0, sumWY = 0, sumWTT = 0, sumWTY = 0;
    for (const a of acceptedAnchors) {
      const w = a.confidence * a.confidence;
      sumW += w;
      sumWT += w * a.tRef;
      sumWY += w * a.tCur;
      sumWTT += w * a.tRef * a.tRef;
      sumWTY += w * a.tRef * a.tCur;
    }
    const denom = sumW * sumWTT - sumWT * sumWT;
    let wlsK = globalAlign.k;
    let wlsOff = globalAlign.offsetSec;
    if (Math.abs(denom) > 1e-6) {
      wlsK = (sumW * sumWTY - sumWT * sumWY) / denom;
      wlsOff = (sumWY - wlsK * sumWT) / sumW;
    }

    let maxResidual = 0;
    let sumSqRes = 0;
    let totalCount = 0;
    const smoothNodes = [];

    for (const part of partitions) {
      let pW = 0, pWT = 0, pWY = 0, pWTT = 0, pWTY = 0;
      for (const a of part) {
        const w = a.confidence * a.confidence;
        pW += w; pWT += w * a.tRef; pWY += w * a.tCur; pWTT += w * a.tRef * a.tRef; pWTY += w * a.tRef * a.tCur;
      }
      const pDen = pW * pWTT - pWT * pWT;
      const partK = Math.abs(pDen) > 1e-6 ? (pW * pWTY - pWT * pWY) / pDen : globalAlign.k;
      const partOff = (pWY - partK * pWT) / Math.max(1e-6, pW);

      let partMaxRes = 0;
      let partSqRes = 0;
      for (const a of part) {
        const res = Math.abs(a.tCur - (partK * a.tRef + partOff));
        if (res > partMaxRes) partMaxRes = res;
        partSqRes += res * res;
        sumSqRes += res * res;
        totalCount++;
      }
      const partRms = Math.sqrt(partSqRes / part.length);
      if (partMaxRes > maxResidual) maxResidual = partMaxRes;

      for (const a of part) {
        if (part.length >= 2 && partRms <= 0.16 && partMaxRes <= 0.32) {
          smoothNodes.push({
            tRef: a.tRef,
            tCur: 0.85 * (partK * a.tRef + partOff) + 0.15 * a.tCur,
            partK
          });
        } else {
          let sw = 0, swx = 0, swy = 0, swxx = 0, swxy = 0;
          for (const b of part) {
            const dist = (b.tRef - a.tRef) / 14.0;
            const w = b.confidence * Math.exp(-0.5 * dist * dist);
            sw += w; swx += w * b.tRef; swy += w * b.tCur; swxx += w * b.tRef * b.tRef; swxy += w * b.tRef * b.tCur;
          }
          const d = sw * swxx - swx * swx;
          if (Math.abs(d) > 1e-5) {
            const lk = (sw * swxy - swx * swy) / d;
            const lo = (swy - lk * swx) / sw;
            smoothNodes.push({ tRef: a.tRef, tCur: lk * a.tRef + lo, partK: lk });
          } else {
            smoothNodes.push({ tRef: a.tRef, tCur: a.tCur, partK });
          }
        }
      }
    }

    const rmsResidual = Math.sqrt(sumSqRes / Math.max(1, totalCount));

    for (let i = 1; i < smoothNodes.length; i++) {
      const minNext = smoothNodes[i - 1].tCur + 0.02;
      if (smoothNodes[i].tCur < minNext) {
        smoothNodes[i].tCur = minNext;
      }
    }

    const nSegs = Math.min(4, Math.max(2, Math.floor(acceptedAnchors.length / 3)));
    const segments = [];
    for (let s = 0; s < nSegs; s++) {
      const i0 = Math.floor((s / nSegs) * (acceptedAnchors.length - 1));
      const i1 = Math.max(i0 + 1, Math.floor(((s + 1) / nSegs) * (acceptedAnchors.length - 1)));
      const a0 = acceptedAnchors[i0];
      const a1 = acceptedAnchors[i1];
      const dtRef = Math.max(0.1, a1.tRef - a0.tRef);
      const dtCur = Math.max(0.05, a1.tCur - a0.tCur);
      const segK = dtCur / dtRef;
      const slice = acceptedAnchors.slice(i0, i1 + 1);
      const avgConf = slice.reduce((acc, x) => acc + x.confidence, 0) / slice.length;
      segments.push({
        startRef: Number(a0.tRef.toFixed(1)),
        endRef: Number(a1.tRef.toFixed(1)),
        startCur: Number(a0.tCur.toFixed(1)),
        endCur: Number(a1.tCur.toFixed(1)),
        localK: Number(segK.toFixed(4)),
        localSpeed: Number((1 / segK).toFixed(4)),
        confidence: Number(avgConf.toFixed(3))
      });
    }

    function mapTime(tRef) {
      if (tRef <= smoothNodes[0].tRef) {
        const slope = smoothNodes[0].partK || globalAlign.k;
        return Math.max(0, smoothNodes[0].tCur - (smoothNodes[0].tRef - tRef) * slope);
      }
      const last = smoothNodes[smoothNodes.length - 1];
      if (tRef >= last.tRef) {
        const slope = last.partK || globalAlign.k;
        return Math.max(0, last.tCur + (tRef - last.tRef) * slope);
      }
      let lo = 0;
      let hi = smoothNodes.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (smoothNodes[mid].tRef <= tRef) lo = mid;
        else hi = mid;
      }
      const n0 = smoothNodes[lo];
      const n1 = smoothNodes[hi];
      const frac = (tRef - n0.tRef) / Math.max(1e-6, n1.tRef - n0.tRef);
      return Math.max(0, n0.tCur + frac * (n1.tCur - n0.tCur));
    }

    return {
      mapTime,
      hasSplices,
      wlsK: hasSplices ? globalAlign.k : wlsK,
      wlsOff: hasSplices ? smoothNodes[0].tCur - smoothNodes[0].tRef * globalAlign.k : wlsOff,
      rmsResidual,
      maxResidual,
      segments
    };
  }

function snapToVocalOnset(mappedTime, featCur) {
    if (!featCur || featCur.type !== 'pcm-multiband') return mappedTime;
    const fps = featCur.fps;
    const frame0 = Math.round(mappedTime * fps);
    if (frame0 < 2 || frame0 >= featCur.vad.length - Math.round(0.45 * fps)) return mappedTime;

    const curVad = featCur.vad[frame0];
    if (curVad > 0.52) return mappedTime;

    const searchFrames = Math.round(0.32 * fps);
    let maxOnset = featCur.onset[frame0];
    let bestOffsetFrames = 0;

    for (let df = 1; df <= searchFrames; df++) {
      const o = featCur.onset[frame0 + df];
      const v = featCur.vad[frame0 + df];
      if (o > maxOnset * 1.45 && v > curVad + 0.18) {
        maxOnset = o;
        bestOffsetFrames = df;
      }
    }

    if (bestOffsetFrames > 0) {
      return mappedTime + (bestOffsetFrames / fps);
    }
    return mappedTime;
  }

const CANONICAL_STRETCH_FACTORS = (() => {
    const factors = new Set();
    for (let semitones = -7; semitones <= 7; semitones += 0.5) {
      if (semitones === 0) continue;
      factors.add(Number(Math.pow(2, -semitones / 12).toFixed(5)));
    }
    const speeds = [
      0.70, 0.72, 0.75, 0.78, 0.80, 0.82, 0.84, 0.85, 0.86, 0.88, 0.90, 0.92, 0.94, 0.95,
      1.05, 1.08, 1.10, 1.12, 1.15, 1.18, 1.20, 1.22, 1.25, 1.28, 1.30, 1.35, 1.40, 1.50
    ];
    for (const s of speeds) {
      factors.add(Number((1 / s).toFixed(5)));
    }
    return Array.from(factors).sort((a, b) => a - b);
  })();

  function classifyModification(effectiveK, offsetSec, rawTitle, isCutExcerpt, hasSplices, segments) {
    const hasReverbTag = /\b(reverb)\b/i.test(rawTitle || '');
    const hasNightcoreTag = /\b(nightcore)\b/i.test(rawTitle || '');
    const hasSlowedTag = /\b(slowed|daycore|chopped)\b/i.test(rawTitle || '');
    const hasSpedTag = /\b(sped\s*up|speed\s*up)\b/i.test(rawTitle || '');

    if (isCutExcerpt) return 'Remix (Cut Excerpt)';
    if (hasSplices) return 'Remix (Edited / Cut Sections)';

    if (segments && segments.length >= 2) {
      const ks = segments.map((s) => s.localK);
      if (Math.max(...ks) - Math.min(...ks) > 0.045) {
        return 'Remix (Variable Tempo)';
      }
    }

    if (Math.abs(effectiveK - 1.0) <= 0.012 && Math.abs(offsetSec) <= 0.8 && !hasSlowedTag && !hasSpedTag) {
      return 'Original';
    }
    if (effectiveK > 1.012) {
      return hasReverbTag ? 'Slowed + Reverb' : 'Slowed';
    }
    if (effectiveK < 0.988) {
      return hasNightcoreTag || effectiveK < 0.82 ? 'Nightcore / Sped Up' : 'Sped Up';
    }
    return Math.abs(offsetSec) > 0.8 ? 'Intro Edited / Shifted' : 'Original';
  }

  function attachWordTimings(parsedLines = [], timedLines = []) {
    if (!Array.isArray(parsedLines) || parsedLines.length === 0) return parsedLines;
    if (!Array.isArray(timedLines) || timedLines.length === 0) return parsedLines;

    const normText = (s) =>
      String(s || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '')
        .trim();

    const usable = timedLines.filter(
      (t) => t && !t.isInstrumental && t.text && ((Array.isArray(t.words) && t.words.length > 0) || t.romanization)
    );
    if (usable.length === 0) return parsedLines;

    let searchFrom = 0;
    return parsedLines.map((line) => {
      if (!line || line.isIntroGap || !line.text) return line;
      const targetNorm = normText(line.text);
      let bestMatch = null;
      let bestScore = -Infinity;
      let bestIdx = -1;

      for (let idx = searchFrom; idx < usable.length; idx++) {
        const cand = usable[idx];
        const candNorm = normText(cand.text);
        const dt = Math.abs((line.rawTime || 0) - (cand.startSec || 0));
        if (candNorm === targetNorm && dt <= 1.2) {
          const s = 100 - dt * 10;
          if (s > bestScore) {
            bestScore = s;
            bestMatch = cand;
            bestIdx = idx;
          }
          if (dt <= 0.08) break;
        } else if (cand.startSec > (line.rawTime || 0) + 4) {
          break;
        }
      }

      if (!bestMatch && targetNorm.length >= 3) {
        bestMatch = usable.find((cand) => normText(cand.text) === targetNorm) || null;
      }

      if (!bestMatch) return line;
      if (bestIdx >= searchFrom) searchFrom = bestIdx + 1;

      const deltaSec = (line.rawTime || 0) - (bestMatch.startSec || 0);
      const needsShift = Math.abs(deltaSec) > 0.08;
      const clonedWords = Array.isArray(bestMatch.words) && bestMatch.words.length > 0
        ? bestMatch.words.map((w) => ({
            text: w.text,
            spaceAfter: Boolean(w.spaceAfter),
            startSec: Number(Math.max(0, (w.startSec || 0) + (needsShift ? deltaSec : 0)).toFixed(3)),
            endSec: Number(Math.max(0.04, (w.endSec || 0) + (needsShift ? deltaSec : 0)).toFixed(3))
          }))
        : null;

      return {
        ...line,
        ...(clonedWords ? { words: clonedWords } : {}),
        ...(bestMatch.romanization ? { romanization: bestMatch.romanization } : {})
      };
    });
  }

  function mapLineWords(rawLine, mappedLineTime, mapWordTimeFn) {
    if (!Array.isArray(rawLine?.words) || rawLine.words.length === 0) return null;
    let prevEnd = mappedLineTime;
    return rawLine.words.map((w) => {
      const rawStart = Number(w.startSec) || 0;
      const rawEnd = Number(w.endSec) > rawStart ? Number(w.endSec) : rawStart + 0.16;
      const startSec = Math.max(mappedLineTime, mapWordTimeFn(rawStart));
      const endSec = Math.max(startSec + 0.04, mapWordTimeFn(rawEnd));
      const finalStart = Number(Math.max(0, startSec).toFixed(3));
      const finalEnd = Number(Math.max(finalStart + 0.04, endSec, prevEnd === mappedLineTime ? 0 : 0).toFixed(3));
      prevEnd = finalEnd;
      return {
        text: w.text,
        spaceAfter: Boolean(w.spaceAfter),
        startSec: finalStart,
        endSec: finalEnd
      };
    });
  }

  function mapUnwarpedLines(rawLines, manualOffsetSec) {
    return rawLines.map((l) => {
      const mappedTime = l.isIntroGap ? 0 : Math.max(0, l.rawTime + manualOffsetSec);
      const words = mapLineWords(l, mappedTime, (wSec) => Math.max(0, wSec + manualOffsetSec));
      return {
        rawTime: l.rawTime,
        time: mappedTime,
        text: l.text,
        isIntroGap: Boolean(l.isIntroGap),
        ...(words ? { words } : {}),
        ...(l.romanization ? { romanization: l.romanization } : {})
      };
    });
  }

  function synchronizeLyrics({
    rawLines = [],
    lyricsMeta = null,
    allCandidates = [],
    scTrack = {},
    signals = {},
    options = {}
  }) {
    const t0 = Date.now();
    const autoCorrect = options.autoCorrect !== false;
    const manualOffsetSec = Number(options.manualOffsetSec) || 0;
    const logs = [];
    const log = (msg) => logs.push(`[${Date.now() - t0}ms] ${msg}`);

    if (!Array.isArray(rawLines) || rawLines.length === 0) {
      return {
        lines: [],
        active: false,
        diagnostics: {
          modificationType: 'None',
          algorithm: 'None',
          audioStatus: 'No Lyrics',
          fallbackReason: null,
          globalStretchK: 1,
          globalSpeed: 1,
          percentChange: 0,
          introOffsetSec: 0,
          origDuration: 0,
          scDuration: Number(scTrack.duration) || 0,
          wasLrclibDurationPolluted: false,
          rawLrclibDuration: 0,
          anchorsTotal: 0,
          anchorsAccepted: 0,
          anchorsRejected: 0,
          confidenceScore: 0,
          meanErrorSec: 0,
          maxErrorSec: 0,
          segments: [],
          logs
        }
      };
    }

    const scDuration = Number(scTrack.duration) || 0;
    const consensus = resolveCanonicalDuration(
      lyricsMeta,
      allCandidates,
      Number(signals.refDurationSec) || 0
    );
    const origDuration = consensus.canonicalDuration;

    log(`Track="${scTrack.title || ''}" | SC_dur=${scDuration.toFixed(2)}s | Orig_dur=${origDuration.toFixed(2)}s (${consensus.source}, raw_lrclib=${consensus.rawRecordDuration}s)`);

    if (!autoCorrect) {
      const lines = mapUnwarpedLines(rawLines, manualOffsetSec);
      return {
        lines,
        active: Math.abs(manualOffsetSec) > 0.05,
        type: 'original',
        stretchFactor: 1,
        playbackSpeed: 1,
        percentChange: 0,
        origDuration,
        scDuration,
        reverbTailSec: 0,
        offsetSec: manualOffsetSec,
        diagnostics: {
          modificationType: 'Disabled (1.00×)',
          algorithm: 'Manual / Raw LRC',
          audioStatus: 'Bypassed by User',
          fallbackReason: 'Auto-Correction disabled by user',
          globalStretchK: 1,
          globalSpeed: 1,
          percentChange: 0,
          introOffsetSec: manualOffsetSec,
          origDuration,
          scDuration,
          wasLrclibDurationPolluted: consensus.wasPolluted,
          rawLrclibDuration: consensus.rawRecordDuration,
          anchorsTotal: 0,
          anchorsAccepted: 0,
          anchorsRejected: 0,
          confidenceScore: 1,
          meanErrorSec: 0,
          maxErrorSec: 0,
          segments: [],
          logs
        }
      };
    }

    let featCur = signals.curFeat || null;
    let featRef = signals.refFeat || null;
    let audioStatus = 'Duration & Consensus Only (Parametric Fallback)';

    if (!featCur && signals.curPcm && signals.curPcm.length > 8000) {
      featCur = extractPcmFeatures(signals.curPcm, signals.sampleRate || 8000, 50);
    }
    if (!featRef && signals.refPcm && signals.refPcm.length > 8000) {
      featRef = extractPcmFeatures(signals.refPcm, signals.sampleRate || 8000, 50);
    }

    if (featCur && featRef && featCur.type === 'pcm-multiband' && featRef.type === 'pcm-multiband') {
      audioStatus = 'Full PCM Audio Stream (8 kHz Multi-Band DSP)';
    } else {
      if (!featCur && Array.isArray(signals.curWaveform) && scDuration > 5) {
        featCur = extractWaveformFeatures(signals.curWaveform, scDuration, 25);
      }
      if (!featRef && Array.isArray(signals.refWaveform) && origDuration > 5) {
        featRef = extractWaveformFeatures(signals.refWaveform, origDuration, 25);
      }
      if (featCur && featRef) {
        if (featCur.fps !== featRef.fps) {
          featCur = Array.isArray(signals.curWaveform)
            ? extractWaveformFeatures(signals.curWaveform, scDuration, 25)
            : extractPcmFeatures(signals.curPcm, signals.sampleRate || 8000, 25);
          featRef = Array.isArray(signals.refWaveform)
            ? extractWaveformFeatures(signals.refWaveform, origDuration, 25)
            : extractPcmFeatures(signals.refPcm, signals.sampleRate || 8000, 25);
        }
        audioStatus = signals.curPcm
          ? 'Hybrid (Ref Waveform 1800-pt + Target PCM Vocal Onset)'
          : 'High-Res Waveform Envelope (1800 pts · 25 Hz Flux)';
      } else if (featCur) {
        audioStatus = `Target-Only Signal (${featCur.type})`;
      }
    }

    log(`Audio Analysis Tier: ${audioStatus}`);

    const rawDurationDiff = scDuration - origDuration;
    const rawRatio = origDuration > 15 && scDuration > 15 ? scDuration / origDuration : 1;
    const hasEditKeywords = /\b(slowed|reverb|sped\s*up|speed\s*up|nightcore|daycore|cut|edit|remix)\b/i.test(scTrack.title || '');

    let usedSignalAlignment = false;
    let fallbackReason = signals.fallbackReason || null;
    let globalAlign = { isCutExcerpt: false, k: rawRatio, offsetSec: 0, corr: 0 };
    let anchorsEvaluated = [];
    let anchorsAccepted = [];
    let anchorsRejected = [];
    let timeMap = null;

    if (featCur && featRef && scDuration > 15 && origDuration > 15) {
      globalAlign = estimateGlobalAlignment(featRef, featCur);
      log(`Global Alignment: k=${globalAlign.k.toFixed(5)} (speed=${(1 / globalAlign.k).toFixed(4)}x), off=${globalAlign.offsetSec.toFixed(3)}s, corr=${globalAlign.corr.toFixed(3)}, cut=${globalAlign.isCutExcerpt}`);

      if (!globalAlign.isCutExcerpt && Math.abs(globalAlign.k - 1) < 0.008 && Math.abs(globalAlign.offsetSec) < 0.45 && Math.abs(rawDurationDiff) <= 1.5 && !hasEditKeywords) {
        log('Verified as unmodified Original (1.000x). Zero deformation applied.');
        const lines = mapUnwarpedLines(rawLines, manualOffsetSec);
        return {
          lines,
          active: Math.abs(manualOffsetSec) > 0.05,
          type: 'original',
          stretchFactor: 1,
          playbackSpeed: 1,
          percentChange: 0,
          origDuration,
          scDuration,
          reverbTailSec: 0,
          offsetSec: manualOffsetSec,
          diagnostics: {
            modificationType: 'Original',
            algorithm: 'Signal Verification (Identity 1.00×)',
            audioStatus,
            fallbackReason: null,
            globalStretchK: 1,
            globalSpeed: 1,
            percentChange: 0,
            introOffsetSec: manualOffsetSec,
            origDuration,
            scDuration,
            wasLrclibDurationPolluted: consensus.wasPolluted,
            rawLrclibDuration: consensus.rawRecordDuration,
            consensusSource: consensus.source,
            anchorsTotal: 0,
            anchorsAccepted: 0,
            anchorsRejected: 0,
            confidenceScore: Number(Math.max(0.85, globalAlign.corr).toFixed(3)),
            meanErrorSec: 0.03,
            maxErrorSec: 0.08,
            segments: [
              {
                startRef: 0,
                endRef: Number(origDuration.toFixed(1)),
                startCur: 0,
                endCur: Number(scDuration.toFixed(1)),
                localK: 1,
                localSpeed: 1,
                confidence: Number(Math.max(0.85, globalAlign.corr).toFixed(3))
              }
            ],
            logs
          }
        };
      }

      const checkpointGroups = discoverLocalAnchors(featRef, featCur, globalAlign, rawLines);
      const filtered = filterAnchorsMonotonicDP(checkpointGroups, globalAlign);
      anchorsAccepted = filtered.accepted;
      anchorsRejected = filtered.rejected;
      anchorsEvaluated = filtered.allEvaluated;
      log(`DP Anchor Filter: ${anchorsAccepted.length} accepted, ${anchorsRejected.length} rejected (from ${anchorsEvaluated.length} peaks)`);

      const avgConf = anchorsAccepted.length > 0
        ? anchorsAccepted.reduce((s, a) => s + a.confidence, 0) / anchorsAccepted.length
        : 0;

      if (anchorsAccepted.length >= 3 && avgConf >= 0.46) {
        timeMap = createPiecewiseTimeMap(anchorsAccepted, globalAlign, origDuration, scDuration);
        usedSignalAlignment = true;
      } else {
        fallbackReason = `Insufficient high-confidence anchors (${anchorsAccepted.length}, avgConf=${avgConf.toFixed(2)})`;
        log(`Fallback triggered: ${fallbackReason}`);
      }
    } else if (!fallbackReason) {
      fallbackReason = !featCur && !featRef
        ? 'No SoundCloud audio/waveform streams available yet'
        : 'Original reference track audio/waveform not found on SoundCloud';
      log(`Parametric Fallback: ${fallbackReason}`);
    }

    if (!usedSignalAlignment) {
      if (scDuration <= 15 || origDuration <= 15 || (Math.abs(rawDurationDiff) <= 1.5 && !hasEditKeywords)) {
        const lines = mapUnwarpedLines(rawLines, manualOffsetSec);
        return {
          lines,
          active: Math.abs(manualOffsetSec) > 0.05,
          type: 'original',
          stretchFactor: 1,
          playbackSpeed: 1,
          percentChange: 0,
          origDuration,
          scDuration,
          reverbTailSec: 0,
          offsetSec: manualOffsetSec,
          diagnostics: {
            modificationType: 'Original',
            algorithm: 'Canonical Duration Identity (1.00×)',
            audioStatus,
            fallbackReason,
            globalStretchK: 1,
            globalSpeed: 1,
            percentChange: 0,
            introOffsetSec: manualOffsetSec,
            origDuration,
            scDuration,
            wasLrclibDurationPolluted: consensus.wasPolluted,
            rawLrclibDuration: consensus.rawRecordDuration,
            consensusSource: consensus.source,
            anchorsTotal: anchorsEvaluated.length,
            anchorsAccepted: anchorsAccepted.length,
            anchorsRejected: anchorsRejected.length,
            confidenceScore: 0.78,
            meanErrorSec: 0.08,
            maxErrorSec: 0.20,
            segments: [],
            logs
          }
        };
      }

      let effectiveK = rawRatio;
      for (const kCanon of CANONICAL_STRETCH_FACTORS) {
        if (Math.abs(rawRatio - kCanon) / kCanon <= 0.0035) {
          effectiveK = 0.50 * rawRatio + 0.50 * kCanon;
          break;
        }
      }

      let detectedIntroOffset = 0;
      const firstVocalLine = rawLines.find((l) => l.text && l.text.length > 0);
      if (featCur && firstVocalLine && firstVocalLine.rawTime > 5) {
        const expectedFirstCur = firstVocalLine.rawTime * effectiveK;
        const snappedFirst = snapToVocalOnset(expectedFirstCur, featCur);
        if (Math.abs(snappedFirst - expectedFirstCur) <= 0.45) {
          detectedIntroOffset = snappedFirst - expectedFirstCur;
        }
      }

      globalAlign = {
        isCutExcerpt: false,
        k: effectiveK,
        offsetSec: detectedIntroOffset,
        corr: 0.68
      };
      timeMap = createPiecewiseTimeMap([], globalAlign, origDuration, scDuration);
    }

    const pcmSnapTarget = signals.curPcmFeat || (featCur && featCur.type === 'pcm-multiband' ? featCur : null);

    const effectiveGlobalK = timeMap.wlsK || globalAlign.k;
    const effectiveOffset = (timeMap.wlsOff ?? globalAlign.offsetSec) + manualOffsetSec;
    const maxTrackTime = scDuration > 5 ? scDuration - 0.35 : Infinity;

    const warpedLines = [];
    let prevWarpedTime = 0;

    for (let i = 0; i < rawLines.length; i++) {
      const rawLine = rawLines[i];
      const baseMapped = rawLine.isIntroGap
        ? 0
        : (timeMap.mapTime(rawLine.rawTime) + manualOffsetSec);
      let tMapped = baseMapped;

      if (rawLine.text && pcmSnapTarget) {
        tMapped = snapToVocalOnset(tMapped, pcmSnapTarget);
      }

      if (i > 0 && tMapped < prevWarpedTime + 0.015) {
        tMapped = prevWarpedTime + 0.015;
      }
      if (tMapped > maxTrackTime) {
        tMapped = maxTrackTime;
      }
      tMapped = Math.max(0, Number(tMapped.toFixed(3)));
      prevWarpedTime = tMapped;

      const snapShiftSec = rawLine.isIntroGap ? 0 : (tMapped - baseMapped);
      const words = mapLineWords(
        rawLine,
        tMapped,
        (wSec) => timeMap.mapTime(wSec) + manualOffsetSec + snapShiftSec
      );

      warpedLines.push({
        rawTime: rawLine.rawTime,
        time: tMapped,
        text: rawLine.text,
        isIntroGap: Boolean(rawLine.isIntroGap),
        ...(words ? { words } : {}),
        ...(rawLine.romanization ? { romanization: rawLine.romanization } : {})
      });
    }

    const playbackSpeed = 1 / effectiveGlobalK;
    const percentChange = (playbackSpeed - 1) * 100;
    const modType = classifyModification(
      effectiveGlobalK,
      effectiveOffset,
      scTrack.title,
      globalAlign.isCutExcerpt,
      timeMap.hasSplices,
      timeMap.segments
    );

    const avgConf = anchorsAccepted.length > 0
      ? anchorsAccepted.reduce((s, a) => s + a.confidence, 0) / anchorsAccepted.length
      : (usedSignalAlignment ? globalAlign.corr : 0.72);

    const meanErr = usedSignalAlignment
      ? Number(Math.max(0.02, (timeMap.rmsResidual || 0.05) * 0.65).toFixed(3))
      : Number((0.18 + Math.abs(effectiveGlobalK - 1) * 0.4).toFixed(3));
    const maxErr = usedSignalAlignment
      ? Number(Math.max(0.05, timeMap.maxResidual || 0.14).toFixed(3))
      : Number((meanErr * 2.2).toFixed(3));

    const algorithmName = usedSignalAlignment
      ? (featCur.type === 'pcm-multiband'
          ? 'Multi-Band PCM NCC + Monotonic DP Anchor DTW + Vocal Onset Snap'
          : (pcmSnapTarget
              ? '1800-pt Waveform Flux DTW + PCM Vocal Onset Snap'
              : '1800-pt Waveform Flux NCC + Monotonic DP Anchor DTW'))
      : 'Canonical Consensus + DAW Quantized Affine Warp';

    log(`Finished in ${Date.now() - t0}ms | Type="${modType}" | Alg="${algorithmName}" | k=${effectiveGlobalK.toFixed(5)} (${playbackSpeed.toFixed(4)}x) | conf=${(avgConf * 100).toFixed(1)}%`);

    return {
      lines: warpedLines,
      active: modType !== 'Original' || Math.abs(manualOffsetSec) > 0.05,
      type: effectiveGlobalK > 1.012 ? 'slowed' : effectiveGlobalK < 0.988 ? 'sped_up' : 'original',
      stretchFactor: effectiveGlobalK,
      playbackSpeed,
      percentChange,
      origDuration,
      scDuration,
      reverbTailSec: 0,
      offsetSec: effectiveOffset,
      diagnostics: {
        modificationType: modType,
        algorithm: algorithmName,
        audioStatus,
        fallbackReason,
        globalStretchK: Number(effectiveGlobalK.toFixed(5)),
        globalSpeed: Number(playbackSpeed.toFixed(4)),
        percentChange: Number(percentChange.toFixed(2)),
        introOffsetSec: Number(effectiveOffset.toFixed(3)),
        origDuration: Number(origDuration.toFixed(2)),
        scDuration: Number(scDuration.toFixed(2)),
        wasLrclibDurationPolluted: consensus.wasPolluted,
        rawLrclibDuration: consensus.rawRecordDuration,
        consensusSource: consensus.source,
        anchorsTotal: anchorsEvaluated.length,
        anchorsAccepted: anchorsAccepted.length,
        anchorsRejected: anchorsRejected.length,
        confidenceScore: Number(avgConf.toFixed(3)),
        meanErrorSec: meanErr,
        maxErrorSec: maxErr,
        segments: timeMap.segments || [],
        anchors: anchorsAccepted,
        logs
      }
    };
  }

  return {
    parseLRC,
    attachWordTimings,
    getLrcFingerprint,
    resolveCanonicalDuration,
    extractPcmFeatures,
    extractWaveformFeatures,
    estimateGlobalAlignment,
    discoverLocalAnchors,
    filterAnchorsMonotonicDP,
    createPiecewiseTimeMap,
    snapToVocalOnset,
    synchronizeLyrics
  };
});
