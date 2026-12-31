import { AudioSettings, DEFAULT_AUDIO_SETTINGS } from '../data/adventureState';

let audioCtx: AudioContext | null = null;
let bgmTimer: number | null = null;
let bgmMasterGain: GainNode | null = null;
let currentSettings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };

export function syncAudioSettings(settings: AudioSettings) {
  currentSettings = { ...settings };
  if (bgmMasterGain && audioCtx) {
    const target = settings.muteAll || !settings.bgmEnabled ? 0.0001 : Math.max(0.0001, settings.bgmVolume * 0.14);
    bgmMasterGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.15);
  }
  if (settings.muteAll || !settings.bgmEnabled) {
    stopAmbientChimes();
  } else {
    startAmbientChimes();
  }
  if (settings.muteAll) {
    stopSpeech();
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Pentatonic notes (G major / Yu-like traditional interval set)
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

/**
 * Starts a subtle Web Audio API synthesized pentatonic chime atmosphere.
 * Note: Uses live browser synthesis (no fabricated external audio files).
 */
export function startAmbientChimes() {
  if (typeof window === 'undefined') return;
  if (currentSettings.muteAll || !currentSettings.bgmEnabled) return;
  if (bgmTimer !== null) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  if (!bgmMasterGain) {
    bgmMasterGain = ctx.createGain();
    bgmMasterGain.gain.setValueAtTime(
      Math.max(0.0001, currentSettings.bgmVolume * 0.14),
      ctx.currentTime
    );
    bgmMasterGain.connect(ctx.destination);
  }

  let step = 0;
  const pluck = () => {
    if (currentSettings.muteAll || !currentSettings.bgmEnabled) {
      stopAmbientChimes();
      return;
    }
    const c = getAudioContext();
    if (!c || !bgmMasterGain) return;
    const now = c.currentTime;
    const freq = PENTATONIC_HZ[(step * 2 + (step % 3)) % PENTATONIC_HZ.length];
    step += 1;

    const osc = c.createOscillator();
    const env = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.55, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    osc.connect(env);
    env.connect(bgmMasterGain);
    osc.start(now);
    osc.stop(now + 2.95);
  };

  pluck();
  bgmTimer = window.setInterval(pluck, 3100);
}

export function stopAmbientChimes() {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

// Pentatonic guzheng-inspired gentle chimes for UI & exercise SFX
export function playChime(
  type: 'enter' | 'select' | 'correct' | 'wrong' | 'seal' | 'hint',
  muted: boolean
) {
  if (muted || currentSettings.muteAll || !currentSettings.sfxEnabled) return;
  const volScale = Math.max(0.05, currentSettings.sfxVolume);
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playNote = (
    freq: number,
    startOffset: number,
    duration: number,
    gainPeak = 0.08
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak * volScale, now + startOffset + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.05);
  };

  if (type === 'enter') {
    playNote(196, 0, 1.8, 0.11);
    playNote(293.66, 0.12, 1.4, 0.07);
    playNote(392, 0.28, 1.2, 0.05);
    playNote(587.33, 0.45, 1.1, 0.045);
  } else if (type === 'select') {
    playNote(523.25, 0, 0.22, 0.055);
  } else if (type === 'hint') {
    playNote(440, 0, 0.35, 0.055);
    playNote(587.33, 0.12, 0.4, 0.05);
  } else if (type === 'correct') {
    playNote(523.25, 0, 0.28, 0.08);
    playNote(659.25, 0.09, 0.42, 0.08);
  } else if (type === 'wrong') {
    playNote(261.63, 0, 0.24, 0.065);
    playNote(220, 0.08, 0.3, 0.055);
  } else if (type === 'seal') {
    playNote(392, 0, 0.65, 0.085);
    playNote(523.25, 0.1, 0.7, 0.075);
    playNote(659.25, 0.22, 0.85, 0.075);
    playNote(783.99, 0.36, 1.1, 0.065);
  }
}

export function playFootstep(surface: 'stone' | 'wood', muted: boolean) {
  if (muted || currentSettings.muteAll || !currentSettings.sfxEnabled) return;
  const volScale = Math.max(0.05, currentSettings.sfxVolume);
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  const base = surface === 'wood' ? 115 + Math.random() * 20 : 155 + Math.random() * 25;
  osc.frequency.setValueAtTime(base, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.03 * volScale, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

/**
 * Subtle synthesized adventure-game cues (respects existing AudioSettings).
 */
export function playGameSfx(
  kind: 'pickup' | 'dialogue' | 'door' | 'quest' | 'ui',
  muted: boolean
) {
  if (muted || currentSettings.muteAll || !currentSettings.sfxEnabled) return;
  const volScale = Math.max(0.05, currentSettings.sfxVolume);
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tone = (
    freq: number,
    endFreq: number,
    offset: number,
    dur: number,
    peak: number,
    type: OscillatorType = 'sine'
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + offset);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + dur);
    }
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(peak * volScale, now + offset + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + dur + 0.04);
  };

  if (kind === 'pickup') {
    tone(523.25, 523.25, 0, 0.2, 0.065, 'triangle');
    tone(659.25, 659.25, 0.075, 0.22, 0.07, 'triangle');
    tone(783.99, 783.99, 0.15, 0.36, 0.075, 'sine');
  } else if (kind === 'dialogue') {
    tone(392, 440, 0, 0.12, 0.032, 'sine');
  } else if (kind === 'door') {
    tone(140, 92, 0, 0.28, 0.07, 'triangle');
    tone(293.66, 261.63, 0.11, 0.34, 0.035, 'sine');
  } else if (kind === 'quest') {
    tone(392, 392, 0, 0.5, 0.075, 'triangle');
    tone(493.88, 493.88, 0.1, 0.55, 0.07, 'triangle');
    tone(587.33, 587.33, 0.2, 0.65, 0.075, 'sine');
    tone(783.99, 783.99, 0.32, 0.95, 0.065, 'sine');
  } else {
    tone(620, 580, 0, 0.065, 0.025, 'sine');
  }
}

