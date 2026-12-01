export function audioToWavBase64(base64Audio, sampleRate = 24000) {
  const audio = Buffer.from(base64Audio, 'base64');
  // Gemini 3.8 unary TTS returns a complete WAV file by default. Preserve
  // its RIFF/WAVE container instead of wrapping it in a second WAV header.
  if (
    audio.length >= 44 &&
    audio.toString('ascii', 0, 4) === 'RIFF' &&
    audio.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return audio.toString('base64');
  }

  // Headerless 16-bit little-endian mono PCM still needs a WAV container.
  const header = Buffer.alloc(44);
  const channels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * channels * bitsPerSample / 8;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + audio.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(channels * bitsPerSample / 8, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(audio.length, 40);
  return Buffer.concat([header, audio]).toString('base64');
}

export function extractAudioData(result) {
  return result?.output_audio?.data
    || result?.steps?.flatMap(step => step.content || []).filter(item => item.type === 'audio' && item.data).at(-1)?.data
    || null;
}
