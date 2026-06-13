// Web Audio API Synths for Immersive Sound Design

let audioCtx: AudioContext | null = null;
let bgmInterval: any = null;
let bgmSynthNode: OscillatorNode | null = null;
let bgmGainNode: GainNode | null = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

// Play a cheerful high-pitched success chord
export function playCorrectSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Quick arpeggio: C4, E4, G4, C5
    const freqs = [261.63, 329.63, 392.00, 523.25];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      
      gain.gain.setValueAtTime(0.15, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.4);
    });
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// Play a disappointing low buzz wrong sound
export function playWrongSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Discordant notes: F#2 -> F2
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(92.5, now);
    osc1.frequency.linearRampToValueAtTime(75.5, now + 0.35);

    osc2.type = "sine";
    osc2.frequency.setValueAtTime(95.0, now);
    osc2.frequency.linearRampToValueAtTime(78.0, now + 0.35);
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.35);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.35);
    osc2.stop(now + 0.35);
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// Play a magical rising hint effect
export function playHintSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    for (let i = 0; i < 8; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "triangle";
      // Rising scale (diatonic)
      const freq = 440 * Math.pow(2, (i * 2) / 12);
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      
      gain.gain.setValueAtTime(0.12, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.25);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.25);
    }
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// Play a rhythmic retro police siren sound for emergency (Q4)
export function playSirenSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Play a repeating oscillating sweep sound for 1.5 seconds
    const duration = 1.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(400, now);
    
    // LFO frequency sweep
    for (let i = 0; i < duration * 4; i++) {
      const targetFreq = i % 2 === 0 ? 800 : 450;
      osc.frequency.linearRampToValueAtTime(targetFreq, now + i * 0.35);
    }
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + duration);
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// A crisp, clean UI interaction check click sound
export function playClickSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.06);
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.06);
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// Play a disappointed tragic descending slide for Game Over
export function playGameOverSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(80, now + 0.8);
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.82);
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// Play a grandiose royal victory fan-fare
export function playVictorySound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const rootNotes = [261.63, 311.13, 392.00, 523.25]; // C minor 7 major-feeling chords
    
    rootNotes.forEach((note, idx) => {
      // Base Note
      const baseOsc = ctx.createOscillator();
      const baseGain = ctx.createGain();
      baseOsc.type = "triangle";
      baseOsc.frequency.setValueAtTime(note, now);
      baseGain.gain.setValueAtTime(0.12, now);
      baseGain.gain.linearRampToValueAtTime(0.001, now + 1.2);
      baseOsc.connect(baseGain);
      baseGain.connect(ctx.destination);
      baseOsc.start(now);
      baseOsc.stop(now + 1.2);
    });

    setTimeout(() => {
      // 0.4s later: explosive higher octave G5, C6
      const ctx2 = getAudioContext();
      const delayNow = ctx2.currentTime;
      const fanfares = [392.00 * 2, 523.25 * 2, 659.25 * 2];
      fanfares.forEach((freq, idx) => {
        const osc = ctx2.createOscillator();
        const gain = ctx2.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, delayNow);
        gain.gain.setValueAtTime(0.1, delayNow);
        gain.gain.exponentialRampToValueAtTime(0.001, delayNow + 1.5);
        osc.connect(gain);
        gain.connect(ctx2.destination);
        osc.start(delayNow);
        osc.stop(delayNow + 1.5);
      });
    }, 400);

  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// Play gentle relaxing synthesizer ambient lo-fi background music loop
export function startBgm() {
  try {
    const ctx = getAudioContext();
    if (bgmInterval) return; // Already running
    
    let step = 0;
    // Pentatonic scale in G major (Lo-fi calming vibes)
    const notes = [196.00, 220.00, 246.94, 293.66, 329.63, 392.00];

    const playBgmChord = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      const pitch = notes[Math.floor(Math.random() * notes.length)] * (Math.random() > 0.6 ? 2 : 1);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(pitch, now);
      
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now);
      osc.stop(now + 2.0);
      
      step++;
    };

    // Trigger every 1.5 seconds
    bgmInterval = setInterval(playBgmChord, 1500);
    // Trigger first immediately
    playBgmChord();
  } catch (e) {
    console.warn("Failed to play BGM:", e);
  }
}

export function stopBgm() {
  if (bgmInterval) {
    clearInterval(bgmInterval);
    bgmInterval = null;
  }
}
