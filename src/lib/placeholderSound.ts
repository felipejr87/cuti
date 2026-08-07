// Placeholder "mystery" chime — no audio asset exists yet, so each candidate
// gets a distinct tone instead of a real sound clip.
export async function playPlaceholderTone(frequency: number) {
  try {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioContextCtor();
    // Some browsers create a fresh context in 'suspended' state even inside
    // a user gesture handler — without this the tone silently never plays.
    await ctx.resume();

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.6);
    oscillator.onended = () => ctx.close();
  } catch (err) {
    console.error('playPlaceholderTone failed:', err);
  }
}