let activeSpeechToken = 0;

export interface SpeechCallbacks {
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (
    reason: 'unsupported' | 'muted' | 'no-voice' | 'playback-error',
    message: string
  ) => void;
}

export interface SpeechVoiceStatus {
  supported: boolean;
  hasChineseVoice: boolean;
  voicesLoaded: boolean;
  voiceLang: string | null;
}

export function pickPreferredChineseVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  const lower = (lang: string) => lang.toLowerCase().replace('_', '-');
  return (
    voices.find((v) => lower(v.lang) === 'zh-cn') ||
    voices.find((v) => lower(v.lang).startsWith('zh-hans')) ||
    voices.find((v) => lower(v.lang).startsWith('zh')) ||
    null
  );
}

export function getChineseSpeechStatus(): SpeechVoiceStatus {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return {
      supported: false,
      hasChineseVoice: false,
      voicesLoaded: false,
      voiceLang: null,
    };
  }
  try {
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = pickPreferredChineseVoice(voices);
    return {
      supported: true,
      hasChineseVoice: Boolean(zhVoice),
      voicesLoaded: voices.length > 0,
      voiceLang: zhVoice?.lang ?? null,
    };
  } catch {
    return {
      supported: false,
      hasChineseVoice: false,
      voicesLoaded: false,
      voiceLang: null,
    };
  }
}

