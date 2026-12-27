(() => {
  'use strict';

  function strBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i);
    return out;
  }

  function concatBytes(parts) {
    let total = 0;
    for (const p of parts) total += p.byteLength;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.byteLength;
    }
    return out;
  }

  function u16(v) {
    return new Uint8Array([(v >>> 8) & 0xff, v & 0xff]);
  }

  function u32(v) {
    return new Uint8Array([(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff]);
  }

  function box(type, ...payloads) {
    const body = concatBytes(payloads);
    return concatBytes([u32(8 + body.byteLength), strBytes(type), body]);
  }

  function fullBox(type, version, flags, ...payloads) {
    const vf = new Uint8Array([version & 0xff, (flags >>> 16) & 0xff, (flags >>> 8) & 0xff, flags & 0xff]);
    return box(type, vf, ...payloads);
  }

  function buildAudioSpecificConfig(sampleRate, channels) {
    const freqTable = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
    let freqIdx = freqTable.indexOf(sampleRate);
    if (freqIdx < 0) freqIdx = 4;
    const ch = Math.max(1, Math.min(2, channels || 2));

    const val = (2 << 11) | (freqIdx << 7) | (ch << 3);
    return new Uint8Array([(val >>> 8) & 0xff, val & 0xff]);
  }

  function buildEsds(ascBytes) {
    const asc = ascBytes && ascBytes.byteLength > 0 ? new Uint8Array(ascBytes) : buildAudioSpecificConfig(48000, 2);

    const dsi = concatBytes([new Uint8Array([0x05, asc.byteLength]), asc]);

    const dcdBody = concatBytes([
      new Uint8Array([
        0x40,
        0x15,
        0x00, 0x00, 0x00,
      ]),
      u32(192000),
      u32(128000),
      dsi
    ]);
    const dcd = concatBytes([new Uint8Array([0x04, dcdBody.byteLength]), dcdBody]);

    const sl = new Uint8Array([0x06, 0x01, 0x02]);

    const esBody = concatBytes([new Uint8Array([0x00, 0x02, 0x00]), dcd, sl]);
    const es = concatBytes([new Uint8Array([0x03, esBody.byteLength]), esBody]);
    return fullBox('esds', 0, 0, es);
  }

  function buildIdentityMatrix() {
    return concatBytes([
      u32(0x00010000), u32(0), u32(0),
      u32(0), u32(0x00010000), u32(0),
      u32(0), u32(0), u32(0x40000000)
    ]);
  }

  function buildStts(durations) {
    const entries = [];
    for (const d of durations) {
      const val = Math.max(1, Math.round(d));
      if (entries.length > 0 && entries[entries.length - 1].delta === val) {
        entries[entries.length - 1].count++;
      } else {
        entries.push({ count: 1, delta: val });
      }
    }
    const parts = [u32(entries.length)];
    for (const e of entries) {
      parts.push(u32(e.count), u32(e.delta));
    }
    return fullBox('stts', 0, 0, ...parts);
  }

  function buildStsz(sizes) {
    const parts = [u32(0), u32(sizes.length)];
    for (const s of sizes) parts.push(u32(s));
    return fullBox('stsz', 0, 0, ...parts);
  }

  function buildStscOnePerChunk() {

    return fullBox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1));
  }

  function buildStco(offsets, baseOffset) {
    const parts = [u32(offsets.length)];
    for (const off of offsets) parts.push(u32(off + baseOffset));
    return fullBox('stco', 0, 0, ...parts);
  }

  function buildStss(keyframeIndices) {
    const parts = [u32(keyframeIndices.length)];
    for (const idx of keyframeIndices) parts.push(u32(idx));
    return fullBox('stss', 0, 0, ...parts);
  }

  class SimpleMp4Muxer {
    constructor({ width, height, fps = 30, sampleRate = 48000, channels = 2 }) {
      this.width = width;
      this.height = height;
      this.fps = fps;
      this.sampleRate = sampleRate;
      this.channels = channels;

      this.videoTimescale = 90000;
      this.audioTimescale = sampleRate;

      this.avcC = null;
      this.audioAsc = null;

      this.videoSamples = [];
      this.audioSamples = [];
    }

    addVideoChunk(data, timestampUs, durationUs, isKey, description) {
      if (description && !this.avcC) {
        this.avcC = new Uint8Array(description instanceof ArrayBuffer ? description : description.buffer.slice(description.byteOffset, description.byteOffset + description.byteLength));
      }
      const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
      this.videoSamples.push({
        data: bytes,
        timestampUs: Math.max(0, Number(timestampUs) || 0),
        durationUs: Math.max(1, Number(durationUs) || Math.round(1e6 / this.fps)),
        isKey: Boolean(isKey)
      });
    }

    addAudioChunk(data, timestampUs, durationUs, description) {
      if (description && !this.audioAsc) {
        this.audioAsc = new Uint8Array(description instanceof ArrayBuffer ? description : description.buffer.slice(description.byteOffset, description.byteOffset + description.byteLength));
      }
      const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
      this.audioSamples.push({
        data: bytes,
        timestampUs: Math.max(0, Number(timestampUs) || 0),
        durationUs: Math.max(1, Number(durationUs) || Math.round((1024 / this.sampleRate) * 1e6))
      });
    }

    finalize() {
      const ftyp = box(
        'ftyp',
        strBytes('isom'),
        u32(512),
        strBytes('isom'),
        strBytes('iso2'),
        strBytes('avc1'),
        strBytes('mp41')
      );

      const mdatParts = [];
      let relOffset = 0;

      const videoOffsets = [];
      const videoSizes = [];
      const videoDurations = [];
      const videoKeyframes = [];

      for (let i = 0; i < this.videoSamples.length; i++) {
        const s = this.videoSamples[i];
        videoOffsets.push(relOffset);
        videoSizes.push(s.data.byteLength);
        mdatParts.push(s.data);
        relOffset += s.data.byteLength;

        let durTicks;
        if (i + 1 < this.videoSamples.length) {
          const dtUs = Math.max(1, this.videoSamples[i + 1].timestampUs - s.timestampUs);
          durTicks = Math.max(1, Math.round((dtUs * this.videoTimescale) / 1e6));
        } else {
          durTicks = Math.max(1, Math.round((s.durationUs * this.videoTimescale) / 1e6));
        }
        videoDurations.push(durTicks);
        if (s.isKey) videoKeyframes.push(i + 1);
      }

      const audioOffsets = [];
      const audioSizes = [];
      const audioDurations = [];

      for (let i = 0; i < this.audioSamples.length; i++) {
        const s = this.audioSamples[i];
        audioOffsets.push(relOffset);
        audioSizes.push(s.data.byteLength);
        mdatParts.push(s.data);
        relOffset += s.data.byteLength;

        const durTicks = Math.max(1, Math.round((s.durationUs * this.audioTimescale) / 1e6));
        audioDurations.push(durTicks);
      }

      const videoTotalTicks = videoDurations.reduce((a, b) => a + b, 0);
      const audioTotalTicks = audioDurations.reduce((a, b) => a + b, 0);
      const movieTimescale = 1000;
      const videoDurMs = Math.round((videoTotalTicks / this.videoTimescale) * movieTimescale);
      const audioDurMs = this.audioSamples.length > 0
        ? Math.round((audioTotalTicks / this.audioTimescale) * movieTimescale)
        : 0;
      const movieDurMs = Math.max(videoDurMs, audioDurMs, 1000);

      const buildMoov = (mdatDataStartOffset) => {
        const mvhd = fullBox(
          'mvhd', 0, 0,
          u32(0), u32(0),
          u32(movieTimescale),
          u32(movieDurMs),
          u32(0x00010000),
          u16(0x0100),
          new Uint8Array(10),
          buildIdentityMatrix(),
          new Uint8Array(24),
          u32(this.audioSamples.length > 0 ? 3 : 2)
        );

        const vTkhd = fullBox(
          'tkhd', 0, 3,
          u32(0), u32(0),
          u32(1),
          u32(0),
          u32(videoDurMs),
          new Uint8Array(8),
          u16(0), u16(0), u16(0), u16(0),
          buildIdentityMatrix(),
          u32(this.width << 16),
          u32(this.height << 16)
        );

        const vMdhd = fullBox(
          'mdhd', 0, 0,
          u32(0), u32(0),
          u32(this.videoTimescale),
          u32(videoTotalTicks),
          u16(0x55c4),
          u16(0)
        );

        const vHdlr = fullBox(
          'hdlr', 0, 0,
          u32(0),
          strBytes('vide'),
          new Uint8Array(12),
          strBytes('VideoHandler\0')
        );

        const vmhd = fullBox('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0));
        const dref = fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1));
        const dinf = box('dinf', dref);

        const avcCBox = this.avcC ? box('avcC', this.avcC) : new Uint8Array(0);
        const avc1Entry = box(
          'avc1',
          new Uint8Array(6),
          u16(1),
          new Uint8Array(16),
          u16(this.width),
          u16(this.height),
          u32(0x00480000),
          u32(0x00480000),
          u32(0),
          u16(1),
          new Uint8Array(32),
          u16(0x0018),
          u16(0xffff),
          avcCBox
        );
        const vStsd = fullBox('stsd', 0, 0, u32(1), avc1Entry);
        const vStblParts = [
          vStsd,
          buildStts(videoDurations),
          buildStscOnePerChunk(),
          buildStsz(videoSizes),
          buildStco(videoOffsets, mdatDataStartOffset)
        ];
        if (videoKeyframes.length > 0) {
          vStblParts.push(buildStss(videoKeyframes));
        }
        const vStbl = box('stbl', ...vStblParts);
        const vMinf = box('minf', vmhd, dinf, vStbl);
        const vMdia = box('mdia', vMdhd, vHdlr, vMinf);
        const vTrak = box('trak', vTkhd, vMdia);

        const moovParts = [mvhd, vTrak];

        if (this.audioSamples.length > 0) {
          const aTkhd = fullBox(
            'tkhd', 0, 3,
            u32(0), u32(0),
            u32(2),
            u32(0),
            u32(audioDurMs),
            new Uint8Array(8),
            u16(0), u16(0), u16(0x0100), u16(0),
            buildIdentityMatrix(),
            u32(0), u32(0)
          );

          const aMdhd = fullBox(
            'mdhd', 0, 0,
            u32(0), u32(0),
            u32(this.audioTimescale),
            u32(audioTotalTicks),
            u16(0x55c4),
            u16(0)
          );

          const aHdlr = fullBox(
            'hdlr', 0, 0,
            u32(0),
            strBytes('soun'),
            new Uint8Array(12),
            strBytes('SoundHandler\0')
          );

          const smhd = fullBox('smhd', 0, 0, u16(0), u16(0));
          const esds = buildEsds(this.audioAsc || buildAudioSpecificConfig(this.sampleRate, this.channels));
          const mp4aEntry = box(
            'mp4a',
            new Uint8Array(6),
            u16(1),
            new Uint8Array(8),
            u16(this.channels),
            u16(16),
            u16(0), u16(0),
            u32(this.sampleRate << 16),
            esds
          );
          const aStsd = fullBox('stsd', 0, 0, u32(1), mp4aEntry);
          const aStbl = box(
            'stbl',
            aStsd,
            buildStts(audioDurations),
            buildStscOnePerChunk(),
            buildStsz(audioSizes),
            buildStco(audioOffsets, mdatDataStartOffset)
          );
          const aMinf = box('minf', smhd, dinf, aStbl);
          const aMdia = box('mdia', aMdhd, aHdlr, aMinf);
          const aTrak = box('trak', aTkhd, aMdia);
          moovParts.push(aTrak);
        }

        return box('moov', ...moovParts);
      };

      const dummyMoov = buildMoov(0);
      const mdatDataStartOffset = ftyp.byteLength + dummyMoov.byteLength + 8;
      const finalMoov = buildMoov(mdatDataStartOffset);
      const mdatPayload = concatBytes(mdatParts);
      const mdat = concatBytes([u32(8 + mdatPayload.byteLength), strBytes('mdat'), mdatPayload]);

      return concatBytes([ftyp, finalMoov, mdat]);
    }
  }

  window.SoundLyricsMp4Muxer = SimpleMp4Muxer;
})();
