import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const OUT_DIR = path.resolve(process.cwd(), 'public', 'assets', 'audio');

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(1, 22);  // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);  // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

function synthTone(durationSec, generator) {
  const count = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t = i / SAMPLE_RATE;
    out[i] = generator(t, durationSec, i, count);
  }
  return out;
}

function expEnv(t, attack, decay) {
  if (t < attack) return t / Math.max(attack, 0.0001);
  return Math.exp(-(t - attack) / decay);
}

function generateAll() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 1. UI Click: crisp futuristic soft pluck
  writeWav(
    path.join(OUT_DIR, 'click.wav'),
    synthTone(0.08, (t) => {
      const env = expEnv(t, 0.003, 0.022);
      const freq = 920 - t * 2400;
      return (Math.sin(2 * Math.PI * freq * t) * 0.65 + Math.sin(2 * Math.PI * 1840 * t) * 0.25) * env * 0.45;
    })
  );

  // 2. Menu Transition: airy futuristic whoosh + chime
  writeWav(
    path.join(OUT_DIR, 'transition.wav'),
    synthTone(0.22, (t, dur) => {
      const env = Math.sin((t / dur) * Math.PI);
      const sweep = 340 + 460 * (t / dur);
      return (Math.sin(2 * Math.PI * sweep * t) * 0.5 + Math.sin(2 * Math.PI * sweep * 1.5 * t) * 0.25) * env * 0.35;
    })
  );

  // 3. Move X: Neon Cyan energetic crystalline chime
  writeWav(
    path.join(OUT_DIR, 'move_x.wav'),
    synthTone(0.18, (t) => {
      const env = expEnv(t, 0.004, 0.055);
      const f1 = 587.33; // D5
      const f2 = 880.0;  // A5
      return (Math.sin(2 * Math.PI * f1 * t) * 0.55 + Math.sin(2 * Math.PI * f2 * t) * 0.35) * env * 0.5;
    })
  );

  // 4. Move O: Electric Purple warm resonant pulse
  writeWav(
    path.join(OUT_DIR, 'move_o.wav'),
    synthTone(0.18, (t) => {
      const env = expEnv(t, 0.005, 0.06);
      const f1 = 440.0;  // A4
      const f2 = 659.25; // E5
      return (Math.sin(2 * Math.PI * f1 * t) * 0.55 + Math.sin(2 * Math.PI * f2 * t) * 0.35) * env * 0.5;
    })
  );

  // 5. Win Fanfare: ascending futuristic arpeggio chord
  writeWav(
    path.join(OUT_DIR, 'win.wav'),
    synthTone(0.85, (t) => {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      let sum = 0;
      notes.forEach((freq, idx) => {
        const start = idx * 0.09;
        if (t >= start) {
          const lt = t - start;
          const env = expEnv(lt, 0.008, 0.24);
          sum += (Math.sin(2 * Math.PI * freq * lt) * 0.6 + Math.sin(2 * Math.PI * freq * 2 * lt) * 0.2) * env;
        }
      });
      return Math.tanh(sum * 0.35);
    })
  );

  // 6. Lose / AI Win: gentle descending synth cadence
  writeWav(
    path.join(OUT_DIR, 'lose.wav'),
    synthTone(0.65, (t) => {
      const notes = [440, 392, 329.63]; // A4 G4 E4
      let sum = 0;
      notes.forEach((freq, idx) => {
        const start = idx * 0.13;
        if (t >= start) {
          const lt = t - start;
          const env = expEnv(lt, 0.01, 0.18);
          sum += Math.sin(2 * Math.PI * freq * lt) * env;
        }
      });
      return sum * 0.32;
    })
  );

  // 7. Draw: balanced dual-tone neutral chime
  writeWav(
    path.join(OUT_DIR, 'draw.wav'),
    synthTone(0.45, (t) => {
      const env = expEnv(t, 0.01, 0.14);
      const a = Math.sin(2 * Math.PI * 493.88 * t);
      const b = Math.sin(2 * Math.PI * 587.33 * t);
      return (a + b) * 0.28 * env;
    })
  );

  // 8. Achievement Unlock: shimmering high triad
  writeWav(
    path.join(OUT_DIR, 'achievement.wav'),
    synthTone(0.7, (t) => {
      const notes = [659.25, 830.61, 987.77, 1318.51];
      let sum = 0;
      notes.forEach((freq, idx) => {
        const start = idx * 0.06;
        if (t >= start) {
          const lt = t - start;
          const env = expEnv(lt, 0.006, 0.22);
          sum += Math.sin(2 * Math.PI * freq * lt) * env;
        }
      });
      return Math.tanh(sum * 0.32);
    })
  );

  // 9. Ambient Background Loop: seamless 8-second midnight synth pad (integer cycles for zero-click loop)
  const loopDur = 8.0;
  writeWav(
    path.join(OUT_DIR, 'ambient.wav'),
    synthTone(loopDur, (t) => {
      // All frequencies are multiples of 0.125 Hz so wave wraps seamlessly at t=8.0s
      const pad1 = Math.sin(2 * Math.PI * 110.0 * t);   // A2 (880 cycles)
      const pad2 = Math.sin(2 * Math.PI * 165.0 * t);   // E3 (1320 cycles)
      const pad3 = Math.sin(2 * Math.PI * 220.0 * t);   // A3 (1760 cycles)
      const pad4 = Math.sin(2 * Math.PI * 261.625 * t); // ~C4 (2093 cycles)
      const pad5 = Math.sin(2 * Math.PI * 330.0 * t);   // E4 (2640 cycles)
      const lfo = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.25 * t); // 2 cycles per 8s
      const lfo2 = 0.65 + 0.35 * Math.cos(2 * Math.PI * 0.125 * t); // 1 cycle per 8s
      return (pad1 * 0.28 + pad2 * 0.22 + pad3 * 0.16 * lfo + pad4 * 0.12 * lfo2 + pad5 * 0.08 * lfo) * 0.22;
    })
  );

  console.log('Generated studio audio assets in', OUT_DIR);
}

generateAll();