export function speakMandarinWithEvents(
  text: string,
  muted: boolean,
  callbacks: SpeechCallbacks = {}
): () => void {
  const { rate = 0.86, onStart, onEnd, onError } = callbacks;

  if (muted || currentSettings.muteAll) {
    stopSpeech();
    onError?.(
      'muted',
      'Audio is currently muted. Unmute sound in the top bar or settings to listen.'
    );
    return () => {};
  }

  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    onError?.(
      'unsupported',
      'Spoken Mandarin audio is not supported in this browser. Use the scene clues below or switch to Study Mode to continue.'
    );
    return () => {};
  }

  const token = ++activeSpeechToken;

  try {
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = pickPreferredChineseVoice(voices);

    if (voices.length > 0 && !zhVoice) {
      onError?.(
        'no-voice',
        'No Chinese (zh-CN) speech voice is available in this browser. You can still use the scene clues or switch to Study Mode to continue.'
      );
      return () => {};
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = rate;
    utterance.pitch = 1.0;
    utterance.volume = Math.max(0.1, currentSettings.sfxVolume);
    if (zhVoice) {
      utterance.voice = zhVoice;
    }

    utterance.onstart = () => {
      if (token !== activeSpeechToken) return;
      onStart?.();
    };

    utterance.onend = () => {
      if (token !== activeSpeechToken) return;
      onEnd?.();
    };

    utterance.onerror = (event) => {
      if (token !== activeSpeechToken) return;
      if (event.error === 'canceled' || event.error === 'interrupted') {
        onEnd?.();
        return;
      }
      onError?.(
        'playback-error',
        'Spoken Mandarin playback failed in this browser. You can retry, use the scene clues, or switch to Study Mode.'
      );
    };

    window.speechSynthesis.speak(utterance);

    return () => {
      if (token === activeSpeechToken) {
        stopSpeech();
      }
    };
  } catch {
    if (token === activeSpeechToken) {
      onError?.(
        'playback-error',
        'Spoken Mandarin playback failed in this browser. You can retry, use the scene clues, or switch to Study Mode.'
      );
    }
    return () => {};
  }
}

export function speakMandarin(text: string, muted: boolean, rate = 0.86) {
  if (
    muted ||
    currentSettings.muteAll ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return;
  }
  const token = ++activeSpeechToken;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = rate;
    utterance.pitch = 1.0;
    utterance.volume = Math.max(0.1, currentSettings.sfxVolume);

    const voices = window.speechSynthesis.getVoices();
    const zhVoice = pickPreferredChineseVoice(voices);
    if (zhVoice) {
      utterance.voice = zhVoice;
    }
    utterance.onerror = () => {
      if (token !== activeSpeechToken) return;
    };
    window.speechSynthesis.speak(utterance);
  } catch {
    // Gracefully ignore unavailable speech synthesis
  }
}

export function stopSpeech() {
  activeSpeechToken += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function speakSequence(
  lines: string[],
  muted: boolean,
  onStep: (index: number | null) => void,
  rate = 0.86
) {
  if (
    muted ||
    currentSettings.muteAll ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    lines.length === 0
  ) {
    onStep(null);
    return;
  }

  let cancelled = false;
  window.speechSynthesis.cancel();

  const voices = window.speechSynthesis.getVoices();
  const zhVoice =
    voices.find((v) => v.lang === 'zh-CN') ||
    voices.find((v) => v.lang.startsWith('zh'));

  const playNext = (index: number) => {
    if (cancelled || index >= lines.length) {
      onStep(null);
      return;
    }
    onStep(index);
    const utterance = new SpeechSynthesisUtterance(lines[index]);
    utterance.lang = 'zh-CN';
    utterance.rate = rate;
    utterance.volume = Math.max(0.1, currentSettings.sfxVolume);
    if (zhVoice) utterance.voice = zhVoice;
    utterance.onend = () => {
      if (!cancelled) {
        window.setTimeout(() => playNext(index + 1), 360);
      }
    };
    utterance.onerror = () => {
      if (!cancelled) onStep(null);
    };
    window.speechSynthesis.speak(utterance);
  };

  playNext(0);

  return () => {
    cancelled = true;
    stopSpeech();
    onStep(null);
  };
}
